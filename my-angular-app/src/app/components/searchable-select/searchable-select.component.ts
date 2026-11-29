import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  Renderer2,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { SelectOption } from '../../data/education-catalog';

@Component({
  selector: 'app-searchable-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="relative">
      <button
        type="button"
        (click)="toggleOpen()"
        [attr.aria-expanded]="isOpen()"
        class="flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-amber-500/40"
        [class.border-red-400]="hasError()"
        [class.border-slate-300]="!hasError()"
      >
        <span [class.text-slate-400]="!selectedOption()" [class.text-slate-900]="!!selectedOption()" class="truncate font-medium">
          {{ selectedOption()?.label || placeholder() }}
        </span>
        <svg class="h-4 w-4 shrink-0 text-slate-500 transition-transform" [class.rotate-180]="isOpen()" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
        </svg>
      </button>

      @if (isOpen()) {
        <div class="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-amber-200 bg-white shadow-xl ring-1 ring-black/5">
          <div class="border-b border-slate-100 bg-amber-50/50 p-2">
            <div class="relative">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clip-rule="evenodd" />
              </svg>
              <input
                #searchBox
                type="text"
                [value]="searchTerm()"
                (input)="onSearchInput($event)"
                [placeholder]="searchPlaceholder()"
                class="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <ul class="max-h-60 overflow-y-auto py-1 text-sm">
            @for (opt of filteredOptions(); track opt.value) {
              <li>
                <button
                  type="button"
                  (click)="choose(opt)"
                  class="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-amber-50"
                  [class.bg-amber-100/70]="opt.value === value()"
                  [class.font-semibold]="opt.value === value()"
                  [class.text-amber-900]="opt.value === value()"
                >
                  <span class="truncate pr-2">{{ opt.label }}</span>
                  @if (opt.value === value()) {
                    <svg class="h-4 w-4 shrink-0 text-amber-700" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
                    </svg>
                  }
                </button>
              </li>
            } @empty {
              <li class="px-4 py-4 text-center text-xs text-slate-500">
                કોઈ વિકલ્પ મળ્યો નથી. "અન્ય (સ્પષ્ટ કરો)" પસંદ કરી શકો છો.
              </li>
            }
          </ul>
        </div>
      }
    </div>
  `
})
export class SearchableSelectComponent implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);

  @ViewChild('searchBox') searchBox?: ElementRef<HTMLInputElement>;

  readonly options = input.required<SelectOption[]>();
  readonly value = input<string>('');
  readonly placeholder = input<string>('પસંદ કરો...');
  readonly searchPlaceholder = input<string>('શોધો...');
  readonly hasError = input<boolean>(false);
  readonly valueChange = output<string>();

  readonly isOpen = signal(false);
  readonly searchTerm = signal('');

  private removeDocClickListener: (() => void) | null = null;

  readonly selectedOption = computed(() => {
    const val = this.value();
    return this.options().find((o) => o.value === val) ?? null;
  });

  readonly filteredOptions = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const all = this.options();
    if (!q) {
      return all;
    }
    return all.filter(
      (o) =>
        o.value.toLowerCase().includes(q) ||
        o.label.toLowerCase().includes(q) ||
        o.keywords.toLowerCase().includes(q) ||
        o.value === 'OTHER'
    );
  });

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.attachOutsideListener();
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => this.searchBox?.nativeElement?.focus());
        }
      } else {
        this.detachOutsideListener();
        this.searchTerm.set('');
      }
    });
  }

  ngOnDestroy(): void {
    this.detachOutsideListener();
  }

  toggleOpen(): void {
    this.isOpen.update((open) => !open);
  }

  onSearchInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.searchTerm.set(inputEl.value);
  }

  choose(opt: SelectOption): void {
    this.valueChange.emit(opt.value);
    this.isOpen.set(false);
  }

  private attachOutsideListener(): void {
    if (this.removeDocClickListener || typeof document === 'undefined') {
      return;
    }
    this.removeDocClickListener = this.renderer.listen('document', 'click', (event: MouseEvent) => {
      if (!this.host.nativeElement.contains(event.target as Node)) {
        this.isOpen.set(false);
      }
    });
  }

  private detachOutsideListener(): void {
    if (this.removeDocClickListener) {
      this.removeDocClickListener();
      this.removeDocClickListener = null;
    }
  }
}

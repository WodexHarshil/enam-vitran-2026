import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { MarksheetPublicView } from '../../models/submission.model';

@Component({
  selector: 'app-marksheet-viewer-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        <a routerLink="/" class="text-sm font-semibold text-amber-800 hover:text-amber-900">
          ← મુખ્ય પૃષ્ઠ
        </a>
        <span class="rounded-full bg-slate-900 px-3.5 py-1 text-xs font-semibold text-amber-300">
          શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬ • માર્કશીટ દસ્તાવેજ
        </span>
      </div>

      @if (loading()) {
        <div class="rounded-3xl border border-amber-200 bg-white p-12 text-center shadow-sm">
          <div class="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-amber-200 border-t-amber-600"></div>
          <p class="mt-4 text-sm font-semibold text-slate-600">માર્કશીટ લોડ થઈ રહી છે...</p>
        </div>
      } @else if (errorMsg()) {
        <div class="rounded-3xl border border-red-200 bg-white p-10 text-center shadow-sm">
          <p class="text-lg font-bold text-red-700">{{ errorMsg() }}</p>
          <p class="mt-2 text-sm text-slate-600">
            કૃપા કરીને એક્સેલ શીટમાં આપેલ સાચી લિંક પરથી ફરી ખોલો.
          </p>
        </div>
      } @else if (record(); as rec) {
        <div class="overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-xl">
          <!-- Student Info Header -->
          <div class="flex flex-col justify-between gap-4 border-b border-amber-100 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 text-white sm:flex-row sm:items-center">
            <div>
              <span class="inline-block rounded-lg bg-amber-500/20 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
                {{ rec.submissionCode }}
              </span>
              <h1 class="mt-2 font-serif-gu text-2xl font-bold text-white">
                {{ rec.studentSurname }} {{ rec.studentName }}
              </h1>
              <p class="mt-1 text-xs text-slate-300">
                પિતા: {{ rec.fatherName }} • મોબાઈલ: {{ rec.fatherMobile }} • પરિણામ વર્ષ: {{ displayResultYear() }}
              </p>
              <p class="mt-1 text-xs font-semibold text-amber-200">
                @if (rec.studentType === 'SCHOOL') {
                  શાળા વિભાગ • ધોરણ {{ rec.schoolStandard }}
                  @if (rec.schoolPercentage !== null) {
                    • ટકાવારી: {{ rec.schoolPercentage }}%
                  }
                  @if (rec.schoolPercentile !== null) {
                    • પર્સેન્ટાઈલ: {{ rec.schoolPercentile }}
                  }
                } @else {
                  કોલેજ વિભાગ • {{ rec.collegeDegree }} ({{ rec.collegeCourse }}) • સીજીપીએ: {{ rec.collegeCgpa }}
                }
                @if (rec.grade) {
                  • ગ્રેડ: {{ rec.grade }}
                }
              </p>
            </div>

            <a
              [href]="downloadImageUrl()"
              download
              class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow transition hover:bg-amber-400"
            >
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10.75 2.75a.75.75 0 00-1.5 0v8.614L6.295 8.235a.75.75 0 10-1.09 1.03l4.25 4.5a.75.75 0 001.09 0l4.25-4.5a.75.75 0 00-1.09-1.03l-2.955 3.129V2.75z" />
                <path d="M3.5 12.75a.75.75 0 00-1.5 0v2.5A2.75 2.75 0 004.75 18h10.5A2.75 2.75 0 0018 15.25v-2.5a.75.75 0 00-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5z" />
              </svg>
              માર્કશીટ ડાઉનલોડ કરો
            </a>
          </div>

          <!-- Zoom Controls + Preview -->
          <div class="bg-slate-100 p-4 sm:p-6">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-medium text-slate-600">
                ફાઈલ: {{ rec.marksheetOriginalFilename }}
              </span>
              @if (!isPdf()) {
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="zoomOut()"
                    class="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    − ઝૂમ આઉટ
                  </button>
                  <button
                    type="button"
                    (click)="resetZoom()"
                    class="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {{ zoomPercent() }}%
                  </button>
                  <button
                    type="button"
                    (click)="zoomIn()"
                    class="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    + ઝૂમ ઈન
                  </button>
                </div>
              }
            </div>

            <div class="max-h-[75vh] overflow-auto rounded-2xl border border-slate-200 bg-white p-3 text-center">
              @if (isPdf()) {
                <iframe
                  [src]="safePdfUrl()"
                  title="માર્કશીટ પીડીએફ"
                  class="h-[70vh] w-full rounded-xl border border-slate-200"
                ></iframe>
              } @else {
                <img
                  [src]="previewImageUrl()"
                  [alt]="rec.studentName + ' ની માર્કશીટ'"
                  [style.width.%]="zoomPercent()"
                  class="mx-auto inline-block max-w-none rounded-lg object-contain transition-all"
                />
              }
            </div>
          </div>
        </div>
      }
    </section>
  `
})
export class MarksheetViewerPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly loading = signal(true);
  readonly errorMsg = signal<string | null>(null);
  readonly record = signal<MarksheetPublicView | null>(null);
  readonly zoomPercent = signal(100);

  private recordId = 0;
  private token = '';

  readonly isPdf = computed(() => this.record()?.marksheetContentType === 'application/pdf');

  readonly displayResultYear = computed(() => {
    const rec = this.record();
    if (!rec) {
      return '';
    }
    if (rec.resultYearLabel) {
      return rec.resultYearLabel === '2025-2026' ? '૨૦૨૫-૨૦૨૬' : rec.resultYearLabel;
    }
    return rec.resultYear === 2026 ? '૨૦૨૫-૨૦૨૬' : String(rec.resultYear);
  });

  readonly previewImageUrl = computed(() => {
    const rec = this.record();
    return rec ? this.api.getPublicMarksheetImageUrl(rec.id, this.token, false) : '';
  });

  readonly safePdfUrl = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.previewImageUrl())
  );

  readonly downloadImageUrl = computed(() => {
    const rec = this.record();
    return rec ? this.api.getPublicMarksheetImageUrl(rec.id, this.token, true) : '';
  });

  ngOnInit(): void {
    const idParam = Number(this.route.snapshot.paramMap.get('id'));
    const tokenParam = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!idParam || !tokenParam) {
      this.loading.set(false);
      this.errorMsg.set('માર્કશીટ જોવા માટે માન્ય લિંક અથવા ટોકન ઉપલબ્ધ નથી.');
      return;
    }

    this.recordId = idParam;
    this.token = tokenParam;
    this.api.getPublicMarksheetInfo(this.recordId, this.token).subscribe({
      next: (data) => {
        this.record.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.error || 'આ માર્કશીટ ખોલી શકાતી નથી અથવા લિંક અમાન્ય છે.');
      }
    });
  }

  zoomIn(): void {
    this.zoomPercent.update((z) => Math.min(250, z + 25));
  }

  zoomOut(): void {
    this.zoomPercent.update((z) => Math.max(50, z - 25));
  }

  resetZoom(): void {
    this.zoomPercent.set(100);
  }
}

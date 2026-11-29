import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, ViewChild, computed, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import QRCode from 'qrcode';

@Component({
  selector: 'app-qr-code-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-xl shadow-amber-950/5">
      <div class="flex flex-col items-center text-center">
        @if (registrationsOpen()) {
          <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            <span class="h-2 w-2 rounded-full bg-amber-600"></span>
            શેર કરી શકાય તેવો ક્યુઆર કોડ
          </span>
        } @else {
          <span class="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
            <span class="h-2 w-2 rounded-full bg-red-600"></span>
            હાલમાં રજીસ્ટ્રેશન બંધ છે
          </span>
        }

        <h3 class="mt-3 text-xl font-bold text-slate-900">
          ફોર્મ ખોલવા માટે ક્યુઆર કોડ સ્કેન કરો
        </h3>
        @if (registrationsOpen()) {
          <p class="mt-1.5 text-sm text-slate-600">
            કોઈપણ વ્યક્તિ આ ક્યુઆર કોડ સ્કેન કરીને સીધું જ વિદ્યાર્થી માર્કશીટ નોંધણી ફોર્મ ખોલી શકે છે.
          </p>
        } @else {
          <p class="mt-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
            એડમિન દ્વારા નોંધણી બંધ કરવામાં આવી છે. ક્યુઆર કોડ સ્કેન કરવાથી પણ હાલમાં ફોર્મ ભરી શકાશે નહીં.
          </p>
        }

        <div class="mt-5 rounded-2xl border-2 border-dashed border-amber-300 bg-gradient-to-br from-amber-50 to-white p-4 shadow-inner">
          <canvas #qrCanvas class="mx-auto block h-48 w-48 rounded-lg"></canvas>
        </div>

        <p class="mt-3 max-w-xs truncate rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-mono text-slate-600">
          {{ formUrl() }}
        </p>

        <div class="mt-5 flex w-full flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            (click)="downloadQr()"
            class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.75 2.75a.75.75 0 00-1.5 0v8.614L6.295 8.235a.75.75 0 10-1.09 1.03l4.25 4.5a.75.75 0 001.09 0l4.25-4.5a.75.75 0 00-1.09-1.03l-2.955 3.129V2.75z" />
              <path d="M3.5 12.75a.75.75 0 00-1.5 0v2.5A2.75 2.75 0 004.75 18h10.5A2.75 2.75 0 0018 15.25v-2.5a.75.75 0 00-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5z" />
            </svg>
            ક્યુઆર કોડ ડાઉનલોડ
          </button>

          <button
            type="button"
            (click)="copyLink()"
            class="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            @if (copied()) {
              <svg class="h-4 w-4 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
              </svg>
              <span class="text-emerald-700">લિંક કોપી થઈ ગઈ!</span>
            } @else {
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
                <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
              </svg>
              <span>લિંક કોપી કરો</span>
            }
          </button>
        </div>

        <a
          [href]="whatsappShareUrl()"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          વોટ્સએપ પર ફોર્મ લિંક શેર કરો
        </a>
      </div>
    </div>
  `
})
export class QrCodeCardComponent implements AfterViewInit {
  @ViewChild('qrCanvas', { static: false }) qrCanvas?: ElementRef<HTMLCanvasElement>;

  readonly registrationsOpen = input<boolean>(true);
  readonly copied = signal(false);
  readonly formUrl = computed(() => {
    if (typeof window === 'undefined') {
      return 'https://sathwara-samaj-enam-vitran.app/form';
    }
    return `${window.location.origin}/form`;
  });

  readonly whatsappShareUrl = computed(() => {
    const text = `શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬ — વિદ્યાર્થીની માર્કશીટ અપલોડ કરવા માટે નીચેની લિંક પર ક્લિક કરો:\n${this.formUrl()}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  });

  ngAfterViewInit(): void {
    const canvas = this.qrCanvas?.nativeElement;
    if (!canvas) {
      return;
    }
    QRCode.toCanvas(
      canvas,
      this.formUrl(),
      {
        width: 240,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      },
      (err) => {
        if (err) {
          console.error('QR generation failed', err);
        }
      }
    );
  }

  downloadQr(): void {
    const canvas = this.qrCanvas?.nativeElement;
    if (!canvas) {
      return;
    }
    const framed = document.createElement('canvas');
    framed.width = 420;
    framed.height = 500;
    const ctx = framed.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.fillStyle = '#fffbf5';
    ctx.fillRect(0, 0, framed.width, framed.height);

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, framed.width - 24, framed.height - 24);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર', framed.width / 2, 42, 376);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬', framed.width / 2, 66, 376);

    ctx.drawImage(canvas, 60, 82, 300, 300);

    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('વિદ્યાર્થી ફોર્મ ભરવા સ્કેન કરો', framed.width / 2, 418);

    ctx.fillStyle = '#475569';
    ctx.font = '12px sans-serif';
    ctx.fillText(this.formUrl(), framed.width / 2, 452, 370);

    const link = document.createElement('a');
    link.download = 'satawara-social-group-ratanpar-enam-vitran-2025-2026-qr.png';
    link.href = framed.toDataURL('image/png');
    link.click();
  }

  async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.formUrl());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }
}

import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { QrCodeCardComponent } from '../../components/qr-code-card/qr-code-card.component';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, QrCodeCardComponent],
  template: `
    <!-- Hero Section Featuring Lord Shiva Kailash Artwork -->
    <section class="relative overflow-hidden bg-slate-950 text-white">
      <!-- Subtle ambient glow -->
      <div class="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-amber-500/20 blur-3xl"></div>
      <div class="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"></div>

      <div class="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <!-- Hero Text & Actions -->
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-1.5 text-xs font-semibold text-amber-200 sm:text-sm">
            <span>॥ ૐ નમઃ શિવાય ॥</span>
            <span class="text-amber-400">•</span>
            <span>સતવારા સમાજ • ગુજરાત</span>
          </div>

          <h1 class="mt-5 font-serif-gu text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર
            <span class="mt-1 block bg-gradient-to-r from-amber-300 via-orange-300 to-yellow-200 bg-clip-text text-transparent">
              ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬
            </span>
          </h1>

          <p class="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            ભગવાન સિદ્ધનાથદાદાના આશીર્વાદ સાથે, સતવારા સમાજના શાળા અને કોલેજના તેજસ્વી તારલાઓની શૈક્ષણિક સિદ્ધિઓને બિરદાવવા માટેનું સત્તાવાર ડિજિટલ નોંધણી પોર્ટલ. તમારી મૂળ માર્કશીટ અને પરિણામની વિગતો ઓનલાઇન સરળતાથી સબમિટ કરો.
          </p>

          <!-- Action Buttons -->
          @if (!registrationsOpen()) {
            <div class="mt-6 rounded-2xl border border-red-400/50 bg-red-950/90 px-4 py-3 text-sm font-semibold text-red-100">
              🔒 હાલમાં વિદ્યાર્થી રજીસ્ટ્રેશન બંધ કરવામાં આવ્યા છે. નવી અરજીઓ સ્વીકારવામાં આવતી નથી.
            </div>
          }

          <div class="mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap">
            @if (registrationsOpen()) {
            <a
              routerLink="/form"
              class="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 px-6 py-4 text-base font-bold text-slate-950 shadow-xl shadow-amber-500/25 transition hover:-translate-y-0.5 hover:brightness-105"
            >
              <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M5.433 13.917l1.262-3.155A4 4 0 017.58 9.42l6.92-6.918a2.121 2.121 0 013 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 01-.65-.65z" />
                <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0010 3H4.75A2.75 2.75 0 002 5.75v9.5A2.75 2.75 0 004.75 18h9.5A2.75 2.75 0 0017 15.25V10a.75.75 0 00-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5z" />
              </svg>
              વિદ્યાર્થી ફોર્મ ભરો
            </a>
            } @else {
            <a
              routerLink="/form"
              class="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-400/50 bg-red-900/50 px-6 py-4 text-base font-bold text-red-100 transition hover:bg-red-900/70"
            >
              રજીસ્ટ્રેશન હાલમાં બંધ છે
            </a>
            }

            <a
              routerLink="/admin"
              class="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-300/40 bg-white/10 px-6 py-4 text-base font-semibold text-amber-100 transition hover:border-amber-300 hover:bg-white/15"
            >
              <svg class="h-5 w-5 text-amber-300" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clip-rule="evenodd" />
              </svg>
              એડમિન લોગિન
            </a>
          </div>

          <!-- Quick Trust Highlights -->
          <div class="mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
            <div>
              <p class="text-lg font-extrabold text-amber-300 sm:text-xl">ધોરણ ૧ થી ૧૨</p>
              <p class="text-xs text-slate-300">શાળા વિભાગ</p>
            </div>
            <div>
              <p class="text-lg font-extrabold text-amber-300 sm:text-xl">તમામ ડિગ્રી</p>
              <p class="text-xs text-slate-300">કોલેજ અને ડિપ્લોમા</p>
            </div>
            <div>
              <p class="text-lg font-extrabold text-amber-300 sm:text-xl">૧૦૦% ડિજિટલ</p>
              <p class="text-xs text-slate-300">સરળ અને સુરક્ષિત</p>
            </div>
          </div>
        </div>

        <!-- Lord Shiva Kailash Artwork Card -->
        <div class="lg:col-span-6">
          <div class="relative rounded-3xl border border-amber-300/35 bg-gradient-to-b from-amber-400/20 via-slate-900/50 to-slate-950 p-2 shadow-2xl shadow-amber-900/30">
            <div class="overflow-hidden rounded-2xl">
              <img
                src="/images/lord-shiva-kailash.jpg"
                alt="કૈલાશ પર્વત પર ધ્યાનમગ્ન ભગવાન શિવજી"
                decoding="async"
                fetchpriority="high"
                class="aspect-[3/2] w-full object-cover object-center transition duration-500 hover:scale-[1.02]"
              />
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs text-amber-100/90">
              <span class="font-semibold">॥ સત્યમ શિવમ સુંદરમ ॥</span>
              <span class="text-slate-300">સતવારા સમાજની શૈવ ભક્તિ અને સંસ્કૃતિનું પ્રતિક</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Form Access + Shareable QR Code Section -->
    <section class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div class="grid items-center gap-8 lg:grid-cols-12">
        <!-- Steps & Direct Form Card -->
        <div class="space-y-6 lg:col-span-7">
          <div>
            <span class="inline-block rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-amber-900">
              સરળ નોંધણી પ્રક્રિયા
            </span>
            <h2 class="mt-3 font-serif-gu text-2xl font-bold text-slate-900 sm:text-3xl">
              વિદ્યાર્થી માર્કશીટ ફોર્મ કેવી રીતે ભરશો?
            </h2>
            <p class="mt-2 text-sm text-slate-600 sm:text-base">
              શાળા (ધોરણ ૧ થી ૧૨) તેમજ કોલેજ (તમામ ડિગ્રી અને ડિપ્લોમા કોર્સ) ના વિદ્યાર્થીઓ માત્ર ૨ મિનિટમાં પોતાની વિગતો જમા કરાવી શકે છે.
            </p>
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div class="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-sm font-extrabold text-amber-800">૧</div>
              <h3 class="mt-3 text-base font-bold text-slate-900">માહિતી ભરો</h3>
              <p class="mt-1 text-xs leading-relaxed text-slate-600">
                વિદ્યાર્થીની અટક, નામ, પિતાનું નામ, મોબાઈલ નંબર અને હાલનું સંપૂર્ણ સરનામું દાખલ કરો.
              </p>
            </div>

            <div class="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-sm font-extrabold text-amber-800">૨</div>
              <h3 class="mt-3 text-base font-bold text-slate-900">પરિણામ અને ફોટો</h3>
              <p class="mt-1 text-xs leading-relaxed text-slate-600">
                શાળા અથવા કોલેજ પસંદ કરી પરિણામની વિગત અને મૂળ માર્કશીટનો ફોટો અપલોડ કરો અથવા કેમેરાથી ફોટો પાડો.
              </p>
            </div>

            <div class="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-sm font-extrabold text-amber-800">૩</div>
              <h3 class="mt-3 text-base font-bold text-slate-900">રજીસ્ટ્રેશન મેળવો</h3>
              <p class="mt-1 text-xs leading-relaxed text-slate-600">
                સબમિટ કર્યા બાદ તરત જ તમારો યુનિક રજીસ્ટ્રેશન નંબર સ્ક્રીન પર મળી જશે.
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-4 rounded-2xl border p-5"
               [class.border-amber-300/70]="registrationsOpen()"
               [class.bg-gradient-to-r]="registrationsOpen()"
               [class.from-amber-50]="registrationsOpen()"
               [class.to-orange-50]="registrationsOpen()"
               [class.border-red-200]="!registrationsOpen()"
               [class.bg-red-50]="!registrationsOpen()">
            @if (registrationsOpen()) {
              <div class="flex-1 min-w-[220px]">
                <h3 class="text-base font-bold text-slate-900">સીધું જ નોંધણી ફોર્મ ખોલો</h3>
                <p class="mt-0.5 text-xs text-slate-600">
                  નવી માર્કશીટ જમા કરાવવા માટે અહીં ક્લિક કરો અથવા બાજુનો ક્યુઆર કોડ સ્કેન કરો.
                </p>
              </div>
              <a
                routerLink="/form"
                class="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-amber-300 shadow transition hover:bg-slate-800"
              >
                ફોર્મ ખોલો →
              </a>
            } @else {
              <div class="flex-1 min-w-[220px]">
                <h3 class="text-base font-bold text-red-800">રજીસ્ટ્રેશન હાલમાં બંધ છે</h3>
                <p class="mt-0.5 text-xs text-red-700">
                  એડમિન દ્વારા ફોર્મ નોંધણી બંધ કરવામાં આવી હોવાથી હાલમાં નવી અરજી ભરી શકાશે નહીં.
                </p>
              </div>
              <span class="rounded-xl bg-red-700 px-4 py-2.5 text-xs font-bold text-white">
                નોંધણી બંધ
              </span>
            }
          </div>
        </div>

        <!-- Shareable QR Code Component -->
        <div class="lg:col-span-5">
          <app-qr-code-card [registrationsOpen]="registrationsOpen()" />
        </div>
      </div>
    </section>

    <!-- Sathwara Samaj of Gujarat — History, Facts, Culture & Proud Moments -->
    <section id="heritage" class="border-t border-amber-200/70 bg-gradient-to-b from-amber-50/70 via-[#fffbf5] to-white py-16">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-3xl text-center">
          <span class="inline-block rounded-full bg-indigo-950 px-4 py-1 text-xs font-bold text-amber-300">
            ગુજરાતનો ગૌરવવંતો વારસો
          </span>
          <h2 class="mt-3 font-serif-gu text-2xl font-extrabold text-slate-900 sm:text-4xl">
            સતવારા સમાજ: ઇતિહાસ, સંસ્કૃતિ અને ગૌરવગાથા
          </h2>
          <p class="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            મહેનત, પ્રામાણિકતા, કલા-કૌશલ્ય અને શૈક્ષણિક જાગૃતિ માટે જાણીતો સતવારા (દલવાડી) સમાજ ગુજરાતની સામાજિક અને સાંસ્કૃતિક ધરોહરનું મહત્વનું અંગ છે.
          </p>
        </div>

        <!-- 4 Deep Heritage Cards -->
        <div class="mt-12 grid gap-6 md:grid-cols-2">
          <!-- Card 1: History & Origins -->
          <article class="rounded-3xl border border-amber-200/80 bg-white p-7 shadow-sm transition hover:shadow-md">
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-xl text-amber-800">🏛️</div>
              <h3 class="font-serif-gu text-xl font-bold text-slate-900">પ્રાચીન ઇતિહાસ અને મૂળ પરંપરા</h3>
            </div>
            <p class="mt-4 text-sm leading-relaxed text-slate-700">
              પરંપરાગત બારોટ વંશાવળી અને લોકકથાઓ મુજબ સતવારા સમાજનું મૂળ રાજસ્થાનના માઉન્ટ આબુ અને અધરદેવી વિસ્તાર સાથે જોડાયેલું માનવામાં આવે છે. પૌરાણિક માન્યતા અનુસાર ભગવાન શિવ અને માતા પાર્વતીની સેવામાં બાગાયત, પુષ્પવાટિકા અને ધરતીના જતન સાથે સંકળાયેલા ચિત્ર અને વિચિત્રના વંશજો તરીકે સમાજને "દલવાડી" (વિશાળ વાડીઓના રખેવાળ) તરીકે આશીર્વાદ મળ્યા હતા.
            </p>
            <p class="mt-3 text-sm leading-relaxed text-slate-700">
              અન્ય ઐતિહાસિક પરંપરા અનુસાર પ્રાચીન ક્ષત્રિય કુળમાંથી સમયની માંગ મુજબ કૃષિ, બાગાયત અને સ્થાયી જીવનશૈલી અપનાવીને સમાજ સદીઓ પહેલા ગુજરાતમાં સ્થાયી થયો.
            </p>
          </article>

          <!-- Card 2: Geographic Reach & Clans -->
          <article class="rounded-3xl border border-amber-200/80 bg-white p-7 shadow-sm transition hover:shadow-md">
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-xl text-indigo-900">🗺️</div>
              <h3 class="font-serif-gu text-xl font-bold text-slate-900">ગુજરાતમાં વિસ્તાર અને કુળ ઓળખ</h3>
            </div>
            <p class="mt-4 text-sm leading-relaxed text-slate-700">
              સતવારા સમાજ મુખ્યત્વે <strong>ઉત્તર ગુજરાત</strong> (મહેસાણા, પાટણ, સાબરકાંઠા, અરવલ્લી), <strong>સૌરાષ્ટ્ર</strong> (જામનગર, રાજકોટ, જૂનાગઢ, ભાવનગર, સુરેન્દ્રનગર), <strong>કચ્છ</strong> તેમજ અમદાવાદ અને વડોદરા જેવા શહેરોમાં વિશાળ સંખ્યામાં વસે છે. ઉત્તર ગુજરાતમાં પાટણવાડિયા અને દાંડરિયા જેવા પ્રાદેશિક વિભાગો જાણીતા છે.
            </p>
            <div class="mt-4 rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
              <span class="font-bold text-slate-900">પ્રચલિત અટકો:</span>
              પરમાર, સોનાગરા, નકુમ, કછટિયા, ચોપડા, ખંડાર, કડિયા, બેડિયા, મોરી, ડાભી, કંજારિયા સહિત અનેક કુળો સમાજની એકતાને મજબૂત બનાવે છે.
            </div>
          </article>

          <!-- Card 3: Interesting Facts & Culture -->
          <article class="rounded-3xl border border-amber-200/80 bg-white p-7 shadow-sm transition hover:shadow-md">
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-100 text-xl text-orange-800">🌿</div>
              <h3 class="font-serif-gu text-xl font-bold text-slate-900">રસપ્રદ તથ્યો, શ્રદ્ધા અને સંસ્કૃતિ</h3>
            </div>
            <ul class="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
              <li class="flex gap-2">
                <span class="font-bold text-amber-600">•</span>
                <span><strong>બાગાયત અને જળ વ્યવસ્થાપન:</strong> સતવારા સમાજ જમીનની પરખ, શાકભાજીની ખેતી, ફૂલવાડી અને સ્થાપત્ય-બાંધકામ કલા માટે સમગ્ર ગુજરાતમાં સુપ્રસિદ્ધ રહ્યો છે.</span>
              </li>
              <li class="flex gap-2">
                <span class="font-bold text-amber-600">•</span>
                <span><strong>આધ્યાત્મિક શ્રદ્ધા:</strong> સમાજમાં શૈવ અને વૈષ્ણવ પરંપરા ઉપરાંત સ્વામિનારાયણ સંપ્રદાય, સ્વાધ્યાય પરિવાર તેમજ કુળદેવી-કુળદેવતાની ભક્તિ પ્રત્યે અતૂટ આસ્થા છે.</span>
              </li>
              <li class="flex gap-2">
                <span class="font-bold text-amber-600">•</span>
                <span><strong>લોકસંસ્કૃતિ અને બોલી:</strong> શુદ્ધ ગુજરાતી સાથે કચ્છ-સૌરાષ્ટ્રમાં કચ્છી અને કાઠિયાવાડી લહેકો, રામામંડળ, નવરાત્રી ગરબા, ઉત્તરાયણ અને દિવાળીના તહેવારો ધામધૂમથી ઉજવાય છે.</span>
              </li>
            </ul>
          </article>

          <!-- Card 4: Proud Moments & Modern Progress -->
          <article class="rounded-3xl border border-amber-200/80 bg-white p-7 shadow-sm transition hover:shadow-md">
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-xl text-emerald-800">🏆</div>
              <h3 class="font-serif-gu text-xl font-bold text-slate-900">ગૌરવવંતી સિદ્ધિઓ અને શૈક્ષણિક ઉત્કર્ષ</h3>
            </div>
            <p class="mt-4 text-sm leading-relaxed text-slate-700">
              આજે સતવારા સમાજ પરંપરાગત વ્યવસાયો સાથે સાથે મેડિકલ (ડોક્ટર), એન્જિનિયરિંગ, સીએ, વ્યાપાર-ઉદ્યોગ, સરકારી ઉચ્ચ અધિકારીઓ અને આધુનિક ટેકનોલોજી ક્ષેત્રે દેશ-વિદેશમાં નામ રોશન કરી રહ્યો છે.
            </p>
            <p class="mt-3 text-sm leading-relaxed text-slate-700">
              અમદાવાદ, રાજકોટ, વડોદરા, જામનગર અને મુંબઈ સહિત વિવિધ શહેરોમાં સમાજના ટ્રસ્ટો દ્વારા <strong>સમાજ ભવનો</strong>, <strong>કન્યા છાત્રાલયો</strong>, મેડિકલ કેમ્પો, શિષ્યવૃત્તિ અને વાર્ષિક <strong>ઇનામ-વિતરણ સમારોહ</strong> દ્વારા નવી પેઢીને સતત પ્રોત્સાહન આપવામાં આવે છે.
            </p>
          </article>
        </div>

        <!-- Motto Banner -->
        <div class="mt-10 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-center text-white shadow-xl">
          <p class="font-serif-gu text-xl font-bold text-amber-300 sm:text-2xl">
            "એકતા, પ્રગતિ અને સંસ્કૃતિ — શિક્ષણ એ જ સમાજની સાચી શક્તિ"
          </p>
          <p class="mt-2 text-sm text-slate-300">
            શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬ માં ભાગ લેવા માટે હમણાં જ વિદ્યાર્થીનું ફોર્મ ભરો.
          </p>
          <div class="mt-5 flex justify-center">
            @if (registrationsOpen()) {
              <a
                routerLink="/form"
                class="rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
              >
                હમણાં ફોર્મ ભરો
              </a>
            } @else {
              <span class="rounded-xl border border-red-400/50 bg-red-900/60 px-6 py-3 text-sm font-bold text-red-100">
                રજીસ્ટ્રેશન હાલમાં બંધ છે
              </span>
            }
          </div>
        </div>
      </div>
    </section>
  `
})
export class HomePage implements OnInit {
  private readonly api = inject(ApiService);
  readonly registrationsOpen = signal(this.api.getCachedRegistrationsOpen());

  ngOnInit(): void {
    this.api.getRegistrationStatus().subscribe({
      next: (status) => this.registrationsOpen.set(status.open),
      error: () => {}
    });
  }
}

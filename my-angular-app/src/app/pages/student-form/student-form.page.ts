import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { SubmissionResponse, StudentType } from '../../models/submission.model';
import {
  COMPULSORY_RESULT_YEAR_GUJARATI,
  COMPULSORY_RESULT_YEAR_VALUE,
  COURSE_OPTIONS,
  DEGREE_OPTIONS,
  SCHOOL_STANDARDS,
  toGujaratiDigits
} from '../../data/education-catalog';
import { SearchableSelectComponent } from '../../components/searchable-select/searchable-select.component';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/heic',
  'image/heif',
  'application/pdf'
]);

const ALLOWED_EXTENSION_PATTERN = /\.(jpe?g|png|webp|gif|bmp|heic|heif|pdf)$/i;

@Component({
  selector: 'app-student-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SearchableSelectComponent],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <!-- Breadcrumb & Header -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <a
          routerLink="/"
          class="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 hover:text-amber-900"
        >
          ← મુખ્ય પૃષ્ઠ પર પાછા જાઓ
        </a>
        <span class="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
          શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬
        </span>
      </div>

      @if (checkingStatus()) {
        <div class="rounded-3xl border border-amber-200 bg-white p-12 text-center shadow-sm">
          <div class="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-amber-200 border-t-amber-600"></div>
          <p class="mt-4 text-sm font-semibold text-slate-600">રજીસ્ટ્રેશન સ્થિતિ ચકાસાઈ રહી છે...</p>
        </div>
      } @else if (!registrationsOpen()) {
        <!-- Registrations Closed Card -->
        <div class="rounded-3xl border border-red-200 bg-white p-8 text-center shadow-xl shadow-red-950/5 sm:p-10">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-700">
            <svg class="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clip-rule="evenodd" />
            </svg>
          </div>
          <h1 class="mt-4 font-serif-gu text-2xl font-extrabold text-red-800 sm:text-3xl">
            હાલમાં રજીસ્ટ્રેશન બંધ છે
          </h1>
          <p class="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬ માટે ઓનલાઈન વિદ્યાર્થી નોંધણી હાલમાં એડમિન દ્વારા બંધ કરવામાં આવી છે. હવે નવા ફોર્મ ભરી કે સબમિટ કરી શકાશે નહીં.
          </p>
          <div class="mt-7">
            <a
              routerLink="/"
              class="inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-amber-300 shadow transition hover:bg-slate-800"
            >
              ← મુખ્ય પૃષ્ઠ પર પાછા જાઓ
            </a>
          </div>
        </div>
      } @else if (submittedReceipt(); as receipt) {
        <!-- Success Receipt Card -->
        <div class="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xl shadow-emerald-950/5">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <svg class="h-9 w-9" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
            </svg>
          </div>

          <h1 class="mt-4 font-serif-gu text-2xl font-extrabold text-slate-900 sm:text-3xl">
            ફોર્મ સફળતાપૂર્વક સબમિટ થઈ ગયું છે!
          </h1>
          <p class="mt-2 text-sm text-slate-600">
            {{ receipt.studentSurname }} {{ receipt.studentName }} ની માર્કશીટ અને માહિતી સફળતાપૂર્વક નોંધાઈ ગઈ છે.
          </p>

          <div class="mx-auto mt-6 max-w-md rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
            <p class="text-xs font-semibold text-amber-900">તમારો રજીસ્ટ્રેશન નંબર</p>
            <p class="mt-1 font-mono text-2xl font-extrabold tracking-wider text-slate-900">
              {{ receipt.submissionCode }}
            </p>
            <p class="mt-2 text-xs text-slate-600">
              વિભાગ: {{ receipt.studentType === 'SCHOOL' ? 'શાળા વિભાગ' : 'કોલેજ વિભાગ' }} • પરિણામનું વર્ષ: {{ compulsoryYearLabel }}
              @if (receipt.grade) {
                • ગ્રેડ: {{ receipt.grade }}
              }
            </p>
          </div>

          <div class="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              (click)="resetForAnother()"
              class="rounded-xl bg-amber-600 px-6 py-3 text-sm font-bold text-white shadow transition hover:bg-amber-700"
            >
              બીજા વિદ્યાર્થીનું ફોર્મ ભરો
            </button>
            <a
              routerLink="/"
              class="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              મુખ્ય પૃષ્ઠ પર જાઓ
            </a>
          </div>
        </div>
      } @else {
        <!-- Student Form Card -->
        <div class="overflow-hidden rounded-3xl border border-amber-200/80 bg-white shadow-xl shadow-amber-950/5">
          <div class="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-6 text-white sm:px-8">
            <h1 class="font-serif-gu text-2xl font-extrabold text-amber-300 sm:text-3xl">
              વિદ્યાર્થી માર્કશીટ નોંધણી ફોર્મ
            </h1>
            <p class="mt-1.5 text-sm text-slate-200">
              કૃપા કરીને નીચેની તમામ ફરજિયાત (<span class="font-bold text-amber-300">*</span>) વિગતો ચોકસાઈપૂર્વક ભરો અને મૂળ માર્કશીટનો ફોટો અથવા દસ્તાવેજ અપલોડ કરો.
            </p>
          </div>

          <form (ngSubmit)="submit()" novalidate class="space-y-8 p-6 sm:p-8">
            @if (serverError()) {
              <div class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {{ serverError() }}
              </div>
            }

            <!-- Section 1: Basic Student Details (Surname first, then Name) -->
            <div>
              <h2 class="border-b border-amber-100 pb-2 text-lg font-bold text-slate-900">
                ૧. વિદ્યાર્થીની મૂળભૂત માહિતી
              </h2>

              <div class="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                    વિદ્યાર્થીની અટક <span class="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    name="studentSurname"
                    [ngModel]="studentSurname()"
                    (ngModelChange)="studentSurname.set($event)"
                    placeholder="દા.ત. પરમાર / સતવારા"
                    class="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    [class.border-red-400]="submittedAttempted() && !studentSurname().trim()"
                    [class.border-slate-300]="!(submittedAttempted() && !studentSurname().trim())"
                  />
                  @if (submittedAttempted() && !studentSurname().trim()) {
                    <p class="mt-1 text-xs text-red-600">વિદ્યાર્થીની અટક લખવી ફરજિયાત છે.</p>
                  }
                </div>

                <div>
                  <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                    વિદ્યાર્થીનું નામ <span class="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    name="studentName"
                    [ngModel]="studentName()"
                    (ngModelChange)="studentName.set($event)"
                    placeholder="દા.ત. આરવ"
                    class="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    [class.border-red-400]="submittedAttempted() && !studentName().trim()"
                    [class.border-slate-300]="!(submittedAttempted() && !studentName().trim())"
                  />
                  @if (submittedAttempted() && !studentName().trim()) {
                    <p class="mt-1 text-xs text-red-600">વિદ્યાર્થીનું નામ લખવું ફરજિયાત છે.</p>
                  }
                </div>

                <div>
                  <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                    પિતાનું નામ <span class="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    name="fatherName"
                    [ngModel]="fatherName()"
                    (ngModelChange)="fatherName.set($event)"
                    placeholder="દા.ત. રમેશભાઈ"
                    class="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    [class.border-red-400]="submittedAttempted() && !fatherName().trim()"
                    [class.border-slate-300]="!(submittedAttempted() && !fatherName().trim())"
                  />
                  @if (submittedAttempted() && !fatherName().trim()) {
                    <p class="mt-1 text-xs text-red-600">પિતાનું નામ લખવું ફરજિયાત છે.</p>
                  }
                </div>

                <div>
                  <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                    પિતાનો મોબાઈલ નંબર (૧૦ અંક) <span class="text-red-600">*</span>
                  </label>
                  <input
                    type="tel"
                    inputmode="numeric"
                    maxlength="13"
                    name="fatherMobile"
                    [ngModel]="fatherMobile()"
                    (ngModelChange)="fatherMobile.set($event)"
                    placeholder="દા.ત. 9876543210"
                    class="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    [class.border-red-400]="submittedAttempted() && !isValidMobile()"
                    [class.border-slate-300]="!(submittedAttempted() && !isValidMobile())"
                  />
                  @if (submittedAttempted() && !isValidMobile()) {
                    <p class="mt-1 text-xs text-red-600">માન્ય ૧૦ અંકનો મોબાઈલ નંબર દાખલ કરો.</p>
                  }
                </div>

                <div class="sm:col-span-2">
                  <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                    હાલનું સંપૂર્ણ સરનામું <span class="text-red-600">*</span>
                  </label>
                  <textarea
                    rows="2"
                    name="address"
                    [ngModel]="address()"
                    (ngModelChange)="address.set($event)"
                    placeholder="ઘર નં., સોસાયટી/શેરી, ગામ/શહેર, તાલુકો, જિલ્લો"
                    class="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    [class.border-red-400]="submittedAttempted() && !address().trim()"
                    [class.border-slate-300]="!(submittedAttempted() && !address().trim())"
                  ></textarea>
                  @if (submittedAttempted() && !address().trim()) {
                    <p class="mt-1 text-xs text-red-600">હાલનું સંપૂર્ણ સરનામું લખવું ફરજિયાત છે.</p>
                  }
                </div>
              </div>
            </div>

            <!-- Section 2: School vs College Toggle & Academic Details -->
            <div>
              <h2 class="border-b border-amber-100 pb-2 text-lg font-bold text-slate-900">
                ૨. શૈક્ષણિક વિભાગ અને પરિણામની વિગતો
              </h2>

              <!-- Student Type Selector (School Default) -->
              <div class="mt-4">
                <label class="mb-2 block text-sm font-semibold text-slate-700">
                  વિદ્યાર્થીનો વિભાગ પસંદ કરો <span class="text-red-600">*</span>
                </label>
                <div class="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    (click)="selectStudentType('SCHOOL')"
                    class="flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3.5 text-sm font-bold transition"
                    [class.border-amber-600]="studentType() === 'SCHOOL'"
                    [class.bg-amber-50]="studentType() === 'SCHOOL'"
                    [class.text-amber-900]="studentType() === 'SCHOOL'"
                    [class.border-slate-200]="studentType() !== 'SCHOOL'"
                    [class.bg-white]="studentType() !== 'SCHOOL'"
                    [class.text-slate-600]="studentType() !== 'SCHOOL'"
                  >
                    <span>🏫</span>
                    <span>શાળાના વિદ્યાર્થી</span>
                  </button>

                  <button
                    type="button"
                    (click)="selectStudentType('COLLEGE')"
                    class="flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3.5 text-sm font-bold transition"
                    [class.border-amber-600]="studentType() === 'COLLEGE'"
                    [class.bg-amber-50]="studentType() === 'COLLEGE'"
                    [class.text-amber-900]="studentType() === 'COLLEGE'"
                    [class.border-slate-200]="studentType() !== 'COLLEGE'"
                    [class.bg-white]="studentType() !== 'COLLEGE'"
                    [class.text-slate-600]="studentType() !== 'COLLEGE'"
                  >
                    <span>🎓</span>
                    <span>કોલેજના વિદ્યાર્થી</span>
                  </button>
                </div>
              </div>

              @if (studentType() === 'SCHOOL') {
                <!-- School Student Fields -->
                <div class="mt-5 grid gap-4 rounded-2xl border border-amber-100 bg-amber-50/40 p-5 sm:grid-cols-2">
                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      ધોરણ (૧ થી ૧૨) <span class="text-red-600">*</span>
                    </label>
                    <select
                      name="schoolStandard"
                      [ngModel]="schoolStandard()"
                      (ngModelChange)="onSchoolStandardChange($event)"
                      class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                      [class.border-red-400]="submittedAttempted() && !schoolStandard()"
                      [class.border-slate-300]="!(submittedAttempted() && !schoolStandard())"
                    >
                      <option [ngValue]="null">ધોરણ પસંદ કરો...</option>
                      @for (std of standards; track std.value) {
                        <option [ngValue]="std.value">{{ std.label }}</option>
                      }
                    </select>
                    @if (submittedAttempted() && !schoolStandard()) {
                      <p class="mt-1 text-xs text-red-600">ધોરણ પસંદ કરવું ફરજિયાત છે.</p>
                    }
                  </div>

                  @if (isBoardStandard()) {
                    <!-- Only Percentile (compulsory) for Std 10 & 12 -->
                    <div>
                      <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                        પર્સેન્ટાઈલ <span class="text-red-600">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        name="schoolPercentile"
                        [ngModel]="schoolPercentile()"
                        (ngModelChange)="schoolPercentile.set($event)"
                        placeholder="દા.ત. 96.40"
                        class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        [class.border-red-400]="submittedAttempted() && !isValidPercentile()"
                        [class.border-slate-300]="!(submittedAttempted() && !isValidPercentile())"
                      />
                      @if (submittedAttempted() && !isValidPercentile()) {
                        <p class="mt-1 text-xs text-red-600">ધોરણ ૧૦ અને ૧૨ માટે માન્ય પર્સેન્ટાઈલ (૦ થી ૧૦૦) દાખલ કરવા ફરજિયાત છે.</p>
                      }
                    </div>
                  } @else if (schoolStandard() !== null) {
                    <!-- Only Percentage (compulsory) for Std 1-9 & 11 -->
                    <div>
                      <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                        ટકાવારી (%) <span class="text-red-600">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        max="100"
                        name="schoolPercentage"
                        [ngModel]="schoolPercentage()"
                        (ngModelChange)="schoolPercentage.set($event)"
                        placeholder="દા.ત. 89.50"
                        class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        [class.border-red-400]="submittedAttempted() && !isValidPercentage()"
                        [class.border-slate-300]="!(submittedAttempted() && !isValidPercentage())"
                      />
                      @if (submittedAttempted() && !isValidPercentage()) {
                        <p class="mt-1 text-xs text-red-600">માન્ય ટકાવારી (૧ થી ૧૦૦) દાખલ કરવી ફરજિયાત છે.</p>
                      }
                    </div>
                  } @else {
                    <div class="flex items-center rounded-xl border border-dashed border-amber-300 bg-white/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                      ધોરણ પસંદ કરશો એટલે ધોરણ ૧૦ અને ૧૨ માટે પર્સેન્ટાઈલ તથા અન્ય ધોરણ માટે ટકાવારીની વિગત દેખાશે.
                    </div>
                  }

                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      ગ્રેડ (વૈકલ્પિક)
                    </label>
                    <input
                      type="text"
                      maxlength="30"
                      name="schoolGrade"
                      [ngModel]="grade()"
                      (ngModelChange)="grade.set($event)"
                      placeholder="ગ્રેડ દાખલ કરો (ફરજિયાત નથી)"
                      class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    />
                  </div>

                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      પરિણામનું વર્ષ <span class="text-red-600">*</span>
                    </label>
                    <div class="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-100/60 px-3.5 py-2.5 text-sm font-bold text-slate-900">
                      <span>{{ compulsoryYearLabel }}</span>
                      <span class="rounded-md bg-amber-200/80 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        ફરજિયાત
                      </span>
                    </div>
                  </div>
                </div>
              } @else {
                <!-- College Student Fields -->
                <div class="mt-5 grid gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 sm:grid-cols-2">
                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      વિદ્યાર્થીની ડિગ્રી <span class="text-red-600">*</span>
                    </label>
                    <app-searchable-select
                      [options]="degrees"
                      [value]="collegeDegree()"
                      (valueChange)="collegeDegree.set($event)"
                      placeholder="ડિગ્રી પસંદ કરો અથવા શોધો..."
                      searchPlaceholder="ડિગ્રી શોધો (દા.ત. બી.ઈ., બી.કોમ., એમ.બી.બી.એસ...)"
                      [hasError]="submittedAttempted() && !collegeDegree()"
                    />
                    @if (submittedAttempted() && !collegeDegree()) {
                      <p class="mt-1 text-xs text-red-600">ડિગ્રી પસંદ કરવી ફરજિયાત છે.</p>
                    }
                  </div>

                  @if (collegeDegree() === 'OTHER') {
                    <div>
                      <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                        અન્ય ડિગ્રીનું નામ લખો <span class="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        name="collegeDegreeOther"
                        [ngModel]="collegeDegreeOther()"
                        (ngModelChange)="collegeDegreeOther.set($event)"
                        placeholder="તમારી ડિગ્રીનું પૂરું નામ લખો"
                        class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        [class.border-red-400]="submittedAttempted() && !collegeDegreeOther().trim()"
                        [class.border-slate-300]="!(submittedAttempted() && !collegeDegreeOther().trim())"
                      />
                      @if (submittedAttempted() && !collegeDegreeOther().trim()) {
                        <p class="mt-1 text-xs text-red-600">અન્ય ડિગ્રીનું નામ લખવું ફરજિયાત છે.</p>
                      }
                    </div>
                  }

                  <div [class.sm:col-span-2]="collegeDegree() === 'OTHER'">
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      વિદ્યાર્થીનો કોર્સ / શાખા <span class="text-red-600">*</span>
                    </label>
                    <app-searchable-select
                      [options]="courses"
                      [value]="collegeCourse()"
                      (valueChange)="collegeCourse.set($event)"
                      placeholder="કોર્સ પસંદ કરો અથવા શોધો..."
                      searchPlaceholder="કોર્સ શોધો (કોમર્સ, સાયન્સ, આર્ટ્સ, ડિપ્લોમા...)"
                      [hasError]="submittedAttempted() && !collegeCourse()"
                    />
                    @if (submittedAttempted() && !collegeCourse()) {
                      <p class="mt-1 text-xs text-red-600">કોર્સ પસંદ કરવો ફરજિયાત છે.</p>
                    }
                  </div>

                  @if (collegeCourse() === 'OTHER') {
                    <div class="sm:col-span-2">
                      <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                        અન્ય કોર્સનું નામ લખો <span class="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        name="collegeCourseOther"
                        [ngModel]="collegeCourseOther()"
                        (ngModelChange)="collegeCourseOther.set($event)"
                        placeholder="તમારા કોર્સ / વિષયનું નામ લખો"
                        class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        [class.border-red-400]="submittedAttempted() && !collegeCourseOther().trim()"
                        [class.border-slate-300]="!(submittedAttempted() && !collegeCourseOther().trim())"
                      />
                      @if (submittedAttempted() && !collegeCourseOther().trim()) {
                        <p class="mt-1 text-xs text-red-600">અન્ય કોર્સનું નામ લખવું ફરજિયાત છે.</p>
                      }
                    </div>
                  }

                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      સીજીપીએ (૧૦ માંથી) <span class="text-red-600">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.1"
                      max="10"
                      name="collegeCgpa"
                      [ngModel]="collegeCgpa()"
                      (ngModelChange)="collegeCgpa.set($event)"
                      placeholder="દા.ત. 8.75"
                      class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                      [class.border-red-400]="submittedAttempted() && !isValidCgpa()"
                      [class.border-slate-300]="!(submittedAttempted() && !isValidCgpa())"
                    />
                    @if (submittedAttempted() && !isValidCgpa()) {
                      <p class="mt-1 text-xs text-red-600">માન્ય સીજીપીએ (૦.૧ થી ૧૦) દાખલ કરો.</p>
                    }
                  </div>

                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      ગ્રેડ (વૈકલ્પિક)
                    </label>
                    <input
                      type="text"
                      maxlength="30"
                      name="collegeGrade"
                      [ngModel]="grade()"
                      (ngModelChange)="grade.set($event)"
                      placeholder="ગ્રેડ દાખલ કરો (ફરજિયાત નથી)"
                      class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    />
                  </div>

                  <div class="sm:col-span-2">
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      પરિણામનું વર્ષ <span class="text-red-600">*</span>
                    </label>
                    <div class="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-100/60 px-3.5 py-2.5 text-sm font-bold text-slate-900">
                      <span>{{ compulsoryYearLabel }}</span>
                      <span class="rounded-md bg-indigo-200/80 px-2 py-0.5 text-[11px] font-bold text-indigo-900">
                        ફરજિયાત
                      </span>
                    </div>
                  </div>
                </div>
              }
            </div>

            <!-- Section 3: Compulsory Original Marksheet Upload or Camera Capture -->
            <div>
              <h2 class="border-b border-amber-100 pb-2 text-lg font-bold text-slate-900">
                ૩. મૂળ માર્કશીટ અપલોડ કરો <span class="text-red-600">*</span>
              </h2>
              <p class="mt-1.5 text-xs text-slate-600">
                ફરજિયાત: તમારી મૂળ માર્કશીટનો ફોટો અથવા પીડીએફ ફાઈલ અપલોડ કરો, અથવા કેમેરાથી સીધો ફોટો પાડીને અપલોડ કરો.
              </p>

              <!-- Hidden File & Mobile Camera Inputs -->
              <input
                #filePickerInput
                type="file"
                accept="image/*,application/pdf,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif"
                (change)="onFileSelected($event)"
                class="hidden"
              />
              <input
                #cameraCaptureInput
                type="file"
                accept="image/*"
                capture="environment"
                (change)="onCameraCaptured($event)"
                class="hidden"
              />

              <!-- Two Action Options: File Upload & Camera Capture -->
              <div class="mt-3 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  (click)="triggerFilePicker()"
                  class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-7 text-center transition"
                  [class.border-red-400]="(submittedAttempted() && !selectedFile() && !pendingCameraFile()) || !!fileError()"
                  [class.bg-red-50/40]="!!fileError()"
                  [class.border-amber-300]="!fileError() && !(submittedAttempted() && !selectedFile())"
                  [class.bg-amber-50/30]="!fileError()"
                  [class.hover:bg-amber-50/70]="true"
                >
                  <svg class="h-10 w-10 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                  <p class="mt-3 text-sm font-bold text-slate-800">
                    ફાઈલ / ગૅલેરીમાંથી પસંદ કરો
                  </p>
                  <p class="mt-1 text-xs text-slate-500">ફોટો અથવા પીડીએફ દસ્તાવેજ અપલોડ કરો</p>
                </button>

                <button
                  type="button"
                  (click)="openCamera()"
                  class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 px-5 py-7 text-center transition hover:bg-indigo-50/80"
                >
                  <svg class="h-10 w-10 text-indigo-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                  </svg>
                  <p class="mt-3 text-sm font-bold text-indigo-900">
                    કેમેરાથી ફોટો પાડો
                  </p>
                  <p class="mt-1 text-xs text-slate-600">
                    મોબાઈલ કેમેરો ખોલીને સીધો માર્કશીટનો ફોટો પાડો
                  </p>
                </button>
              </div>

              <!-- Captured Photo Review Box (Retake / Use) -->
              @if (pendingCameraFile() && !cameraModalOpen()) {
                <div class="mt-4 rounded-2xl border-2 border-indigo-300 bg-indigo-50/50 p-4">
                  <p class="text-sm font-bold text-indigo-950">
                    કેમેરાથી પાડેલો માર્કશીટનો ફોટો તપાસો:
                  </p>
                  @if (pendingCameraPreviewUrl(); as camPreview) {
                    <img
                      [src]="camPreview"
                      alt="કેમેરાથી પાડેલો ફોટો"
                      class="mx-auto mt-3 max-h-80 rounded-xl border border-slate-200 bg-white object-contain shadow-sm"
                    />
                  }
                  <div class="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      (click)="retakeCameraPhoto()"
                      class="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-slate-50"
                    >
                      ફરીથી ફોટો પાડો
                    </button>
                    <button
                      type="button"
                      (click)="useCapturedPhoto()"
                      class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                      આ ફોટો વાપરો
                    </button>
                  </div>
                </div>
              }

              @if (fileError()) {
                <div class="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
                  {{ fileError() }}
                </div>
              } @else if (submittedAttempted() && !selectedFile()) {
                <p class="mt-1.5 text-xs text-red-600">મૂળ માર્કશીટનો ફોટો અથવા ફાઈલ અપલોડ કરવી ફરજિયાત છે.</p>
              }

              @if (selectedFile(); as file) {
                <div class="mt-4 overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p class="text-sm font-bold text-emerald-900">અપલોડ માટે પસંદ કરેલ ફાઈલ:</p>
                      <p class="text-xs text-slate-700">
                        {{ file.name }} • કદ: {{ formatSize(file.size) }}
                      </p>
                    </div>
                    <button
                      type="button"
                      (click)="clearFileSelection()"
                      class="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                    >
                      ફાઈલ દૂર કરો
                    </button>
                  </div>

                  @if (previewUrl()) {
                    @if (isSelectedPdf()) {
                      <div class="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-center">
                        <p class="text-sm font-bold text-slate-800">પીડીએફ માર્કશીટ પસંદ કરવામાં આવી છે</p>
                        <p class="mt-1 text-xs text-slate-500">{{ file.name }} ({{ formatSize(file.size) }})</p>
                      </div>
                    } @else {
                      <img
                        [src]="previewUrl()"
                        alt="માર્કશીટ પૂર્વદર્શન"
                        class="mx-auto mt-3 max-h-80 rounded-xl border border-slate-200 bg-white object-contain shadow-sm"
                      />
                    }
                  }
                </div>
              }
            </div>

            <!-- Submit Button -->
            <div class="border-t border-slate-100 pt-4">
              <button
                type="submit"
                [disabled]="submitting()"
                class="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-600 px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-amber-600/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                @if (submitting()) {
                  <svg class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                  </svg>
                  <span>માહિતી સબમિટ થઈ રહી છે... કૃપા કરીને રાહ જુઓ</span>
                } @else {
                  <span>ફોર્મ સબમિટ કરો</span>
                }
              </button>
            </div>
          </form>
        </div>
      }

      <!-- Desktop Live Camera Modal -->
      @if (cameraModalOpen()) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          (click)="closeCameraModal()"
        >
          <div
            class="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
              <h3 class="text-base font-bold text-amber-300">કેમેરાથી માર્કશીટનો ફોટો પાડો</h3>
              <button
                type="button"
                (click)="closeCameraModal()"
                class="rounded-lg bg-white/10 px-3 py-1 text-xs font-bold text-white hover:bg-white/20"
              >
                બંધ કરો ✕
              </button>
            </div>

            <div class="bg-slate-950 p-4 text-center">
              @if (cameraStreamError()) {
                <div class="rounded-2xl bg-red-950/80 p-6 text-sm text-red-100">
                  <p class="font-semibold">{{ cameraStreamError() }}</p>
                  <button
                    type="button"
                    (click)="fallbackToNativeCameraInput()"
                    class="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    ડિવાઇસ કેમેરા / ફાઈલથી પસંદ કરો
                  </button>
                </div>
              } @else if (pendingCameraPreviewUrl(); as capturedUrl) {
                <img
                  [src]="capturedUrl"
                  alt="કેમેરાથી પાડેલો ફોટો"
                  class="mx-auto max-h-[60vh] rounded-2xl object-contain"
                />
              } @else {
                <video
                  #cameraVideo
                  autoplay
                  playsinline
                  muted
                  class="mx-auto max-h-[60vh] w-full rounded-2xl bg-black object-contain"
                ></video>
              }
            </div>

            <div class="flex flex-wrap items-center justify-center gap-3 border-t border-slate-100 bg-white px-5 py-4">
              @if (!cameraStreamError()) {
                @if (pendingCameraPreviewUrl()) {
                  <button
                    type="button"
                    (click)="retakeCameraPhoto()"
                    class="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                  >
                    ફરીથી ફોટો પાડો
                  </button>
                  <button
                    type="button"
                    (click)="useCapturedPhoto()"
                    class="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    આ ફોટો વાપરો
                  </button>
                } @else {
                  <button
                    type="button"
                    (click)="captureDesktopFrame()"
                    class="w-full rounded-xl bg-amber-600 px-6 py-3 text-sm font-extrabold text-white shadow hover:bg-amber-700"
                  >
                    ફોટો પાડો
                  </button>
                }
              }
            </div>
          </div>
        </div>
      }
    </section>
  `
})
export class StudentFormPage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);

  @ViewChild('filePickerInput') filePickerInput?: ElementRef<HTMLInputElement>;
  @ViewChild('cameraCaptureInput') cameraCaptureInput?: ElementRef<HTMLInputElement>;
  @ViewChild('cameraVideo') cameraVideo?: ElementRef<HTMLVideoElement>;

  readonly standards = SCHOOL_STANDARDS;
  readonly degrees = DEGREE_OPTIONS;
  readonly courses = COURSE_OPTIONS;
  readonly compulsoryYearValue = COMPULSORY_RESULT_YEAR_VALUE;
  readonly compulsoryYearLabel = COMPULSORY_RESULT_YEAR_GUJARATI;

  // Registration status check
  readonly checkingStatus = signal(true);
  readonly registrationsOpen = signal(true);

  // Basic fields
  readonly studentSurname = signal('');
  readonly studentName = signal('');
  readonly fatherName = signal('');
  readonly fatherMobile = signal('');
  readonly address = signal('');

  // Category (School selected by default)
  readonly studentType = signal<StudentType>('SCHOOL');

  // School fields
  readonly schoolStandard = signal<number | null>(null);
  readonly schoolPercentage = signal<string>('');
  readonly schoolPercentile = signal<string>('');

  // College fields
  readonly collegeDegree = signal<string>('');
  readonly collegeDegreeOther = signal<string>('');
  readonly collegeCourse = signal<string>('');
  readonly collegeCourseOther = signal<string>('');
  readonly collegeCgpa = signal<string>('');

  // Optional grade for both school and college
  readonly grade = signal<string>('');

  // Marksheet upload & camera capture state
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly fileError = signal<string | null>(null);

  readonly cameraModalOpen = signal(false);
  readonly cameraStreamError = signal<string | null>(null);
  readonly pendingCameraFile = signal<File | null>(null);
  readonly pendingCameraPreviewUrl = signal<string | null>(null);

  private activeMediaStream: MediaStream | null = null;

  // Submission state
  readonly submittedAttempted = signal(false);
  readonly submitting = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly submittedReceipt = signal<SubmissionResponse | null>(null);

  readonly isBoardStandard = computed(() => {
    const std = this.schoolStandard();
    return std === 10 || std === 12;
  });

  readonly isSelectedPdf = computed(() => {
    const f = this.selectedFile();
    if (!f) {
      return false;
    }
    return f.type.toLowerCase() === 'application/pdf' || /\.pdf$/i.test(f.name);
  });

  readonly normalizedMobile = computed(() => {
    let digits = this.toAsciiDigits(this.fatherMobile()).replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return digits;
  });

  ngOnInit(): void {
    this.api.getRegistrationStatus().subscribe({
      next: (status) => {
        this.registrationsOpen.set(status.open);
        this.checkingStatus.set(false);
      },
      error: () => {
        this.checkingStatus.set(false);
      }
    });
  }

  ngOnDestroy(): void {
    this.stopMediaStream();
    this.clearPendingCamera();
    this.clearFileSelection();
  }

  isValidMobile(): boolean {
    return /^[6-9]\d{9}$/.test(this.normalizedMobile());
  }

  isValidPercentage(): boolean {
    const raw = this.toAsciiDigits(String(this.schoolPercentage() ?? '')).trim();
    const val = Number(raw);
    return raw !== '' && Number.isFinite(val) && val > 0 && val <= 100;
  }

  isValidPercentile(): boolean {
    const raw = this.toAsciiDigits(String(this.schoolPercentile() ?? '')).trim();
    const val = Number(raw);
    return raw !== '' && Number.isFinite(val) && val >= 0 && val <= 100;
  }

  isValidCgpa(): boolean {
    const raw = this.toAsciiDigits(String(this.collegeCgpa() ?? '')).trim();
    const val = Number(raw);
    return raw !== '' && Number.isFinite(val) && val > 0 && val <= 10;
  }

  selectStudentType(type: StudentType): void {
    this.studentType.set(type);
    this.serverError.set(null);
  }

  onSchoolStandardChange(raw: unknown): void {
    const std = raw ? Number(raw) : null;
    this.schoolStandard.set(std);
    if (std === 10 || std === 12) {
      this.schoolPercentage.set('');
    } else {
      this.schoolPercentile.set('');
    }
  }

  triggerFilePicker(): void {
    const input = this.filePickerInput?.nativeElement;
    if (!input) {
      return;
    }
    input.value = '';
    input.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.fileError.set(null);

    if (!file) {
      return;
    }

    if (!this.isAcceptedMarksheetFile(file)) {
      this.clearFileSelection();
      this.fileError.set('માત્ર ઈમેજ અથવા પીડીએફ ફાઈલ જ માન્ય છે.');
      return;
    }

    this.clearPendingCamera();
    this.applySelectedFile(file);
  }

  openCamera(): void {
    this.fileError.set(null);
    if (this.isMobileDevice() || !navigator.mediaDevices?.getUserMedia) {
      this.triggerNativeCameraInput();
      return;
    }

    this.clearPendingCamera();
    this.cameraStreamError.set(null);
    this.cameraModalOpen.set(true);
    void this.startDesktopCamera();
  }

  onCameraCaptured(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    this.fileError.set(null);

    if (!file) {
      return;
    }

    if (!this.isAcceptedMarksheetFile(file)) {
      this.fileError.set('કૃપા કરીને કેમેરાથી માન્ય ફોટો પાડો.');
      return;
    }

    this.setPendingCameraFile(file);
  }

  retakeCameraPhoto(): void {
    this.clearPendingCamera();
    if (this.cameraModalOpen()) {
      void this.startDesktopCamera();
    } else {
      this.triggerNativeCameraInput();
    }
  }

  useCapturedPhoto(): void {
    const captured = this.pendingCameraFile();
    if (!captured) {
      return;
    }
    this.applySelectedFile(captured);
    this.clearPendingCamera();
    this.stopMediaStream();
    this.cameraModalOpen.set(false);
  }

  closeCameraModal(): void {
    this.stopMediaStream();
    this.clearPendingCamera();
    this.cameraStreamError.set(null);
    this.cameraModalOpen.set(false);
  }

  fallbackToNativeCameraInput(): void {
    this.closeCameraModal();
    this.triggerNativeCameraInput();
  }

  captureDesktopFrame(): void {
    const video = this.cameraVideo?.nativeElement;
    if (!video || !video.videoWidth || !video.videoHeight) {
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }
        const file = new File([blob], `marksheet-camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
        this.stopMediaStream();
        this.setPendingCameraFile(file);
      },
      'image/jpeg',
      0.92
    );
  }

  clearFileSelection(): void {
    const existingUrl = this.previewUrl();
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
    }
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }

  private triggerNativeCameraInput(): void {
    const input = this.cameraCaptureInput?.nativeElement;
    if (!input) {
      return;
    }
    input.value = '';
    input.click();
  }

  private async startDesktopCamera(): Promise<void> {
    this.stopMediaStream();
    this.cameraStreamError.set(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      if (!this.cameraModalOpen()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.activeMediaStream = stream;
      setTimeout(() => {
        const video = this.cameraVideo?.nativeElement;
        if (video) {
          video.srcObject = stream;
          void video.play().catch(() => {});
        }
      });
    } catch {
      this.cameraStreamError.set('કેમેરો ખોલી શકાયો નથી. કૃપા કરીને કેમેરાની પરવાનગી આપો અથવા નીચેથી ફાઈલ પસંદ કરો.');
    }
  }

  private stopMediaStream(): void {
    if (this.activeMediaStream) {
      this.activeMediaStream.getTracks().forEach((t) => t.stop());
      this.activeMediaStream = null;
    }
  }

  private setPendingCameraFile(file: File): void {
    const oldUrl = this.pendingCameraPreviewUrl();
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
    }
    this.pendingCameraFile.set(file);
    this.pendingCameraPreviewUrl.set(URL.createObjectURL(file));
  }

  private clearPendingCamera(): void {
    const oldUrl = this.pendingCameraPreviewUrl();
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
    }
    this.pendingCameraFile.set(null);
    this.pendingCameraPreviewUrl.set(null);
  }

  private applySelectedFile(file: File): void {
    const existingUrl = this.previewUrl();
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
    }
    this.selectedFile.set(file);
    this.previewUrl.set(URL.createObjectURL(file));
  }

  private isAcceptedMarksheetFile(file: File): boolean {
    const mime = file.type.toLowerCase();
    if (mime && (mime.startsWith('image/') || ALLOWED_MIME_TYPES.has(mime))) {
      return true;
    }
    return ALLOWED_EXTENSION_PATTERN.test(file.name);
  }

  private isMobileDevice(): boolean {
    if (typeof navigator === 'undefined') {
      return false;
    }
    const ua = navigator.userAgent || '';
    const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    const coarsePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    return mobileUa || coarsePointer;
  }

  private toAsciiDigits(raw: string): string {
    const gujZero = '૦'.charCodeAt(0);
    return raw.replace(/[૦-૯]/g, (ch) => String(ch.charCodeAt(0) - gujZero));
  }

  submit(): void {
    this.submittedAttempted.set(true);
    this.serverError.set(null);

    if (
      !this.studentSurname().trim() ||
      !this.studentName().trim() ||
      !this.fatherName().trim() ||
      !this.isValidMobile() ||
      !this.address().trim()
    ) {
      this.serverError.set('કૃપા કરીને ઉપરની તમામ મૂળભૂત વિગતો યોગ્ય રીતે ભરો.');
      return;
    }

    if (this.studentType() === 'SCHOOL') {
      if (!this.schoolStandard()) {
        this.serverError.set('કૃપા કરીને શાળાનું ધોરણ પસંદ કરો.');
        return;
      }
      if (this.isBoardStandard()) {
        if (!this.isValidPercentile()) {
          this.serverError.set('કૃપા કરીને ધોરણ ૧૦ અને ૧૨ માટે માન્ય પર્સેન્ટાઈલ દાખલ કરો.');
          return;
        }
      } else if (!this.isValidPercentage()) {
        this.serverError.set('કૃપા કરીને માન્ય ટકાવારી દાખલ કરો.');
        return;
      }
    } else {
      if (
        !this.collegeDegree() ||
        (this.collegeDegree() === 'OTHER' && !this.collegeDegreeOther().trim()) ||
        !this.collegeCourse() ||
        (this.collegeCourse() === 'OTHER' && !this.collegeCourseOther().trim()) ||
        !this.isValidCgpa()
      ) {
        this.serverError.set('કૃપા કરીને કોલેજ ડિગ્રી, કોર્સ અને સીજીપીએ ની સાચી વિગતો ભરો.');
        return;
      }
    }

    const file = this.selectedFile();
    if (!file) {
      if (this.pendingCameraFile()) {
        this.serverError.set('કેમેરાથી પાડેલ ફોટો ફોર્મમાં ઉમેરવા માટે "આ ફોટો વાપરો" બટન પર ક્લિક કરો.');
      } else {
        this.serverError.set('મૂળ માર્કશીટનો ફોટો અથવા ફાઈલ અપલોડ કરવી ફરજિયાત છે.');
      }
      return;
    }

    const formData = new FormData();
    formData.append('studentSurname', this.studentSurname().trim());
    formData.append('studentName', this.studentName().trim());
    formData.append('fatherName', this.fatherName().trim());
    formData.append('fatherMobile', this.normalizedMobile());
    formData.append('address', this.address().trim());
    formData.append('studentType', this.studentType());
    formData.append('resultYear', this.compulsoryYearValue);

    const cleanGrade = this.grade().trim();
    if (cleanGrade) {
      formData.append('grade', cleanGrade);
    }

    if (this.studentType() === 'SCHOOL') {
      formData.append('schoolStandard', String(this.schoolStandard()));
      if (this.isBoardStandard()) {
        formData.append('schoolPercentile', this.toAsciiDigits(String(this.schoolPercentile())).trim());
      } else {
        formData.append('schoolPercentage', this.toAsciiDigits(String(this.schoolPercentage())).trim());
      }
    } else {
      formData.append('collegeDegree', this.collegeDegree());
      if (this.collegeDegree() === 'OTHER') {
        formData.append('collegeDegreeOther', this.collegeDegreeOther().trim());
      }
      formData.append('collegeCourse', this.collegeCourse());
      if (this.collegeCourse() === 'OTHER') {
        formData.append('collegeCourseOther', this.collegeCourseOther().trim());
      }
      formData.append('collegeCgpa', this.toAsciiDigits(String(this.collegeCgpa())).trim());
    }

    formData.append('marksheet', file, file.name);

    this.submitting.set(true);
    this.api.submitStudentForm(formData).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.submittedReceipt.set(res);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (err) => {
        this.submitting.set(false);
        if (err?.status === 403 && err?.error?.code === 'REGISTRATIONS_CLOSED') {
          this.registrationsOpen.set(false);
          return;
        }
        const msg = err?.error?.error || 'ફોર્મ સબમિટ કરવામાં સમસ્યા આવી છે. કૃપા કરીને થોડી વાર પછી ફરી પ્રયાસ કરો.';
        this.serverError.set(msg);
      }
    });
  }

  resetForAnother(): void {
    this.studentSurname.set('');
    this.studentName.set('');
    this.fatherName.set('');
    this.fatherMobile.set('');
    this.address.set('');
    this.studentType.set('SCHOOL');
    this.schoolStandard.set(null);
    this.schoolPercentage.set('');
    this.schoolPercentile.set('');
    this.collegeDegree.set('');
    this.collegeDegreeOther.set('');
    this.collegeCourse.set('');
    this.collegeCourseOther.set('');
    this.collegeCgpa.set('');
    this.grade.set('');
    this.stopMediaStream();
    this.clearPendingCamera();
    this.clearFileSelection();
    this.fileError.set(null);
    this.serverError.set(null);
    this.submittedAttempted.set(false);
    this.submittedReceipt.set(null);
  }

  formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
      return `${toGujaratiDigits((bytes / 1024).toFixed(1))} કેબી`;
    }
    return `${toGujaratiDigits((bytes / (1024 * 1024)).toFixed(2))} એમબી`;
  }
}

import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { SubmissionResponse, StudentType } from '../../models/submission.model';
import {
  COURSE_OPTIONS,
  DEGREE_OPTIONS,
  RESULT_YEARS,
  SCHOOL_STANDARDS
} from '../../data/education-catalog';
import { SearchableSelectComponent } from '../../components/searchable-select/searchable-select.component';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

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
          સથવારા સમાજ ઇનામ-વિતરણ ૨૦૨૬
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
            સથવારા સમાજ ઇનામ-વિતરણ ૨૦૨૬ માટે ઓનલાઈન વિદ્યાર્થી નોંધણી હાલમાં એડમિન દ્વારા બંધ કરવામાં આવી છે. હવે નવા ફોર્મ ભરી કે સબમિટ કરી શકાશે નહીં.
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
            {{ receipt.studentName }} {{ receipt.studentSurname }} ની માર્કશીટ અને માહિતી સફળતાપૂર્વક નોંધાઈ ગઈ છે.
          </p>

          <div class="mx-auto mt-6 max-w-md rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
            <p class="text-xs font-semibold text-amber-900">તમારો રજીસ્ટ્રેશન નંબર</p>
            <p class="mt-1 font-mono text-2xl font-extrabold tracking-wider text-slate-900">
              {{ receipt.submissionCode }}
            </p>
            <p class="mt-2 text-xs text-slate-600">
              વિભાગ: {{ receipt.studentType === 'SCHOOL' ? 'શાળા વિભાગ' : 'કોલેજ વિભાગ' }} • પરિણામ વર્ષ: {{ receipt.resultYear }}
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
              કૃપા કરીને નીચેની તમામ ફરજિયાત (<span class="font-bold text-amber-300">*</span>) વિગતો ચોકસાઈપૂર્વક ભરો અને મૂળ માર્કશીટનો ફોટો અપલોડ કરો.
            </p>
          </div>

          <form (ngSubmit)="submit()" novalidate class="space-y-8 p-6 sm:p-8">
            @if (serverError()) {
              <div class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {{ serverError() }}
              </div>
            }

            <!-- Section 1: Basic Student Details -->
            <div>
              <h2 class="border-b border-amber-100 pb-2 text-lg font-bold text-slate-900">
                ૧. વિદ્યાર્થીની મૂળભૂત માહિતી
              </h2>

              <div class="mt-4 grid gap-4 sm:grid-cols-2">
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
                    વિદ્યાર્થીની અટક <span class="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    name="studentSurname"
                    [ngModel]="studentSurname()"
                    (ngModelChange)="studentSurname.set($event)"
                    placeholder="દા.ત. પરમાર / સથવારા"
                    class="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    [class.border-red-400]="submittedAttempted() && !studentSurname().trim()"
                    [class.border-slate-300]="!(submittedAttempted() && !studentSurname().trim())"
                  />
                  @if (submittedAttempted() && !studentSurname().trim()) {
                    <p class="mt-1 text-xs text-red-600">અટક લખવી ફરજિયાત છે.</p>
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
                    સંપૂર્ણ સરનામું <span class="text-red-600">*</span>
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
                    <p class="mt-1 text-xs text-red-600">સરનામું લખવું ફરજિયાત છે.</p>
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
                      (ngModelChange)="schoolStandard.set($event ? +$event : null)"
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
                      <p class="mt-1 text-xs text-red-600">માન્ય ટકાવારી (1 થી 100) દાખલ કરો.</p>
                    }
                  </div>

                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      પર્સેન્ટાઈલ (વૈકલ્પિક / Optional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      name="schoolPercentile"
                      [ngModel]="schoolPercentile()"
                      (ngModelChange)="schoolPercentile.set($event)"
                      placeholder="દા.ત. 96.40 (ફરજિયાત નથી)"
                      class="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                      [class.border-red-400]="submittedAttempted() && !isValidPercentile()"
                      [class.border-slate-300]="!(submittedAttempted() && !isValidPercentile())"
                    />
                    @if (submittedAttempted() && !isValidPercentile()) {
                      <p class="mt-1 text-xs text-red-600">પર્સેન્ટાઈલ 0 થી 100 ની વચ્ચે હોવા જોઈએ.</p>
                    }
                  </div>

                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      પરિણામનું વર્ષ <span class="text-red-600">*</span>
                    </label>
                    <select
                      name="resultYearSchool"
                      [ngModel]="resultYear()"
                      (ngModelChange)="resultYear.set(+$event)"
                      class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    >
                      @for (yr of years; track yr) {
                        <option [value]="yr">{{ yr }}</option>
                      }
                    </select>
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
                      searchPlaceholder="ડિગ્રી શોધો (દા.ત. B.E., B.Com, MBBS...)"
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
                      searchPlaceholder="કોર્સ શોધો (Commerce, Science, Arts, Diploma...)"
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
                      પરિણામનું વર્ષ <span class="text-red-600">*</span>
                    </label>
                    <select
                      name="resultYearCollege"
                      [ngModel]="resultYear()"
                      (ngModelChange)="resultYear.set(+$event)"
                      class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    >
                      @for (yr of years; track yr) {
                        <option [value]="yr">{{ yr }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                      સીજીપીએ (CGPA / ૧૦ માંથી) <span class="text-red-600">*</span>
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
                      <p class="mt-1 text-xs text-red-600">માન્ય CGPA (0.1 થી 10) દાખલ કરો.</p>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Section 3: Compulsory Original Marksheet Image Upload (Max 2 MB) -->
            <div>
              <h2 class="border-b border-amber-100 pb-2 text-lg font-bold text-slate-900">
                ૩. મૂળ માર્કશીટનો ફોટો અપલોડ કરો <span class="text-red-600">*</span>
              </h2>
              <p class="mt-1.5 text-xs text-slate-600">
                ફરજિયાત: ફક્ત ઈમેજ ફોર્મેટ (<strong>JPG, JPEG, PNG અથવા WEBP</strong>) અને મહત્તમ કદ <strong>2 MB</strong>.
              </p>

              <label
                class="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition"
                [class.border-red-400]="(submittedAttempted() && !selectedFile()) || !!fileError()"
                [class.bg-red-50/40]="!!fileError()"
                [class.border-amber-300]="!fileError() && !(submittedAttempted() && !selectedFile())"
                [class.bg-amber-50/30]="!fileError()"
                [class.hover:bg-amber-50/70]="true"
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  (change)="onFileSelected($event)"
                  class="hidden"
                />

                <svg class="h-10 w-10 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>

                @if (selectedFile(); as file) {
                  <p class="mt-3 text-sm font-bold text-emerald-800">{{ file.name }}</p>
                  <p class="mt-1 text-xs text-slate-600">
                    કદ: {{ formatSize(file.size) }} • બદલવા માટે અહીં ક્લિક કરો
                  </p>
                } @else {
                  <p class="mt-3 text-sm font-semibold text-slate-800">
                    માર્કશીટનો ફોટો પસંદ કરવા અહીં ક્લિક કરો
                  </p>
                  <p class="mt-1 text-xs text-slate-500">JPG, PNG અથવા WEBP (મહત્તમ 2 MB)</p>
                }
              </label>

              @if (fileError()) {
                <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  <span class="font-semibold">{{ fileError() }}</span>
                  @if (oversizedImageFile()) {
                    <button
                      type="button"
                      (click)="compressOversizedImage()"
                      [disabled]="compressing()"
                      class="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white transition hover:bg-amber-700 disabled:opacity-60"
                    >
                      {{ compressing() ? 'રીસાઈઝ થઈ રહ્યું છે...' : 'ફોટો 2 MB ની અંદર ગોઠવો' }}
                    </button>
                  }
                </div>
              } @else if (submittedAttempted() && !selectedFile()) {
                <p class="mt-1.5 text-xs text-red-600">મૂળ માર્કશીટનો ફોટો અપલોડ કરવો ફરજિયાત છે.</p>
              }

              @if (previewUrl()) {
                <div class="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <p class="mb-2 text-xs font-semibold text-slate-600">માર્કશીટ પૂર્વદર્શન:</p>
                  <img
                    [src]="previewUrl()"
                    alt="માર્કશીટ પૂર્વદર્શન"
                    class="mx-auto max-h-80 rounded-xl object-contain shadow-sm"
                  />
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
    </section>
  `
})
export class StudentFormPage implements OnInit {
  private readonly api = inject(ApiService);

  readonly standards = SCHOOL_STANDARDS;
  readonly degrees = DEGREE_OPTIONS;
  readonly courses = COURSE_OPTIONS;
  readonly years = RESULT_YEARS;

  // Registration status check
  readonly checkingStatus = signal(true);
  readonly registrationsOpen = signal(true);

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

  // Basic fields
  readonly studentName = signal('');
  readonly studentSurname = signal('');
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

  readonly resultYear = signal<number>(2026);

  // Marksheet upload
  readonly selectedFile = signal<File | null>(null);
  readonly oversizedImageFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly fileError = signal<string | null>(null);
  readonly compressing = signal(false);

  // Submission state
  readonly submittedAttempted = signal(false);
  readonly submitting = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly submittedReceipt = signal<SubmissionResponse | null>(null);

  readonly normalizedMobile = computed(() => {
    let digits = this.fatherMobile().replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return digits;
  });

  isValidMobile(): boolean {
    return /^[6-9]\d{9}$/.test(this.normalizedMobile());
  }

  isValidPercentage(): boolean {
    const val = Number(this.schoolPercentage());
    return this.schoolPercentage().toString().trim() !== '' && Number.isFinite(val) && val > 0 && val <= 100;
  }

  isValidPercentile(): boolean {
    const raw = this.schoolPercentile();
    if (raw === null || raw === undefined || String(raw).trim() === '') {
      return true; // Optional
    }
    const val = Number(raw);
    return Number.isFinite(val) && val >= 0 && val <= 100;
  }

  isValidCgpa(): boolean {
    const val = Number(this.collegeCgpa());
    return this.collegeCgpa().toString().trim() !== '' && Number.isFinite(val) && val > 0 && val <= 10;
  }

  selectStudentType(type: StudentType): void {
    this.studentType.set(type);
    this.serverError.set(null);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.oversizedImageFile.set(null);
    this.fileError.set(null);

    if (!file) {
      return;
    }

    const isImageMime = ALLOWED_MIME_TYPES.has(file.type.toLowerCase());
    const isImageExt = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!isImageMime && !isImageExt) {
      this.clearFileSelection();
      this.fileError.set('માત્ર ઈમેજ ફોર્મેટ (JPG, JPEG, PNG અથવા WEBP) માન્ય છે.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      this.clearFileSelection();
      this.oversizedImageFile.set(file);
      this.fileError.set(`ફાઈલનું કદ (${this.formatSize(file.size)}) 2 MB થી વધુ છે. મહત્તમ 2 MB માન્ય છે.`);
      return;
    }

    this.applySelectedFile(file);
  }

  async compressOversizedImage(): Promise<void> {
    const rawFile = this.oversizedImageFile();
    if (!rawFile) {
      return;
    }
    this.compressing.set(true);
    try {
      const compressed = await this.resizeImageUnderLimit(rawFile, MAX_FILE_BYTES);
      this.oversizedImageFile.set(null);
      this.fileError.set(null);
      this.applySelectedFile(compressed);
    } catch {
      this.fileError.set('ફોટો આપમેળે 2 MB ની અંદર ગોઠવી શકાયો નથી. કૃપા કરીને નાના કદનો ફોટો પસંદ કરો.');
    } finally {
      this.compressing.set(false);
    }
  }

  private applySelectedFile(file: File): void {
    const existingUrl = this.previewUrl();
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
    }
    this.selectedFile.set(file);
    this.previewUrl.set(URL.createObjectURL(file));
  }

  private clearFileSelection(): void {
    const existingUrl = this.previewUrl();
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
    }
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }

  private resizeImageUnderLimit(file: File, limitBytes: number): Promise<File> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = async () => {
        URL.revokeObjectURL(url);
        let scale = Math.min(1, 1800 / Math.max(img.width, img.height));
        for (let attempt = 0; attempt < 6; attempt++) {
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(400, Math.round(img.width * scale));
          canvas.height = Math.max(400, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas unavailable'));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const quality = Math.max(0.55, 0.88 - attempt * 0.08);
          const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality));
          if (blob && blob.size <= limitBytes) {
            const safeBase = file.name.replace(/\.[^.]+$/, '');
            resolve(new File([blob], `${safeBase}.jpg`, { type: 'image/jpeg' }));
            return;
          }
          scale *= 0.8;
        }
        reject(new Error('Could not fit under 2MB'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Image load failed'));
      };
      img.src = url;
    });
  }

  submit(): void {
    this.submittedAttempted.set(true);
    this.serverError.set(null);

    if (
      !this.studentName().trim() ||
      !this.studentSurname().trim() ||
      !this.fatherName().trim() ||
      !this.isValidMobile() ||
      !this.address().trim()
    ) {
      this.serverError.set('કૃપા કરીને ઉપરની તમામ મૂળભૂત વિગતો યોગ્ય રીતે ભરો.');
      return;
    }

    if (this.studentType() === 'SCHOOL') {
      if (!this.schoolStandard() || !this.isValidPercentage() || !this.isValidPercentile()) {
        this.serverError.set('કૃપા કરીને શાળાના ધોરણ અને ટકાવારીની સાચી વિગતો ભરો.');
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
        this.serverError.set('કૃપા કરીને કોલેજ ડિગ્રી, કોર્સ અને CGPA ની સાચી વિગતો ભરો.');
        return;
      }
    }

    const file = this.selectedFile();
    if (!file) {
      this.serverError.set('મૂળ માર્કશીટનો ફોટો અપલોડ કરવો ફરજિયાત છે.');
      return;
    }

    const formData = new FormData();
    formData.append('studentName', this.studentName().trim());
    formData.append('studentSurname', this.studentSurname().trim());
    formData.append('fatherName', this.fatherName().trim());
    formData.append('fatherMobile', this.normalizedMobile());
    formData.append('address', this.address().trim());
    formData.append('studentType', this.studentType());
    formData.append('resultYear', String(this.resultYear()));

    if (this.studentType() === 'SCHOOL') {
      formData.append('schoolStandard', String(this.schoolStandard()));
      formData.append('schoolPercentage', String(this.schoolPercentage()).trim());
      const pctile = String(this.schoolPercentile() ?? '').trim();
      if (pctile !== '') {
        formData.append('schoolPercentile', pctile);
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
      formData.append('collegeCgpa', String(this.collegeCgpa()).trim());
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
    this.studentName.set('');
    this.studentSurname.set('');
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
    this.resultYear.set(2026);
    this.clearFileSelection();
    this.oversizedImageFile.set(null);
    this.fileError.set(null);
    this.serverError.set(null);
    this.submittedAttempted.set(false);
    this.submittedReceipt.set(null);
  }

  formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}

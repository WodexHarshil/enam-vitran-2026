import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ApiService, AdminFilterQuery } from '../../services/api.service';
import {
  AdminStatsResponse,
  PagedSubmissionsResponse,
  SubmissionSummary
} from '../../models/submission.model';
import {
  COURSE_OPTIONS,
  DEGREE_OPTIONS,
  RESULT_YEARS,
  SCHOOL_STANDARDS
} from '../../data/education-catalog';

const TOKEN_STORAGE_KEY = 'ev26_admin_token';
const EXPIRES_STORAGE_KEY = 'ev26_admin_expires';

type PendingDeleteAction =
  | { kind: 'SINGLE'; item: SubmissionSummary }
  | { kind: 'BULK'; ids: number[] }
  | { kind: 'ALL'; totalCount: number };

@Component({
  selector: 'app-admin-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      @if (verifyingSession()) {
        <div class="mx-auto max-w-md rounded-3xl border border-amber-200 bg-white p-10 text-center shadow-lg">
          <div class="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-amber-200 border-t-amber-600"></div>
          <p class="mt-4 text-sm font-semibold text-slate-600">એડમિન સત્ર ચકાસાઈ રહ્યું છે...</p>
        </div>
      } @else if (!isAuthenticated()) {
        <!-- Admin Login Card -->
        <div class="mx-auto max-w-md overflow-hidden rounded-3xl border border-amber-200/80 bg-white shadow-xl shadow-amber-950/5">
          <div class="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-7 text-center text-white">
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
              <svg class="h-7 w-7" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clip-rule="evenodd" />
              </svg>
            </div>
            <h1 class="mt-4 font-serif-gu text-2xl font-extrabold text-amber-300">
              એડમિન પોર્ટલ લોગિન
            </h1>
            <p class="mt-1 text-xs text-slate-300">
              શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬ વ્યવસ્થાપન પેનલ
            </p>
          </div>

          <form (ngSubmit)="login()" class="space-y-5 p-6 sm:p-8">
            @if (loginError()) {
              <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {{ loginError() }}
              </div>
            }

            <div>
              <label class="mb-1.5 block text-sm font-semibold text-slate-700">
                એડમિન પાસવર્ડ <span class="text-red-600">*</span>
              </label>
              <div class="relative">
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  name="adminPassword"
                  autocomplete="current-password"
                  [ngModel]="passwordInput()"
                  (ngModelChange)="passwordInput.set($event)"
                  placeholder="એડમિન પાસવર્ડ દાખલ કરો"
                  class="w-full rounded-xl border border-slate-300 py-3 pl-4 pr-16 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
                <button
                  type="button"
                  (click)="showPassword.update((v) => !v)"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-amber-700 hover:text-amber-900"
                >
                  {{ showPassword() ? 'છુપાવો' : 'જુઓ' }}
                </button>
              </div>
            </div>

            <button
              type="submit"
              [disabled]="loggingIn()"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-amber-300 shadow transition hover:bg-slate-800 disabled:opacity-60"
            >
              @if (loggingIn()) {
                <span class="h-4 w-4 animate-spin rounded-full border-2 border-amber-300 border-t-transparent"></span>
                <span>ચકાસણી થઈ રહી છે...</span>
              } @else {
                <span>લોગિન કરો</span>
              }
            </button>

            <div class="text-center">
              <a routerLink="/" class="text-xs font-semibold text-slate-500 hover:text-amber-700">
                ← મુખ્ય પૃષ્ઠ પર પાછા જાઓ
              </a>
            </div>
          </form>
        </div>
      } @else {
        <!-- Admin Dashboard -->
        <div class="space-y-6">
          <!-- Top Header + One-Click Exports -->
          <div class="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-xl lg:flex-row lg:items-center">
            <div>
              <span class="inline-block rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                એડમિન ડેશબોર્ડ • લાઇવ ડેટા
              </span>
              <h1 class="mt-2 font-serif-gu text-2xl font-extrabold text-white sm:text-3xl">
                વિદ્યાર્થી અરજીઓ અને માર્કશીટ વ્યવસ્થાપન
              </h1>
              <p class="mt-1 text-xs text-slate-300 sm:text-sm">
                ૧૦,૦૦૦+ અરજીઓ માટે ઝડપી ફિલ્ટર, મેરિટ ક્રમ, રેકોર્ડ ડિલીટ અને એક-ક્લિક એક્સેલ / ઝિપ ડાઉનલોડ સુવિધા
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                (click)="downloadAllExcel()"
                [disabled]="exportingExcel()"
                class="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow transition hover:bg-emerald-400 disabled:opacity-60 sm:text-sm"
              >
                <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10.75 2.75a.75.75 0 00-1.5 0v8.614L6.295 8.235a.75.75 0 10-1.09 1.03l4.25 4.5a.75.75 0 001.09 0l4.25-4.5a.75.75 0 00-1.09-1.03l-2.955 3.129V2.75z" />
                  <path d="M3.5 12.75a.75.75 0 00-1.5 0v2.5A2.75 2.75 0 004.75 18h10.5A2.75 2.75 0 0018 15.25v-2.5a.75.75 0 00-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5z" />
                </svg>
                {{ exportingExcel() ? 'તૈયાર થઈ રહ્યું છે...' : 'સંપૂર્ણ એક્સેલ શીટ ડાઉનલોડ કરો' }}
              </button>

              <button
                type="button"
                (click)="downloadAllZip()"
                [disabled]="exportingZip()"
                class="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow transition hover:bg-amber-400 disabled:opacity-60 sm:text-sm"
              >
                <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 01.75.75v2.5a.75.75 0 01-.75.75H2.75A.75.75 0 012 7.25v-2.5zm0 5.5A.75.75 0 012.75 9.5h14.5a.75.75 0 01.75.75v5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-5z" />
                </svg>
                {{ exportingZip() ? 'ઝિપ તૈયાર થઈ રહ્યું છે...' : 'તમામ માર્કશીટ ઝિપ ડાઉનલોડ કરો' }}
              </button>

              <button
                type="button"
                (click)="logout()"
                class="rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 sm:text-sm"
              >
                લોગઆઉટ
              </button>
            </div>
          </div>

          @if (dashboardError()) {
            <div class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {{ dashboardError() }}
            </div>
          }

          <!-- Post-Deletion Success Banner + Instant Updated Excel Download -->
          @if (deleteSuccessBanner(); as bannerMsg) {
            <div class="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 shadow-sm sm:flex-row sm:items-center">
              <div>
                <p class="text-sm font-extrabold text-emerald-900">✓ {{ bannerMsg }}</p>
                <p class="mt-0.5 text-xs text-emerald-800">
                  ડેટા અપડેટ થઈ ગયો છે. સુસંગતતા જાળવવા માટે હવે નવી સુધારેલી એક્સેલ શીટ ડાઉનલોડ કરી શકો છો.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  (click)="downloadAllExcel()"
                  [disabled]="exportingExcel()"
                  class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  નવી સુધારેલી એક્સેલ શીટ ડાઉનલોડ કરો
                </button>
                @if (hasActiveFilters()) {
                  <button
                    type="button"
                    (click)="downloadFilteredExcel()"
                    [disabled]="exportingExcel()"
                    class="rounded-xl border border-emerald-400 bg-white px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                  >
                    ફિલ્ટર કરેલ એક્સેલ ડાઉનલોડ કરો
                  </button>
                }
                <button
                  type="button"
                  (click)="deleteSuccessBanner.set(null)"
                  class="rounded-lg px-2 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  ✕
                </button>
              </div>
            </div>
          }

          <!-- Registration Open / Close Control Banner -->
          <div class="flex flex-col justify-between gap-4 rounded-3xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center"
               [class.border-emerald-200]="registrationsOpen()"
               [class.border-red-200]="!registrationsOpen()">
            <div class="flex items-start gap-3.5">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-bold"
                [class.bg-emerald-100]="registrationsOpen()"
                [class.text-emerald-800]="registrationsOpen()"
                [class.bg-red-100]="!registrationsOpen()"
                [class.text-red-800]="!registrationsOpen()"
              >
                {{ registrationsOpen() ? '🔓' : '🔒' }}
              </div>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-base font-bold text-slate-900">ફોર્મ રજીસ્ટ્રેશન નિયંત્રણ</h2>
                  @if (registrationsOpen()) {
                    <span class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
                      હાલમાં ચાલુ છે
                    </span>
                  } @else {
                    <span class="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-extrabold text-red-800">
                      હાલમાં બંધ છે
                    </span>
                  }
                </div>
                <p class="mt-1 text-xs text-slate-600">
                  @if (registrationsOpen()) {
                    હાલમાં વિદ્યાર્થીઓ મુખ્ય પૃષ્ઠની લિંક અને ક્યુઆર કોડ દ્વારા ફોર્મ ભરી શકે છે.
                  } @else {
                    ફોર્મ નોંધણી બંધ છે — મુખ્ય પૃષ્ઠની લિંક અને ક્યુઆર કોડ સ્કેન બંને પર "રજીસ્ટ્રેશન બંધ છે" દેખાશે.
                  }
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="toggleRegistrationStatus()"
              [disabled]="togglingRegistration()"
              class="shrink-0 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow transition disabled:opacity-60 sm:text-sm"
              [class.bg-red-600]="registrationsOpen()"
              [class.hover:bg-red-700]="registrationsOpen()"
              [class.bg-emerald-600]="!registrationsOpen()"
              [class.hover:bg-emerald-700]="!registrationsOpen()"
            >
              @if (togglingRegistration()) {
                અપડેટ થઈ રહ્યું છે...
              } @else if (registrationsOpen()) {
                રજીસ્ટ્રેશન બંધ કરો
              } @else {
                રજીસ્ટ્રેશન ફરી ચાલુ કરો
              }
            </button>
          </div>

          <!-- Summary Statistics Cards -->
          <div class="grid gap-4 sm:grid-cols-3">
            <div class="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
              <p class="text-xs font-semibold text-slate-500">કુલ અરજીઓ</p>
              <p class="mt-1 text-3xl font-extrabold text-slate-900">
                {{ stats()?.totalSubmissions ?? 0 }}
              </p>
              <p class="mt-1 text-xs text-slate-500">દરેક રેકોર્ડ માટે રજીસ્ટ્રેશન નંબર ફોલ્ડર અને એક્સેલ લિંક</p>
            </div>

            <div class="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm">
              <p class="text-xs font-semibold text-slate-500">શાળાના વિદ્યાર્થીઓ (ધોરણ ૧–૧૨)</p>
              <p class="mt-1 text-3xl font-extrabold text-amber-700">
                {{ stats()?.schoolSubmissions ?? 0 }}
              </p>
              <p class="mt-1 text-xs text-slate-500">ધોરણ, ટકાવારી અને પર્સેન્ટાઈલ મુજબ ક્રમ</p>
            </div>

            <div class="rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-sm">
              <p class="text-xs font-semibold text-slate-500">કોલેજના વિદ્યાર્થીઓ</p>
              <p class="mt-1 text-3xl font-extrabold text-indigo-800">
                {{ stats()?.collegeSubmissions ?? 0 }}
              </p>
              <p class="mt-1 text-xs text-slate-500">ડિગ્રી, કોર્સ અને સીજીપીએ મુજબ ક્રમ</p>
            </div>
          </div>

          <!-- Delete by Registration Number & Bulk Delete Tools -->
          <div class="rounded-3xl border border-red-200/80 bg-white p-5 shadow-sm">
            <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div class="flex-1">
                <label class="mb-1.5 block text-sm font-bold text-slate-900">
                  રજીસ્ટ્રેશન નંબર દ્વારા રેકોર્ડ શોધો અને કાઢી નાખો
                </label>
                <div class="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    name="lookupCodeInput"
                    [ngModel]="lookupCodeInput()"
                    (ngModelChange)="lookupCodeInput.set($event)"
                    (keyup.enter)="lookupRecordByCode()"
                    placeholder="રજીસ્ટ્રેશન નંબર દાખલ કરો (દા.ત. EV26-XXXXXXXX)"
                    class="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    type="button"
                    (click)="lookupRecordByCode()"
                    [disabled]="lookingUpCode()"
                    class="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-amber-300 transition hover:bg-slate-800 disabled:opacity-60 sm:text-sm"
                  >
                    {{ lookingUpCode() ? 'શોધાય છે...' : 'રેકોર્ડ શોધો' }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2.5">
                @if (selectedCount() > 0) {
                  <button
                    type="button"
                    (click)="requestDeleteSelected()"
                    [disabled]="deleting()"
                    class="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-red-700 disabled:opacity-60 sm:text-sm"
                  >
                    પસંદ કરેલ ({{ selectedCount() }}) રેકોર્ડ કાઢી નાખો
                  </button>
                }
                <button
                  type="button"
                  (click)="requestDeleteAll()"
                  [disabled]="deleting() || (stats()?.totalSubmissions ?? 0) === 0"
                  class="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-extrabold text-red-700 transition hover:bg-red-100 disabled:opacity-50 sm:text-sm"
                >
                  તમામ રેકોર્ડ કાઢી નાખો
                </button>
              </div>
            </div>

            @if (codeLookupError()) {
              <p class="mt-2.5 text-xs font-semibold text-red-600">{{ codeLookupError() }}</p>
            }

            @if (codeLookupResult(); as found) {
              <div class="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center">
                <div class="text-xs text-slate-700">
                  <p class="font-mono text-sm font-extrabold text-slate-900">{{ found.submissionCode }}</p>
                  <p class="mt-0.5 text-sm font-bold text-slate-900">
                    {{ found.studentSurname }} {{ found.studentName }} (પિતા: {{ found.fatherName }})
                  </p>
                  <p class="mt-0.5">
                    મોબાઈલ: {{ found.fatherMobile }} •
                    {{ found.studentType === 'SCHOOL' ? ('ધોરણ ' + found.schoolStandard) : (found.collegeDegree + ' — ' + found.collegeCourse) }}
                  </p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    (click)="openPreview(found)"
                    class="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-slate-800"
                  >
                    માર્કશીટ જુઓ
                  </button>
                  <button
                    type="button"
                    (click)="requestDeleteSingle(found)"
                    class="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
                  >
                    આ રેકોર્ડ કાઢી નાખો
                  </button>
                  <button
                    type="button"
                    (click)="clearCodeLookup()"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    બંધ કરો
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- Filter & Sort Bar -->
          <div class="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm">
            <!-- Category Tabs -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="switchCategory('ALL')"
                  class="rounded-xl px-4 py-2 text-sm font-bold transition"
                  [class.bg-slate-900]="activeCategory() === 'ALL'"
                  [class.text-amber-300]="activeCategory() === 'ALL'"
                  [class.bg-slate-100]="activeCategory() !== 'ALL'"
                  [class.text-slate-700]="activeCategory() !== 'ALL'"
                >
                  બધા વિદ્યાર્થીઓ
                </button>
                <button
                  type="button"
                  (click)="switchCategory('SCHOOL')"
                  class="rounded-xl px-4 py-2 text-sm font-bold transition"
                  [class.bg-amber-600]="activeCategory() === 'SCHOOL'"
                  [class.text-white]="activeCategory() === 'SCHOOL'"
                  [class.bg-slate-100]="activeCategory() !== 'SCHOOL'"
                  [class.text-slate-700]="activeCategory() !== 'SCHOOL'"
                >
                  🏫 શાળાના વિદ્યાર્થીઓ
                </button>
                <button
                  type="button"
                  (click)="switchCategory('COLLEGE')"
                  class="rounded-xl px-4 py-2 text-sm font-bold transition"
                  [class.bg-indigo-700]="activeCategory() === 'COLLEGE'"
                  [class.text-white]="activeCategory() === 'COLLEGE'"
                  [class.bg-slate-100]="activeCategory() !== 'COLLEGE'"
                  [class.text-slate-700]="activeCategory() !== 'COLLEGE'"
                >
                  🎓 કોલેજના વિદ્યાર્થીઓ
                </button>
              </div>

              @if (hasActiveFilters()) {
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    (click)="downloadFilteredExcel()"
                    [disabled]="exportingExcel()"
                    class="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    ફિલ્ટર કરેલ એક્સેલ ડાઉનલોડ કરો
                  </button>
                  <button
                    type="button"
                    (click)="resetFilters()"
                    class="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    ફિલ્ટર સાફ કરો
                  </button>
                </div>
              }
            </div>

            <!-- Dynamic Filter Controls -->
            <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <!-- Search -->
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-600">નામ / મોબાઈલ / રજીસ્ટ્રેશન કોડ શોધો</label>
                <input
                  type="text"
                  [ngModel]="searchInput()"
                  (ngModelChange)="onSearchChange($event)"
                  placeholder="નામ, અટક, મોબાઈલ, કોડ..."
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              @if (activeCategory() === 'SCHOOL') {
                <!-- School Standard Filter -->
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">ધોરણ મુજબ ફિલ્ટર કરો</label>
                  <select
                    [ngModel]="selectedStandard()"
                    (ngModelChange)="onStandardChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option [ngValue]="null">બધા ધોરણ (૧ થી ૧૨)</option>
                    @for (std of standards; track std.value) {
                      <option [ngValue]="std.value">{{ std.label }}</option>
                    }
                  </select>
                </div>

                <!-- School Sort by Percentage / Percentile -->
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">મેરિટ ક્રમ (ટકાવારી / પર્સેન્ટાઈલ)</label>
                  <select
                    [ngModel]="sortPreset()"
                    (ngModelChange)="onSortPresetChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option value="percentage:desc">ટકાવારી: સૌથી વધુ થી ઓછા</option>
                    <option value="percentage:asc">ટકાવારી: ઓછા થી સૌથી વધુ</option>
                    <option value="percentile:desc">પર્સેન્ટાઈલ: સૌથી વધુ થી ઓછા</option>
                    <option value="percentile:asc">પર્સેન્ટાઈલ: ઓછા થી સૌથી વધુ</option>
                    <option value="createdAt:desc">નવીનતમ અરજી પ્રથમ</option>
                  </select>
                </div>
              } @else if (activeCategory() === 'COLLEGE') {
                <!-- College Degree Filter -->
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">ડિગ્રી મુજબ ફિલ્ટર કરો</label>
                  <select
                    [ngModel]="selectedDegree()"
                    (ngModelChange)="onDegreeChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option value="">બધી ડિગ્રી</option>
                    @for (deg of mergedDegrees(); track deg) {
                      <option [value]="deg">{{ deg }}</option>
                    }
                  </select>
                </div>

                <!-- College Course Filter -->
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">કોર્સ મુજબ ફિલ્ટર કરો</label>
                  <select
                    [ngModel]="selectedCourse()"
                    (ngModelChange)="onCourseChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option value="">બધા કોર્સ</option>
                    @for (course of mergedCourses(); track course) {
                      <option [value]="course">{{ course }}</option>
                    }
                  </select>
                </div>
              } @else {
                <!-- General Year & Sort -->
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">પરિણામ વર્ષ</label>
                  <select
                    [ngModel]="selectedYear()"
                    (ngModelChange)="onYearChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option [ngValue]="null">બધા વર્ષ</option>
                    @for (yr of yearOptions(); track yr.value) {
                      <option [ngValue]="yr.value">{{ yr.label }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">ક્રમ ગોઠવો</label>
                  <select
                    [ngModel]="sortPreset()"
                    (ngModelChange)="onSortPresetChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option value="createdAt:desc">નવીનતમ અરજી પ્રથમ</option>
                    <option value="createdAt:asc">જૂની અરજી પ્રથમ</option>
                    <option value="percentage:desc">ટકાવારી: વધુ થી ઓછા</option>
                    <option value="percentile:desc">પર્સેન્ટાઈલ: વધુ થી ઓછા</option>
                    <option value="cgpa:desc">સીજીપીએ: વધુ થી ઓછા</option>
                  </select>
                </div>
              }

              @if (activeCategory() === 'COLLEGE') {
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">સીજીપીએ મુજબ ક્રમ</label>
                  <select
                    [ngModel]="sortPreset()"
                    (ngModelChange)="onSortPresetChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option value="cgpa:desc">સીજીપીએ: સૌથી વધુ થી ઓછા</option>
                    <option value="cgpa:asc">સીજીપીએ: ઓછા થી સૌથી વધુ</option>
                    <option value="createdAt:desc">નવીનતમ અરજી પ્રથમ</option>
                  </select>
                </div>
              } @else if (activeCategory() === 'SCHOOL') {
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-600">પરિણામ વર્ષ</label>
                  <select
                    [ngModel]="selectedYear()"
                    (ngModelChange)="onYearChange($event)"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option [ngValue]="null">બધા વર્ષ</option>
                    @for (yr of yearOptions(); track yr.value) {
                      <option [ngValue]="yr.value">{{ yr.label }}</option>
                    }
                  </select>
                </div>
              }
            </div>
          </div>

          <!-- Submissions List / Table -->
          <div class="overflow-hidden rounded-3xl border border-amber-200/80 bg-white shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-amber-50/40 px-5 py-3.5 text-xs font-semibold text-slate-700">
              <div class="flex flex-wrap items-center gap-3">
                <span>
                  મળેલ પરિણામો: <strong>{{ pageData()?.totalElements ?? 0 }}</strong> વિદ્યાર્થીઓ
                </span>
                @if (selectedCount() > 0) {
                  <span class="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
                    પસંદ કરેલ: {{ selectedCount() }}
                  </span>
                  <button
                    type="button"
                    (click)="clearSelection()"
                    class="text-xs font-semibold text-slate-600 underline hover:text-slate-900"
                  >
                    પસંદગી રદ કરો
                  </button>
                }
              </div>
              <div class="flex items-center gap-2">
                <span>પેજ દીઠ:</span>
                <select
                  [ngModel]="pageSize()"
                  (ngModelChange)="onPageSizeChange($event)"
                  class="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option [ngValue]="25">25</option>
                  <option [ngValue]="50">50</option>
                  <option [ngValue]="100">100</option>
                </select>
              </div>
            </div>

            @if (loadingList()) {
              <div class="p-12 text-center">
                <div class="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-amber-200 border-t-amber-600"></div>
                <p class="mt-3 text-sm font-medium text-slate-600">માહિતી લોડ થઈ રહી છે...</p>
              </div>
            } @else if (!pageData()?.items?.length) {
              <div class="p-12 text-center">
                <p class="text-base font-bold text-slate-700">કોઈ અરજી મળી નથી</p>
                <p class="mt-1 text-xs text-slate-500">પસંદ કરેલ ફિલ્ટર બદલીને ફરી પ્રયાસ કરો.</p>
              </div>
            } @else {
              <!-- Desktop Table -->
              <div class="hidden overflow-x-auto lg:block">
                <table class="w-full border-collapse text-left text-sm">
                  <thead class="bg-slate-900 text-xs uppercase text-amber-200">
                    <tr>
                      <th class="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          [checked]="allCurrentPageSelected()"
                          (change)="toggleSelectAllOnPage()"
                          aria-label="આ પેજના બધા રેકોર્ડ પસંદ કરો"
                          class="h-4 w-4 cursor-pointer rounded border-slate-400 accent-amber-500"
                        />
                      </th>
                      <th class="px-4 py-3">કોડ</th>
                      <th class="px-4 py-3">વિદ્યાર્થી અને પિતા</th>
                      <th class="px-4 py-3">મોબાઈલ અને સરનામું</th>
                      <th class="px-4 py-3">વિભાગ</th>
                      <th class="px-4 py-3">ધોરણ / ડિગ્રી અને કોર્સ</th>
                      <th class="px-4 py-3">પરિણામ</th>
                      <th class="px-4 py-3">વર્ષ</th>
                      <th class="px-4 py-3 text-right">કાર્યવાહી</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    @for (item of pageData()!.items; track item.id) {
                      <tr class="transition hover:bg-amber-50/40" [class.bg-red-50/40]="isSelected(item.id)">
                        <td class="px-3 py-3.5 text-center">
                          <input
                            type="checkbox"
                            [checked]="isSelected(item.id)"
                            (change)="toggleRowSelection(item.id)"
                            [attr.aria-label]="item.submissionCode + ' પસંદ કરો'"
                            class="h-4 w-4 cursor-pointer rounded border-slate-300 accent-amber-600"
                          />
                        </td>
                        <td class="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-slate-700">
                          {{ item.submissionCode }}
                        </td>
                        <td class="px-4 py-3.5">
                          <p class="font-bold text-slate-900">{{ item.studentSurname }} {{ item.studentName }}</p>
                          <p class="text-xs text-slate-500">પિતા: {{ item.fatherName }}</p>
                        </td>
                        <td class="max-w-xs px-4 py-3.5">
                          <p class="font-mono text-xs font-semibold text-slate-800">{{ item.fatherMobile }}</p>
                          <p class="truncate text-xs text-slate-500" [title]="item.address">{{ item.address }}</p>
                        </td>
                        <td class="whitespace-nowrap px-4 py-3.5">
                          @if (item.studentType === 'SCHOOL') {
                            <span class="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">શાળા</span>
                          } @else {
                            <span class="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-900">કોલેજ</span>
                          }
                        </td>
                        <td class="px-4 py-3.5 text-xs">
                          @if (item.studentType === 'SCHOOL') {
                            <span class="font-bold text-slate-800">ધોરણ {{ item.schoolStandard }}</span>
                          } @else {
                            <p class="font-bold text-slate-800">{{ item.collegeDegree }}</p>
                            <p class="text-slate-500">{{ item.collegeCourse }}</p>
                          }
                        </td>
                        <td class="whitespace-nowrap px-4 py-3.5 text-xs">
                          @if (item.studentType === 'SCHOOL') {
                            @if (item.schoolPercentage !== null) {
                              <p class="font-extrabold text-emerald-700">{{ item.schoolPercentage }}%</p>
                            }
                            @if (item.schoolPercentile !== null) {
                              <p class="font-extrabold text-emerald-700">પર્સેન્ટાઈલ: {{ item.schoolPercentile }}</p>
                            }
                            @if (item.grade) {
                              <p class="text-slate-600">ગ્રેડ: {{ item.grade }}</p>
                            }
                          } @else {
                            <p class="font-extrabold text-indigo-700">સીજીપીએ: {{ item.collegeCgpa }}</p>
                            @if (item.grade) {
                              <p class="text-slate-600">ગ્રેડ: {{ item.grade }}</p>
                            }
                          }
                        </td>
                        <td class="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-slate-700">
                          {{ formatResultYear(item) }}
                        </td>
                        <td class="whitespace-nowrap px-4 py-3.5 text-right">
                          <div class="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              (click)="openPreview(item)"
                              class="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-slate-800"
                            >
                              માર્કશીટ જુઓ
                            </button>
                            <button
                              type="button"
                              (click)="requestDeleteSingle(item)"
                              class="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                            >
                              કાઢી નાખો
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Mobile / Tablet Responsive Cards -->
              <div class="divide-y divide-slate-100 lg:hidden">
                <div class="flex items-center justify-between bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700">
                  <label class="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      [checked]="allCurrentPageSelected()"
                      (change)="toggleSelectAllOnPage()"
                      class="h-4 w-4 rounded border-slate-300 accent-amber-600"
                    />
                    <span>આ પેજના બધા રેકોર્ડ પસંદ કરો</span>
                  </label>
                </div>

                @for (item of pageData()!.items; track item.id) {
                  <div class="space-y-2.5 p-4" [class.bg-red-50/40]="isSelected(item.id)">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          [checked]="isSelected(item.id)"
                          (change)="toggleRowSelection(item.id)"
                          class="mt-1 h-4 w-4 rounded border-slate-300 accent-amber-600"
                        />
                        <div>
                          <span class="font-mono text-[11px] font-bold text-slate-500">{{ item.submissionCode }}</span>
                          <h3 class="text-base font-bold text-slate-900">
                            {{ item.studentSurname }} {{ item.studentName }}
                          </h3>
                          <p class="text-xs text-slate-600">પિતા: {{ item.fatherName }} • {{ item.fatherMobile }}</p>
                        </div>
                      </div>
                      @if (item.studentType === 'SCHOOL') {
                        <span class="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">શાળા</span>
                      } @else {
                        <span class="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-900">કોલેજ</span>
                      }
                    </div>

                    <div class="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      @if (item.studentType === 'SCHOOL') {
                        <p>
                          <strong>ધોરણ {{ item.schoolStandard }}</strong>
                          @if (item.schoolPercentage !== null) {
                            • ટકાવારી: <strong>{{ item.schoolPercentage }}%</strong>
                          }
                          @if (item.schoolPercentile !== null) {
                            • પર્સેન્ટાઈલ: <strong>{{ item.schoolPercentile }}</strong>
                          }
                          @if (item.grade) {
                            • ગ્રેડ: <strong>{{ item.grade }}</strong>
                          }
                        </p>
                      } @else {
                        <p><strong>{{ item.collegeDegree }}</strong> — {{ item.collegeCourse }}</p>
                        <p class="mt-0.5">
                          સીજીપીએ: <strong>{{ item.collegeCgpa }}</strong>
                          @if (item.grade) {
                            • ગ્રેડ: <strong>{{ item.grade }}</strong>
                          }
                        </p>
                      }
                      <p class="mt-1 text-slate-500">વર્ષ: {{ formatResultYear(item) }} • {{ item.address }}</p>
                    </div>

                    <div class="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        (click)="openPreview(item)"
                        class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-amber-300"
                      >
                        માર્કશીટ જુઓ / ડાઉનલોડ
                      </button>
                      <button
                        type="button"
                        (click)="requestDeleteSingle(item)"
                        class="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700"
                      >
                        કાઢી નાખો
                      </button>
                    </div>
                  </div>
                }
              </div>

              <!-- Pagination -->
              <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-xs">
                <span class="text-slate-600">
                  પેજ {{ (pageData()?.page ?? 0) + 1 }} / {{ Math.max(1, pageData()?.totalPages ?? 1) }}
                </span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    [disabled]="!pageData()?.hasPrevious"
                    (click)="goToPage((pageData()?.page ?? 0) - 1)"
                    class="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    ← પાછળ
                  </button>
                  <button
                    type="button"
                    [disabled]="!pageData()?.hasNext"
                    (click)="goToPage((pageData()?.page ?? 0) + 1)"
                    class="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    આગળ →
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Marksheet Preview Modal -->
      @if (previewTarget(); as target) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          (click)="closePreview()"
        >
          <div
            class="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-900 px-5 py-4 text-white">
              <div>
                <h3 class="text-base font-bold text-amber-300">
                  {{ target.studentSurname }} {{ target.studentName }} ({{ target.submissionCode }})
                </h3>
                <p class="text-xs text-slate-300">
                  મોબાઈલ: {{ target.fatherMobile }} • {{ target.marksheetOriginalFilename }}
                </p>
              </div>
              <button
                type="button"
                (click)="closePreview()"
                class="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
              >
                બંધ કરો ✕
              </button>
            </div>

            <div class="flex-1 overflow-auto bg-slate-100 p-4 text-center">
              @if (loadingPreviewImage()) {
                <div class="py-16">
                  <div class="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-amber-300 border-t-amber-600"></div>
                  <p class="mt-3 text-xs text-slate-600">માર્કશીટ લોડ થઈ રહી છે...</p>
                </div>
              } @else if (previewIsPdf() && previewSafePdfUrl()) {
                <iframe
                  [src]="previewSafePdfUrl()!"
                  title="માર્કશીટ પીડીએફ પૂર્વદર્શન"
                  class="h-[65vh] w-full rounded-xl border border-slate-200 bg-white"
                ></iframe>
              } @else if (previewImageObjectUrl()) {
                <img
                  [src]="previewImageObjectUrl()"
                  alt="માર્કશીટ પૂર્વદર્શન"
                  decoding="async"
                  class="mx-auto max-h-[65vh] rounded-xl object-contain shadow"
                />
              } @else {
                <p class="py-10 text-sm text-red-600">માર્કશીટ ફાઈલ લોડ થઈ શકી નથી.</p>
              }
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3.5">
              <a
                [routerLink]="['/marksheet', target.id]"
                [queryParams]="{ token: target.marksheetToken }"
                target="_blank"
                class="text-xs font-semibold text-indigo-700 hover:underline"
              >
                અલગ પેજમાં ખોલો ↗
              </a>
              <button
                type="button"
                (click)="downloadModalImage(target)"
                [disabled]="!previewImageObjectUrl()"
                class="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                માર્કશીટ ડાઉનલોડ કરો
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Delete Confirmation Modal -->
      @if (pendingDelete(); as action) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          (click)="cancelDelete()"
        >
          <div
            class="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            (click)="$event.stopPropagation()"
          >
            <div class="bg-red-700 px-6 py-4 text-white">
              <h3 class="text-lg font-extrabold">રેકોર્ડ કાઢી નાખવાની પુષ્ટિ</h3>
            </div>

            <div class="space-y-4 p-6 text-sm text-slate-700">
              @if (action.kind === 'SINGLE') {
                <p>
                  શું તમે ખરેખર રજીસ્ટ્રેશન નંબર
                  <strong class="font-mono text-slate-900">{{ action.item.submissionCode }}</strong>
                  ({{ action.item.studentSurname }} {{ action.item.studentName }}) નો રેકોર્ડ અને તેની માર્કશીટ કાયમી ધોરણે કાઢી નાખવા માંગો છો?
                </p>
              } @else if (action.kind === 'BULK') {
                <p>
                  શું તમે ખરેખર પસંદ કરેલ <strong>{{ action.ids.length }}</strong> વિદ્યાર્થીઓના રેકોર્ડ અને તેમની માર્કશીટ કાયમી ધોરણે કાઢી નાખવા માંગો છો?
                </p>
              } @else {
                <div class="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                  <p class="text-sm font-extrabold text-red-900">ચેતવણી: તમામ ડેટા કાઢી નાખવામાં આવશે!</p>
                  <p class="mt-1">
                    આનાથી કુલ <strong>{{ action.totalCount }}</strong> વિદ્યાર્થીઓના તમામ રેકોર્ડ અને અપલોડ કરેલી માર્કશીટ કાયમી ધોરણે દૂર થશે. આ ક્રિયા પાછી ખેંચી શકાશે નહીં.
                  </p>
                </div>
                <label class="flex cursor-pointer items-start gap-2.5 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    [ngModel]="deleteAllAcknowledged()"
                    (ngModelChange)="deleteAllAcknowledged.set($event)"
                    class="mt-0.5 h-4 w-4 rounded border-slate-300 accent-red-600"
                  />
                  <span>હું સમજું છું કે તમામ રેકોર્ડ અને માર્કશીટ કાયમી રીતે કાઢી નાખવામાં આવશે.</span>
                </label>
              }

              <div class="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="cancelDelete()"
                  [disabled]="deleting()"
                  class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  રદ કરો
                </button>
                <button
                  type="button"
                  (click)="confirmDelete()"
                  [disabled]="deleting() || (action.kind === 'ALL' && !deleteAllAcknowledged())"
                  class="rounded-xl bg-red-600 px-5 py-2 text-xs font-extrabold text-white shadow hover:bg-red-700 disabled:opacity-50"
                >
                  {{ deleting() ? 'કાઢી નાખવામાં આવે છે...' : 'હા, કાયમી ધોરણે કાઢી નાખો' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </section>
  `
})
export class AdminPage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly Math = Math;

  readonly standards = SCHOOL_STANDARDS;
  readonly years = RESULT_YEARS;

  // Auth State (always server-verified before showing dashboard)
  readonly verifyingSession = signal(false);
  readonly token = signal<string | null>(null);
  readonly passwordInput = signal('');
  readonly showPassword = signal(false);
  readonly loggingIn = signal(false);
  readonly loginError = signal<string | null>(null);

  readonly isAuthenticated = computed(() => !!this.token());

  // Dashboard State
  readonly stats = signal<AdminStatsResponse | null>(null);
  readonly pageData = signal<PagedSubmissionsResponse | null>(null);
  readonly loadingList = signal(false);
  readonly dashboardError = signal<string | null>(null);

  // Filters
  readonly activeCategory = signal<'ALL' | 'SCHOOL' | 'COLLEGE'>('ALL');
  readonly selectedStandard = signal<number | null>(null);
  readonly selectedDegree = signal<string>('');
  readonly selectedCourse = signal<string>('');
  readonly selectedYear = signal<number | null>(null);
  readonly searchInput = signal<string>('');
  readonly sortPreset = signal<string>('createdAt:desc');
  readonly currentPage = signal(0);
  readonly pageSize = signal(25);

  // Export & registration control states
  readonly exportingExcel = signal(false);
  readonly exportingZip = signal(false);
  readonly togglingRegistration = signal(false);
  readonly registrationsOpen = computed(() => this.stats()?.registrationsOpen ?? true);

  // Deletion & Lookup States
  readonly lookupCodeInput = signal('');
  readonly lookingUpCode = signal(false);
  readonly codeLookupResult = signal<SubmissionSummary | null>(null);
  readonly codeLookupError = signal<string | null>(null);
  readonly selectedIds = signal<Set<number>>(new Set());
  readonly pendingDelete = signal<PendingDeleteAction | null>(null);
  readonly deleteAllAcknowledged = signal(false);
  readonly deleting = signal(false);
  readonly deleteSuccessBanner = signal<string | null>(null);

  // Preview Modal
  readonly previewTarget = signal<SubmissionSummary | null>(null);
  readonly loadingPreviewImage = signal(false);
  readonly previewImageObjectUrl = signal<string | null>(null);
  readonly previewIsPdf = signal(false);
  readonly previewSafePdfUrl = signal<SafeResourceUrl | null>(null);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly selectedCount = computed(() => this.selectedIds().size);

  readonly allCurrentPageSelected = computed(() => {
    const items = this.pageData()?.items ?? [];
    if (items.length === 0) {
      return false;
    }
    const selected = this.selectedIds();
    return items.every((item) => selected.has(item.id));
  });

  readonly yearOptions = computed(() => {
    const map = new Map<number, string>();
    for (const yr of this.years) {
      map.set(yr.value, yr.label);
    }
    for (const yr of this.stats()?.availableYears ?? []) {
      if (!map.has(yr)) {
        map.set(yr, yr === 2026 ? '૨૦૨૫-૨૦૨૬' : String(yr));
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([value, label]) => ({ value, label }));
  });

  readonly mergedDegrees = computed(() => {
    const catalog = DEGREE_OPTIONS.filter((d) => d.value !== 'OTHER').map((d) => d.value);
    const dbVals = this.stats()?.availableDegrees ?? [];
    return Array.from(new Set([...catalog, ...dbVals])).sort((a, b) => a.localeCompare(b));
  });

  readonly mergedCourses = computed(() => {
    const catalog = COURSE_OPTIONS.filter((c) => c.value !== 'OTHER').map((c) => c.value);
    const dbVals = this.stats()?.availableCourses ?? [];
    return Array.from(new Set([...catalog, ...dbVals])).sort((a, b) => a.localeCompare(b));
  });

  readonly hasActiveFilters = computed(() => {
    return (
      this.activeCategory() !== 'ALL' ||
      this.selectedStandard() !== null ||
      !!this.selectedDegree() ||
      !!this.selectedCourse() ||
      this.selectedYear() !== null ||
      !!this.searchInput().trim()
    );
  });

  ngOnInit(): void {
    const saved = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    const expires = sessionStorage.getItem(EXPIRES_STORAGE_KEY);
    if (saved && expires && new Date(expires).getTime() > Date.now()) {
      this.verifyingSession.set(true);
      this.api.verifyAdminSession(saved).subscribe({
        next: (res) => {
          this.verifyingSession.set(false);
          if (res.authenticated) {
            this.token.set(saved);
            this.loadDashboard();
          } else {
            this.clearStoredSession();
          }
        },
        error: () => {
          this.verifyingSession.set(false);
          this.clearStoredSession();
        }
      });
    } else {
      this.clearStoredSession();
    }
  }

  ngOnDestroy(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.revokePreviewUrl();
  }

  login(): void {
    this.loginError.set(null);
    if (!this.passwordInput()) {
      this.loginError.set('કૃપા કરીને એડમિન પાસવર્ડ દાખલ કરો.');
      return;
    }

    this.loggingIn.set(true);
    this.api.adminLogin(this.passwordInput()).subscribe({
      next: (res) => {
        this.loggingIn.set(false);
        this.token.set(res.token);
        sessionStorage.setItem(TOKEN_STORAGE_KEY, res.token);
        sessionStorage.setItem(EXPIRES_STORAGE_KEY, res.expiresAt);
        this.passwordInput.set('');
        this.loadDashboard();
      },
      error: (err) => {
        this.loggingIn.set(false);
        this.loginError.set(err?.error?.error || 'લોગિન નિષ્ફળ ગયું. સાચો પાસવર્ડ દાખલ કરો.');
      }
    });
  }

  logout(): void {
    const tok = this.token();
    if (tok) {
      this.api.adminLogout(tok).subscribe({ error: () => {} });
    }
    this.token.set(null);
    this.clearStoredSession();
    this.stats.set(null);
    this.pageData.set(null);
    this.selectedIds.set(new Set());
    this.codeLookupResult.set(null);
    this.deleteSuccessBanner.set(null);
    this.pendingDelete.set(null);
    this.closePreview();
  }

  private clearStoredSession(): void {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(EXPIRES_STORAGE_KEY);
  }

  private loadDashboard(): void {
    const tok = this.token();
    if (!tok) {
      return;
    }
    this.api.getAdminStats(tok).subscribe({
      next: (s) => this.stats.set(s),
      error: (err) => this.handleAuthError(err)
    });
    this.fetchSubmissions();
  }

  private fetchSubmissions(): void {
    const tok = this.token();
    if (!tok) {
      return;
    }
    this.loadingList.set(true);
    this.dashboardError.set(null);

    this.api.getAdminSubmissions(tok, this.buildCurrentQuery()).subscribe({
      next: (data) => {
        this.loadingList.set(false);
        if (data.items.length === 0 && this.currentPage() > 0 && data.totalElements > 0) {
          this.currentPage.set(Math.max(0, data.totalPages - 1));
          this.fetchSubmissions();
          return;
        }
        this.pageData.set(data);
      },
      error: (err) => {
        this.loadingList.set(false);
        this.handleAuthError(err);
      }
    });
  }

  lookupRecordByCode(): void {
    const tok = this.token();
    const code = this.lookupCodeInput().trim();
    this.codeLookupError.set(null);
    this.codeLookupResult.set(null);
    if (!tok) {
      return;
    }
    if (!code) {
      this.codeLookupError.set('કૃપા કરીને રજીસ્ટ્રેશન નંબર દાખલ કરો.');
      return;
    }

    this.lookingUpCode.set(true);
    this.api.findSubmissionByCode(tok, code).subscribe({
      next: (summary) => {
        this.lookingUpCode.set(false);
        this.codeLookupResult.set(summary);
      },
      error: (err) => {
        this.lookingUpCode.set(false);
        if (err?.status === 401) {
          this.handleAuthError(err);
          return;
        }
        this.codeLookupError.set(err?.error?.error || 'આ રજીસ્ટ્રેશન નંબરનો કોઈ રેકોર્ડ મળ્યો નથી.');
      }
    });
  }

  clearCodeLookup(): void {
    this.lookupCodeInput.set('');
    this.codeLookupResult.set(null);
    this.codeLookupError.set(null);
  }

  isSelected(id: number): boolean {
    return this.selectedIds().has(id);
  }

  toggleRowSelection(id: number): void {
    const next = new Set(this.selectedIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.selectedIds.set(next);
  }

  toggleSelectAllOnPage(): void {
    const items = this.pageData()?.items ?? [];
    if (items.length === 0) {
      return;
    }
    const next = new Set(this.selectedIds());
    const allSelected = items.every((item) => next.has(item.id));
    if (allSelected) {
      for (const item of items) {
        next.delete(item.id);
      }
    } else {
      for (const item of items) {
        next.add(item.id);
      }
    }
    this.selectedIds.set(next);
  }

  clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  requestDeleteSingle(item: SubmissionSummary): void {
    this.deleteAllAcknowledged.set(false);
    this.pendingDelete.set({ kind: 'SINGLE', item });
  }

  requestDeleteSelected(): void {
    const ids = Array.from(this.selectedIds());
    if (ids.length === 0) {
      return;
    }
    this.deleteAllAcknowledged.set(false);
    this.pendingDelete.set({ kind: 'BULK', ids });
  }

  requestDeleteAll(): void {
    const totalCount = this.stats()?.totalSubmissions ?? 0;
    if (totalCount === 0) {
      return;
    }
    this.deleteAllAcknowledged.set(false);
    this.pendingDelete.set({ kind: 'ALL', totalCount });
  }

  cancelDelete(): void {
    if (this.deleting()) {
      return;
    }
    this.pendingDelete.set(null);
    this.deleteAllAcknowledged.set(false);
  }

  confirmDelete(): void {
    const tok = this.token();
    const action = this.pendingDelete();
    if (!tok || !action) {
      return;
    }

    this.deleting.set(true);
    this.dashboardError.set(null);

    if (action.kind === 'SINGLE') {
      this.api.deleteSubmissionById(tok, action.item.id).subscribe({
        next: (res) => this.handleDeleteSuccess(res.message, [action.item.id]),
        error: (err) => this.handleDeleteError(err)
      });
    } else if (action.kind === 'BULK') {
      this.api.bulkDeleteSubmissions(tok, action.ids).subscribe({
        next: (res) => this.handleDeleteSuccess(res.message, action.ids),
        error: (err) => this.handleDeleteError(err)
      });
    } else {
      this.api.deleteAllSubmissions(tok).subscribe({
        next: (res) => this.handleDeleteSuccess(res.message, null),
        error: (err) => this.handleDeleteError(err)
      });
    }
  }

  private handleDeleteSuccess(message: string, removedIds: number[] | null): void {
    this.deleting.set(false);
    this.pendingDelete.set(null);
    this.deleteAllAcknowledged.set(false);
    this.deleteSuccessBanner.set(message);

    if (removedIds === null) {
      this.selectedIds.set(new Set());
      this.codeLookupResult.set(null);
      this.currentPage.set(0);
    } else {
      const nextSelected = new Set(this.selectedIds());
      for (const id of removedIds) {
        nextSelected.delete(id);
      }
      this.selectedIds.set(nextSelected);
      const lookedUp = this.codeLookupResult();
      if (lookedUp && removedIds.includes(lookedUp.id)) {
        this.codeLookupResult.set(null);
        this.lookupCodeInput.set('');
      }
    }

    this.loadDashboard();
  }

  private handleDeleteError(err: { status?: number; error?: { error?: string } }): void {
    this.deleting.set(false);
    this.pendingDelete.set(null);
    this.handleAuthError(err);
  }

  private buildCurrentQuery(): AdminFilterQuery {
    const [sortBy, sortDir] = this.sortPreset().split(':');
    return {
      studentType: this.activeCategory(),
      standard: this.activeCategory() === 'SCHOOL' ? this.selectedStandard() : null,
      degree: this.activeCategory() === 'COLLEGE' ? this.selectedDegree() : '',
      course: this.activeCategory() === 'COLLEGE' ? this.selectedCourse() : '',
      resultYear: this.selectedYear(),
      search: this.searchInput(),
      sortBy,
      sortDir: (sortDir === 'asc' ? 'asc' : 'desc'),
      page: this.currentPage(),
      size: this.pageSize()
    };
  }

  switchCategory(cat: 'ALL' | 'SCHOOL' | 'COLLEGE'): void {
    this.activeCategory.set(cat);
    this.selectedStandard.set(null);
    this.selectedDegree.set('');
    this.selectedCourse.set('');
    this.currentPage.set(0);

    if (cat === 'SCHOOL') {
      this.sortPreset.set('percentage:desc');
    } else if (cat === 'COLLEGE') {
      this.sortPreset.set('cgpa:desc');
    } else {
      this.sortPreset.set('createdAt:desc');
    }
    this.fetchSubmissions();
  }

  onStandardChange(val: number | null): void {
    this.selectedStandard.set(val);
    this.currentPage.set(0);
    this.fetchSubmissions();
  }

  onDegreeChange(val: string): void {
    this.selectedDegree.set(val);
    this.currentPage.set(0);
    this.fetchSubmissions();
  }

  onCourseChange(val: string): void {
    this.selectedCourse.set(val);
    this.currentPage.set(0);
    this.fetchSubmissions();
  }

  onYearChange(val: number | null): void {
    this.selectedYear.set(val);
    this.currentPage.set(0);
    this.fetchSubmissions();
  }

  onSortPresetChange(val: string): void {
    this.sortPreset.set(val);
    this.currentPage.set(0);
    this.fetchSubmissions();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(Number(size));
    this.currentPage.set(0);
    this.fetchSubmissions();
  }

  onSearchChange(val: string): void {
    this.searchInput.set(val);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.currentPage.set(0);
      this.fetchSubmissions();
    }, 300);
  }

  resetFilters(): void {
    this.activeCategory.set('ALL');
    this.selectedStandard.set(null);
    this.selectedDegree.set('');
    this.selectedCourse.set('');
    this.selectedYear.set(null);
    this.searchInput.set('');
    this.sortPreset.set('createdAt:desc');
    this.currentPage.set(0);
    this.fetchSubmissions();
  }

  goToPage(page: number): void {
    if (page < 0) {
      return;
    }
    this.currentPage.set(page);
    this.fetchSubmissions();
  }

  downloadAllExcel(): void {
    this.triggerSignedDownload('excel', false);
  }

  downloadFilteredExcel(): void {
    this.triggerSignedDownload('excel', true);
  }

  downloadAllZip(): void {
    this.triggerSignedDownload('zip', false);
  }

  toggleRegistrationStatus(): void {
    const tok = this.token();
    if (!tok) {
      return;
    }
    const nextState = !this.registrationsOpen();
    this.togglingRegistration.set(true);
    this.dashboardError.set(null);

    this.api.updateRegistrationStatus(tok, nextState).subscribe({
      next: (res) => {
        this.togglingRegistration.set(false);
        const currentStats = this.stats();
        if (currentStats) {
          this.stats.set({ ...currentStats, registrationsOpen: res.open });
        }
      },
      error: (err) => {
        this.togglingRegistration.set(false);
        this.handleAuthError(err);
      }
    });
  }

  private triggerSignedDownload(kind: 'excel' | 'zip', applyFilters: boolean): void {
    const tok = this.token();
    if (!tok) {
      return;
    }
    if (kind === 'excel') {
      this.exportingExcel.set(true);
    } else {
      this.exportingZip.set(true);
    }

    this.api.createExportToken(tok).subscribe({
      next: (res) => {
        if (kind === 'excel') {
          this.exportingExcel.set(false);
          const url = this.api.buildExcelExportUrl(
            res.token,
            applyFilters ? this.buildCurrentQuery() : undefined
          );
          this.launchBrowserDownload(url);
        } else {
          this.exportingZip.set(false);
          const url = this.api.buildZipExportUrl(res.token);
          this.launchBrowserDownload(url);
        }
      },
      error: (err) => {
        this.exportingExcel.set(false);
        this.exportingZip.set(false);
        this.handleAuthError(err);
      }
    });
  }

  private launchBrowserDownload(url: string): void {
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  openPreview(item: SubmissionSummary): void {
    const tok = this.token();
    if (!tok) {
      return;
    }
    this.revokePreviewUrl();
    this.previewTarget.set(item);
    this.loadingPreviewImage.set(true);

    this.api.fetchAdminMarksheetBlob(tok, item.id).subscribe({
      next: (blob) => {
        this.loadingPreviewImage.set(false);
        const objectUrl = URL.createObjectURL(blob);
        this.previewImageObjectUrl.set(objectUrl);
        const isPdf =
          blob.type === 'application/pdf' ||
          item.marksheetContentType === 'application/pdf' ||
          /\.pdf$/i.test(item.marksheetOriginalFilename);
        this.previewIsPdf.set(isPdf);
        this.previewSafePdfUrl.set(
          isPdf ? this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl) : null
        );
      },
      error: (err) => {
        this.loadingPreviewImage.set(false);
        this.handleAuthError(err);
      }
    });
  }

  closePreview(): void {
    this.previewTarget.set(null);
    this.revokePreviewUrl();
  }

  downloadModalImage(item: SubmissionSummary): void {
    const url = this.previewImageObjectUrl();
    if (!url) {
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.submissionCode}_${item.marksheetOriginalFilename}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  formatResultYear(item: SubmissionSummary): string {
    if (item.resultYearLabel) {
      return item.resultYearLabel === '2025-2026' ? '૨૦૨૫-૨૦૨૬' : item.resultYearLabel;
    }
    return item.resultYear === 2026 ? '૨૦૨૫-૨૦૨૬' : String(item.resultYear);
  }

  private revokePreviewUrl(): void {
    const existing = this.previewImageObjectUrl();
    if (existing) {
      URL.revokeObjectURL(existing);
      this.previewImageObjectUrl.set(null);
    }
    this.previewIsPdf.set(false);
    this.previewSafePdfUrl.set(null);
  }

  private handleAuthError(err: { status?: number; error?: { error?: string } }): void {
    if (err?.status === 401) {
      this.logout();
      this.loginError.set('સત્ર સમાપ્ત થયું છે. કૃપા કરીને ફરી લોગિન કરો.');
      return;
    }
    this.dashboardError.set(err?.error?.error || 'ડેટા લોડ કરવામાં સમસ્યા આવી છે.');
  }
}

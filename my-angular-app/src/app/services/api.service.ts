import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, finalize, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AdminLoginResponse,
  AdminStatsResponse,
  DeleteResultResponse,
  MarksheetPublicView,
  PagedSubmissionsResponse,
  RegistrationStatusResponse,
  SubmissionResponse,
  SubmissionSummary
} from '../models/submission.model';

declare global {
  interface Window {
    __ENAM_CONFIG__?: {
      apiBaseUrl?: string;
    };
  }
}

export interface AdminFilterQuery {
  studentType?: string;
  standard?: number | null;
  degree?: string;
  course?: string;
  resultYear?: number | null;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  page?: number;
  size?: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = this.resolveBaseUrl();

  private readonly cachedRegStatus = signal<RegistrationStatusResponse | null>(null);
  private cachedRegStatusAt = 0;
  private inFlightRegStatus$: Observable<RegistrationStatusResponse> | null = null;

  private resolveBaseUrl(): string {
    const runtimeUrl = typeof window !== 'undefined' ? window.__ENAM_CONFIG__?.apiBaseUrl?.trim() : '';
    if (runtimeUrl) {
      return runtimeUrl.replace(/\/+$/, '');
    }
    if (environment.apiBaseUrl) {
      return environment.apiBaseUrl.replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      return 'http://localhost:8080';
    }
    return '';
  }

  getApiBaseUrl(): string {
    return this.baseUrl;
  }

  getCachedRegistrationsOpen(): boolean {
    return this.cachedRegStatus()?.open ?? true;
  }

  pingHealth(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/api/health`);
  }

  getRegistrationStatus(forceRefresh = false): Observable<RegistrationStatusResponse> {
    const cached = this.cachedRegStatus();
    if (!forceRefresh && cached && Date.now() - this.cachedRegStatusAt < 30_000) {
      return of(cached);
    }
    if (!this.inFlightRegStatus$ || forceRefresh) {
      this.inFlightRegStatus$ = this.http
        .get<RegistrationStatusResponse>(`${this.baseUrl}/api/registrations/status`)
        .pipe(
          tap((res) => {
            this.cachedRegStatus.set(res);
            this.cachedRegStatusAt = Date.now();
          }),
          finalize(() => {
            this.inFlightRegStatus$ = null;
          }),
          shareReplay(1)
        );
    }
    return this.inFlightRegStatus$;
  }

  updateRegistrationStatus(token: string, open: boolean): Observable<RegistrationStatusResponse> {
    return this.http
      .post<RegistrationStatusResponse>(
        `${this.baseUrl}/api/admin/registration-status`,
        { open },
        { headers: this.authHeaders(token) }
      )
      .pipe(
        tap((res) => {
          this.cachedRegStatus.set(res);
          this.cachedRegStatusAt = Date.now();
        })
      );
  }

  submitStudentForm(formData: FormData): Observable<SubmissionResponse> {
    return this.http.post<SubmissionResponse>(`${this.baseUrl}/api/submissions`, formData);
  }

  getPublicMarksheetInfo(id: number, token: string): Observable<MarksheetPublicView> {
    const params = new HttpParams().set('token', token);
    return this.http.get<MarksheetPublicView>(`${this.baseUrl}/api/public/marksheets/${id}`, { params });
  }

  getPublicMarksheetImageUrl(id: number, token: string, download = false): string {
    const q = new URLSearchParams({ token, download: String(download) });
    return `${this.baseUrl}/api/public/marksheets/${id}/image?${q.toString()}`;
  }

  adminLogin(password: string): Observable<AdminLoginResponse> {
    return this.http.post<AdminLoginResponse>(`${this.baseUrl}/api/admin/login`, { password });
  }

  verifyAdminSession(token: string): Observable<{ authenticated: boolean }> {
    return this.http.get<{ authenticated: boolean }>(`${this.baseUrl}/api/admin/verify`, {
      headers: this.authHeaders(token)
    });
  }

  adminLogout(token: string): Observable<{ loggedOut: boolean }> {
    return this.http.post<{ loggedOut: boolean }>(
      `${this.baseUrl}/api/admin/logout`,
      {},
      { headers: this.authHeaders(token) }
    );
  }

  getAdminStats(token: string): Observable<AdminStatsResponse> {
    return this.http.get<AdminStatsResponse>(`${this.baseUrl}/api/admin/stats`, {
      headers: this.authHeaders(token)
    });
  }

  getAdminSubmissions(token: string, query: AdminFilterQuery): Observable<PagedSubmissionsResponse> {
    return this.http.get<PagedSubmissionsResponse>(`${this.baseUrl}/api/admin/submissions`, {
      headers: this.authHeaders(token),
      params: this.buildFilterParams(query, true)
    });
  }

  findSubmissionByCode(token: string, code: string): Observable<SubmissionSummary> {
    return this.http.get<SubmissionSummary>(
      `${this.baseUrl}/api/admin/submissions/by-code/${encodeURIComponent(code.trim())}`,
      { headers: this.authHeaders(token) }
    );
  }

  deleteSubmissionById(token: string, id: number): Observable<DeleteResultResponse> {
    return this.http.delete<DeleteResultResponse>(
      `${this.baseUrl}/api/admin/submissions/${id}`,
      { headers: this.authHeaders(token) }
    );
  }

  deleteSubmissionByCode(token: string, code: string): Observable<DeleteResultResponse> {
    return this.http.delete<DeleteResultResponse>(
      `${this.baseUrl}/api/admin/submissions/by-code/${encodeURIComponent(code.trim())}`,
      { headers: this.authHeaders(token) }
    );
  }

  bulkDeleteSubmissions(token: string, ids: number[]): Observable<DeleteResultResponse> {
    return this.http.post<DeleteResultResponse>(
      `${this.baseUrl}/api/admin/submissions/bulk-delete`,
      { ids },
      { headers: this.authHeaders(token) }
    );
  }

  deleteAllSubmissions(token: string): Observable<DeleteResultResponse> {
    return this.http.post<DeleteResultResponse>(
      `${this.baseUrl}/api/admin/submissions/delete-all`,
      { confirm: true },
      { headers: this.authHeaders(token) }
    );
  }

  fetchAdminMarksheetBlob(token: string, id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/api/admin/submissions/${id}/marksheet`, {
      headers: this.authHeaders(token),
      responseType: 'blob'
    });
  }

  createExportToken(token: string): Observable<AdminLoginResponse> {
    return this.http.post<AdminLoginResponse>(
      `${this.baseUrl}/api/admin/export-token`,
      {},
      { headers: this.authHeaders(token) }
    );
  }

  buildExcelExportUrl(exportToken: string, query?: AdminFilterQuery): string {
    const params = new URLSearchParams();
    params.set('auth', exportToken);
    if (typeof window !== 'undefined') {
      params.set('viewerBaseUrl', window.location.origin);
    }
    if (query) {
      if (query.studentType && query.studentType !== 'ALL') {
        params.set('studentType', query.studentType);
      }
      if (query.standard != null) {
        params.set('standard', String(query.standard));
      }
      if (query.degree) {
        params.set('degree', query.degree);
      }
      if (query.course) {
        params.set('course', query.course);
      }
      if (query.resultYear != null) {
        params.set('resultYear', String(query.resultYear));
      }
      if (query.search?.trim()) {
        params.set('search', query.search.trim());
      }
      if (query.sortBy) {
        params.set('sortBy', query.sortBy);
      }
      if (query.sortDir) {
        params.set('sortDir', query.sortDir);
      }
    }
    return `${this.baseUrl}/api/admin/export/excel?${params.toString()}`;
  }

  buildZipExportUrl(exportToken: string): string {
    return `${this.baseUrl}/api/admin/export/marksheets-zip?auth=${encodeURIComponent(exportToken)}`;
  }

  private authHeaders(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  private buildFilterParams(query: AdminFilterQuery, includePaging: boolean): HttpParams {
    let params = new HttpParams();
    if (query.studentType && query.studentType !== 'ALL') {
      params = params.set('studentType', query.studentType);
    }
    if (query.standard != null) {
      params = params.set('standard', String(query.standard));
    }
    if (query.degree) {
      params = params.set('degree', query.degree);
    }
    if (query.course) {
      params = params.set('course', query.course);
    }
    if (query.resultYear != null) {
      params = params.set('resultYear', String(query.resultYear));
    }
    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.sortBy) {
      params = params.set('sortBy', query.sortBy);
    }
    if (query.sortDir) {
      params = params.set('sortDir', query.sortDir);
    }
    if (includePaging) {
      params = params.set('page', String(query.page ?? 0));
      params = params.set('size', String(query.size ?? 25));
    }
    return params;
  }
}

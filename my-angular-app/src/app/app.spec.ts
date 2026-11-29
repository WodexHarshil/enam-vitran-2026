import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { App } from './app';
import { HomePage } from './pages/home/home.page';
import { AdminPage } from './pages/admin/admin.page';
import { COURSE_OPTIONS, DEGREE_OPTIONS } from './data/education-catalog';
import { ApiService } from './services/api.service';

describe('App, HomePage, AdminPage & Catalog', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App, HomePage, AdminPage],
      providers: [provideRouter([]), provideHttpClient()]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render Gujarati Samaj header title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬');
  });

  it('should render exact homepage hero heading', async () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    await fixture.whenStable();
    const h1 = (fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim();
    expect(h1).toContain('શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬');
  });

  it('should block forged sessionStorage token in AdminPage when server verification fails', async () => {
    sessionStorage.setItem('ev26_admin_token', 'forged.token');
    sessionStorage.setItem('ev26_admin_expires', '2099-01-01T00:00:00Z');

    TestBed.overrideProvider(ApiService, {
      useValue: {
        getCachedRegistrationsOpen: () => true,
        getRegistrationStatus: () => of({ open: true, updatedAt: '2026-01-01T00:00:00Z' }),
        verifyAdminSession: () => throwError(() => ({ status: 401 }))
      }
    });

    const fixture = TestBed.createComponent(AdminPage);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('ev26_admin_token')).toBeNull();
  });

  it('should keep degrees and courses alphabetically sorted with OTHER at end', () => {
    expect(DEGREE_OPTIONS[DEGREE_OPTIONS.length - 1].value).toBe('OTHER');
    expect(COURSE_OPTIONS[COURSE_OPTIONS.length - 1].value).toBe('OTHER');

    const degValues = DEGREE_OPTIONS.slice(0, -1).map((d) => d.value);
    const sortedDeg = [...degValues].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
    expect(degValues).toEqual(sortedDeg);

    const courseValues = COURSE_OPTIONS.slice(0, -1).map((c) => c.value);
    const sortedCourse = [...courseValues].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
    expect(courseValues).toEqual(sortedCourse);
  });
});

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { COURSE_OPTIONS, DEGREE_OPTIONS } from './data/education-catalog';

describe('App & Catalog', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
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

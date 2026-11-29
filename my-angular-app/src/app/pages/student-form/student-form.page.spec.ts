import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { StudentFormPage } from './student-form.page';
import { ApiService } from '../../services/api.service';

describe('StudentFormPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentFormPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: ApiService,
          useValue: {
            getCachedRegistrationsOpen: () => true,
            getRegistrationStatus: () => of({ open: true, updatedAt: '2026-01-01T00:00:00Z' }),
            submitStudentForm: () => of()
          }
        }
      ]
    }).compileComponents();
  });

  it('asks surname before name and shows haal nu sampurna sarnamu', async () => {
    const fixture = TestBed.createComponent(StudentFormPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('વિદ્યાર્થીની અટક');
    expect(text).toContain('વિદ્યાર્થીનું નામ');
    expect(text.indexOf('વિદ્યાર્થીની અટક')).toBeLessThan(text.indexOf('વિદ્યાર્થીનું નામ'));
    expect(text).toContain('હાલનું સંપૂર્ણ સરનામું');
    expect(text).toContain('૨૦૨૫-૨૦૨૬');
    expect(text).toContain('ગ્રેડ (વૈકલ્પિક)');
    expect(text).toContain('કેમેરાથી ફોટો પાડો');
    expect(text).not.toContain('2 MB');
    expect(text).not.toContain('Optional');
    expect(text).not.toContain('CGPA');
  });

  it('toggles percentage vs percentile strictly based on school standard 10/12', async () => {
    const fixture = TestBed.createComponent(StudentFormPage);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    comp.onSchoolStandardChange(10);
    fixture.detectChanges();
    let html = (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).toContain('schoolPercentile');
    expect(html).not.toContain('schoolPercentage');

    comp.onSchoolStandardChange(12);
    fixture.detectChanges();
    html = (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).toContain('schoolPercentile');
    expect(html).not.toContain('schoolPercentage');

    comp.onSchoolStandardChange(9);
    fixture.detectChanges();
    html = (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).toContain('schoolPercentage');
    expect(html).not.toContain('schoolPercentile');
  });

  it('shows retake and use buttons after camera photo capture and attaches on use', async () => {
    const fixture = TestBed.createComponent(StudentFormPage);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    const captured = new File(['abc'], 'cam.jpg', { type: 'image/jpeg' });
    comp.onCameraCaptured({ target: { files: [captured], value: '' } } as unknown as Event);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('ફરીથી ફોટો પાડો');
    expect(text).toContain('આ ફોટો વાપરો');
    expect(comp.selectedFile()).toBeNull();

    comp.useCapturedPhoto();
    fixture.detectChanges();
    expect(comp.selectedFile()).toBe(captured);
    expect(comp.pendingCameraFile()).toBeNull();
  });
});

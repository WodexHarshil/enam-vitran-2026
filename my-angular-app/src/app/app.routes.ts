import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
    title: 'શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬ — મુખ્ય પૃષ્ઠ',
  },
  {
    path: 'form',
    loadComponent: () =>
      import('./pages/student-form/student-form.page').then((m) => m.StudentFormPage),
    title: 'વિદ્યાર્થી નોંધણી ફોર્મ — શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬',
  },
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPage),
    title: 'એડમિન પોર્ટલ — શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬',
  },
  {
    path: 'marksheet/:id',
    loadComponent: () =>
      import('./pages/marksheet-viewer/marksheet-viewer.page').then((m) => m.MarksheetViewerPage),
    title: 'માર્કશીટ પૂર્વદર્શન — શ્રી સતવારા સોશ્યલ ગ્રુપ રતનપર ઇનામ-વિતરણ વર્ષ ૨૦૨૫-૨૦૨૬',
  },
  {
    path: '**',
    redirectTo: '',
  },
];

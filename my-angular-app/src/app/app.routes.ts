import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
    title: 'સથવારા સમાજ ઇનામ-વિતરણ ૨૦૨૬ — મુખ્ય પૃષ્ઠ'
  },
  {
    path: 'form',
    loadComponent: () => import('./pages/student-form/student-form.page').then((m) => m.StudentFormPage),
    title: 'વિદ્યાર્થી નોંધણી ફોર્મ — સથવારા સમાજ ઇનામ-વિતરણ ૨૦૨૬'
  },
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPage),
    title: 'એડમિન પોર્ટલ — સથવારા સમાજ ઇનામ-વિતરણ ૨૦૨૬'
  },
  {
    path: 'marksheet/:id',
    loadComponent: () =>
      import('./pages/marksheet-viewer/marksheet-viewer.page').then((m) => m.MarksheetViewerPage),
    title: 'માર્કશીટ પૂર્વદર્શન — સથવારા સમાજ ઇનામ-વિતરણ ૨૦૨૬'
  },
  {
    path: '**',
    redirectTo: ''
  }
];

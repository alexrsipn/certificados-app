import { Routes } from '@angular/router';

/** Rutas de `/certificados` (P01, P03, P04). P02 es un modal sobre P01, sin ruta propia. */
export const CERTIFICATES_ROUTES: Routes = [
  {
    path: '',
    title: 'Consultar certificados',
    data: { breadcrumb: 'Consultar certificados' },
    loadComponent: () =>
      import('./pages/certificate-list/certificate-list').then((m) => m.CertificateList),
  },
  {
    path: ':id',
    title: 'Detalle del certificado',
    // El topbar mostrará el ID del certificado en lugar de este texto (subtarea de layout).
    data: { breadcrumb: 'Detalle del certificado' },
    loadComponent: () =>
      import('./pages/certificate-detail/certificate-detail').then((m) => m.CertificateDetail),
  },
  {
    path: ':id/folios',
    title: 'Folios del certificado',
    data: { breadcrumb: 'Folios' },
    loadComponent: () =>
      import('./pages/folio-management/folio-management').then((m) => m.FolioManagement),
  },
];

import { ResolveFn, Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { PERMISSIONS } from '../../core/auth/permissions';
import { BreadcrumbData } from '../../core/layout/breadcrumb';

const certificateIdCrumb: BreadcrumbData = (route) => route.paramMap.get('id');

const certificateTitle: ResolveFn<string> = (route) => `Certificado ${route.paramMap.get('id')}`;

const foliosTitle: ResolveFn<string> = (route) => `Folios ${route.paramMap.get('id')}`;

/**
 * Rutas de `/certificados` (P01, P03, P04). P02 es un modal sobre P01, sin ruta propia.
 * Se anidan para que el breadcrumb quede "Consultar certificados / CERT-000125 / Folios".
 */
export const CERTIFICATES_ROUTES: Routes = [
  {
    path: '',
    data: { breadcrumb: 'Consultar certificados' },
    children: [
      {
        path: '',
        title: 'Consultar certificados',
        loadComponent: () =>
          import('./pages/certificate-list/certificate-list').then((m) => m.CertificateList),
      },
      {
        path: ':id',
        data: { breadcrumb: certificateIdCrumb },
        children: [
          {
            path: '',
            title: certificateTitle,
            loadComponent: () =>
              import('./pages/certificate-detail/certificate-detail').then(
                (m) => m.CertificateDetail,
              ),
          },
          {
            path: 'folios',
            title: foliosTitle,
            canMatch: [permissionGuard(PERMISSIONS.foliosConsultar)],
            data: { breadcrumb: 'Folios' },
            loadComponent: () =>
              import('./pages/folio-management/folio-management').then((m) => m.FolioManagement),
          },
        ],
      },
    ],
  },
];

import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { guestGuard } from './core/auth/guest.guard';
import { permissionGuard } from './core/auth/permission.guard';
import { PERMISSIONS } from './core/auth/permissions';
import { Shell } from './core/layout/shell/shell';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: 'certificados',
        data: { breadcrumb: 'Gestión Certificados' },
        loadChildren: () =>
          import('./features/certificates/certificates.routes').then((m) => m.CERTIFICATES_ROUTES),
      },
      {
        path: 'usuarios',
        data: { breadcrumb: 'Gestión Usuarios' },
        canMatch: [permissionGuard(PERMISSIONS.usuariosConsultar)],
        loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
      },
      { path: '', pathMatch: 'full', redirectTo: 'certificados' },
    ],
  },
  { path: '**', redirectTo: 'certificados' },
];

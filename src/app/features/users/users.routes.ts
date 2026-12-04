import { Routes } from '@angular/router';

/** Rutas de `/usuarios` (P05). P06 y P07 son modales sobre P05. */
export const USERS_ROUTES: Routes = [
  {
    path: '',
    title: 'Consultar usuarios',
    data: { breadcrumb: 'Consultar usuarios' },
    loadComponent: () => import('./pages/user-list/user-list').then((m) => m.UserList),
  },
];

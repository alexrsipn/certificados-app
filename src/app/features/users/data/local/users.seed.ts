import { ManagedUser } from '../user.model';

/** Datos de desarrollo para el repositorio `local`. Se eliminan al conectar el backend. */
export const USERS_SEED: readonly ManagedUser[] = [
  { id: 'USR-001', name: 'Ana López Ramírez', email: 'ana.lopez@example.com', status: 'Activo' },
  { id: 'USR-002', name: 'Ángel Reyes Soto', email: 'angel.reyes@example.com', status: 'Activo' },
  {
    id: 'USR-003',
    name: 'Mariana Torres Vega',
    email: 'mariana.torres@example.com',
    status: 'Activo',
  },
  {
    id: 'USR-004',
    name: 'Daniela Sánchez Luna',
    email: 'daniela.sanchez@example.com',
    status: 'Activo',
  },
  {
    id: 'USR-005',
    name: 'Gabriel Mendoza Cruz',
    email: 'gabriel.mendoza@example.com',
    status: 'Inactivo',
  },
  {
    id: 'USR-006',
    name: 'Valeria Herrera Díaz',
    email: 'valeria.herrera@example.com',
    status: 'Activo',
  },
  {
    id: 'USR-007',
    name: 'Ricardo Flores Pérez',
    email: 'ricardo.flores@example.com',
    status: 'Activo',
  },
  {
    id: 'USR-008',
    name: 'Camila Navarro Soto',
    email: 'camila.navarro@example.com',
    status: 'Inactivo',
  },
];

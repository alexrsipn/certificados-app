import { FOLIO_STATUSES, Folio } from './folio.model';
import {
  canChangeFolioStatus,
  folioStatusConfirmation,
  validateFolioStatusChange,
} from './folio-status.rules';

const FOLIOS: Pick<Folio, 'code' | 'status'>[] = [
  { code: 'FOL-1', status: 'Vigente' },
  { code: 'FOL-2', status: 'Vigente' },
  { code: 'FOL-3', status: 'Reservado' },
  { code: 'FOL-4', status: 'Utilizado' },
  { code: 'FOL-5', status: 'Caducado' },
];

describe('canChangeFolioStatus', () => {
  it.each(FOLIO_STATUSES)('allows the change only from Vigente (%s)', (status) => {
    expect(canChangeFolioStatus({ status })).toBe(status === 'Vigente');
  });
});

describe('validateFolioStatusChange', () => {
  it('accepts Vigente folios', () => {
    expect(validateFolioStatusChange(FOLIOS, ['FOL-1', 'FOL-2'])).toBeNull();
  });

  it('rejects an empty selection', () => {
    expect(validateFolioStatusChange(FOLIOS, [])).toBe('Selecciona al menos un folio.');
  });

  it('rejects the whole change when one folio is Reservado or Utilizado (T-FOL-12)', () => {
    expect(validateFolioStatusChange(FOLIOS, ['FOL-1', 'FOL-3', 'FOL-4'])).toBe(
      'Solo se pueden marcar folios vigentes. Revisa FOL-3, FOL-4; no se cambió ningún folio.',
    );
  });

  it('rejects codes that do not belong to the certificate', () => {
    expect(validateFolioStatusChange(FOLIOS, ['FOL-1', 'FOL-9'])).toBe(
      'No encontramos el folio FOL-9 en este certificado.',
    );
  });

  it('shortens long lists of codes', () => {
    expect(validateFolioStatusChange(FOLIOS, ['A', 'B', 'C', 'D', 'E'])).toBe(
      'No encontramos los folios A, B, C y 2 más en este certificado.',
    );
  });
});

describe('folioStatusConfirmation', () => {
  it('uses the FE-8 text with singular and plural', () => {
    expect(folioStatusConfirmation(1, 'Caducado')).toBe(
      '¿Marcar 1 folio como "Caducado"? Esta acción no se puede deshacer.',
    );
    expect(folioStatusConfirmation(3, 'Robo / Extravío')).toBe(
      '¿Marcar 3 folios como "Robo / Extravío"? Esta acción no se puede deshacer.',
    );
  });
});

import { CERTIFICATE_STATUSES } from './certificate.model';
import { FOLIO_STATUSES } from './folio.model';
import { CERTIFICATE_STATUS_TONE, FOLIO_STATUS_TONE } from './status-tones';

describe('certificate status tones', () => {
  it('has a tone for every certificate status', () => {
    expect(Object.keys(CERTIFICATE_STATUS_TONE).sort()).toEqual([...CERTIFICATE_STATUSES].sort());
  });

  it('has a tone for every folio status and flags theft as danger', () => {
    expect(Object.keys(FOLIO_STATUS_TONE).sort()).toEqual([...FOLIO_STATUSES].sort());
    expect(FOLIO_STATUS_TONE['Robo / Extravío']).toBe('danger');
  });
});

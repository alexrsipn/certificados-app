import { REVOKE_DELAY_MS, datedFileName, downloadBlob } from './download-blob';

describe('downloadBlob', () => {
  const createObjectURL = vi.fn(() => 'blob:http://localhost/archivo');
  const revokeObjectURL = vi.fn();
  let clicked: HTMLAnchorElement[];

  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom no implementa las URL de objetos.
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    clicked = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
      expect(this.isConnected).toBe(true);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('clicks a hidden download link and removes it', () => {
    const blob = new Blob(['hola'], { type: 'text/plain' });

    downloadBlob(blob, 'folios-CERT-000125-2026-12-03.xlsx');

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clicked).toHaveLength(1);
    const [link] = clicked;
    expect(link.download).toBe('folios-CERT-000125-2026-12-03.xlsx');
    expect(link.href).toBe('blob:http://localhost/archivo');
    expect(link.isConnected).toBe(false);
  });

  it('revokes the object URL after a delay', () => {
    downloadBlob(new Blob(['hola']), 'archivo.txt');
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(REVOKE_DELAY_MS);

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost/archivo');
  });
});

describe('datedFileName', () => {
  const now = new Date(2026, 11, 3, 23, 30);

  it('appends the local date and the extension', () => {
    expect(datedFileName('folios-CERT-000125', 'xlsx', now)).toBe(
      'folios-CERT-000125-2026-12-03.xlsx',
    );
  });

  it('accepts an extension with a leading dot', () => {
    expect(datedFileName('reporte', '.csv', now)).toBe('reporte-2026-12-03.csv');
  });
});

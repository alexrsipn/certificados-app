import { TestBed } from '@angular/core/testing';
import { Workbook } from 'exceljs';
import { CertificatesRepository } from '../data/certificates.repository';
import { Folio } from '../data/folio.model';
import { LocalCertificatesRepository } from '../data/local/local-certificates.repository';
import {
  EXCEL_HEADER_ARGB,
  EXCEL_MIME,
  FolioExportService,
  buildFolioWorkbook,
  toExcelDate,
} from './folio-export.service';

const FOLIOS: Folio[] = [
  {
    code: 'FOL-000125-000001',
    certificateId: 'CERT-000125',
    amount: 500,
    promotion: 'GEO Desarrollos',
    subpromotion: 'Valle Dorado',
    status: 'Vigente',
    generatedAt: '2026-11-25T13:20:00-06:00',
  },
  {
    code: 'FOL-000125-000002',
    certificateId: 'CERT-000125',
    amount: 500,
    promotion: 'GEO Desarrollos',
    subpromotion: 'Valle Dorado',
    status: 'Utilizado',
    generatedAt: '2026-11-25T13:20:00-06:00',
    redeemedAt: '2026-11-28T12:00:00-06:00',
    billingAccount: 'BA-100002',
    srNumber: 'SR-000002',
  },
];

describe('buildFolioWorkbook', () => {
  const sheet = () => buildFolioWorkbook(Workbook, FOLIOS).getWorksheet('Folios')!;

  it('has the ten columns of the plan in order', () => {
    expect(sheet().getRow(1).values).toEqual([
      undefined,
      'Folio',
      'ID certificado',
      'Monto',
      'Promoción',
      'Subpromoción',
      'Estado',
      'Fecha de generación',
      'Fecha de redención',
      'Billing Account',
      'No. SR',
    ]);
  });

  it('styles the header green #174F47, frozen and with autofilter', () => {
    const ws = sheet();
    const header = ws.getRow(1);
    expect(header.font).toMatchObject({ bold: true, color: { argb: 'FFFFFFFF' } });
    for (let column = 1; column <= 10; column++) {
      expect(header.getCell(column).fill).toMatchObject({ fgColor: { argb: EXCEL_HEADER_ARGB } });
    }
    expect(ws.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
    expect(ws.autoFilter).toEqual({ from: 'A1', to: { row: 1, column: 10 } });
  });

  it('writes one row per folio with money and date formats', () => {
    const ws = sheet();
    expect(ws.rowCount).toBe(3);
    const used = ws.getRow(3);
    expect(used.getCell('code').value).toBe('FOL-000125-000002');
    expect(used.getCell('amount').value).toBe(500);
    expect(used.getCell('amount').numFmt).toBe('"$"#,##0.00');
    expect(used.getCell('status').value).toBe('Utilizado');
    expect(used.getCell('redeemedAt').value).toBeInstanceOf(Date);
    expect(used.getCell('redeemedAt').numFmt).toBe('dd/mm/yyyy hh:mm');
    expect(used.getCell('billingAccount').value).toBe('BA-100002');
    expect(used.getCell('srNumber').value).toBe('SR-000002');
  });

  it('leaves redemption cells empty for folios not redeemed', () => {
    const vigente = sheet().getRow(2);
    expect(vigente.getCell('redeemedAt').value).toBeNull();
    expect(vigente.getCell('billingAccount').value).toBeNull();
    expect(vigente.getCell('srNumber').value).toBeNull();
  });
});

describe('toExcelDate', () => {
  it('keeps the local wall-clock time so Excel does not shift it to UTC', () => {
    const local = new Date('2026-11-28T12:00:00-06:00');
    const excel = toExcelDate('2026-11-28T12:00:00-06:00')!;
    expect(excel.getUTCHours()).toBe(local.getHours());
    expect(excel.getUTCDate()).toBe(local.getDate());
  });

  it('returns null without a date', () => {
    expect(toExcelDate(undefined)).toBeNull();
    expect(toExcelDate('no es fecha')).toBeNull();
  });
});

describe('FolioExportService', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 10));
    TestBed.configureTestingModule({
      providers: [{ provide: CertificatesRepository, useClass: LocalCertificatesRepository }],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('downloads every folio of the certificate, not just a page (T-FOL-13)', async () => {
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:folios');
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL: vi.fn() });
    const clicked: HTMLAnchorElement[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
    });

    try {
      const count = await TestBed.inject(FolioExportService).exportFolios('CERT-000125');

      expect(count).toBe(24);
      expect(clicked[0].download).toBe('folios-CERT-000125-2026-12-04.xlsx');
      const blob = createObjectURL.mock.calls[0][0];
      expect(blob.type).toBe(EXCEL_MIME);

      const workbook = new Workbook();
      await workbook.xlsx.load(await blob.arrayBuffer());
      expect(workbook.getWorksheet('Folios')!.rowCount).toBe(25);
    } finally {
      click.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

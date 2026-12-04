import { DOCUMENT, Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Workbook } from 'exceljs';
import { datedFileName, downloadBlob } from '../../../shared/util/download-blob';
import { CertificatesRepository } from '../data/certificates.repository';
import { Folio } from '../data/folio.model';

export const EXCEL_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Verde del encabezado del Excel (heredado del prototipo, `AGENTS.md`). */
export const EXCEL_HEADER_ARGB = 'FF174F47';

/** Columnas del Excel de folios (plan, Fase 3). */
export const FOLIO_EXPORT_COLUMNS = [
  { header: 'Folio', key: 'code', width: 26 },
  { header: 'ID certificado', key: 'certificateId', width: 18 },
  { header: 'Monto', key: 'amount', width: 16 },
  { header: 'Promoción', key: 'promotion', width: 26 },
  { header: 'Subpromoción', key: 'subpromotion', width: 24 },
  { header: 'Estado', key: 'status', width: 18 },
  { header: 'Fecha de generación', key: 'generatedAt', width: 20 },
  { header: 'Fecha de redención', key: 'redeemedAt', width: 20 },
  { header: 'Billing Account', key: 'billingAccount', width: 18 },
  { header: 'No. SR', key: 'srNumber', width: 16 },
] as const;

type WorkbookConstructor = new () => Workbook;

/**
 * Exporta a Excel todos los folios de un certificado, no solo la página visible.
 * `exceljs` se carga con `import()` para que quede fuera del bundle inicial.
 * TODO(Fase 5): si el backend ofrece `GET /certificados/{id}/folios/export`, descargar ese archivo.
 */
@Injectable({ providedIn: 'root' })
export class FolioExportService {
  private readonly repository = inject(CertificatesRepository);
  private readonly document = inject(DOCUMENT);

  /** Descarga `folios-<id>-<yyyy-MM-dd>.xlsx` y devuelve cuántos folios incluyó. */
  async exportFolios(certificateId: string): Promise<number> {
    const [folios, { Workbook }] = await Promise.all([
      firstValueFrom(this.repository.listAllFolios(certificateId)),
      import('exceljs'),
    ]);
    const workbook = buildFolioWorkbook(Workbook, folios);
    const buffer = await workbook.xlsx.writeBuffer();
    downloadBlob(
      new Blob([buffer as BlobPart], { type: EXCEL_MIME }),
      datedFileName(`folios-${certificateId}`, 'xlsx'),
      this.document,
    );
    return folios.length;
  }
}

/** Arma el libro: encabezado verde fijo, autofiltro, montos en MXN y fechas `dd/mm/yyyy hh:mm`. */
export function buildFolioWorkbook(
  WorkbookCtor: WorkbookConstructor,
  folios: readonly Folio[],
  now: Date = new Date(),
): Workbook {
  const workbook = new WorkbookCtor();
  workbook.creator = 'Gestión Certificados';
  workbook.created = now;
  const sheet = workbook.addWorksheet('Folios', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = FOLIO_EXPORT_COLUMNS.map((column) => ({ ...column }));
  sheet.addRows(
    folios.map((folio) => ({
      code: folio.code,
      certificateId: folio.certificateId,
      amount: folio.amount,
      promotion: folio.promotion,
      subpromotion: folio.subpromotion,
      status: folio.status,
      generatedAt: toExcelDate(folio.generatedAt),
      redeemedAt: toExcelDate(folio.redeemedAt),
      billingAccount: folio.billingAccount ?? null,
      srNumber: folio.srNumber ?? null,
    })),
  );
  sheet.autoFilter = { from: 'A1', to: { row: 1, column: FOLIO_EXPORT_COLUMNS.length } };
  sheet.getColumn('amount').numFmt = '"$"#,##0.00';
  sheet.getColumn('generatedAt').numFmt = 'dd/mm/yyyy hh:mm';
  sheet.getColumn('redeemedAt').numFmt = 'dd/mm/yyyy hh:mm';

  const header = sheet.getRow(1);
  header.height = 24;
  header.font = { name: 'Arial', bold: true, color: { argb: 'FFFFFFFF' } };
  header.alignment = { vertical: 'middle' };
  header.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXCEL_HEADER_ARGB } };
  });
  return workbook;
}

/**
 * Excel guarda fechas sin zona y `exceljs` las escribe en UTC. Se pasan los componentes de la
 * hora local para que la celda muestre la misma hora que la pantalla (México), no la de UTC.
 */
export function toExcelDate(iso: string | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
    ),
  );
}

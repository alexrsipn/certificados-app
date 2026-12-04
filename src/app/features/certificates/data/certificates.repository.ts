import { Observable } from 'rxjs';
import { Page } from '../../../core/pagination/page.model';
import { Certificate, CertificateDraft, CertificateQuery } from './certificate.model';
import { Folio, FolioBatchRequest, FolioQuery, FolioStatusChange } from './folio.model';

/**
 * Acceso a datos de certificados y sus folios. Es el único punto que cambia al conectar el backend:
 * se sustituye `LocalCertificatesRepository` por una implementación `api` en `app.config.ts`.
 * Los IDs, la secuencia de folios, el redondeo y los límites son autoridad del servidor.
 * Los errores de negocio se emiten como `AppError` con mensaje en español.
 */
export abstract class CertificatesRepository {
  abstract list(query: CertificateQuery): Observable<Page<Certificate>>;

  /** Tipos presentes en los datos, para poblar el filtro del listado. */
  abstract types(): Observable<string[]>;

  /** `null` si el certificado no existe. Incluye `folioCounts` para P03. */
  abstract getById(id: string): Observable<Certificate | null>;

  abstract create(draft: CertificateDraft): Observable<Certificate>;

  /** Folios del certificado, filtrados y paginados en el servidor (P04). */
  abstract listFolios(certificateId: string, query: FolioQuery): Observable<Page<Folio>>;

  /** Todos los folios del certificado, para exportar a Excel (o un endpoint de exportación). */
  abstract listAllFolios(certificateId: string): Observable<Folio[]>;

  /** Genera un lote y devuelve los folios creados. */
  abstract generateFolios(certificateId: string, request: FolioBatchRequest): Observable<Folio[]>;

  /**
   * Marca folios `Vigente` del certificado como `Robo / Extravío` o `Caducado`. Atómico: si
   * alguno no cumple, se rechaza el cambio completo con `AppError` (documento base 7.2).
   */
  abstract updateFolioStatus(
    certificateId: string,
    codes: readonly string[],
    status: FolioStatusChange,
  ): Observable<void>;
}

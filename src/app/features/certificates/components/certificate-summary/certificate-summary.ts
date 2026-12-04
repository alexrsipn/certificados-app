import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MxnPipe, formatMxn } from '../../../../shared/pipes/mxn.pipe';
import { MetricCard } from '../../../../shared/ui/metric-card/metric-card';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { Certificate, availableAmount, issuedFolios } from '../../data/certificate.model';
import { folioDistribution } from '../../data/folio-distribution';
import { CERTIFICATE_STATUS_TONE, FOLIO_STATUS_BAR } from '../../data/status-tones';

/** Cuerpo de P03: métricas, información general, distribución y resumen financiero. */
@Component({
  selector: 'app-certificate-summary',
  imports: [DatePipe, DecimalPipe, MxnPipe, MetricCard, StatusBadge],
  templateUrl: './certificate-summary.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class CertificateSummary {
  readonly certificate = input.required<Certificate>();

  protected readonly tones = CERTIFICATE_STATUS_TONE;
  protected readonly bars = FOLIO_STATUS_BAR;

  // TODO(BASE-4): el modelo de saldo sigue pendiente; "utilizado" es lo comprometido al emitir.
  protected readonly available = computed(() => availableAmount(this.certificate()));
  protected readonly issued = computed(() => issuedFolios(this.certificate()));
  protected readonly distribution = computed(() =>
    folioDistribution(this.certificate().folioCounts),
  );

  // TODO(FE-5): 0 decimales en las tarjetas.
  protected readonly totalText = computed(() => formatMxn(this.certificate().totalAmount, 0));
  protected readonly availableText = computed(() => formatMxn(this.available(), 0));
}

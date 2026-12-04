import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MxnPipe } from '../../../../shared/pipes/mxn.pipe';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { Certificate, availableAmount } from '../../data/certificate.model';
import { CERTIFICATE_STATUS_TONE } from '../../data/status-tones';

/** Tabla de P01. La fila navega al detalle; el enlace del ID es el camino de teclado. */
@Component({
  selector: 'app-certificate-table',
  imports: [DatePipe, DecimalPipe, MxnPipe, RouterLink, StatusBadge],
  templateUrl: './certificate-table.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class CertificateTable {
  private readonly router = inject(Router);

  readonly items = input.required<readonly Certificate[]>();

  protected readonly tones = CERTIFICATE_STATUS_TONE;
  protected readonly available = availableAmount;

  protected open(event: MouseEvent, certificate: Certificate): void {
    // El enlace navega solo; seleccionar texto tampoco debe cambiar de página.
    if ((event.target as HTMLElement).closest('a') || window.getSelection()?.toString()) return;
    void this.router.navigate(['/certificados', certificate.id]);
  }
}

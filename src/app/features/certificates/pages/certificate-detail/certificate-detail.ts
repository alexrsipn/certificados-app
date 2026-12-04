import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Marcador. P03, se construye en la Fase 2. */
@Component({
  selector: 'app-certificate-detail',
  templateUrl: './certificate-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificateDetail {}

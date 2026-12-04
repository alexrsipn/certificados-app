import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Marcador. P01, se construye en la Fase 2. */
@Component({
  selector: 'app-certificate-list',
  templateUrl: './certificate-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificateList {}

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Button } from '../../../../shared/ui/button/button';
import { FOLIO_STATUSES, FolioStatus } from '../../data/folio.model';
import { FolioFilterValues } from '../../pages/folio-management/folio-query';

/** Filtros de P04 (folio, estado, Billing Account): se aplican al enviar, no por tecla. */
@Component({
  selector: 'app-folio-filters',
  imports: [ReactiveFormsModule, Button],
  templateUrl: './folio-filters.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class FolioFilters {
  /** Filtros vigentes (los de la URL); rellenan el formulario. */
  readonly value = input.required<FolioFilterValues>();
  /** Certificado de la página, para que el ejemplo del filtro sea uno de sus folios. */
  readonly certificateId = input<string>();
  readonly search = output<FolioFilterValues>();
  readonly cleared = output<void>();

  protected readonly statuses = FOLIO_STATUSES;
  protected readonly codeExample = computed(() => {
    const number = /^CERT-(\d+)$/.exec(this.certificateId() ?? '')?.[1];
    return number ? `Ej. FOL-${number}-000001` : 'Código completo o parcial';
  });
  /** En pantallas < sm los filtros empiezan plegados. */
  protected readonly open = signal(false);
  protected readonly activeCount = computed(() => {
    const { code, status, billingAccount } = this.value();
    return [code, status, billingAccount].filter(Boolean).length;
  });

  protected readonly form = new FormGroup({
    code: new FormControl('', { nonNullable: true }),
    status: new FormControl<FolioStatus | ''>('', { nonNullable: true }),
    billingAccount: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const value = this.value();
      this.form.setValue({
        code: value.code ?? '',
        status: value.status ?? '',
        billingAccount: value.billingAccount ?? '',
      });
    });
  }

  protected submit(): void {
    const { code, status, billingAccount } = this.form.getRawValue();
    this.open.set(false);
    this.search.emit({
      code: code.trim() || undefined,
      status: status || undefined,
      billingAccount: billingAccount.trim() || undefined,
    });
  }

  protected clear(): void {
    this.form.reset();
    this.cleared.emit();
  }
}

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
import { CERTIFICATE_STATUSES, CertificateStatus } from '../../data/certificate.model';
import { CertificateFilterValues } from '../../pages/certificate-list/certificate-query';

type FilterKey = keyof CertificateFilterValues;

/** Filtros de P01: se aplican al enviar, no por tecla. */
@Component({
  selector: 'app-certificate-filters',
  imports: [ReactiveFormsModule, Button],
  templateUrl: './certificate-filters.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class CertificateFilters {
  /** Filtros vigentes (los de la URL); rellenan el formulario. */
  readonly value = input.required<CertificateFilterValues>();
  readonly types = input<readonly string[]>([]);
  readonly search = output<CertificateFilterValues>();
  readonly cleared = output<void>();

  protected readonly statuses = CERTIFICATE_STATUSES;
  /** En pantallas < sm los filtros empiezan plegados. */
  protected readonly open = signal(false);
  protected readonly activeCount = computed(
    () => Object.keys(this.form.controls).filter((key) => this.value()[key as FilterKey]).length,
  );
  /** El tipo de la URL se conserva como opción aunque los tipos aún no carguen. */
  protected readonly typeOptions = computed(() => {
    const selected = this.value().type;
    const types = this.types();
    return selected && !types.includes(selected) ? [...types, selected] : types;
  });

  protected readonly form = new FormGroup({
    id: new FormControl('', { nonNullable: true }),
    promotion: new FormControl('', { nonNullable: true }),
    type: new FormControl('', { nonNullable: true }),
    status: new FormControl<CertificateStatus | ''>('', { nonNullable: true }),
    expiresBefore: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const value = this.value();
      this.form.setValue({
        id: value.id ?? '',
        promotion: value.promotion ?? '',
        type: value.type ?? '',
        status: value.status ?? '',
        expiresBefore: value.expiresBefore ?? '',
      });
    });
  }

  protected submit(): void {
    const { id, promotion, type, status, expiresBefore } = this.form.getRawValue();
    this.open.set(false);
    this.search.emit({
      id: id.trim() || undefined,
      promotion: promotion.trim() || undefined,
      type: type || undefined,
      status: status || undefined,
      expiresBefore: expiresBefore || undefined,
    });
  }

  protected clear(): void {
    this.form.reset();
    this.cleared.emit();
  }
}

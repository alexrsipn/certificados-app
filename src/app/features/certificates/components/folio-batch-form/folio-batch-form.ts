import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MxnPipe } from '../../../../shared/pipes/mxn.pipe';
import { Button } from '../../../../shared/ui/button/button';
import { Certificate, availableAmount } from '../../data/certificate.model';
import {
  FolioBatchField,
  batchTotal,
  maxAmountPerFolio,
  validateFolioBatch,
} from '../../data/folio-batch.rules';
import { FolioBatchRequest } from '../../data/folio.model';

let nextId = 0;

/**
 * Emisión por lote (P04, modo Generar y "Emitir folios adicionales"). Valida en vivo con
 * `validateFolioBatch`; el servidor es la autoridad y su error llega en `serverError`.
 */
@Component({
  selector: 'app-folio-batch-form',
  imports: [ReactiveFormsModule, Button, DecimalPipe, MxnPipe],
  templateUrl: './folio-batch-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class FolioBatchForm {
  readonly certificate = input.required<Certificate>();
  readonly busy = input(false);
  readonly serverError = input<string | null>(null);
  readonly submitted = output<FolioBatchRequest>();

  protected readonly id = `folio-batch-${nextId++}`;
  protected readonly attempted = signal(false);

  protected readonly form = new FormGroup({
    quantity: new FormControl<number | null>(null),
    amountPerFolio: new FormControl<number | null>(null),
  });
  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly request = computed<FolioBatchRequest>(() => ({
    quantity: this.value().quantity ?? NaN,
    amountPerFolio: this.value().amountPerFolio ?? NaN,
  }));
  protected readonly error = computed(() => validateFolioBatch(this.certificate(), this.request()));
  protected readonly total = computed(() => batchTotal(this.request()));
  protected readonly balance = computed(() => availableAmount(this.certificate()));
  protected readonly maxAmount = computed(() =>
    maxAmountPerFolio(this.certificate(), this.request().quantity),
  );

  /** Error visible del campo: en vivo en cuanto se escribe, o al intentar procesar. */
  protected fieldError(field: Exclude<FolioBatchField, 'certificate'>): string | null {
    const error = this.error();
    if (error?.field !== field) return null;
    const control = this.form.controls[field];
    return this.attempted() || control.dirty || control.touched ? error.message : null;
  }

  protected submit(): void {
    this.attempted.set(true);
    if (this.busy() || this.error()) return;
    this.submitted.emit(this.request());
  }
}

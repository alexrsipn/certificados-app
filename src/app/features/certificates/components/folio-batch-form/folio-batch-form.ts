import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MxnPipe } from '../../../../shared/pipes/mxn.pipe';
import { Button } from '../../../../shared/ui/button/button';
import { roundMoney } from '../../../../shared/util/round-money';
import { Certificate, availableAmount } from '../../data/certificate.model';
import {
  FolioBatchField,
  batchTotal,
  maxAmountPerFolio,
  strandedAfterBatch,
  validateFolioBatch,
} from '../../data/folio-batch.rules';
import { FolioBatchRequest } from '../../data/folio.model';

export type FolioBatchStep = 'capture' | 'review';

let nextId = 0;

/**
 * Emisión por lote (P04, modo Generar y "Emitir folios adicionales"). Valida en vivo con
 * `validateFolioBatch`; el servidor es la autoridad y su error llega en `serverError`.
 * Como un lote no se puede eliminar, antes de procesar se muestra un resumen (como P02).
 *
 * Con `actions = 'external'` no pinta sus botones: el modal los pone en su pie y usa
 * `step()`, `canContinue()`, `continue()` y `back()`.
 */
@Component({
  selector: 'app-folio-batch-form',
  imports: [ReactiveFormsModule, Button, DecimalPipe, MxnPipe],
  templateUrl: './folio-batch-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class FolioBatchForm {
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly certificate = input.required<Certificate>();
  readonly busy = input(false);
  readonly serverError = input<string | null>(null);
  readonly actions = input<'inline' | 'external'>('inline');
  readonly submitted = output<FolioBatchRequest>();

  protected readonly id = `folio-batch-${nextId++}`;
  protected readonly attempted = signal(false);
  /** Lote en revisión; `null` mientras se captura. */
  protected readonly review = signal<FolioBatchRequest | null>(null);
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');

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
  protected readonly totalOf = batchTotal;
  protected readonly balance = computed(() => availableAmount(this.certificate()));
  /** Solo con un volumen válido: con uno inválido el máximo no sirve de guía. */
  protected readonly maxAmount = computed(() => {
    const { quantity } = this.request();
    return quantity <= this.certificate().availableFolios
      ? maxAmountPerFolio(this.certificate(), quantity)
      : null;
  });

  readonly step = computed<FolioBatchStep>(() => (this.review() ? 'review' : 'capture'));
  readonly canContinue = computed(() =>
    this.review() ? !this.busy() : !this.busy() && !this.error(),
  );

  constructor() {
    // El botón que cambia de paso desaparece: el foco pasa al resumen para no perderse.
    effect(() => this.summary()?.nativeElement.focus());
  }

  /** Error visible del campo: en vivo en cuanto se escribe, o al intentar continuar. */
  protected fieldError(field: Exclude<FolioBatchField, 'certificate'>): string | null {
    const error = this.error();
    if (error?.field !== field) return null;
    const control = this.form.controls[field];
    return this.attempted() || control.dirty || control.touched ? error.message : null;
  }

  /** Captura → resumen → procesar. Un doble clic en "Revisar" no debe procesar el lote. */
  continue(event?: MouseEvent): void {
    if (this.busy()) return;
    const review = this.review();
    if (review) {
      if ((event?.detail ?? 0) > 1) return;
      this.submitted.emit(review);
      return;
    }
    this.attempted.set(true);
    if (this.error()) return;
    const { quantity, amountPerFolio } = this.request();
    this.review.set({ quantity, amountPerFolio: roundMoney(amountPerFolio) });
  }

  back(): void {
    if (this.busy()) return;
    this.review.set(null);
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus(),
      { injector: this.injector },
    );
  }

  /** Saldo o folios que el lote dejaría sin poder emitirse (aviso, no bloquea). */
  protected stranded(request: FolioBatchRequest) {
    return strandedAfterBatch(this.certificate(), request);
  }

  /** Saldo y folios que quedarían después del lote en revisión. */
  protected remaining(request: FolioBatchRequest): { folios: number; amount: number } {
    return {
      folios: this.certificate().availableFolios - request.quantity,
      amount: Math.max(0, roundMoney(this.balance() - batchTotal(request))),
    };
  }
}

import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { MxnPipe } from '../../../../shared/pipes/mxn.pipe';
import { AppError } from '../../../../shared/models/app-error';
import { Button } from '../../../../shared/ui/button/button';
import { Modal } from '../../../../shared/ui/modal/modal';
import { todayIso } from '../../../../shared/util/date';
import { CERTIFICATE_TYPES, Certificate, CertificateDraft } from '../../data/certificate.model';
import {
  DESCRIPTION_MAX_LENGTH,
  hasAtMostTwoDecimals,
  isFutureDate,
  parseRpts,
  validateCertificateDraft,
} from '../../data/certificate.rules';
import { CertificatesRepository } from '../../data/certificates.repository';

type FieldName =
  | 'promotion'
  | 'subpromotion'
  | 'type'
  | 'expiresAt'
  | 'totalAmount'
  | 'totalFolios'
  | 'description'
  | 'rpts';

/** Mensajes por campo. La regla definitiva es `validateCertificateDraft` y, al final, el servidor. */
const FIELD_ERRORS: Record<FieldName, string> = {
  promotion: 'Escribe el nombre de la promoción.',
  subpromotion: 'Escribe el nombre de la subpromoción.',
  type: 'Selecciona un tipo.',
  expiresAt: 'Elige una fecha posterior a hoy.',
  totalAmount: 'Escribe un monto mayor a 0, con máximo 2 decimales.',
  totalFolios: 'Escribe un número entero de 1 o más.',
  description: 'Escribe una descripción.',
  rpts: 'Escribe al menos un RPT.',
};

const notBlank = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  value.trim() ? null : { blank: true };

const futureDate = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  value && isFutureDate(value) ? null : { future: true };

const amount = ({ value }: AbstractControl<number | null>): ValidationErrors | null =>
  value !== null && value > 0 && hasAtMostTwoDecimals(value) ? null : { amount: true };

const folios = ({ value }: AbstractControl<number | null>): ValidationErrors | null =>
  value !== null && Number.isInteger(value) && value >= 1 ? null : { folios: true };

const rpts = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  parseRpts(value).length ? null : { rpts: true };

/**
 * P02 · Generar certificado (modal sobre P01). El ID lo asigna el servidor. Como el alta no se
 * puede editar, antes de guardar se muestra un resumen para revisarlo.
 */
@Component({
  selector: 'app-certificate-form-modal',
  imports: [ReactiveFormsModule, Button, DatePipe, DecimalPipe, Modal, MxnPipe],
  templateUrl: './certificate-form-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificateFormModal {
  private readonly repository = inject(CertificatesRepository);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  readonly closed = output<void>();
  readonly created = output<Certificate>();

  protected readonly types = CERTIFICATE_TYPES;
  protected readonly descriptionMax = DESCRIPTION_MAX_LENGTH;
  protected readonly minDate = tomorrowIso();
  protected readonly errors = FIELD_ERRORS;
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly serverError = signal<AppError | null>(null);
  /** Datos en revisión; `null` mientras se capturan. */
  protected readonly review = signal<CertificateDraft | null>(null);
  private readonly alert = viewChild<ElementRef<HTMLElement>>('alert');
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');

  // TODO(BASE): campos obligatorios y catálogo de tipos por validar con producto.
  protected readonly form = new FormGroup({
    promotion: new FormControl('', { nonNullable: true, validators: notBlank }),
    subpromotion: new FormControl('', { nonNullable: true, validators: notBlank }),
    type: new FormControl('', { nonNullable: true, validators: Validators.required }),
    expiresAt: new FormControl('', { nonNullable: true, validators: futureDate }),
    totalAmount: new FormControl<number | null>(null, amount),
    totalFolios: new FormControl<number | null>(null, folios),
    description: new FormControl('', { nonNullable: true, validators: notBlank }),
    rpts: new FormControl('', { nonNullable: true, validators: rpts }),
    validateAddress: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    // El aviso de error recibe el foco para que quede a la vista.
    effect(() => {
      if (this.serverError()) this.alert()?.nativeElement.focus();
    });
    // El botón que cambia de paso desaparece: sin esto el foco saldría del modal.
    effect(() => this.summary()?.nativeElement.focus());
  }

  protected invalid(name: FieldName): boolean {
    const control = this.form.controls[name];
    return (this.submitted() || control.touched) && control.invalid;
  }

  protected close(): void {
    if (!this.saving()) this.closed.emit();
  }

  /** Primer paso: valida y muestra el resumen. */
  protected submit(): void {
    if (this.saving()) return;
    this.submitted.set(true);
    this.serverError.set(null);
    if (this.form.invalid) {
      this.focusFirstInvalid();
      return;
    }

    const draft = this.draft();
    const error = validateCertificateDraft(draft);
    if (error) {
      this.serverError.set(new AppError(error));
      return;
    }
    this.review.set(draft);
  }

  protected back(): void {
    this.serverError.set(null);
    this.review.set(null);
    afterNextRender(() => document.getElementById('certificate-promotion')?.focus(), {
      injector: this.injector,
    });
  }

  /** Segundo paso. Un doble clic en "Revisar" cae sobre este botón y no debe confirmar. */
  protected confirm(event: MouseEvent): void {
    const draft = this.review();
    if (!draft || this.saving() || event.detail > 1) return;

    this.serverError.set(null);
    this.saving.set(true);
    this.repository
      .create(draft)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (certificate) => this.created.emit(certificate),
        error: (failure: unknown) =>
          this.serverError.set(
            failure instanceof AppError
              ? failure
              : new AppError('No pudimos guardar el certificado. Intenta de nuevo.'),
          ),
      });
  }

  private draft(): CertificateDraft {
    const value = this.form.getRawValue();
    return {
      promotion: value.promotion.trim(),
      subpromotion: value.subpromotion.trim(),
      type: value.type,
      expiresAt: value.expiresAt,
      totalAmount: value.totalAmount ?? 0,
      totalFolios: value.totalFolios ?? 0,
      description: value.description.trim(),
      authorizedRpts: parseRpts(value.rpts),
      validateAddress: value.validateAddress,
    };
  }

  private focusFirstInvalid(): void {
    const name = Object.entries(this.form.controls).find(([, control]) => control.invalid)?.[0];
    if (name) document.getElementById(`certificate-${name}`)?.focus();
  }
}

function tomorrowIso(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return todayIso(date);
}

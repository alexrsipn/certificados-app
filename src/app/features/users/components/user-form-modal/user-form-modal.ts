import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { SessionStore } from '../../../../core/auth/session.store';
import { AppError } from '../../../../shared/models/app-error';
import { Button } from '../../../../shared/ui/button/button';
import { Modal } from '../../../../shared/ui/modal/modal';
import {
  ManagedUser,
  USER_ROLES,
  USER_STATUSES,
  UserRole,
  UserStatus,
} from '../../data/user.model';
import { DUPLICATE_EMAIL_MESSAGE, LAST_ADMIN_MESSAGE, isValidEmail } from '../../data/user.rules';
import { UsersRepository } from '../../data/users.repository';

const notBlank = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  value.trim() ? null : { blank: true };

const email = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  isValidEmail(value) ? null : { email: true };

const required = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  value ? null : { required: true };

/** Qué otorga cada rol (PRODUCT.md, "Users"). */
const ROLE_HELP: Readonly<Record<UserRole, string>> = {
  USUARIO: 'Consulta certificados y folios, y exporta a Excel.',
  ADMIN: 'Además crea certificados, administra folios y usuarios.',
};

/**
 * P06 · Nuevo usuario y P07 · Modificar usuario (modales sobre P05). Con `user` es la
 * modificación: el correo queda de solo lectura y se muestran los datos de auditoría.
 * Cambiar el rol o estatus propio pide escribir el correo de la cuenta antes de guardar.
 * TODO(FE-2): contraseña inicial pendiente de definir; no hay campo.
 */
@Component({
  selector: 'app-user-form-modal',
  imports: [ReactiveFormsModule, Button, DatePipe, Modal],
  templateUrl: './user-form-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormModal implements OnInit {
  private readonly repository = inject(UsersRepository);
  private readonly destroyRef = inject(DestroyRef);

  /** Usuario a modificar; `null` para el alta. */
  readonly user = input<ManagedUser | null>(null);
  readonly closed = output<void>();
  readonly saved = output<ManagedUser>();

  /** Orden del draft: USUARIO primero. */
  protected readonly roles: readonly UserRole[] = ['USUARIO', 'ADMIN'];
  protected readonly statuses = USER_STATUSES;
  protected readonly saving = signal(false);
  protected readonly serverError = signal<AppError | null>(null);
  private readonly session = inject(SessionStore);
  protected readonly roleHelp = ROLE_HELP;
  /** Paso de confirmación para cambios al propio acceso. */
  protected readonly confirming = signal(false);
  protected readonly confirmation = new FormControl('', { nonNullable: true });
  private readonly typed = toSignal(this.confirmation.valueChanges, { initialValue: '' });
  protected readonly confirmed = computed(
    () => this.typed().trim().toLowerCase() === this.user()?.email.toLowerCase(),
  );
  protected readonly emailTaken = signal(false);
  private readonly confirmInput = viewChild<ElementRef<HTMLInputElement>>('confirmInput');
  private readonly alert = viewChild<ElementRef<HTMLElement>>('alert');

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: notBlank }),
    email: new FormControl('', { nonNullable: true, validators: email }),
    role: new FormControl<UserRole | ''>('', { nonNullable: true, validators: required }),
    status: new FormControl<UserStatus>('Activo', { nonNullable: true }),
  });

  constructor() {
    // El aviso de error recibe el foco para que quede a la vista.
    effect(() => this.alert()?.nativeElement.focus());
    effect(() => this.confirmInput()?.nativeElement.focus());
    this.form.controls.email.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.emailTaken.set(false));
  }

  protected get isSelf(): boolean {
    return !!this.user() && this.user()?.id === this.session.user()?.id;
  }

  /** En la modificación, sin cambios no se guarda: reescribiría la auditoría. */
  protected get unchanged(): boolean {
    const user = this.user();
    if (!user) return false;
    const { name, role, status } = this.form.getRawValue();
    return name.trim() === user.name && role === user.role && status === user.status;
  }

  protected get accessChanged(): boolean {
    const user = this.user();
    const { role, status } = this.form.getRawValue();
    return !!user && (role !== user.role || status !== user.status);
  }

  /** Consecuencias de lo elegido, antes de guardar. */
  protected get warnings(): string[] {
    const user = this.user();
    const { role, status } = this.form.getRawValue();
    const warnings: string[] = [];
    if (status === 'Inactivo' && user?.status !== 'Inactivo') {
      warnings.push(
        this.isSelf
          ? 'Se cerrará tu sesión y no podrás volver a entrar.'
          : 'No podrá iniciar sesión.',
      );
    }
    if (role === 'USUARIO' && user?.role === 'ADMIN' && this.isSelf) {
      warnings.push('Perderás el acceso a la gestión de usuarios.');
    }
    if (role === 'ADMIN' && user?.role !== 'ADMIN') {
      warnings.push('Tendrá permisos de administración.');
    }
    return warnings;
  }

  protected back(): void {
    this.confirming.set(false);
  }

  ngOnInit(): void {
    const user = this.user();
    if (!user) return;
    const { name, email, role, status } = user;
    this.form.setValue({ name, email, role, status });
    // El correo no se modifica: no se valida ni se envía.
    this.form.controls.email.disable();
  }

  protected invalid(name: 'name' | 'email'): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }

  protected close(): void {
    if (!this.saving()) this.closed.emit();
  }

  protected submit(): void {
    const { name, email, role, status } = this.form.getRawValue();
    if (this.saving() || this.form.invalid || this.unchanged || !role) return;
    if (this.isSelf && this.accessChanged) {
      if (!this.confirming()) {
        this.confirmation.setValue('');
        this.serverError.set(null);
        this.confirming.set(true);
        return;
      }
      if (!this.confirmed()) return;
    }

    const user = this.user();
    const request = user
      ? this.repository.update(user.id, { name, role, status })
      : this.repository.create({ name, email, role, status });

    this.serverError.set(null);
    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => this.saved.emit(result),
        error: (failure: unknown) => this.fail(failure),
      });
  }

  private fail(failure: unknown): void {
    this.confirming.set(false);
    const error =
      failure instanceof AppError
        ? failure
        : new AppError('No pudimos guardar el usuario. Intenta de nuevo.');
    // El correo repetido se muestra en su campo. El repositorio `api` debe usar el mismo mensaje.
    if (error.message === DUPLICATE_EMAIL_MESSAGE) {
      this.emailTaken.set(true);
      document.getElementById('user-email')?.focus();
      return;
    }
    this.serverError.set(
      error.message === LAST_ADMIN_MESSAGE
        ? new AppError(`${error.message} Asigna antes el rol ADMIN a otra cuenta activa.`)
        : error,
    );
  }
}

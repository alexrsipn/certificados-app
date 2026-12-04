import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  effect,
  inject,
  input,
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
} from '@angular/forms';
import { finalize } from 'rxjs';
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
import { isValidEmail } from '../../data/user.rules';
import { UsersRepository } from '../../data/users.repository';

const notBlank = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  value.trim() ? null : { blank: true };

const email = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  isValidEmail(value) ? null : { email: true };

const required = ({ value }: AbstractControl<string>): ValidationErrors | null =>
  value ? null : { required: true };

/**
 * P06 · Nuevo usuario y P07 · Modificar usuario (modales sobre P05). Con `user` es la
 * modificación: el correo queda de solo lectura y se muestran los datos de auditoría.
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
    if (this.saving() || this.form.invalid || !role) return;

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
        error: (failure: unknown) =>
          this.serverError.set(
            failure instanceof AppError
              ? failure
              : new AppError('No pudimos guardar el usuario. Intenta de nuevo.'),
          ),
      });
  }
}

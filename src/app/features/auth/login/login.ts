import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService, HOME_PATH } from '../../../core/auth/auth.service';
import { safeReturnUrl } from '../../../core/auth/return-url';
import { AppError } from '../../../shared/models/app-error';
import { Button } from '../../../shared/ui/button/button';
import { SignatureStripe } from '../../../shared/ui/signature-stripe/signature-stripe';

/** TODO(FE-2): recuperación de contraseña y contacto sin definir; solo se informa. */
export const FORGOT_PASSWORD_MESSAGE = 'Para restablecer tu contraseña, contacta al administrador.';
export const CONTACT_ADMIN_MESSAGE =
  'Solicita ayuda al administrador del portal para recuperar tu acceso.';

/** P00 · Inicio de sesión. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Button, SignatureStripe],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    // TODO(FE-1): qué hace "Recordar sesión" depende del mecanismo de sesión.
    rememberSession: new FormControl(false, { nonNullable: true }),
  });
  protected readonly loading = signal(false);
  protected readonly submitted = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly help = signal<string | null>(null);

  protected readonly forgotPasswordMessage = FORGOT_PASSWORD_MESSAGE;
  protected readonly contactAdminMessage = CONTACT_ADMIN_MESSAGE;

  constructor() {
    // Al corregir los datos, el error del intento anterior deja de aplicar.
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.error.set(null));
  }

  protected invalid(name: 'email' | 'password'): boolean {
    return this.submitted() && this.form.controls[name].invalid;
  }

  protected submit(): void {
    if (this.loading()) return;
    this.submitted.set(true);
    this.help.set(null);
    this.error.set(null);
    if (this.form.invalid) {
      const first = this.form.controls.email.invalid ? '#email' : '#password';
      this.host.nativeElement.querySelector<HTMLElement>(first)?.focus();
      return;
    }

    this.loading.set(true);
    this.auth
      .login(this.form.getRawValue())
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          void this.router.navigateByUrl(safeReturnUrl(returnUrl) ?? HOME_PATH);
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof AppError
              ? error.message
              : 'No pudimos iniciar sesión. Intenta de nuevo.',
          ),
      });
  }
}

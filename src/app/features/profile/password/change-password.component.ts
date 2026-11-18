import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../profile.service';

/** La confirmación debe coincidir y la nueva debe ser distinta de la actual. */
const passwordRulesValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const current = group.get('currentPassword')?.value;
  const next = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  const errors: ValidationErrors = {};
  if (next && confirm && next !== confirm) errors['passwordsMismatch'] = true;
  if (current && next && current === next) errors['sameAsCurrent'] = true;
  return Object.keys(errors).length ? errors : null;
};

@Component({
  selector: 'app-change-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './change-password.component.html',
})
export class ChangePasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);

  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly showPasswords = signal(false);

  readonly form = new FormGroup(
    {
      currentPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      newPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordRulesValidator },
  );

  get currentControl() {
    return this.form.controls.currentPassword;
  }

  get newControl() {
    return this.form.controls.newPassword;
  }

  get confirmControl() {
    return this.form.controls.confirmPassword;
  }

  togglePasswords(): void {
    this.showPasswords.update((value) => !value);
  }

  currentError(): string {
    const ctrl = this.currentControl;
    if (!ctrl.errors || (!ctrl.dirty && !ctrl.touched)) return '';
    return 'Escribe tu contraseña actual';
  }

  newError(): string {
    const ctrl = this.newControl;
    if (!ctrl.dirty && !ctrl.touched) return '';
    if (ctrl.errors?.['required']) return 'Escribe la nueva contraseña';
    if (ctrl.errors?.['minlength']) return 'Debe tener al menos 8 caracteres';
    if (ctrl.errors?.['maxlength']) return 'No puede tener más de 128 caracteres';
    if (this.form.hasError('sameAsCurrent')) return 'Debe ser distinta de la actual';
    return '';
  }

  confirmError(): string {
    const ctrl = this.confirmControl;
    if (!ctrl.dirty && !ctrl.touched) return '';
    if (ctrl.errors?.['required']) return 'Repite la nueva contraseña';
    if (this.form.hasError('passwordsMismatch')) return 'Las contraseñas no coinciden';
    return '';
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword } = this.form.getRawValue();
    this.isSaving.set(true);

    this.profileService.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.form.reset();
        this.successMessage.set(
          'Tu contraseña se cambió. La próxima vez inicia sesión con la nueva.',
        );
      },
      error: (err: HttpErrorResponse) => {
        this.isSaving.set(false);
        // 401 = token vencido. Si la contraseña actual está mal, el backend responde 400.
        if (err.status === 401 || err.status === 404) {
          this.auth.logout();
          return;
        }
        if (err.status === 0) {
          this.errorMessage.set('No se pudo conectar con el servidor.');
          return;
        }
        const msg: unknown = err.error?.message;
        this.errorMessage.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : typeof msg === 'string'
              ? msg
              : 'No se pudo cambiar la contraseña.',
        );
      },
    });
  }
}

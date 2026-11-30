import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { NgOptimizedImage } from '@angular/common';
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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

const matchingPasswordsValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  return password && confirmPassword && password !== confirmPassword
    ? { passwordsMismatch: true }
    : null;
};

@Component({
  imports: [ReactiveFormsModule, RouterLink, NgOptimizedImage],
  selector: 'app-register',
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

  readonly routes = signal<{ id: string; code: string; name: string }[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  readonly registerForm = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      isDriver: new FormControl(false, { nonNullable: true }),
      routeId: new FormControl('', { nonNullable: true }),
      acceptTerms: new FormControl(false, {
        nonNullable: true,
        validators: [Validators.requiredTrue],
      }),
    },
    { validators: matchingPasswordsValidator },
  );

  get nameControl() {
    return this.registerForm.controls.name;
  }

  get emailControl() {
    return this.registerForm.controls.email;
  }

  get passwordControl() {
    return this.registerForm.controls.password;
  }

  get confirmPasswordControl() {
    return this.registerForm.controls.confirmPassword;
  }

  get acceptTermsControl() {
    return this.registerForm.controls.acceptTerms;
  }

  nameError(): string {
    const control = this.nameControl;
    if (!control.errors || (!control.dirty && !control.touched)) return '';
    if (control.errors['required']) return 'El nombre es requerido';
    if (control.errors['minlength']) return 'El nombre debe tener al menos 2 caracteres';
    if (control.errors['maxlength']) return 'El nombre no puede superar 80 caracteres';
    return 'Ingresa un nombre válido';
  }

  emailError(): string {
    const control = this.emailControl;
    if (!control.errors || (!control.dirty && !control.touched)) return '';
    if (control.errors['required']) return 'El correo electrónico es requerido';
    if (control.errors['email']) return 'Ingresa un correo electrónico válido';
    return 'Correo electrónico no válido';
  }

  passwordError(): string {
    const control = this.passwordControl;
    if (!control.errors || (!control.dirty && !control.touched)) return '';
    if (control.errors['required']) return 'La contraseña es requerida';
    if (control.errors['minlength']) return 'La contraseña debe tener al menos 8 caracteres';
    if (control.errors['maxlength']) return 'La contraseña no puede superar 128 caracteres';
    return 'Contraseña no válida';
  }

  confirmPasswordError(): string {
    const control = this.confirmPasswordControl;
    if (this.registerForm.hasError('passwordsMismatch')) return 'Las contraseñas no coinciden';
    if (!control.errors || (!control.dirty && !control.touched)) return '';
    if (control.errors['required']) return 'Confirma tu contraseña';
    return 'Las contraseñas no coinciden';
  }

  termsError(): string {
    const control = this.acceptTermsControl;
    if (!control.errors || (!control.dirty && !control.touched)) return '';
    return 'Debes aceptar los términos y condiciones para registrarte';
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword.update((visible) => !visible);
  }

  constructor() {
    this.loadRoutes();
  }

  private loadRoutes(): void {
    inject(HttpClient)
      .get<unknown>(`${environment.apiUrl}/routes`)
      .subscribe((res) => {
        const r = res as { data?: unknown; items?: unknown };
        const list = (Array.isArray(res) ? res : (r.data ?? r.items ?? [])) as {
          id: string;
          code: string;
          name: string;
        }[];
        this.routes.set(list);
      });
  }

  onSubmit(): void {
    this.errorMessage.set(null);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { name, email, password, isDriver, routeId } = this.registerForm.getRawValue();
    if (isDriver && !routeId) {
      this.errorMessage.set('Elige la ruta que manejas.');
      return;
    }
    this.isLoading.set(true);

    const data = isDriver
      ? { name, email, password, role: 'DRIVER' as const, routeId }
      : { name, email, password };
    this.authService.register(data).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigateByUrl(isDriver ? '/conductor' : this.returnUrl || '/home');
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 409) {
      return 'Ya existe una cuenta con ese correo.';
    }

    const message = error.error?.message;
    if (message) {
      return Array.isArray(message) ? message.join(', ') : message;
    }

    return 'Ocurrió un error al crear la cuenta. Por favor intenta más tarde.';
  }
}

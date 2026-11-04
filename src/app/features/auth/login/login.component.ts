import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NgOptimizedImage } from '@angular/common';

@Component({
  imports: [ReactiveFormsModule, RouterLink, NgOptimizedImage],
  selector: 'app-login',
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);

  readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  get emailControl() {
    return this.loginForm.get('email');
  }

  get passwordControl() {
    return this.loginForm.get('password');
  }

  emailError(): string {
    const ctrl = this.emailControl;
    if (!ctrl || !ctrl.errors || (!ctrl.dirty && !ctrl.touched)) return '';
    if (ctrl.errors['required']) return 'El correo electrónico es requerido';
    if (ctrl.errors['email']) return 'Ingresa un correo electrónico válido';
    return 'Correo electrónico no válido';
  }

  passwordError(): string {
    const ctrl = this.passwordControl;
    if (!ctrl || !ctrl.errors || (!ctrl.dirty && !ctrl.touched)) return '';
    if (ctrl.errors['required']) return 'La contraseña es requerida';
    return 'Contraseña no válida';
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((val) => !val);
  }

  onSubmit(): void {
    this.errorMessage.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    const credentials = this.loginForm.getRawValue();

    this.authService.login(credentials).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigateByUrl(this.returnUrl || '/home');
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        if (err.status === 401) {
          this.errorMessage.set('Correo o contraseña incorrectos.');
        } else if (err.error?.message) {
          const msg = err.error.message;
          this.errorMessage.set(Array.isArray(msg) ? msg.join(', ') : msg);
        } else {
          this.errorMessage.set(
            'Ocurrió un error al intentar iniciar sesión. Por favor intenta más tarde.',
          );
        }
      },
    });
  }
}

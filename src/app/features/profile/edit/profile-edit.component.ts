import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../profile.service';

/** Teléfono: 8 a 15 dígitos, puede empezar con + y llevar espacios o guiones. */
const PHONE_PATTERN = /^\+?[\d\s-]{8,20}$/;

@Component({
  selector: 'app-profile-edit',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './profile-edit.component.html',
})
export class ProfileEditComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);

  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
    }),
    phoneNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(PHONE_PATTERN)],
    }),
  });

  get nameControl() {
    return this.form.controls.name;
  }

  get phoneControl() {
    return this.form.controls.phoneNumber;
  }

  ngOnInit(): void {
    const current = this.auth.currentUser();
    if (current) this.fill(current);

    // Trae los datos más recientes del servidor (incluye el teléfono)
    this.profileService.getMe().subscribe({
      next: (user) => {
        if (!this.form.dirty) this.fill(user);
      },
      error: (err: HttpErrorResponse) => this.handleSessionError(err),
    });
  }

  nameError(): string {
    const ctrl = this.nameControl;
    if (!ctrl.errors || (!ctrl.dirty && !ctrl.touched)) return '';
    if (ctrl.errors['required']) return 'El nombre es requerido';
    return 'El nombre debe tener entre 2 y 80 caracteres';
  }

  phoneError(): string {
    const ctrl = this.phoneControl;
    if (!ctrl.errors || (!ctrl.dirty && !ctrl.touched)) return '';
    return 'El teléfono debe tener entre 8 y 15 dígitos (puede empezar con +)';
  }

  onSubmit(): void {
    this.errorMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, phoneNumber } = this.form.getRawValue();
    this.isSaving.set(true);

    this.profileService
      .updateMe({ name: name.trim(), phoneNumber: phoneNumber.trim() || null })
      .subscribe({
        next: (user) => {
          this.isSaving.set(false);
          this.auth.updateCurrentUser(user);
          this.router.navigate(['/profile']);
        },
        error: (err: HttpErrorResponse) => {
          this.isSaving.set(false);
          if (this.handleSessionError(err)) return;
          this.errorMessage.set(messageFrom(err, 'No se pudo guardar tu perfil.'));
        },
      });
  }

  private fill(user: User): void {
    this.form.setValue({
      name: user.name ?? user.fullName ?? '',
      phoneNumber: user.phoneNumber ?? '',
    });
  }

  /** Token vencido o usuario inexistente: la sesión ya no sirve. */
  private handleSessionError(err: HttpErrorResponse): boolean {
    if (err.status === 401 || err.status === 404) {
      this.auth.logout();
      return true;
    }
    return false;
  }
}

function messageFrom(err: HttpErrorResponse, fallback: string): string {
  if (err.status === 0) return 'No se pudo conectar con el servidor.';
  const msg: unknown = err.error?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  return typeof msg === 'string' ? msg : fallback;
}

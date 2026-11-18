import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../profile.service';
import { ChangePasswordComponent } from './change-password.component';

describe('ChangePasswordComponent', () => {
  const changePassword = vi.fn();
  const logout = vi.fn();

  beforeEach(async () => {
    changePassword.mockReset();
    logout.mockReset();
    await TestBed.configureTestingModule({
      imports: [ChangePasswordComponent],
      providers: [
        { provide: AuthService, useValue: { logout } },
        { provide: ProfileService, useValue: { changePassword } },
        provideRouter([]),
      ],
    }).compileComponents();
  });

  function fill(current: string, next: string, confirm: string) {
    const fixture = TestBed.createComponent(ChangePasswordComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.setValue({
      currentPassword: current,
      newPassword: next,
      confirmPassword: confirm,
    });
    return fixture.componentInstance;
  }

  it('envía la actual y la nueva, y muestra que se cambió', () => {
    changePassword.mockReturnValue(of(undefined));
    const component = fill('secreto123', 'nuevaClave456', 'nuevaClave456');

    component.onSubmit();

    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'secreto123',
      newPassword: 'nuevaClave456',
    });
    expect(component.successMessage()).toContain('se cambió');
    expect(component.form.getRawValue().newPassword).toBe('');
  });

  it('no envía si la confirmación no coincide, es corta o es igual a la actual', () => {
    fill('secreto123', 'nuevaClave456', 'otraClave789').onSubmit();
    fill('secreto123', 'corta', 'corta').onSubmit();
    fill('secreto123', 'secreto123', 'secreto123').onSubmit();

    expect(changePassword).not.toHaveBeenCalled();
  });

  it('muestra el mensaje del backend si la contraseña actual está mal, sin cerrar la sesión', () => {
    changePassword.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'La contraseña actual no es correcta' },
          }),
      ),
    );
    const component = fill('equivocada1', 'nuevaClave456', 'nuevaClave456');

    component.onSubmit();

    expect(component.errorMessage()).toBe('La contraseña actual no es correcta');
    expect(logout).not.toHaveBeenCalled();
  });

  it('cierra la sesión si el token ya no sirve', () => {
    changePassword.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));

    fill('secreto123', 'nuevaClave456', 'nuevaClave456').onSubmit();

    expect(logout).toHaveBeenCalled();
  });
});

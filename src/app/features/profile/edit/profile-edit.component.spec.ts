import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../profile.service';
import { ProfileEditComponent } from './profile-edit.component';

const user: User = {
  id: 'user-1',
  name: 'Ana Martínez',
  email: 'ana@example.com',
  phoneNumber: '77778888',
  role: 'PASSENGER',
};

describe('ProfileEditComponent', () => {
  const updateMe = vi.fn();
  const updateCurrentUser = vi.fn();

  beforeEach(async () => {
    updateMe.mockReset();
    updateCurrentUser.mockReset();
    await TestBed.configureTestingModule({
      imports: [ProfileEditComponent],
      providers: [
        {
          provide: AuthService,
          useValue: { currentUser: () => user, logout: vi.fn(), updateCurrentUser },
        },
        { provide: ProfileService, useValue: { getMe: () => of(user), updateMe } },
        provideRouter([]),
      ],
    }).compileComponents();
  });

  it('carga los datos actuales en el formulario', () => {
    const fixture = TestBed.createComponent(ProfileEditComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      name: 'Ana Martínez',
      phoneNumber: '77778888',
    });
  });

  it('guarda con PATCH, actualiza la sesión y vuelve al perfil; teléfono vacío se envía como null', () => {
    const updated = { ...user, name: 'Ana M.', phoneNumber: null };
    updateMe.mockReturnValue(of(updated));
    const fixture = TestBed.createComponent(ProfileEditComponent);
    fixture.detectChanges();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance.form.setValue({ name: '  Ana M.  ', phoneNumber: '' });
    fixture.componentInstance.onSubmit();

    expect(updateMe).toHaveBeenCalledWith({ name: 'Ana M.', phoneNumber: null });
    expect(updateCurrentUser).toHaveBeenCalledWith(updated);
    expect(navigate).toHaveBeenCalledWith(['/profile']);
  });

  it('no envía si el teléfono no es válido', () => {
    const fixture = TestBed.createComponent(ProfileEditComponent);
    fixture.detectChanges();

    fixture.componentInstance.form.setValue({ name: 'Ana', phoneNumber: '123' });
    fixture.componentInstance.onSubmit();

    expect(updateMe).not.toHaveBeenCalled();
  });

  it('muestra el mensaje del backend si rechaza los datos', () => {
    updateMe.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: ['El nombre debe tener entre 2 y 80 caracteres'] },
          }),
      ),
    );
    const fixture = TestBed.createComponent(ProfileEditComponent);
    fixture.detectChanges();

    fixture.componentInstance.onSubmit();

    expect(fixture.componentInstance.errorMessage()).toBe(
      'El nombre debe tener entre 2 y 80 caracteres',
    );
  });
});

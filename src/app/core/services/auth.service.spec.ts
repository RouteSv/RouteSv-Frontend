import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthResponse, User } from '../models/user.model';
import { AuthService } from './auth.service';

const user: User = {
  id: 'user-1',
  email: 'maria@example.com',
  name: 'María López',
  role: 'PASSENGER',
};

const authResponse: AuthResponse = {
  user,
  accessToken: 'token-123',
};

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate: vi.fn() } },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('inicia sesión, guarda la sesión y expone el usuario autenticado', () => {
    service.login({ email: user.email, password: 'secreto123' }).subscribe((response) => {
      expect(response).toEqual(authResponse);
      expect(service.currentUser()).toEqual({ ...user, fullName: user.name });
      expect(service.token()).toBe('token-123');
      expect(service.isAuthenticated()).toBe(true);
    });

    const request = httpTesting.expectOne(`${environment.apiUrl}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: user.email, password: 'secreto123' });
    request.flush(authResponse);

    expect(JSON.parse(localStorage.getItem('routesv_user') ?? '{}')).toEqual({
      ...user,
      fullName: user.name,
    });
    expect(localStorage.getItem('routesv_token')).toBe('token-123');
  });

  it('registra una cuenta usando el contrato del backend', () => {
    service.register({ name: user.name, email: user.email, password: 'secreto123' }).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/auth/register`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: user.name,
      email: user.email,
      password: 'secreto123',
    });
    request.flush(authResponse);

    expect(service.isAuthenticated()).toBe(true);
  });

  it('limpia la sesión al cerrar sesión', () => {
    service.setSession(authResponse);

    service.logout();

    expect(service.currentUser()).toBeNull();
    expect(service.token()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('routesv_user')).toBeNull();
    expect(localStorage.getItem('routesv_token')).toBeNull();
  });
});

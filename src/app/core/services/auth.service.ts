import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginCredentials, RegisterData, User } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  readonly currentUser = signal<User | null>({
    id: 'u-1',
    email: 'ana@routesv.sv',
    fullName: 'Ana',
    role: 'passenger',
  });
  readonly token = signal<string | null>('mock-jwt-token');

  readonly isAuthenticated = computed(() => !!this.currentUser());

  login(credentials: LoginCredentials) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials);
  }

  register(data: RegisterData) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, data);
  }

  setSession(authData: AuthResponse): void {
    this.currentUser.set(authData.user);
    this.token.set(authData.token);
  }

  logout(): void {
    this.currentUser.set(null);
    this.token.set(null);
  }
}

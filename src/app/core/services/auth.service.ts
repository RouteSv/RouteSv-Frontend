import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginCredentials, RegisterData, User } from '../models/user.model';

const STORAGE_KEY_USER = 'routesv_user';
const STORAGE_KEY_TOKEN = 'routesv_token';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private readonly _currentUser = signal<User | null>(this.getStoredUser());
  private readonly _accessToken = signal<string | null>(this.getStoredToken());

  readonly currentUser = this._currentUser.asReadonly();
  readonly token = this._accessToken.asReadonly();
  readonly isAuthenticated = computed(() => !!this._currentUser() && !!this._accessToken());

  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => this.setSession(response)),
    );
  }

  register(data: RegisterData): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, data).pipe(
      tap((response) => this.setSession(response)),
    );
  }

  setSession(authData: AuthResponse): void {
    const normalizedUser: User = {
      ...authData.user,
      fullName: authData.user.name ?? authData.user.fullName,
    };

    this._currentUser.set(normalizedUser);
    this._accessToken.set(authData.accessToken);

    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(normalizedUser));
      localStorage.setItem(STORAGE_KEY_TOKEN, authData.accessToken);
    } catch {
      // Manejo de fallo si localStorage no está disponible
    }
  }

  /** Reemplaza los datos del usuario en sesión (por ejemplo, después de editar el perfil). */
  updateCurrentUser(user: User): void {
    const normalizedUser: User = { ...user, fullName: user.name ?? user.fullName };
    this._currentUser.set(normalizedUser);

    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(normalizedUser));
    } catch {
      // Manejo de fallo si localStorage no está disponible
    }
  }

  logout(): void {
    this._currentUser.set(null);
    this._accessToken.set(null);

    try {
      localStorage.removeItem(STORAGE_KEY_USER);
      localStorage.removeItem(STORAGE_KEY_TOKEN);
    } catch {
      // Manejo seguro
    }

    this.router.navigate(['/auth/login']);
  }

  private getStoredUser(): User | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_USER);
      if (!stored) return null;
      const parsed = JSON.parse(stored) as User;
      if (parsed && !parsed.fullName && parsed.name) {
        parsed.fullName = parsed.name;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private getStoredToken(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEY_TOKEN);
    } catch {
      return null;
    }
  }
}

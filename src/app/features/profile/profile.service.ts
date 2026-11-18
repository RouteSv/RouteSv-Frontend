import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChangePasswordData, UpdateProfileData, User } from '../../core/models/user.model';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  getMe(): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/me`);
  }

  /** Cambia el nombre y/o el teléfono. Devuelve el usuario actualizado. */
  updateMe(data: UpdateProfileData): Observable<User> {
    return this.http.patch<User>(`${this.baseUrl}/me`, data);
  }

  /** Cambia la contraseña. El backend responde 204 sin cuerpo. */
  changePassword(data: ChangePasswordData): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/me/password`, data);
  }
}

export type UserRole = 'PASSENGER' | 'DRIVER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  fullName?: string; // alias compatible
  phoneNumber?: string | null;
  role: UserRole;
  routeId?: string | null;
  createdAt?: string | Date;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  role?: 'PASSENGER' | 'DRIVER';
  routeId?: string;
}

/** Datos que se pueden editar del perfil (PATCH /auth/me). `null` borra el teléfono. */
export interface UpdateProfileData {
  name?: string;
  phoneNumber?: string | null;
}

/** Cambio de contraseña (PATCH /auth/me/password). */
export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface AuthApiError {
  statusCode: number;
  error?: string;
  message: string | string[];
}

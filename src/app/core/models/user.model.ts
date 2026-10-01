export interface User {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: 'passenger' | 'driver' | 'admin';
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
}

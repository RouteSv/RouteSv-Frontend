import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { Capacitor } from '@capacitor/core';
import { DriverEarningsComponent } from '../driver/driver-earnings.component';
import { ProfileService } from './profile.service';

interface SettingsItem {
  id: string;
  label: string;
  icon: string;
  route?: string;
}

@Component({
  selector: 'app-profile-view',
  imports: [RouterLink, DriverEarningsComponent],
  templateUrl: './profile-view.component.html',
})
export class ProfileViewComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);

  readonly location = signal('San Miguel, SV');
  readonly profile = signal<User | null>(null);
  readonly error = signal<string | null>(null);

  /** Muestra primero lo guardado en sesión y luego lo que responde el servidor. */
  readonly name = computed(
    () => this.profile()?.name ?? this.auth.currentUser()?.fullName ?? '',
  );
  readonly email = computed(
    () => this.profile()?.email ?? this.auth.currentUser()?.email ?? '',
  );
  readonly firstName = computed(() => this.name().split(' ')[0]);
  readonly phoneNumber = computed(
    () => this.profile()?.phoneNumber ?? this.auth.currentUser()?.phoneNumber ?? null,
  );

  /** Conductor: muestra su tarjeta de Dinero ganado (solo en la web). */
  readonly isDriver = computed(
    () => String(this.profile()?.role ?? this.auth.currentUser()?.role ?? '').toLowerCase() === 'driver',
  );

  // Aun hay pendientes: cuando existan sus páginas, se cambian por routerLink
  // En la web no se muestra Cambiar tema (modo oscuro); en la APK sigue igual
  readonly settings: SettingsItem[] = ([
    {
      id: 'payment-methods',
      route: '/profile/payment-methods',
      label: 'Métodos de pago',
      icon: 'M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z',
    },
    {
      id: 'change-password',
      route: '/profile/password',
      label: 'Cambiar contraseña',
      icon: 'M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z',
    },
    {
      id: 'theme',
      label: 'Cambiar tema',
      icon: 'M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z',
    },
    {
      id: 'help',
      route: '/profile/help',
      label: 'Centro de ayuda',
      icon: 'M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z',
    },
    {
      id: 'terms',
      route: '/profile/terms',
      label: 'Términos y condiciones',
      icon: 'M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z',
    },
  ] as SettingsItem[]).filter((item) => item.id !== 'theme' || Capacitor.isNativePlatform());

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.error.set(null);

    this.profileService.getMe().subscribe({
      next: (user) => {
        this.profile.set(user);
        this.auth.updateCurrentUser(user);
      },
      error: (err: HttpErrorResponse) => {
        // Token vencido o usuario inexistente: la sesión ya no sirve
        if (err.status === 401 || err.status === 404) {
          this.auth.logout();
          return;
        }
        this.error.set(
          err.status === 0
            ? 'No se pudo conectar con el servidor.'
            : 'No se pudo actualizar tu perfil.',
        );
      },
    });
  }

  logout(): void {
    this.auth.logout(); 
  }
}
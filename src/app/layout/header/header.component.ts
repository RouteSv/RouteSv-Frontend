import { Component, computed, inject, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  imports: [NgOptimizedImage],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  private readonly authService = inject(AuthService);

  readonly customUsername = input<string | undefined>(undefined, { alias: 'username' });
  readonly location = input<string>('San Miguel, SV');

  readonly username = computed(() => {
    return this.customUsername() ?? this.authService.currentUser()?.fullName ?? 'Pasajero';
  });

  readonly isAuthenticated = this.authService.isAuthenticated;

  logout(): void {
    this.authService.logout();
  }
}

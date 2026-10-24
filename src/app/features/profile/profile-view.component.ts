import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { HeaderComponent } from '../../layout/header/header.component';

@Component({
  selector: 'app-profile-view',
  imports: [HeaderComponent],
  templateUrl: './profile-view.component.html',
})
export class ProfileViewComponent {
  private readonly authService = inject(AuthService);

  readonly user = this.authService.currentUser;

  readonly initials = computed(() => {
    const name = this.user()?.fullName;
    if (!name) return 'SV';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  });
}

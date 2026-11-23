import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { ProfileService } from './profile.service';
import { ProfileViewComponent } from './profile-view.component';

const user: User = {
  id: 'user-1',
  name: 'Ana Martínez',
  fullName: 'Ana Martínez',
  email: 'ana@example.com',
  role: 'PASSENGER',
};

describe('ProfileViewComponent settings navigation', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileViewComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            currentUser: () => user,
            logout: () => undefined,
            updateCurrentUser: () => undefined,
          },
        },
        { provide: ProfileService, useValue: { getMe: () => of(user) } },
        provideRouter([]),
      ],
    }).compileComponents();
  });

  it('shows links to the help and terms screens', () => {
    const fixture = TestBed.createComponent(ProfileViewComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[href="/profile/help"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/profile/terms"]')).not.toBeNull();
  });

  it('enlaza a editar perfil y a cambiar contraseña', () => {
    const fixture = TestBed.createComponent(ProfileViewComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[href="/profile/edit"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/profile/password"]')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('a[href="/profile/payment-methods"]'),
    ).not.toBeNull();
  });
});

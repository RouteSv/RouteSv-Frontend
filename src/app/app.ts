import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { BottomNavComponent } from './layout/bottom-nav/bottom-nav.component';

@Component({
  imports: [RouterOutlet, BottomNavComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  readonly title = signal('RouteSv');

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly isMapView = computed(() => {
    const url = this.currentUrl();
    return url === '/map' || url.startsWith('/map?');
  });

  readonly isAuthView = computed(() => {
    const url = this.currentUrl();
    return url.startsWith('/auth');
  });

  readonly showBottomNav = computed(() => {
    const url = this.currentUrl();
    if (url.startsWith('/payment') || url.startsWith('/pagar') || url.startsWith('/auth')) {
      return false;
    }
    return true;
  });
}

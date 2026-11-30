import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { NativeAppService } from './core/services/native-app.service';
import { BottomNavComponent } from './layout/bottom-nav/bottom-nav.component';

@Component({
  imports: [RouterOutlet, BottomNavComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  readonly title = signal('RouteSv');

  constructor() {
    // En la app de Android: botón Atrás, links routesv:// y pantalla de inicio
    inject(NativeAppService).start();
  }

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

  readonly hideBottomNav = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.activeRouteHidesBottomNav()),
    ),
    { initialValue: this.activeRouteHidesBottomNav() },
  );

  readonly showBottomNav = computed(() => {
    const url = this.currentUrl();
    if (
      this.hideBottomNav() ||
      url.startsWith('/payment') ||
      url.startsWith('/pagar') ||
      url.startsWith('/auth')
    ) {
      return false;
    }
    return true;
  });

  private activeRouteHidesBottomNav(): boolean {
    let route = this.activatedRoute.snapshot.root;

    while (route.firstChild) {
      route = route.firstChild;
    }

    return route.data['hideBottomNav'] === true;
  }
}

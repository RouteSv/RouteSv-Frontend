import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
import { BusRoute } from '../../core/models/route.model';
import { RouteCardComponent } from './components/route-card.component';
import { HomeSearchBarComponent } from './components/home-search-bar.component';
import { HeaderComponent } from '../../layout/header/header.component';

@Component({
  selector: 'app-home-view',
  imports: [RouteCardComponent, HomeSearchBarComponent, HeaderComponent],
  templateUrl: './home-view.component.html',
})
export class HomeViewComponent {
  private readonly authService = inject(AuthService);
  private readonly busRouteService = inject(BusRouteService);
  private readonly router = inject(Router);

  readonly username = computed(() => this.authService.currentUser()?.fullName ?? 'Pasajero');
  readonly recentRoutes = this.busRouteService.recentRoutes;

  goToMap(): void {
    this.router.navigate(['/map']);
  }

  onPayRoute(route: BusRoute): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }
}

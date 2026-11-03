import { Component, computed, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
import { RouteSummary } from '../../core/models/route.model';
import { RouteCardComponent } from '../../shared/components/route-card/route-card.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { HeaderComponent } from '../../layout/header/header.component';

@Component({
  selector: 'app-home-view',
  imports: [RouteCardComponent, SearchBarComponent, HeaderComponent],
  templateUrl: './home-view.component.html',
})
export class HomeViewComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly busRouteService = inject(BusRouteService);
  private readonly router = inject(Router);

  readonly username = computed(() => this.authService.currentUser()?.fullName ?? 'Pasajero');
  readonly recentRoutes = this.busRouteService.recentRoutes;

  ngOnInit(): void {
    if (this.recentRoutes().length === 0) {
      this.busRouteService.loadRoutes().subscribe();
    }
  }

  goToMap(): void {
    this.router.navigate(['/map']);
  }

  onPayRoute(route: RouteSummary): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }

  onViewOnMap(route: RouteSummary): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/map']);
  }

  onToggleSaveRoute(route: RouteSummary): void {
    this.busRouteService.toggleSaveRoute(route.id);
  }
}

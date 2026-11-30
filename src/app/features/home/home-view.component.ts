import { Component, computed, inject, OnInit, signal } from '@angular/core';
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
  readonly searchQuery = signal('');
  readonly routeErrorMessage = signal<string | null>(null);
  readonly saveErrorMessage = this.busRouteService.saveErrorMessage;

  ngOnInit(): void {
    if (this.recentRoutes().length === 0) {
      this.busRouteService.loadRoutes().subscribe();
    }
  }

  onSearchChange(query: string): void {
    this.searchQuery.set(query);
  }

  /** La barra "¿A dónde vamos a ir hoy?" abre el planificador de viaje en el destino. */
  goToMap(): void {
    const query = this.searchQuery().trim();
    this.router.navigate(['/viaje'], {
      queryParams: { q: query || null, focus: 'destino' },
    });
  }

  onPayRoute(route: RouteSummary): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }

  onViewOnMap(route: RouteSummary): void {
    this.routeErrorMessage.set(null);
    this.busRouteService.selectRoute(route);
    this.busRouteService.getRouteDetail(route.id).subscribe({
      next: () => this.router.navigate(['/map']),
      error: () => this.routeErrorMessage.set('No se pudo cargar el recorrido de esta ruta.'),
    });
  }

  onToggleSaveRoute(route: RouteSummary): void {
    this.busRouteService.toggleSaveRoute(route.id);
  }
}

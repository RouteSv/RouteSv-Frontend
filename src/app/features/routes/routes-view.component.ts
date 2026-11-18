import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BusRouteService } from '../../core/services/bus-route.service';
import { RouteCardComponent } from '../../shared/components/route-card/route-card.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { HeaderComponent } from '../../layout/header/header.component';
import { RouteSummary } from '../../core/models/route.model';
import { AuthService } from '../../core/services/auth.service';

export type RouteFilter = 'all' | 'saved' | 'suggested';

@Component({
  selector: 'app-routes-view',
  imports: [RouteCardComponent, SearchBarComponent, HeaderComponent],
  templateUrl: './routes-view.component.html',
})
export class RoutesViewComponent implements OnInit {
  private readonly busRouteService = inject(BusRouteService);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly allRoutes = this.busRouteService.routes;
  readonly activeFilter = signal<RouteFilter>('all');
  readonly searchQuery = signal<string>('');
  readonly isLoading = this.busRouteService.isLoading;
  readonly errorMessage = this.busRouteService.errorMessage;
  readonly openingRouteId = signal<string | null>(null);
  readonly routeErrorMessage = signal<string | null>(null);
  readonly saveErrorMessage = this.busRouteService.saveErrorMessage;

  ngOnInit(): void {
    if (this.allRoutes().length === 0) {
      this.busRouteService.loadRoutes().subscribe();
    }
  }

  readonly filteredRoutes = computed(() => {
    const filter = this.activeFilter();
    const query = this.searchQuery().toLowerCase().trim();
    let list = this.allRoutes();

    // Filtro por tab/estado
    if (filter === 'saved') {
      list = list.filter((r) => r.isSaved);
    } else if (filter === 'suggested') {
      list = list.filter((r) => r.priority);
    }

    // Filtro por texto de búsqueda
    if (query) {
      list = list.filter(
        (r) => r.code.toLowerCase().includes(query) || r.name.toLowerCase().includes(query),
      );
    }

    return list;
  });

  setFilter(filter: RouteFilter): void {
    if (filter !== 'all' && !this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: '/routes' },
      });
      return;
    }

    this.activeFilter.set(filter);
  }

  onSearchChange(query: string): void {
    this.searchQuery.set(query);
  }

  reloadRoutes(): void {
    this.busRouteService.loadRoutes().subscribe();
  }

  onPayRoute(route: RouteSummary): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: '/payment' },
      });
      return;
    }

    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }

  onViewOnMap(route: RouteSummary): void {
    this.routeErrorMessage.set(null);
    this.openingRouteId.set(route.id);
    this.busRouteService.selectRoute(route);
    this.busRouteService.getRouteDetail(route.id).subscribe({
      next: () => {
        this.openingRouteId.set(null);
        this.router.navigate(['/map']);
      },
      error: () => {
        this.openingRouteId.set(null);
        this.routeErrorMessage.set('No se pudo cargar el recorrido de esta ruta.');
      },
    });
  }

  onToggleSaveRoute(route: RouteSummary): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: '/routes' },
      });
      return;
    }

    this.busRouteService.toggleSaveRoute(route.id);
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BusRouteService } from '../../core/services/bus-route.service';
import { RouteCardComponent } from '../../shared/components/route-card/route-card.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { HeaderComponent } from '../../layout/header/header.component';
import { BusRoute } from '../../core/models/route.model';

export type RouteFilter = 'all' | 'saved' | 'suggested';

@Component({
  selector: 'app-routes-view',
  imports: [RouteCardComponent, SearchBarComponent, HeaderComponent],
  templateUrl: './routes-view.component.html',
})
export class RoutesViewComponent {
  private readonly busRouteService = inject(BusRouteService);
  private readonly router = inject(Router);

  readonly allRoutes = this.busRouteService.routes;
  readonly activeFilter = signal<RouteFilter>('all');
  readonly searchQuery = signal<string>('');

  readonly filteredRoutes = computed(() => {
    const filter = this.activeFilter();
    const query = this.searchQuery().toLowerCase().trim();
    let list = this.allRoutes();

    // Filtro por tab/estado
    if (filter === 'saved') {
      const savedList = list.filter((r) => r.isSaved);
      // Si no hay rutas guardadas, por requerimiento mostramos las sugeridas
      list = savedList.length > 0 ? savedList : list.slice(0, 3);
    } else if (filter === 'suggested') {
      list = list.slice(0, 3);
    }

    // Filtro por texto de búsqueda
    if (query) {
      list = list.filter(
        (r) =>
          r.code.toLowerCase().includes(query) ||
          r.name.toLowerCase().includes(query) ||
          (r.description && r.description.toLowerCase().includes(query)),
      );
    }

    return list;
  });

  setFilter(filter: RouteFilter): void {
    this.activeFilter.set(filter);
  }

  onSearchChange(query: string): void {
    this.searchQuery.set(query);
  }

  onPayRoute(route: BusRoute): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }

  onViewOnMap(route: BusRoute): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/map']);
  }

  onToggleSaveRoute(route: BusRoute): void {
    this.busRouteService.toggleSaveRoute(route.id);
  }
}

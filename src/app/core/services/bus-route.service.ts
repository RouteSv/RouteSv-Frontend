import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RouteDetail, RouteProximityResult, RouteSummary } from '../models/route.model';

@Injectable({
  providedIn: 'root',
})
export class BusRouteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/routes`;
  private readonly savedRouteIds = this.readSavedRouteIds();

  readonly routes = signal<RouteSummary[]>([]);
  readonly recentRoutes = signal<RouteSummary[]>([]);
  readonly selectedRoute = signal<RouteSummary | null>(null);
  readonly selectedRouteDetail = signal<RouteDetail | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  loadRoutes(): Observable<RouteSummary[]> {
    this.errorMessage.set(null);
    this.isLoading.set(true);

    return this.http.get<RouteSummary[]>(this.apiUrl).pipe(
      tap((routes) => {
        const routesWithSavedState = routes.map((route) => ({
          ...route,
          isSaved: this.savedRouteIds.has(route.id),
        }));
        this.routes.set(routesWithSavedState);
        this.recentRoutes.set(routesWithSavedState.slice(0, 4));
      }),
      tap({
        error: () => this.errorMessage.set('No se pudieron cargar las rutas.'),
      }),
      finalize(() => this.isLoading.set(false)),
    );
  }

  getRouteDetail(routeId: string): Observable<RouteDetail> {
    return this.http
      .get<RouteDetail>(`${this.apiUrl}/${routeId}`)
      .pipe(tap((route) => this.selectedRouteDetail.set(route)));
  }

  selectRoute(route: RouteSummary | null): void {
    this.selectedRoute.set(route);
    this.selectedRouteDetail.set(null);
  }

  toggleSaveRoute(routeId: string): void {
    if (this.savedRouteIds.has(routeId)) {
      this.savedRouteIds.delete(routeId);
    } else {
      this.savedRouteIds.add(routeId);
    }

    this.persistSavedRouteIds();

    const updateFn = (list: RouteSummary[]) =>
      list.map((route) => (route.id === routeId ? { ...route, isSaved: !route.isSaved } : route));

    this.routes.update(updateFn);
    this.recentRoutes.update(updateFn);
  }

  searchRoutes(query: string): RouteSummary[] {
    const normalizedQuery = query.toLowerCase().trim();
    if (!normalizedQuery) return this.routes();

    return this.routes().filter(
      (route) =>
        route.code.toLowerCase().includes(normalizedQuery) ||
        route.name.toLowerCase().includes(normalizedQuery),
    );
  }

  getNearbyRoutes(
    lat: number,
    lng: number,
    radiusMeters = 500,
  ): Observable<RouteProximityResult[]> {
    return this.http.get<RouteProximityResult[]>(`${this.apiUrl}/nearby`, {
      params: {
        lat: lat.toString(),
        lng: lng.toString(),
        radius: radiusMeters.toString(),
      },
    });
  }

  private readSavedRouteIds(): Set<string> {
    try {
      const stored = localStorage.getItem('routesv_saved_route_ids');
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      const ids = Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
      return new Set(ids);
    } catch {
      return new Set<string>();
    }
  }

  private persistSavedRouteIds(): void {
    try {
      localStorage.setItem('routesv_saved_route_ids', JSON.stringify([...this.savedRouteIds]));
    } catch {
      // La persistencia local es opcional; la UI sigue funcionando en memoria.
    }
  }
}

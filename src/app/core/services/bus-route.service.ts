import { HttpClient } from '@angular/common/http';
import { effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Observable, catchError, finalize, forkJoin, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RouteDetail, RouteProximityResult, RouteSummary } from '../models/route.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class BusRouteService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = `${environment.apiUrl}/routes`;
  private readonly savedRoutesUrl = `${environment.apiUrl}/me/saved-routes`;
  private savedRouteIds = new Set<string>();

  readonly routes = signal<RouteSummary[]>([]);
  readonly recentRoutes = signal<RouteSummary[]>([]);
  readonly selectedRoute = signal<RouteSummary | null>(null);
  readonly selectedRouteDetail = signal<RouteDetail | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly saveErrorMessage = signal<string | null>(null);

  /**
   * Las rutas guardadas son de cada cuenta: al iniciar o cerrar sesión (o cambiar de usuario)
   * se vacía la lista para que la próxima vista la vuelva a cargar con las del usuario actual.
   */
  private lastUserId: string | null = this.auth.currentUser()?.id ?? null;
  private readonly resetOnUserChange = effect(() => {
    const userId = this.auth.currentUser()?.id ?? null;
    untracked(() => {
      if (userId === this.lastUserId) return;
      this.lastUserId = userId;
      this.savedRouteIds = new Set();
      this.routes.set([]);
      this.recentRoutes.set([]);
      this.saveErrorMessage.set(null);
    });
  });

  /**
   * Carga las rutas. Si hay sesión, también trae las rutas guardadas de la cuenta
   * (GET /me/saved-routes); si esa consulta falla, las rutas se muestran igual, sin marcar.
   */
  loadRoutes(): Observable<RouteSummary[]> {
    this.errorMessage.set(null);
    this.isLoading.set(true);

    const savedIds$: Observable<string[]> = this.auth.isAuthenticated()
      ? this.http.get<RouteSummary[]>(this.savedRoutesUrl).pipe(
          map((saved) => saved.map((route) => route.id)),
          catchError(() => of([])),
        )
      : of([]);

    return forkJoin({
      routes: this.http.get<RouteSummary[]>(this.apiUrl),
      savedIds: savedIds$,
    }).pipe(
      tap(({ routes, savedIds }) => {
        this.savedRouteIds = new Set(savedIds);
        const routesWithSavedState = routes.map((route) => ({
          ...route,
          isSaved: this.savedRouteIds.has(route.id),
        }));
        this.routes.set(routesWithSavedState);
        this.recentRoutes.set(routesWithSavedState.slice(0, 4));
      }),
      map(({ routes }) => routes),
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

  /**
   * Guarda o quita una ruta en la cuenta del usuario (PUT/DELETE /me/saved-routes/:id).
   * La interfaz cambia al instante; si el servidor falla, se revierte y se muestra el error.
   * Solo usuarios con sesión pueden guardar: las vistas piden login antes de llamar aquí.
   */
  toggleSaveRoute(routeId: string): void {
    if (!this.auth.isAuthenticated()) return;

    const willSave = !this.savedRouteIds.has(routeId);
    this.saveErrorMessage.set(null);
    this.applySavedState(routeId, willSave);

    const url = `${this.savedRoutesUrl}/${encodeURIComponent(routeId)}`;
    const request$ = willSave ? this.http.put(url, null) : this.http.delete(url);

    request$.subscribe({
      error: () => {
        this.applySavedState(routeId, !willSave);
        this.saveErrorMessage.set(
          willSave ? 'No se pudo guardar la ruta.' : 'No se pudo quitar la ruta de guardadas.',
        );
      },
    });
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

  private applySavedState(routeId: string, saved: boolean): void {
    if (saved) {
      this.savedRouteIds.add(routeId);
    } else {
      this.savedRouteIds.delete(routeId);
    }

    const updateFn = (list: RouteSummary[]) =>
      list.map((route) => (route.id === routeId ? { ...route, isSaved: saved } : route));

    this.routes.update(updateFn);
    this.recentRoutes.update(updateFn);
  }
}

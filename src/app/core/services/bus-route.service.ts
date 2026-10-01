import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { BusRoute, RouteProximityResult } from '../models/route.model';

@Injectable({
  providedIn: 'root',
})
export class BusRouteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/routes`;

  readonly routes = signal<BusRoute[]>([]);
  readonly selectedRoute = signal<BusRoute | null>(null);
  readonly isLoading = signal<boolean>(false);

  loadRoutes() {
    this.isLoading.set(true);
    return this.http.get<BusRoute[]>(this.apiUrl);
  }

  selectRoute(route: BusRoute | null): void {
    this.selectedRoute.set(route);
  }

  getNearbyRoutes(lat: number, lng: number, radiusMeters = 500) {
    return this.http.get<RouteProximityResult[]>(`${this.apiUrl}/nearby`, {
      params: {
        lat: lat.toString(),
        lng: lng.toString(),
        radius: radiusMeters.toString(),
      },
    });
  }
}

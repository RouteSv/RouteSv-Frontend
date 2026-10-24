import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { BusRoute, RouteProximityResult } from '../models/route.model';

const MOCK_ROUTES: BusRoute[] = [
  {
    id: '1',
    code: '90',
    name: 'Ruta 90',
    description: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
    color: '#0e2245',
    fare: 0.35,
    path: [
      { lat: 13.4833, lng: -88.1833 },
      { lat: 13.4855, lng: -88.1812 },
      { lat: 13.4891, lng: -88.1754 },
    ],
    stops: [
      {
        id: 's1',
        name: 'Terminal de San Miguel',
        location: { lat: 13.4833, lng: -88.1833 },
        order: 1,
        isTerminal: true,
      },
      { id: 's2', name: 'Mercado Central', location: { lat: 13.4855, lng: -88.1812 }, order: 2 },
      { id: 's3', name: 'Hospital Regional', location: { lat: 13.4872, lng: -88.1789 }, order: 3 },
      { id: 's4', name: 'UNIVO San Miguel', location: { lat: 13.4891, lng: -88.1754 }, order: 4 },
    ],
  },
  {
    id: '2',
    code: '16',
    name: 'Ruta 16',
    description: 'Terminal de San Miguel, Mercado, Chinameca, UNIVO, Cancha, La Tapa',
    color: '#0e2245',
    fare: 0.35,
    path: [
      { lat: 13.4833, lng: -88.1833 },
      { lat: 13.4812, lng: -88.1865 },
    ],
    stops: [
      {
        id: 's5',
        name: 'Terminal de San Miguel',
        location: { lat: 13.4833, lng: -88.1833 },
        order: 1,
        isTerminal: true,
      },
      {
        id: 's6',
        name: 'UNIVO Ciudad Universitaria',
        location: { lat: 13.4812, lng: -88.1865 },
        order: 2,
      },
    ],
  },
  {
    id: '3',
    code: '4',
    name: 'Ruta 4',
    description: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
    color: '#0e2245',
    fare: 0.35,
    path: [],
    stops: [],
  },
  {
    id: '4',
    code: '101',
    name: 'Ruta 101',
    description: 'Santa Tecla - San Salvador, Centro Histórico',
    color: '#0e2245',
    fare: 0.35,
    path: [],
    stops: [],
  },
  {
    id: '5',
    code: '44',
    name: 'Ruta 44',
    description: 'Ayutuxtepeque - Antiguo Cuscatlán, UCA',
    color: '#0e2245',
    fare: 0.35,
    path: [],
    stops: [],
  },
];

@Injectable({
  providedIn: 'root',
})
export class BusRouteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/routes`;

  readonly routes = signal<BusRoute[]>(MOCK_ROUTES);
  readonly recentRoutes = signal<BusRoute[]>(MOCK_ROUTES.slice(0, 4));
  readonly selectedRoute = signal<BusRoute | null>(null);
  readonly isLoading = signal<boolean>(false);

  loadRoutes() {
    this.isLoading.set(true);
    return this.http.get<BusRoute[]>(this.apiUrl);
  }

  selectRoute(route: BusRoute | null): void {
    this.selectedRoute.set(route);
  }

  toggleSaveRoute(routeId: string): void {
    const updateFn = (list: BusRoute[]) =>
      list.map((r) => (r.id === routeId ? { ...r, isSaved: !r.isSaved } : r));
    this.routes.update(updateFn);
    this.recentRoutes.update(updateFn);
  }

  searchRoutes(query: string): BusRoute[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.routes();
    return this.routes().filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q)),
    );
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

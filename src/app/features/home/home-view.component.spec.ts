import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { RouteDetail, RouteSummary } from '../../core/models/route.model';
import { BusRouteService } from '../../core/services/bus-route.service';
import { HomeViewComponent } from './home-view.component';

const route: RouteSummary = {
  id: 'bus-88-a',
  code: '88-A',
  type: 'BUS',
  name: 'Hospital Regional – Centro – Terminal',
  fare: 0.2,
  specialFare: null,
  color: '#E53935',
  priority: true,
};

const detail: RouteDetail = {
  ...route,
  description: 'Hospital Regional - Centro - Terminal',
  outbound: [
    [
      { lat: 13.4778, lng: -88.1579 },
      { lat: 13.48, lng: -88.16 },
    ],
  ],
  inbound: [
    [
      { lat: 13.48, lng: -88.16 },
      { lat: 13.4778, lng: -88.1579 },
    ],
  ],
  source: 'Cartorux',
};

describe('HomeViewComponent', () => {
  const router = { navigate: vi.fn() };
  const authService = {
    currentUser: signal({ fullName: 'María López' }),
  };
  const busRouteService = {
    recentRoutes: signal<RouteSummary[]>([route]),
    loadRoutes: vi.fn(() => of([route])),
    selectRoute: vi.fn(),
    getRouteDetail: vi.fn(() => of(detail)),
    toggleSaveRoute: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [HomeViewComponent],
      providers: [
        { provide: Router, useValue: router },
        { provide: AuthService, useValue: authService },
        { provide: BusRouteService, useValue: busRouteService },
      ],
    });
  });

  it('conserva la búsqueda y la envía al mapa como query param', () => {
    const component = TestBed.createComponent(HomeViewComponent).componentInstance;

    component.onSearchChange('88-A');
    component.goToMap();

    expect(router.navigate).toHaveBeenCalledWith(['/map'], {
      queryParams: {
        q: '88-A',
        mode: 'search',
        panel: 'collapsed',
        focus: 'search',
      },
    });
  });

  it('abre el mapa expandido aunque la búsqueda esté vacía', () => {
    const component = TestBed.createComponent(HomeViewComponent).componentInstance;

    component.goToMap();

    expect(router.navigate).toHaveBeenCalledWith(['/map'], {
      queryParams: {
        q: null,
        mode: 'search',
        panel: 'collapsed',
        focus: 'search',
      },
    });
  });

  it('carga el detalle antes de navegar al mapa desde una tarjeta', () => {
    const component = TestBed.createComponent(HomeViewComponent).componentInstance;

    component.onViewOnMap(route);

    expect(busRouteService.selectRoute).toHaveBeenCalledWith(route);
    expect(busRouteService.getRouteDetail).toHaveBeenCalledWith(route.id);
    expect(router.navigate).toHaveBeenCalledWith(['/map']);
  });

  it('muestra un error y no navega si el detalle no se puede cargar', () => {
    busRouteService.getRouteDetail.mockReturnValueOnce(
      throwError(() => new Error('detail unavailable')),
    );
    const component = TestBed.createComponent(HomeViewComponent).componentInstance;

    component.onViewOnMap(route);

    expect(component.routeErrorMessage()).toBe('No se pudo cargar el recorrido de esta ruta.');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});

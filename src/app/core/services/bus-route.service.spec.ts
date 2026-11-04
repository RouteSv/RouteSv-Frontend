import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { RouteDetail, RouteProximityResult, RouteSummary } from '../models/route.model';
import { BusRouteService } from './bus-route.service';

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

describe('BusRouteService', () => {
  let service: BusRouteService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BusRouteService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('carga rutas, actualiza signals y finaliza el estado de carga', () => {
    expect(service.isLoading()).toBe(false);

    service.loadRoutes().subscribe((response) => expect(response).toEqual([route]));
    expect(service.isLoading()).toBe(true);

    const request = httpTesting.expectOne(`${environment.apiUrl}/routes`);
    expect(request.request.method).toBe('GET');
    request.flush([route]);

    expect(service.routes()).toEqual([{ ...route, isSaved: false }]);
    expect(service.recentRoutes()).toEqual([{ ...route, isSaved: false }]);
    expect(service.isLoading()).toBe(false);
    expect(service.errorMessage()).toBeNull();
  });

  it('expone un error cuando falla la carga de rutas', () => {
    service.loadRoutes().subscribe({ error: () => undefined });

    const request = httpTesting.expectOne(`${environment.apiUrl}/routes`);
    request.flush('error', { status: 503, statusText: 'Service unavailable' });

    expect(service.errorMessage()).toBe('No se pudieron cargar las rutas.');
    expect(service.isLoading()).toBe(false);
  });

  it('carga el detalle y conserva outbound e inbound sin transformarlos', () => {
    service.getRouteDetail(route.id).subscribe((response) => expect(response).toEqual(detail));

    const request = httpTesting.expectOne(`${environment.apiUrl}/routes/${route.id}`);
    expect(request.request.method).toBe('GET');
    request.flush(detail);

    expect(service.selectedRouteDetail()).toEqual(detail);
    expect(service.selectedRouteDetail()?.outbound).toEqual(detail.outbound);
    expect(service.selectedRouteDetail()?.inbound).toEqual(detail.inbound);
  });

  it('consulta rutas cercanas con latitud, longitud y radio', () => {
    const nearby: RouteProximityResult[] = [
      {
        route,
        distanceMeters: 120,
        nearestPoint: { lat: 13.478, lng: -88.158 },
        direction: 'outbound',
      },
    ];

    service.getNearbyRoutes(13.478, -88.158, 750).subscribe((response) => {
      expect(response).toEqual(nearby);
    });

    const request = httpTesting.expectOne(
      (candidate) => candidate.url === `${environment.apiUrl}/routes/nearby`,
    );
    expect(request.request.params.get('lat')).toBe('13.478');
    expect(request.request.params.get('lng')).toBe('-88.158');
    expect(request.request.params.get('radius')).toBe('750');
    request.flush(nearby);
  });

  it('persiste las rutas guardadas localmente y las restaura al cargar', () => {
    service.loadRoutes().subscribe();
    httpTesting.expectOne(`${environment.apiUrl}/routes`).flush([route]);

    service.toggleSaveRoute(route.id);

    expect(service.routes()[0].isSaved).toBe(true);
    expect(JSON.parse(localStorage.getItem('routesv_saved_route_ids') ?? '[]')).toEqual([route.id]);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const reloadedService = TestBed.inject(BusRouteService);
    const reloadedHttp = TestBed.inject(HttpTestingController);
    reloadedService.loadRoutes().subscribe();
    reloadedHttp.expectOne(`${environment.apiUrl}/routes`).flush([route]);

    expect(reloadedService.routes()[0].isSaved).toBe(true);
    reloadedHttp.verify();
  });
});

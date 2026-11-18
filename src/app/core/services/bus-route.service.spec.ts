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

  it('sin sesión no consulta rutas guardadas ni permite guardar', () => {
    service.loadRoutes().subscribe();
    httpTesting.expectOne(`${environment.apiUrl}/routes`).flush([route]);

    service.toggleSaveRoute(route.id);

    httpTesting.expectNone(`${environment.apiUrl}/me/saved-routes/${route.id}`);
    expect(service.routes()[0].isSaved).toBe(false);
  });
});

describe('BusRouteService con sesión (rutas guardadas en la cuenta)', () => {
  let service: BusRouteService;
  let httpTesting: HttpTestingController;
  const savedUrl = `${environment.apiUrl}/me/saved-routes`;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'routesv_user',
      JSON.stringify({ id: 'user-1', name: 'Ana', email: 'ana@example.com', role: 'PASSENGER' }),
    );
    localStorage.setItem('routesv_token', 'token-de-prueba');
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

  function loadWithSaved(saved: RouteSummary[]): void {
    service.loadRoutes().subscribe();
    httpTesting.expectOne(savedUrl).flush(saved);
    httpTesting.expectOne(`${environment.apiUrl}/routes`).flush([route]);
  }

  it('marca como guardadas las rutas que vienen de GET /me/saved-routes', () => {
    loadWithSaved([route]);

    expect(service.routes()[0].isSaved).toBe(true);
    expect(service.isLoading()).toBe(false);
  });

  it('muestra las rutas aunque falle la consulta de guardadas', () => {
    service.loadRoutes().subscribe();
    httpTesting.expectOne(savedUrl).flush('error', { status: 503, statusText: 'Unavailable' });
    httpTesting.expectOne(`${environment.apiUrl}/routes`).flush([route]);

    expect(service.routes()).toEqual([{ ...route, isSaved: false }]);
    expect(service.errorMessage()).toBeNull();
  });

  it('guarda con PUT y quita con DELETE', () => {
    loadWithSaved([]);

    service.toggleSaveRoute(route.id);
    expect(service.routes()[0].isSaved).toBe(true);
    const put = httpTesting.expectOne(`${savedUrl}/${route.id}`);
    expect(put.request.method).toBe('PUT');
    put.flush({ ...route, savedAt: '2026-11-18T00:00:00.000Z' });

    service.toggleSaveRoute(route.id);
    expect(service.routes()[0].isSaved).toBe(false);
    const del = httpTesting.expectOne(`${savedUrl}/${route.id}`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });

    expect(service.routes()[0].isSaved).toBe(false);
  });

  it('revierte el cambio y muestra un error si el servidor falla', () => {
    loadWithSaved([]);

    service.toggleSaveRoute(route.id);
    httpTesting
      .expectOne(`${savedUrl}/${route.id}`)
      .flush('error', { status: 500, statusText: 'Server error' });

    expect(service.routes()[0].isSaved).toBe(false);
    expect(service.saveErrorMessage()).toBe('No se pudo guardar la ruta.');
  });
});

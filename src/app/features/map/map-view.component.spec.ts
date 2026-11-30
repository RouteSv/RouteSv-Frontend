import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
import { RouteDetail, RouteSummary } from '../../core/models/route.model';
import { MapViewComponent } from './map-view.component';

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

const queryParamMap = {
  get: vi.fn<(key: string) => string | null>(() => null),
};

describe('MapViewComponent', () => {
  const router = { navigate: vi.fn() };
  const authService = {
    isAuthenticated: signal(true),
  };
  const busRouteService = {
    routes: signal<RouteSummary[]>([route]),
    selectedRoute: signal<RouteSummary | null>(null),
    selectedRouteDetail: signal<RouteDetail | null>(null),
    searchRoutes: vi.fn(() => [route]),
    selectRoute: vi.fn(),
    getRouteDetail: vi.fn(() => of(detail)),
    loadRoutes: vi.fn(() => of([route])),
    getNearbyRoutes: vi.fn(() => of([])),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryParamMap.get.mockImplementation(() => null);
    busRouteService.routes.set([route]);
    busRouteService.selectedRoute.set(null);
    busRouteService.selectedRouteDetail.set(null);
    busRouteService.getRouteDetail.mockReturnValue(of(detail));
    TestBed.configureTestingModule({
      imports: [MapViewComponent],
      providers: [
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap } },
        },
        { provide: AuthService, useValue: authService },
        { provide: BusRouteService, useValue: busRouteService },
      ],
    });
  });

  afterEach(() => {
    document.getElementById('map')?.remove();
    authService.isAuthenticated.set(true);
  });

  it('expande y contrae el panel inferior', () => {
    const component = TestBed.createComponent(MapViewComponent).componentInstance;

    expect(component.isSheetExpanded()).toBe(false);
    component.toggleSheet();
    expect(component.isSheetExpanded()).toBe(true);
    component.toggleSheet();
    expect(component.isSheetExpanded()).toBe(false);
  });

  it('carga el detalle al seleccionar un resultado de búsqueda', () => {
    const component = TestBed.createComponent(MapViewComponent).componentInstance;

    component.selectSearchResult(route);

    expect(busRouteService.selectRoute).toHaveBeenCalledWith(route);
    expect(busRouteService.getRouteDetail).toHaveBeenCalledWith(route.id);
  });

  it('cierra las sugerencias al elegir una y no las muestra con el panel abierto', () => {
    const component = TestBed.createComponent(MapViewComponent).componentInstance;
    const type = (text: string) => {
      component.searchControl.setValue(text);
      component.onSearchInput();
    };

    type('88');
    expect(component.showSearchPanel()).toBe(true);

    component.selectSearchResult(route);
    expect(component.searchQuery()).toBe('88-A');
    expect(component.showSearchPanel()).toBe(false);

    type('88-');
    expect(component.showSearchPanel()).toBe(true);

    // Panel abierto del todo: las sugerencias se esconden; al bajarlo vuelven
    component.isSheetExpanded.set(true);
    expect(component.showSearchPanel()).toBe(false);
    component.isSheetExpanded.set(false);
    expect(component.showSearchPanel()).toBe(true);

    // Escribir con el panel abierto lo baja para ver las sugerencias
    component.isSheetExpanded.set(true);
    type('88-A');
    expect(component.isSheetExpanded()).toBe(false);
    expect(component.showSearchPanel()).toBe(true);

    component.closeSearchPanel();
    expect(component.showSearchPanel()).toBe(false);
  });

  it('permite seleccionar una ruta desde el listado de exploración', () => {
    const otherRoute = { ...route, id: 'bus-12', code: '12', priority: false };
    busRouteService.routes.set([route, otherRoute]);
    const component = TestBed.createComponent(MapViewComponent).componentInstance;

    component.selectSearchResult(otherRoute);

    expect(busRouteService.selectRoute).toHaveBeenCalledWith(otherRoute);
    expect(busRouteService.getRouteDetail).toHaveBeenCalledWith(otherRoute.id);
  });

  it('ordena las rutas explorables por prioridad y permite mostrar más', () => {
    const routes = Array.from({ length: 8 }, (_, index) => ({
      ...route,
      id: `bus-${index}`,
      code: `${index}`,
      priority: index === 7,
    }));
    busRouteService.routes.set(routes);
    const component = TestBed.createComponent(MapViewComponent).componentInstance;

    expect(component.visibleExploreRoutes()).toHaveLength(6);
    expect(component.visibleExploreRoutes()[0].priority).toBe(true);

    component.showMoreRoutes();

    expect(component.visibleExploreRoutes()).toHaveLength(8);
  });

  it('permite arrastrar el panel hacia arriba y hacia abajo', () => {
    const component = TestBed.createComponent(MapViewComponent).componentInstance;
    const target = document.createElement('button');
    const pointerEvent = (clientY: number) =>
      ({
        clientY,
        pointerId: 1,
        currentTarget: target,
      }) as unknown as PointerEvent;

    Object.defineProperty(target, 'setPointerCapture', { value: vi.fn() });
    component.onPanelPointerDown(pointerEvent(500));
    component.onPanelPointerMove(pointerEvent(400));
    component.onPanelPointerUp(pointerEvent(400));
    expect(component.isSheetExpanded()).toBe(true);

    component.onPanelPointerDown(pointerEvent(400));
    component.onPanelPointerMove(pointerEvent(500));
    component.onPanelPointerUp(pointerEvent(500));
    expect(component.isSheetExpanded()).toBe(false);
  });

  it('entra en modo búsqueda con el panel minimizado y conserva la consulta', () => {
    queryParamMap.get.mockImplementation((key) => {
      if (key === 'q') return '88-A';
      if (key === 'mode') return 'search';
      if (key === 'panel') return 'collapsed';
      if (key === 'focus') return 'search';
      return null;
    });
    authService.isAuthenticated.set(false);
    const mapElement = document.createElement('div');
    mapElement.id = 'map';
    mapElement.style.height = '500px';
    document.body.append(mapElement);

    const component = TestBed.createComponent(MapViewComponent).componentInstance;
    component.ngAfterViewInit();

    expect(component.isSheetExpanded()).toBe(false);
    expect(component.searchControl.value).toBe('88-A');
    expect(busRouteService.getRouteDetail).toHaveBeenCalledWith(route.id);
  });

  it('no recentra el mapa cuando llega la ubicación automática', () => {
    authService.isAuthenticated.set(false);
    const mapElement = document.createElement('div');
    mapElement.id = 'map';
    mapElement.style.height = '500px';
    document.body.append(mapElement);

    const component = TestBed.createComponent(MapViewComponent).componentInstance;
    component.ngAfterViewInit();
    const map = (component as unknown as { map: { setView: ReturnType<typeof vi.fn> } }).map;
    const setView = vi.spyOn(map, 'setView');

    (
      component as unknown as {
        showUserLocation: (location: { lat: number; lng: number }) => void;
      }
    ).showUserLocation({ lat: 13.49, lng: -88.18 });

    expect(setView).not.toHaveBeenCalled();
  });

  it('inicializa el contenedor Leaflet y crea las capas necesarias del mapa', () => {
    authService.isAuthenticated.set(false);
    const mapElement = document.createElement('div');
    mapElement.id = 'map';
    mapElement.style.height = '500px';
    document.body.append(mapElement);

    const component = TestBed.createComponent(MapViewComponent).componentInstance;
    component.ngAfterViewInit();

    expect(mapElement.classList.contains('leaflet-container')).toBe(true);
    expect(mapElement.querySelector('.leaflet-tile-pane')).not.toBeNull();
    expect(mapElement.querySelector('.leaflet-overlay-pane')).not.toBeNull();
  });

  it('dibuja los segmentos de ida y regreso y ajusta la vista a la ruta', () => {
    authService.isAuthenticated.set(false);
    const mapElement = document.createElement('div');
    mapElement.id = 'map';
    mapElement.style.height = '500px';
    document.body.append(mapElement);

    const component = TestBed.createComponent(MapViewComponent).componentInstance;
    component.ngAfterViewInit();

    const paths = mapElement.querySelectorAll('.leaflet-overlay-pane path');
    expect(paths.length).toBe(4);
    expect(component.errorMessage()).toBeNull();
  });

  it('informa cuando el detalle no tiene segmentos dibujables', () => {
    authService.isAuthenticated.set(false);
    busRouteService.selectedRoute.set(route);
    busRouteService.getRouteDetail.mockReturnValueOnce(
      of({ ...detail, outbound: [], inbound: [] }),
    );
    const mapElement = document.createElement('div');
    mapElement.id = 'map';
    mapElement.style.height = '500px';
    document.body.append(mapElement);

    const component = TestBed.createComponent(MapViewComponent).componentInstance;
    component.ngAfterViewInit();

    expect(component.errorMessage()).toBe('La ruta no contiene un recorrido dibujable.');

    busRouteService.selectedRoute.set(null);
    busRouteService.getRouteDetail.mockReturnValue(of(detail));
  });
});

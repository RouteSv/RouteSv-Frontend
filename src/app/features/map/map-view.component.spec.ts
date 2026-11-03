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
    TestBed.configureTestingModule({
      imports: [MapViewComponent],
      providers: [
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => null } } },
        },
        { provide: AuthService, useValue: authService },
        { provide: BusRouteService, useValue: busRouteService },
      ],
    });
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
});

import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { RouteSummary } from '../../core/models/route.model';
import { TripOption, TripPlan } from '../../core/models/trip.model';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
import { LocationService } from '../../core/services/location.service';
import { NativeAppService } from '../../core/services/native-app.service';
import { TripPlannerService } from '../../core/services/trip-planner.service';
import { formatDistance, TripPlannerComponent } from './trip-planner.component';

const route = (id: string, code: string, color = '#2E7D32'): RouteSummary => ({
  id,
  code,
  type: 'MICROBUS',
  name: code,
  fare: 0.25,
  specialFare: null,
  color,
  priority: true,
});
const walk = (distanceMeters: number, minutes = 1) => ({
  mode: 'walk' as const,
  from: { lat: 0, lng: 0 },
  to: { lat: 0, lng: 0 },
  distanceMeters,
  minutes,
});
const bus = (r: RouteSummary, distanceMeters: number, minutes: number) => ({
  mode: 'bus' as const,
  route: r,
  direction: 'ida' as const,
  board: { lat: 13.48, lng: -88.17 },
  alight: { lat: 13.46, lng: -88.16 },
  distanceMeters,
  minutes,
  path: [
    { lat: 13.48, lng: -88.17 },
    { lat: 13.46, lng: -88.16 },
  ],
});
const direct = (r: RouteSummary, minutes: number): TripOption => ({
  type: 'direct',
  minutes,
  walkMeters: 300,
  fare: 0.25,
  legs: [walk(120, 2), bus(r, 3000, minutes - 4), walk(180, 2)],
});

describe('TripPlannerComponent', () => {
  const plan = vi.fn();
  const navigate = vi.fn(() => Promise.resolve(true));
  const isAuthenticated = vi.fn(() => true);
  const current = vi.fn(() => Promise.resolve({ lat: 13.48, lng: -88.17 }));

  const create = () => {
    TestBed.configureTestingModule({
      imports: [TripPlannerComponent],
      providers: [
        provideRouter([]),
        {
          provide: TripPlannerService,
          useValue: {
            plan,
            searchPlaces: () => of([]),
            reverse: () => of({ name: '4a Calle Poniente' }),
          },
        },
        { provide: AuthService, useValue: { isAuthenticated } },
        { provide: LocationService, useValue: { current } },
        { provide: NativeAppService, useValue: { isNative: false, onBack: () => () => undefined } },
        { provide: BusRouteService, useValue: { selectRoute: vi.fn(), getRouteDetail: vi.fn() } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(navigate);
    return TestBed.createComponent(TripPlannerComponent).componentInstance;
  };

  beforeEach(() => {
    plan.mockReset();
    navigate.mockClear();
    isAuthenticated.mockReturnValue(true);
  });

  it('con origen y destino, calcula el viaje y elige la primera opción', () => {
    const near = route('micro-13', '13');
    const fast = route('micro-11', '11', '#C62828');
    const result: TripPlan = {
      from: { lat: 13.48, lng: -88.17 },
      to: { lat: 13.46, lng: -88.16 },
      straightDistanceMeters: 2500,
      options: [direct(near, 20), direct(fast, 14)],
    };
    plan.mockReturnValue(of(result));
    const page = create();

    page.focusField('origin');
    page.choosePlace({
      id: 'catedral',
      name: 'Catedral',
      address: '',
      lat: 13.48,
      lng: -88.17,
      source: 'popular',
    });
    expect(plan).not.toHaveBeenCalled();
    expect(page.activeField()).toBeNull();
    expect(page.originText.value).toBe('Catedral');

    page.focusField('destination');
    page.choosePlace({
      id: 'metrocentro',
      name: 'Metrocentro',
      address: '',
      lat: 13.46,
      lng: -88.16,
      source: 'popular',
    });
    expect(plan).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Catedral', kind: 'place' }),
      expect.objectContaining({ name: 'Metrocentro' }),
    );
    expect(page.options()).toHaveLength(2);
    expect(page.selectedOption()).toBe(result.options[0]);
    // La primera es la más cercana; la segunda, la más rápida
    expect(page.firstBusIndex()).toBe(0);
    expect(page.fastestIndex()).toBe(1);
  });

  it('intercambia origen y destino y vuelve a calcular', () => {
    plan.mockReturnValue(of({ from: {}, to: {}, straightDistanceMeters: 0, options: [] }));
    const page = create();
    page.focusField('origin');
    page.choosePlace({ id: 'a', name: 'A', address: '', lat: 1, lng: 1, source: 'osm' });
    page.focusField('destination');
    page.choosePlace({ id: 'b', name: 'B', address: '', lat: 2, lng: 2, source: 'osm' });
    page.swap();
    expect(page.origin()?.name).toBe('B');
    expect(page.destinationText.value).toBe('A');
    expect(plan).toHaveBeenCalledTimes(2);
    expect(page.options()).toEqual([]);
  });

  it('describe cada paso del viaje', () => {
    const page = create();
    const option = direct(route('micro-13', '13'), 20);
    expect(page.stepText(option, 0)).toBe('Camina 120 m hasta el recorrido');
    expect(page.stepText(option, 1)).toBe(
      'Toma la ruta 13 (microbús), sentido ida, y bájate después de 3,0 km',
    );
    expect(page.stepText(option, 2)).toBe('Camina 180 m hasta tu destino');
  });

  it('usa tu ubicación como origen', async () => {
    const page = create();
    await page.useMyLocation('origin');
    expect(page.origin()).toMatchObject({ name: 'Mi ubicación', kind: 'my-location', lat: 13.48 });
  });

  it('sin sesión, "Mi ubicación" lleva a iniciar sesión', async () => {
    isAuthenticated.mockReturnValue(false);
    const page = create();
    await page.useMyLocation('origin');
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], {
      queryParams: { returnUrl: '/viaje' },
    });
    expect(page.origin()).toBeNull();
  });

  it('elige texto oscuro sobre colores claros', () => {
    const page = create();
    expect(page.chipText('#FDD835')).toBe('#111827');
    expect(page.chipText('#2E7D32')).toBe('#ffffff');
  });

  it('formatea distancias', () => {
    expect(formatDistance(123)).toBe('120 m');
    expect(formatDistance(3067)).toBe('3,1 km');
  });
});

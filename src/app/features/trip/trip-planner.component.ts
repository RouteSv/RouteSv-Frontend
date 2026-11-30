import { DecimalPipe } from '@angular/common';
import {
  AfterViewInit,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import * as L from 'leaflet';
import { catchError, debounceTime, distinctUntilChanged, of, Subject, switchMap } from 'rxjs';
import { GeoPoint, RouteSummary } from '../../core/models/route.model';
import { BusLeg, Place, TripLeg, TripOption, TripPoint } from '../../core/models/trip.model';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
import { LocationError, LocationService } from '../../core/services/location.service';
import { NativeAppService } from '../../core/services/native-app.service';
import { TripPlannerService } from '../../core/services/trip-planner.service';

type Field = 'origin' | 'destination';

/** Centro de San Miguel (Catedral), para empezar el mapa. */
const SAN_MIGUEL: GeoPoint = { lat: 13.4829, lng: -88.1747 };
const ORIGIN_COLOR = '#16a34a';
const DESTINATION_COLOR = '#dc2626';
const NAVY = '#0A2D69';

/**
 * Planear viaje: el pasajero elige dónde lo recogen y a dónde va (buscando un lugar,
 * con su ubicación o moviendo el mapa), y ve qué ruta le sirve, dónde subir y dónde bajar.
 */
@Component({
  selector: 'app-trip-planner',
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './trip-planner.component.html',
})
export class TripPlannerComponent implements AfterViewInit, OnDestroy {
  private readonly planner = inject(TripPlannerService);
  private readonly locationService = inject(LocationService);
  private readonly auth = inject(AuthService);
  private readonly busRoutes = inject(BusRouteService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly nativeApp = inject(NativeAppService);

  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('tripMap');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly originInput = viewChild<ElementRef<HTMLInputElement>>('originInput');
  private readonly destinationInput = viewChild<ElementRef<HTMLInputElement>>('destinationInput');

  private map?: L.Map;
  private baseLayer?: L.TileLayer;
  private switchedTiles = false;
  private readonly pointsLayer = L.layerGroup();
  private readonly tripLayer = L.layerGroup();
  private readonly searchTerms = new Subject<string>();
  private readonly pickCenter = new Subject<GeoPoint>();
  private planRequest = 0;

  readonly originText = new FormControl('', { nonNullable: true });
  readonly destinationText = new FormControl('', { nonNullable: true });

  readonly origin = signal<TripPoint | null>(null);
  readonly destination = signal<TripPoint | null>(null);
  readonly activeField = signal<Field | null>(null);
  readonly suggestions = signal<Place[]>([]);
  readonly searching = signal(false);
  readonly locating = signal(false);
  readonly locationMessage = signal<string | null>(null);

  /** Eligiendo un punto moviendo el mapa (pin en el centro). */
  readonly pickField = signal<Field | null>(null);
  readonly pickLabel = signal<string | null>(null);
  readonly pickLoading = signal(false);

  readonly planning = signal(false);
  readonly planError = signal<string | null>(null);
  readonly options = signal<TripOption[] | null>(null);
  readonly selectedIndex = signal(0);
  readonly tileError = signal<string | null>(null);

  readonly isAuthenticated = this.auth.isAuthenticated;
  readonly selectedOption = computed(() => this.options()?.[this.selectedIndex()] ?? null);
  /** La opción de bus más rápida, para marcarla si no es la primera (la más cercana). */
  readonly fastestIndex = computed(() => {
    const list = this.options() ?? [];
    let best = -1;
    list.forEach((option, index) => {
      if (option.type === 'walk') return;
      if (best === -1 || option.minutes < list[best].minutes) best = index;
    });
    return best;
  });
  /** Las directas vienen ordenadas por cercanía: la primera es la que pasa más cerca. */
  readonly firstBusIndex = computed(() =>
    (this.options() ?? []).findIndex((option) => option.type === 'direct'),
  );

  constructor() {
    // Botón Atrás de Android: primero cierra el pin del mapa o las sugerencias
    const removeBack = this.nativeApp.onBack(() => {
      if (this.pickField()) {
        this.cancelPick();
        return true;
      }
      if (this.activeField()) {
        this.closeSuggestions();
        return true;
      }
      return false;
    });
    this.destroyRef.onDestroy(removeBack);

    this.searchTerms
      .pipe(
        debounceTime(450),
        distinctUntilChanged(),
        switchMap((term) => {
          this.searching.set(true);
          return this.planner.searchPlaces(term).pipe(catchError(() => of<Place[]>([])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((places) => {
        this.searching.set(false);
        this.suggestions.set(places);
      });

    this.pickCenter
      .pipe(
        debounceTime(600),
        switchMap((point) => {
          this.pickLoading.set(true);
          return this.planner.reverse(point).pipe(catchError(() => of(null)));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((place) => {
        this.pickLoading.set(false);
        this.pickLabel.set(place?.name ?? null);
      });
  }

  ngAfterViewInit(): void {
    this.initMap();
    const params = this.activatedRoute.snapshot.queryParamMap;
    const query = params.get('q')?.trim();
    if (query) this.destinationText.setValue(query);

    if (this.isAuthenticated()) void this.useMyLocation('origin', false);
    if (params.get('focus') === 'destino' || query) {
      requestAnimationFrame(() => this.focusField('destination'));
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  // ---------- Campos de origen y destino ----------

  focusField(field: Field): void {
    this.activeField.set(field);
    const text = (field === 'origin' ? this.originText : this.destinationText).value;
    // Si el campo muestra lo ya elegido, se busca desde cero
    const chosen = field === 'origin' ? this.origin() : this.destination();
    this.searchTerms.next(chosen && text === chosen.name ? '' : text);
    const input = field === 'origin' ? this.originInput() : this.destinationInput();
    input?.nativeElement.focus({ preventScroll: true });
    input?.nativeElement.select();
  }

  onType(field: Field): void {
    this.activeField.set(field);
    this.searchTerms.next((field === 'origin' ? this.originText : this.destinationText).value);
  }

  closeSuggestions(): void {
    this.activeField.set(null);
    this.restoreTexts();
  }

  /** Enter en el campo: elige el primer resultado. */
  chooseFirst(): void {
    const first = this.suggestions()[0];
    if (first && !this.searching()) this.choosePlace(first);
  }

  choosePlace(place: Place): void {
    const field = this.activeField();
    if (!field) return;
    this.setPoint(field, {
      lat: place.lat,
      lng: place.lng,
      name: place.name,
      address: place.address,
      kind: 'place',
    });
  }

  async useMyLocation(field: Field, showErrors = true): Promise<void> {
    if (!this.isAuthenticated()) {
      void this.router.navigate(['/auth/login'], { queryParams: { returnUrl: '/viaje' } });
      return;
    }
    if (this.locating()) return;
    this.locating.set(true);
    this.locationMessage.set(null);
    try {
      const point = await this.locationService.current();
      this.setPoint(field, { ...point, name: 'Mi ubicación', kind: 'my-location' });
    } catch (error) {
      if (showErrors || field === 'origin') {
        this.locationMessage.set(
          error instanceof LocationError ? error.message : 'No se pudo obtener tu ubicación.',
        );
      }
    } finally {
      this.locating.set(false);
    }
  }

  swap(): void {
    const origin = this.origin();
    this.origin.set(this.destination());
    this.destination.set(origin);
    this.restoreTexts();
    this.afterPointsChanged();
  }

  clear(field: Field): void {
    (field === 'origin' ? this.origin : this.destination).set(null);
    (field === 'origin' ? this.originText : this.destinationText).setValue('');
    this.afterPointsChanged();
    this.focusField(field);
  }

  // ---------- Elegir en el mapa ----------

  startPick(field: Field): void {
    this.activeField.set(null);
    this.restoreTexts();
    this.pickField.set(field);
    this.pickLabel.set(null);
    const current = field === 'origin' ? this.origin() : this.destination();
    if (current && this.map)
      this.map.setView([current.lat, current.lng], Math.max(this.map.getZoom(), 16));
    requestAnimationFrame(() => {
      this.map?.invalidateSize({ pan: false });
      this.emitPickCenter();
    });
  }

  confirmPick(): void {
    const field = this.pickField();
    const center = this.map?.getCenter();
    if (!field || !center) return;
    this.pickField.set(null);
    this.setPoint(field, {
      lat: center.lat,
      lng: center.lng,
      name: this.pickLabel() ?? 'Punto en el mapa',
      kind: 'map',
    });
  }

  cancelPick(): void {
    this.pickField.set(null);
    this.fitTrip();
  }

  // ---------- Resultados ----------

  selectOption(index: number): void {
    this.selectedIndex.set(index);
    setTimeout(() => this.drawTrip(), 0);
  }

  viewRoute(route: RouteSummary): void {
    this.busRoutes.selectRoute(route);
    this.busRoutes.getRouteDetail(route.id).subscribe({
      next: () => void this.router.navigate(['/map']),
      error: () => this.planError.set('No se pudo cargar el recorrido de esta ruta.'),
    });
  }

  pay(route: RouteSummary): void {
    this.busRoutes.selectRoute(route);
    void this.router.navigate(['/payment']);
  }

  busLegs(option: TripOption): BusLeg[] {
    return option.legs.filter((leg): leg is BusLeg => leg.mode === 'bus');
  }

  /** Texto de cada paso del viaje. */
  stepText(option: TripOption, index: number): string {
    const leg = option.legs[index];
    if (leg.mode === 'bus') {
      const kind = leg.route.type === 'MICROBUS' ? 'microbús' : 'bus';
      const take = `Toma la ruta ${leg.route.code} (${kind}), sentido ${leg.direction}`;
      return leg.alightStop
        ? `${take}, y bájate en ${stopLabel(leg.alightStop)} (${formatDistance(leg.distanceMeters)})`
        : `${take}, y bájate después de ${formatDistance(leg.distanceMeters)}`;
    }
    if (option.type === 'walk') return `Está cerca: camina ${formatDistance(leg.distanceMeters)}`;
    const next = option.legs[index + 1];
    const nextStop = next?.mode === 'bus' ? next.boardStop : null;
    const walk = `Camina ${formatDistance(leg.distanceMeters)}`;
    if (index === 0)
      return nextStop ? `${walk} hasta ${stopLabel(nextStop)}` : `${walk} hasta el recorrido`;
    if (index === option.legs.length - 1) return `${walk} hasta tu destino`;
    return nextStop
      ? `${walk} hasta ${stopLabel(nextStop)} para cambiar de ruta`
      : `${walk} para cambiar de ruta`;
  }

  legIcon(leg: TripLeg): string {
    return leg.mode === 'bus' ? 'icon-[lucide--bus]' : 'icon-[lucide--footprints]';
  }

  formatDistance = formatDistance;

  /** Texto oscuro sobre colores claros (amarillo, lima) y blanco sobre los demás. */
  chipText(hex: string): string {
    const n = Number.parseInt(hex.replace('#', ''), 16);
    if (Number.isNaN(n)) return '#ffffff';
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#111827' : '#ffffff';
  }

  // ---------- Internos ----------

  private setPoint(field: Field, point: TripPoint): void {
    (field === 'origin' ? this.origin : this.destination).set(point);
    // Cierra el teclado del teléfono
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.activeField.set(null);
    this.restoreTexts();
    this.afterPointsChanged();
    // Después del origen, lo natural es elegir el destino
    if (field === 'origin' && !this.destination()) {
      requestAnimationFrame(() => this.focusField('destination'));
    }
  }

  private restoreTexts(): void {
    this.originText.setValue(this.origin()?.name ?? '');
    this.destinationText.setValue(this.destination()?.name ?? '');
  }

  private afterPointsChanged(): void {
    this.drawPoints();
    const origin = this.origin();
    const destination = this.destination();
    this.options.set(null);
    this.planError.set(null);
    this.tripLayer.clearLayers();
    if (!origin || !destination) {
      this.fitTrip();
      return;
    }
    const request = ++this.planRequest;
    this.planning.set(true);
    this.planner
      .plan(origin, destination)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (plan) => {
          if (request !== this.planRequest) return;
          this.planning.set(false);
          this.options.set(plan.options);
          this.selectedIndex.set(0);
          // Se dibuja cuando el panel de resultados ya tiene su alto, para encuadrar bien
          setTimeout(() => this.drawTrip(), 0);
        },
        error: () => {
          if (request !== this.planRequest) return;
          this.planning.set(false);
          this.planError.set(
            'No se pudo calcular el viaje. Revisa tu conexión e intenta de nuevo.',
          );
        },
      });
  }

  private initMap(): void {
    this.map = L.map(this.mapElement().nativeElement, { zoomControl: false }).setView(
      [SAN_MIGUEL.lat, SAN_MIGUEL.lng],
      14,
    );
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    });
    tiles.on('tileerror', () => this.switchToFallbackTiles());
    tiles.addTo(this.map);
    this.baseLayer = tiles;
    this.tripLayer.addTo(this.map);
    this.pointsLayer.addTo(this.map);
    this.map.on('moveend', () => {
      if (this.pickField()) this.emitPickCenter();
    });
    requestAnimationFrame(() => this.map?.invalidateSize({ pan: false }));
  }

  private switchToFallbackTiles(): void {
    if (!this.map || this.switchedTiles) return;
    this.switchedTiles = true;
    this.baseLayer?.removeFrom(this.map);
    const fallback = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap © CARTO',
    });
    fallback.on('tileerror', () =>
      this.tileError.set('No se pudo cargar el mapa base. Revisa tu conexión.'),
    );
    fallback.addTo(this.map);
    this.baseLayer = fallback;
  }

  private emitPickCenter(): void {
    const center = this.map?.getCenter();
    if (center) {
      this.pickLabel.set(null);
      this.pickCenter.next({ lat: center.lat, lng: center.lng });
    }
  }

  private drawPoints(): void {
    this.pointsLayer.clearLayers();
    const origin = this.origin();
    const destination = this.destination();
    if (origin) pointMarker(origin, ORIGIN_COLOR, 'Origen').addTo(this.pointsLayer);
    if (destination) pointMarker(destination, DESTINATION_COLOR, 'Destino').addTo(this.pointsLayer);
  }

  private drawTrip(): void {
    this.tripLayer.clearLayers();
    const option = this.selectedOption();
    if (option) {
      for (const leg of option.legs) {
        if (leg.mode === 'walk') {
          L.polyline(
            [
              [leg.from.lat, leg.from.lng],
              [leg.to.lat, leg.to.lng],
            ],
            { color: '#475569', weight: 4, opacity: 0.9, dashArray: '2 8', lineCap: 'round' },
          ).addTo(this.tripLayer);
          continue;
        }
        const points = leg.path.map((p) => [p.lat, p.lng] as L.LatLngExpression);
        L.polyline(points, { color: NAVY, weight: 9, opacity: 0.9 }).addTo(this.tripLayer);
        L.polyline(points, { color: leg.route.color, weight: 6 }).addTo(this.tripLayer);
        const boardAt = leg.boardStop ? ` en ${stopLabel(leg.boardStop)}` : '';
        const alightAt = leg.alightStop ? ` en ${stopLabel(leg.alightStop)}` : '';
        stopMarker(leg.board, leg.route.color, `Sube a la ruta ${leg.route.code}${boardAt}`).addTo(
          this.tripLayer,
        );
        stopMarker(
          leg.alight,
          leg.route.color,
          `Bájate de la ruta ${leg.route.code}${alightAt}`,
        ).addTo(this.tripLayer);
      }
    }
    this.fitTrip();
  }

  /** Encuadra origen, destino y el viaje elegido sin taparlos con el panel. */
  private fitTrip(): void {
    if (!this.map) return;
    this.map.invalidateSize({ pan: false });
    const bounds = L.latLngBounds([]);
    for (const point of [this.origin(), this.destination()]) {
      if (point) bounds.extend([point.lat, point.lng]);
    }
    for (const leg of this.selectedOption()?.legs ?? []) {
      if (leg.mode === 'bus') leg.path.forEach((p) => bounds.extend([p.lat, p.lng]));
    }
    if (!bounds.isValid()) return;
    if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
      this.map.setView(bounds.getCenter(), 16);
      return;
    }
    const size = this.map.getSize();
    const desktop = window.matchMedia('(min-width: 768px)').matches;
    const panelHeight =
      this.panel()?.nativeElement.querySelector('[data-results]')?.getBoundingClientRect().height ??
      0;
    this.map.fitBounds(bounds, {
      paddingTopLeft: [24, desktop ? 24 : 150],
      paddingBottomRight: [24, desktop ? 24 : Math.min(panelHeight + 24, size.y * 0.55)],
      maxZoom: 16,
    });
  }
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

function pointMarker(point: GeoPoint, color: string, label: string): L.CircleMarker {
  return L.circleMarker([point.lat, point.lng], {
    radius: 10,
    color: '#ffffff',
    weight: 3,
    fillColor: color,
    fillOpacity: 1,
  }).bindTooltip(label);
}

/** "la parada Parque El Niño"; si el nombre ya dice "Parada ...", se deja así. */
export function stopLabel(name: string): string {
  return /^parada\b/i.test(name)
    ? `la ${name.charAt(0).toLowerCase()}${name.slice(1)}`
    : `la parada ${name}`;
}

function stopMarker(point: GeoPoint, color: string, label: string): L.CircleMarker {
  return L.circleMarker([point.lat, point.lng], {
    radius: 7,
    color,
    weight: 4,
    fillColor: '#ffffff',
    fillOpacity: 1,
  }).bindTooltip(label);
}

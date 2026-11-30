import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Geolocation } from '@capacitor/geolocation';
import * as L from 'leaflet';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
import { NativeAppService } from '../../core/services/native-app.service';
import { GeoPoint, RouteDetail, RouteSummary } from '../../core/models/route.model';
import { RouteCardComponent } from '../../shared/components/route-card/route-card.component';

const DEFAULT_LOCATION: GeoPoint = { lat: 13.4833, lng: -88.1833 };

@Component({
  selector: 'app-map-view',
  imports: [ReactiveFormsModule, RouteCardComponent],
  templateUrl: './map-view.component.html',
})
export class MapViewComponent implements AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly busRouteService = inject(BusRouteService);
  private readonly nativeApp = inject(NativeAppService);
  private map: L.Map | undefined;
  private routeLayer = L.layerGroup();
  private locationLayer = L.layerGroup();
  private baseLayer: L.TileLayer | undefined;
  private hasSwitchedTileProvider = false;
  private userLocation: GeoPoint | null = null;
  private selectedRouteBounds: L.LatLngBounds | null = null;
  private panelDragStartY: number | null = null;
  private panelDragged = false;
  private openedForSearch = false;
  private panelResizeObserver: ResizeObserver | undefined;
  private mapResizeFrame: number | null = null;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly searchQuery = signal('');
  readonly nearbyRoutes = signal<RouteSummary[]>([]);
  readonly isSheetExpanded = signal(false);
  readonly showAllRoutes = signal(false);
  readonly panelDragOffset = signal(0);
  readonly isPanelDragging = signal(false);
  readonly mapSheet = viewChild<ElementRef<HTMLElement>>('mapSheet');
  readonly mapSearchInput = viewChild<ElementRef<HTMLInputElement>>('mapSearch');
  readonly allRoutes = this.busRouteService.routes;
  readonly visibleNearbyRoutes = computed(() => {
    const selectedId = this.selectedRoute()?.id;
    return this.nearbyRoutes().filter((route) => route.id !== selectedId);
  });
  readonly exploreRoutes = computed(() => {
    const selectedId = this.selectedRoute()?.id;
    const nearbyIds = new Set(this.nearbyRoutes().map((route) => route.id));

    return this.allRoutes()
      .filter((route) => route.id !== selectedId && !nearbyIds.has(route.id))
      .sort(
        (first, second) =>
          Number(second.priority) - Number(first.priority) || first.code.localeCompare(second.code),
      );
  });
  readonly visibleExploreRoutes = computed(() => {
    const routes = this.exploreRoutes();
    return this.showAllRoutes() ? routes : routes.slice(0, 6);
  });
  readonly hasMoreExploreRoutes = computed(
    () => this.exploreRoutes().length > this.visibleExploreRoutes().length,
  );
  readonly searchResults = computed(() => {
    const query = this.searchQuery().trim();
    return query ? this.busRouteService.searchRoutes(query).slice(0, 5) : [];
  });
  readonly selectedRoute = this.busRouteService.selectedRoute;
  readonly selectedRouteDetail = this.busRouteService.selectedRouteDetail;
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly isLocating = signal(false);
  readonly isLoadingRoute = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly tileErrorMessage = signal<string | null>(null);
  readonly locationMessage = signal<string | null>(null);
  readonly hasLocation = signal(false);

  ngAfterViewInit(): void {
    this.initMap();
    this.observePanelSize();

    const queryParams = this.route.snapshot.queryParamMap;
    const initialQuery = queryParams.get('q');
    if (initialQuery) {
      this.searchControl.setValue(initialQuery);
      this.searchQuery.set(initialQuery);
    }

    const enteredSearch =
      queryParams.get('mode') === 'search' || queryParams.get('focus') === 'search';
    this.openedForSearch = enteredSearch;
    if (enteredSearch || queryParams.get('panel') === 'collapsed') {
      this.isSheetExpanded.set(false);
    } else if (queryParams.get('panel') === 'expanded') {
      this.isSheetExpanded.set(true);
    }

    requestAnimationFrame(() => {
      this.map?.invalidateSize({ pan: false });
      if (enteredSearch) this.focusSearchInput();
    });
    this.loadRoutesForSearch();

    if (this.isAuthenticated()) {
      this.requestLocation();
    }

    const selectedDetail = this.selectedRouteDetail();
    if (selectedDetail) {
      this.drawRoute(selectedDetail);
    } else {
      const selectedRoute = this.selectedRoute();
      if (selectedRoute) this.loadSelectedRoute(selectedRoute);
    }
  }

  ngOnDestroy(): void {
    this.panelResizeObserver?.disconnect();
    if (this.mapResizeFrame !== null) cancelAnimationFrame(this.mapResizeFrame);
    this.map?.remove();
    this.routeLayer.clearLayers();
    this.locationLayer.clearLayers();
  }

  onSearchInput(): void {
    this.searchQuery.set(this.searchControl.value);
  }

  onPanelTransitionEnd(event: TransitionEvent): void {
    if (event.propertyName !== 'height' && event.propertyName !== 'max-height') return;
    this.invalidateMapSize();
  }

  selectSearchResult(route: RouteSummary): void {
    this.searchControl.setValue(route.code);
    this.searchQuery.set(route.code);
    this.busRouteService.selectRoute(route);
    this.loadSelectedRoute(route);
  }

  showMoreRoutes(): void {
    this.showAllRoutes.set(true);
  }

  toggleSheet(): void {
    if (this.panelDragged) {
      this.panelDragged = false;
      return;
    }
    this.isSheetExpanded.update((expanded) => !expanded);
    this.scheduleRouteFrame();
  }

  onPanelPointerDown(event: PointerEvent): void {
    this.panelDragStartY = event.clientY;
    this.panelDragged = false;
    this.panelDragOffset.set(0);
    this.isPanelDragging.set(true);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  onPanelPointerMove(event: PointerEvent): void {
    if (this.panelDragStartY === null) return;
    const delta = event.clientY - this.panelDragStartY;
    if (Math.abs(delta) > 12) this.panelDragged = true;
    if (this.panelDragged) {
      this.panelDragOffset.set(Math.max(-240, Math.min(240, delta)));
    }
  }

  onPanelPointerUp(event: PointerEvent): void {
    if (this.panelDragStartY === null) return;

    const delta = event.clientY - this.panelDragStartY;
    this.panelDragStartY = null;
    this.isPanelDragging.set(false);
    this.panelDragOffset.set(0);
    if (Math.abs(delta) < 40) return;

    this.isSheetExpanded.set(delta < 0);
    this.scheduleRouteFrame();
  }

  requestLocation(): void {
    if (!this.isAuthenticated()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: '/map' } });
      return;
    }

    if (this.nativeApp.isNative) {
      void this.requestNativeLocation();
      return;
    }

    if (!navigator.geolocation) {
      this.locationMessage.set('Tu navegador no permite acceder a la ubicación.');
      return;
    }

    this.isLocating.set(true);
    this.locationMessage.set(null);
    navigator.geolocation.getCurrentPosition(
      (position) =>
        this.onLocationFound({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }),
      (error) => {
        this.isLocating.set(false);
        this.locationMessage.set(this.getLocationErrorMessage(error.code));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  /**
   * App de Android: el plugin pide el permiso de ubicación con el diálogo del sistema y,
   * si el GPS está apagado, Android ofrece encenderlo.
   */
  private async requestNativeLocation(): Promise<void> {
    if (this.isLocating()) return;
    this.isLocating.set(true);
    this.locationMessage.set(null);
    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      });
      this.onLocationFound({ lat: position.coords.latitude, lng: position.coords.longitude });
    } catch (error) {
      this.isLocating.set(false);
      this.locationMessage.set(this.getNativeLocationErrorMessage(error));
    }
  }

  private onLocationFound(location: GeoPoint): void {
    this.isLocating.set(false);
    this.hasLocation.set(true);
    this.showUserLocation(location);
    this.loadNearbyRoutes(location);
  }

  zoomIn(): void {
    this.map?.zoomIn();
  }

  zoomOut(): void {
    this.map?.zoomOut();
  }

  centerOnLocation(): void {
    if (!this.hasLocation()) {
      this.requestLocation();
      return;
    }

    if (this.userLocation) {
      this.map?.setView([this.userLocation.lat, this.userLocation.lng], 15);
    }
  }

  onPayRoute(route: RouteSummary): void {
    if (!this.isAuthenticated()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: '/payment' } });
      return;
    }

    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }

  private initMap(): void {
    this.map = L.map('map', { zoomControl: false }).setView(
      [DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng],
      15,
    );

    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    });
    this.baseLayer = tiles;
    tiles.on('tileerror', () => this.switchToFallbackTiles());
    tiles.addTo(this.map);

    this.routeLayer.addTo(this.map);
    this.locationLayer.addTo(this.map);
  }

  private observePanelSize(): void {
    const panel = this.mapSheet()?.nativeElement;
    if (!panel || typeof ResizeObserver === 'undefined') return;

    this.panelResizeObserver = new ResizeObserver(() => this.invalidateMapSize());
    this.panelResizeObserver.observe(panel);
  }

  private switchToFallbackTiles(): void {
    if (!this.map || this.hasSwitchedTileProvider) return;

    this.hasSwitchedTileProvider = true;
    this.baseLayer?.removeFrom(this.map);
    const fallbackTiles = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        maxZoom: 19,
        attribution: '© OpenStreetMap © CARTO',
      },
    );
    fallbackTiles.on('tileerror', () => {
      this.tileErrorMessage.set(
        'No se pudo cargar el mapa base. Revisa tu conexión e inténtalo de nuevo.',
      );
    });
    this.baseLayer = fallbackTiles;
    fallbackTiles.addTo(this.map);
  }

  private loadRoutesForSearch(): void {
    if (this.busRouteService.routes().length > 0) {
      this.selectInitialRoute();
      return;
    }

    this.busRouteService.loadRoutes().subscribe({
      next: () => this.selectInitialRoute(),
      error: () => this.errorMessage.set('No se pudieron cargar las rutas para la búsqueda.'),
    });
  }

  private selectInitialRoute(): void {
    if (this.selectedRoute() || this.selectedRouteDetail()) return;

    const initialQuery = this.searchQuery().trim();
    if (initialQuery) {
      const matchingRoute = this.busRouteService.searchRoutes(initialQuery)[0];
      if (matchingRoute) this.selectSearchResult(matchingRoute);
      return;
    }

    if (this.openedForSearch) return;

    const firstRoute = this.busRouteService.routes()[0];
    if (!firstRoute) return;

    this.busRouteService.selectRoute(firstRoute);
    this.loadSelectedRoute(firstRoute);
  }

  private loadSelectedRoute(route: RouteSummary): void {
    this.isLoadingRoute.set(true);
    this.errorMessage.set(null);
    this.busRouteService.getRouteDetail(route.id).subscribe({
      next: (detail) => {
        this.isLoadingRoute.set(false);
        this.drawRoute(detail);
      },
      error: () => {
        this.isLoadingRoute.set(false);
        this.errorMessage.set('No se pudo cargar el recorrido de esta ruta.');
      },
    });
  }

  private loadNearbyRoutes(location: GeoPoint): void {
    this.isLoadingRoute.set(true);
    this.busRouteService.getNearbyRoutes(location.lat, location.lng).subscribe({
      next: (results) => {
        this.isLoadingRoute.set(false);
        this.nearbyRoutes.set(results.map((result) => result.route));
        if (results.length === 0) {
          this.locationMessage.set('No encontramos rutas cercanas en este momento.');
        }
      },
      error: () => {
        this.isLoadingRoute.set(false);
        this.locationMessage.set('No se pudieron cargar las rutas cercanas.');
      },
    });
  }

  private showUserLocation(location: GeoPoint): void {
    if (!this.map) return;

    this.userLocation = location;
    this.locationLayer.clearLayers();
    L.circleMarker([location.lat, location.lng], {
      radius: 9,
      color: '#0A2D69',
      weight: 3,
      fillColor: '#FFC700',
      fillOpacity: 1,
    })
      .bindTooltip('Tu ubicación', { permanent: false })
      .addTo(this.locationLayer);
  }

  private drawRoute(detail: RouteDetail): void {
    if (!this.map) return;

    this.map.invalidateSize({ pan: false });
    this.routeLayer.clearLayers();
    const bounds = L.latLngBounds([]);
    let drawnSegments = 0;
    const drawSegments = (segments: GeoPoint[][], dashed: boolean) => {
      for (const segment of segments) {
        const points = segment.map(({ lat, lng }) => [lat, lng] as L.LatLngExpression);
        if (points.length < 2) continue;

        L.polyline(points, {
          color: '#0A2D69',
          weight: 9,
          opacity: 0.9,
          dashArray: dashed ? '10 8' : undefined,
        }).addTo(this.routeLayer);
        L.polyline(points, {
          color: detail.color,
          weight: 6,
          opacity: dashed ? 0.8 : 1,
          dashArray: dashed ? '10 8' : undefined,
        }).addTo(this.routeLayer);
        drawnSegments += 1;
        points.forEach((point) => bounds.extend(point));
      }
    };

    drawSegments(detail.outbound, false);
    drawSegments(detail.inbound, true);

    if (drawnSegments === 0 || !bounds.isValid()) {
      this.errorMessage.set('La ruta no contiene un recorrido dibujable.');
      return;
    }

    this.selectedRouteBounds = bounds;
    this.fitSelectedRoute();
  }

  private scheduleRouteFrame(): void {
    this.invalidateMapSize();
  }

  private fitSelectedRoute(): void {
    if (!this.map || !this.selectedRouteBounds) return;

    this.map.invalidateSize({ pan: false });
    const mapHeight = this.map.getSize().y;
    if (mapHeight <= 0) return;

    const sheetHeight = this.mapSheet()?.nativeElement.getBoundingClientRect().height ?? 0;
    const topPadding = Math.min(112, Math.max(48, Math.floor(mapHeight * 0.18)));
    const minimumVisibleHeight = Math.min(180, Math.max(120, Math.floor(mapHeight * 0.28)));
    const maximumBottomPadding = Math.max(32, mapHeight - topPadding - minimumVisibleHeight);
    const bottomPadding = Math.min(Math.max(sheetHeight + 16, 48), maximumBottomPadding);

    this.map.fitBounds(this.selectedRouteBounds, {
      paddingTopLeft: [16, topPadding],
      paddingBottomRight: [16, bottomPadding],
      maxZoom: 16,
    });
  }

  private invalidateMapSize(): void {
    if (this.mapResizeFrame !== null) return;

    this.mapResizeFrame = requestAnimationFrame(() => {
      this.mapResizeFrame = null;
      this.map?.invalidateSize({ pan: false });
    });
  }

  private focusSearchInput(): void {
    this.mapSearchInput()?.nativeElement.focus({ preventScroll: true });
  }

  /** Errores del plugin de ubicación de Capacitor (códigos OS-PLUG-GLOC-xxxx). */
  private getNativeLocationErrorMessage(error: unknown): string {
    const code = Number(/(\d{4})$/.exec((error as { code?: string } | null)?.code ?? '')?.[1]);
    if (code === 3) {
      return 'No concediste permiso para usar tu ubicación. Actívalo en Ajustes > Aplicaciones > RouteSV > Permisos.';
    }
    if (code === 7 || code === 17) {
      return 'Activa la ubicación (GPS) de tu teléfono e intenta de nuevo.';
    }
    if (code === 9) return 'Necesitamos que actives la ubicación del teléfono para ubicarte.';
    if (code === 10) return 'La solicitud de ubicación tardó demasiado. Intenta de nuevo.';
    return 'No se pudo obtener tu ubicación.';
  }

  private getLocationErrorMessage(code: number): string {
    if (code === 1) return 'No concediste permiso para usar tu ubicación.';
    if (code === 2) return 'No se pudo determinar tu ubicación.';
    if (code === 3) return 'La solicitud de ubicación tardó demasiado. Intenta de nuevo.';
    return 'No se pudo obtener tu ubicación.';
  }
}

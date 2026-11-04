import { AfterViewInit, Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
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
  private map: L.Map | undefined;
  private routeLayer = L.layerGroup();
  private locationLayer = L.layerGroup();
  private baseLayer: L.TileLayer | undefined;
  private hasSwitchedTileProvider = false;
  private userLocation: GeoPoint | null = null;
  private panelDragStartY: number | null = null;
  private panelDragged = false;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly searchQuery = signal('');
  readonly nearbyRoutes = signal<RouteSummary[]>([]);
  readonly isSheetExpanded = signal(false);
  readonly visibleNearbyRoutes = computed(() => {
    const selectedId = this.selectedRoute()?.id;
    return this.nearbyRoutes().filter((route) => route.id !== selectedId);
  });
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
    requestAnimationFrame(() => this.map?.invalidateSize({ pan: false }));
    const initialQuery = this.route.snapshot.queryParamMap.get('q');
    if (initialQuery) {
      this.searchControl.setValue(initialQuery);
      this.searchQuery.set(initialQuery);
    }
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
    this.map?.remove();
    this.routeLayer.clearLayers();
    this.locationLayer.clearLayers();
  }

  onSearchInput(): void {
    this.searchQuery.set(this.searchControl.value);
  }

  selectSearchResult(route: RouteSummary): void {
    this.searchControl.setValue(route.code);
    this.searchQuery.set(route.code);
    this.busRouteService.selectRoute(route);
    this.loadSelectedRoute(route);
  }

  toggleSheet(): void {
    if (this.panelDragged) {
      this.panelDragged = false;
      return;
    }
    this.isSheetExpanded.update((expanded) => !expanded);
  }

  onPanelPointerDown(event: PointerEvent): void {
    this.panelDragStartY = event.clientY;
    this.panelDragged = false;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  onPanelPointerMove(event: PointerEvent): void {
    if (this.panelDragStartY === null) return;
    if (Math.abs(event.clientY - this.panelDragStartY) > 12) this.panelDragged = true;
  }

  onPanelPointerUp(event: PointerEvent): void {
    if (this.panelDragStartY === null) return;

    const delta = event.clientY - this.panelDragStartY;
    this.panelDragStartY = null;
    if (Math.abs(delta) < 40) return;

    this.isSheetExpanded.set(delta < 0);
  }

  requestLocation(): void {
    if (!this.isAuthenticated()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: '/map' } });
      return;
    }

    if (!navigator.geolocation) {
      this.locationMessage.set('Tu navegador no permite acceder a la ubicación.');
      return;
    }

    this.isLocating.set(true);
    this.locationMessage.set(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location: GeoPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        this.isLocating.set(false);
        this.hasLocation.set(true);
        this.showUserLocation(location);
        this.loadNearbyRoutes(location);
      },
      (error) => {
        this.isLocating.set(false);
        this.locationMessage.set(this.getLocationErrorMessage(error.code));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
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

    this.map.setView([location.lat, location.lng], 15);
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

    this.map.fitBounds(bounds, { padding: [40, 40] });
  }

  private getLocationErrorMessage(code: number): string {
    if (code === 1) return 'No concediste permiso para usar tu ubicación.';
    if (code === 2) return 'No se pudo determinar tu ubicación.';
    if (code === 3) return 'La solicitud de ubicación tardó demasiado. Intenta de nuevo.';
    return 'No se pudo obtener tu ubicación.';
  }
}

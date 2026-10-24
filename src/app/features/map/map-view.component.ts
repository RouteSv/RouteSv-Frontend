import { Component, inject, OnInit, OnDestroy, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { RouteCardComponent } from '../../shared/components/route-card/route-card.component';
import { BusRouteService } from '../../core/services/bus-route.service';
import { BusRoute } from '../../core/models/route.model';

@Component({
  selector: 'app-map-view',
  imports: [ReactiveFormsModule, RouteCardComponent],
  templateUrl: './map-view.component.html',
})
export class MapViewComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly busRouteService = inject(BusRouteService);
  private map: L.Map | undefined;

  readonly searchControl = new FormControl('');
  readonly nearbyRoutes = computed(() => this.busRouteService.routes().slice(0, 2));

  ngOnInit(): void {
    this.initMap();
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
    }
  }

  private initMap(): void {
    // Initialize map centered on San Miguel, El Salvador
    this.map = L.map('map', {
      zoomControl: false, // Disable default zoom to keep it clean on mobile
    }).setView([13.4833, -88.1833], 15);

    // Add free OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(this.map);

    // Fix for default Leaflet marker icons not loading in some setups
    const iconDefault = L.icon({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });
    L.Marker.prototype.options.icon = iconDefault;

    // Add a marker for the current location (simulated)
    L.marker([13.4833, -88.1833]).addTo(this.map);
  }

  onPayRoute(route: BusRoute): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}

import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { RouteCardComponent } from '../home/components/route-card.component';
import { BusRoute } from '../../core/models/route.model';

@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [ReactiveFormsModule, RouteCardComponent],
  templateUrl: './map-view.component.html'
})
export class MapViewComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private map: L.Map | undefined;

  searchControl = new FormControl('');
  nearbyRoutes = signal<BusRoute[]>([]);

  ngOnInit() {
    this.initMap();
    this.loadRoutes();
  }

  ngOnDestroy() {
    if (this.map) {
      this.map.remove();
    }
  }

  private initMap() {
    // Initialize map centered on San Miguel, El Salvador
    this.map = L.map('map', {
      zoomControl: false // Disable default zoom to keep it clean on mobile
    }).setView([13.4833, -88.1833], 15);

    // Add free OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    // Fix for default Leaflet marker icons not loading in some setups
    const iconDefault = L.icon({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });
    L.Marker.prototype.options.icon = iconDefault;

    // Add a marker for the current location (simulated)
    L.marker([13.4833, -88.1833]).addTo(this.map);
  }

  private loadRoutes() {
    this.nearbyRoutes.set([
      {
        id: '1',
        code: '90',
        name: 'Ruta 90',
        description: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
        color: '#0e2245',
        fare: 0.35,
        path: [],
        stops: []
      },
      {
        id: '2',
        code: '16',
        name: 'Ruta 16',
        description: 'Terminal de San Miguel, Mercado, Chinameca, UNIVO, Cancha, La Tapa',
        color: '#0e2245',
        fare: 0.35,
        path: [],
        stops: []
      }
    ]);
  }

  goBack() {
    this.router.navigate(['/']);
  }
}

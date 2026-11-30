import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GeoPoint } from '../models/route.model';
import { Place, TripPlan } from '../models/trip.model';

/** Planificador de viajes y búsqueda de lugares de San Miguel. */
@Injectable({ providedIn: 'root' })
export class TripPlannerService {
  private readonly http = inject(HttpClient);
  private readonly placesUrl = `${environment.apiUrl}/places`;
  private popular$?: Observable<Place[]>;

  /** Lugares conocidos (se piden una sola vez). */
  popularPlaces(): Observable<Place[]> {
    return (this.popular$ ??= this.http
      .get<Place[]>(`${this.placesUrl}/popular`)
      .pipe(shareReplay({ bufferSize: 1, refCount: false })));
  }

  searchPlaces(query: string): Observable<Place[]> {
    const q = query.trim();
    if (!q) return this.popularPlaces();
    return this.http.get<Place[]>(`${this.placesUrl}/search`, { params: { q } });
  }

  /** Nombre de la calle o lugar de un punto del mapa. */
  reverse(point: GeoPoint): Observable<Place> {
    return this.http.get<Place>(`${this.placesUrl}/reverse`, {
      params: { lat: point.lat.toFixed(6), lng: point.lng.toFixed(6) },
    });
  }

  plan(from: GeoPoint, to: GeoPoint): Observable<TripPlan> {
    if (!Number.isFinite(from.lat) || !Number.isFinite(to.lat)) {
      return of({ from, to, straightDistanceMeters: 0, options: [] });
    }
    return this.http.get<TripPlan>(`${environment.apiUrl}/routes/plan`, {
      params: {
        fromLat: from.lat.toFixed(6),
        fromLng: from.lng.toFixed(6),
        toLat: to.lat.toFixed(6),
        toLng: to.lng.toFixed(6),
      },
    });
  }
}

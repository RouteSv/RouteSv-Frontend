import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';

/** QR fijo de cobro de la cuenta del conductor (no vence). */
export interface DriverQr {
  /** Id único del QR para esta cuenta. */
  id: string;
  unitNumber: string;
  driverName: string;
  fare: number;
  route: { id: string; code: string; name: string };
  /** Texto que va dentro del código QR. */
  qrContent: string;
}

export interface DriverRouteOption {
  id: string;
  code: string;
  name: string;
}

/** Dinero cobrado por el conductor con su QR. */
export interface DriverEarnings {
  total: number;
  count: number;
  today: number;
  todayCount: number;
  currency: string;
}

/** Datos del conductor: su QR fijo de cobro y la ruta que maneja. */
@Injectable({ providedIn: 'root' })
export class DriverService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /** QR fijo del conductor, o null si todavía no eligió la ruta que maneja. */
  getQr() {
    return this.http.get<DriverQr | null>(`${this.api}/rides/qr`);
  }

  /** Cambia la ruta del conductor y devuelve su QR para esa ruta. */
  setRoute(routeId: string) {
    return this.http.post<DriverQr>(`${this.api}/rides/qr`, { routeId });
  }

  /** Dinero cobrado por el conductor (total y hoy). */
  getEarnings() {
    return this.http.get<DriverEarnings>(`${this.api}/rides/earnings`);
  }

  getRoutes() {
    return this.http.get<unknown>(`${this.api}/routes`).pipe(
      map((res) => {
        const body = res as { data?: unknown; items?: unknown };
        const list = Array.isArray(res) ? res : (body.data ?? body.items ?? []);
        return list as DriverRouteOption[];
      }),
    );
  }
}

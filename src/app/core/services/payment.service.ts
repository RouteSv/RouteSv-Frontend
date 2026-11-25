import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  BusUnitQRData,
  PassValidationResult,
  PaymentConfig,
  PaymentTransaction,
} from '../models/payment.model';
import { RouteSummary } from '../models/route.model';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/payments`;
  private readonly passesUrl = `${environment.apiUrl}/passes`;

  readonly currentScannedUnit = signal<BusUnitQRData | null>(null);

  getConfig() {
    return this.http.get<PaymentConfig>(`${this.apiUrl}/config`);
  }

  /** Pagos del usuario, del más reciente al más antiguo, con su ticket. */
  getMyPayments() {
    return this.http.get<PaymentTransaction[]>(`${this.apiUrl}/me`);
  }

  parseQRContent(content: string): BusUnitQRData | null {
    try {
      const data = JSON.parse(content) as Partial<BusUnitQRData>;
      if (
        typeof data?.busId === 'string' &&
        data.busId.trim() &&
        typeof data.routeCode === 'string' &&
        data.routeCode.trim() &&
        typeof data.fare === 'number' &&
        Number.isFinite(data.fare) &&
        data.fare > 0
      ) {
        const unit: BusUnitQRData = {
          busId: data.busId,
          routeCode: data.routeCode,
          unitNumber: typeof data.unitNumber === 'string' ? data.unitNumber : 'N/A',
          driverName: typeof data.driverName === 'string' ? data.driverName : undefined,
          fare: data.fare,
        };
        this.currentScannedUnit.set(unit);
        return unit;
      }
      return null;
    } catch {
      return null;
    }
  }

  createPayPalOrder(unit: BusUnitQRData) {
    return this.http.post<{ orderId: string }>(`${this.apiUrl}/paypal/create-order`, {
      busId: unit.busId,
      amount: unit.fare,
    });
  }

  capturePayPalOrder(orderId: string, unit: BusUnitQRData) {
    return this.http.post<PaymentTransaction>(`${this.apiUrl}/paypal/capture-order`, {
      orderId,
      busId: unit.busId,
    });
  }

  /** Construye el QR equivalente al que genera el seed del backend para pruebas sin cámara. */
  buildSeededUnitFromRoute(route: RouteSummary): BusUnitQRData {
    const prefix = route.type === 'MICROBUS' ? 'MB' : 'B';
    return {
      busId: `${route.id}-u01`,
      routeCode: route.code,
      unitNumber: `${prefix}-${route.code}-01`,
      driverName: 'Conductor Demo',
      fare: route.fare,
    };
  }

  /** Valida el QR de un pasajero al abordar (solo DRIVER o ADMIN). */
  validatePass(qr: string, routeId: string) {
    return this.http.post<PassValidationResult>(`${this.passesUrl}/validate`, {
      qr,
      routeId,
    });
  }

  clearScannedUnit(): void {
    this.currentScannedUnit.set(null);
  }
}

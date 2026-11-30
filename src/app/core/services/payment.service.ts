import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { BusUnitQRData, PaymentConfig, PaymentTransaction } from '../models/payment.model';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/payments`;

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
          ...(typeof data.rideId === 'string' && { rideId: data.rideId }),
          ...(typeof data.expiresAt === 'string' && { expiresAt: data.expiresAt }),
        };
        if (unit.expiresAt && new Date(unit.expiresAt).getTime() < Date.now()) return null;
        this.currentScannedUnit.set(unit);
        return unit;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Crea la orden de PayPal. Con `returnTo: 'app'` PayPal regresa a la app de Android
   * (routesv://pago) en vez de a la página web, y la respuesta trae el link para aprobar.
   */
  createPayPalOrder(unit: BusUnitQRData, returnTo?: 'web' | 'app') {
    return this.http.post<{ orderId: string; approveUrl?: string }>(
      `${this.apiUrl}/paypal/create-order`,
      {
        busId: unit.busId,
        amount: unit.fare,
        ...(unit.rideId && { rideId: unit.rideId }),
        ...(returnTo && { returnTo }),
      },
    );
  }

  capturePayPalOrder(orderId: string, unit: BusUnitQRData) {
    return this.http.post<PaymentTransaction>(`${this.apiUrl}/paypal/capture-order`, {
      orderId,
      busId: unit.busId,
    });
  }

  clearScannedUnit(): void {
    this.currentScannedUnit.set(null);
  }
}

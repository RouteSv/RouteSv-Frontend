import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { BusUnitQRData, DigitalTicket, PaymentTransaction } from '../models/payment.model';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/payments`;

  readonly currentScannedUnit = signal<BusUnitQRData | null>(null);
  readonly currentTicket = signal<DigitalTicket | null>(null);

  parseQRContent(content: string): BusUnitQRData | null {
    try {
      const data = JSON.parse(content) as Partial<BusUnitQRData>;
      if (data.busId && data.routeCode && typeof data.fare === 'number') {
        const unit: BusUnitQRData = {
          busId: data.busId,
          routeCode: data.routeCode,
          unitNumber: data.unitNumber ?? 'N/A',
          driverName: data.driverName,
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

  clearScannedUnit(): void {
    this.currentScannedUnit.set(null);
  }
}

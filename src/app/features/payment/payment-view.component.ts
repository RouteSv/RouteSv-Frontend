import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PaymentService } from '../../core/services/payment.service';
import { QrReaderComponent } from '../../shared/components/qr-reader/qr-reader.component';

@Component({
  selector: 'app-payment-view',
  imports: [CurrencyPipe, QrReaderComponent],
  templateUrl: './payment-view.component.html',
})
export class PaymentViewComponent {
  private readonly router = inject(Router);
  private readonly payment = inject(PaymentService);

  readonly unit = this.payment.currentScannedUnit;
  readonly scanError = signal('');

  constructor() {
    this.payment.clearScannedUnit();
  }

  onReadCode(code: string): void {
    this.scanError.set(
      this.payment.parseQRContent(code)
        ? ''
        : 'Este código no corresponde a una unidad de RouteSV.',
    );
  }

  scanAnother(): void {
    this.scanError.set('');
    this.payment.clearScannedUnit();
  }

  goBack(): void {
    this.router.navigate(['/home']);
  }
}

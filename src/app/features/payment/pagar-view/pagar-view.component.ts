import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { DriverQrComponent } from '../../driver/driver-qr.component';
import { PaymentViewComponent } from '../payment-view.component';

/**
 * Pestaña Pagar: el conductor ve su QR de cobro (con descarga en PDF);
 * cualquier otro usuario ve la pantalla para pagar su pasaje.
 */
@Component({
  selector: 'app-pagar-view',
  imports: [DriverQrComponent, PaymentViewComponent],
  templateUrl: './pagar-view.component.html',
})
export class PagarViewComponent {
  private readonly auth = inject(AuthService);
  readonly isDriver = computed(() => this.auth.currentUser()?.role === 'DRIVER');
}

import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toDataURL } from 'qrcode';
import type { PaymentConfig, PaymentTransaction } from '../../../core/models/payment.model';
import { AuthService } from '../../../core/services/auth.service';
import { PaymentService } from '../../../core/services/payment.service';

/** Formato de fecha fijo (la app no registra un locale en español). */
export const PAYMENT_DATE_FORMAT = 'dd/MM/yyyy h:mm a';

@Component({
  selector: 'app-payment-methods',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './payment-methods.component.html',
})
export class PaymentMethodsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly paymentService = inject(PaymentService);

  readonly dateFormat = PAYMENT_DATE_FORMAT;

  readonly config = signal<PaymentConfig | null>(null);
  readonly configError = signal(false);
  readonly payments = signal<PaymentTransaction[] | null>(null);
  readonly paymentsError = signal<string | null>(null);
  readonly openQrId = signal<string | null>(null);
  readonly qrImages = signal<Record<string, string>>({});

  /** Texto del estado de PayPal según el modo del backend. */
  readonly paypalStatus = computed(() => {
    if (this.configError()) return 'No se pudo consultar el estado';
    switch (this.config()?.mode) {
      case 'mock':
        return 'Disponible · modo de prueba (pago simulado)';
      case 'sandbox':
        return 'Disponible · PayPal Sandbox (pruebas)';
      case 'live':
        return 'Disponible';
      default:
        return 'Consultando…';
    }
  });

  ngOnInit(): void {
    this.paymentService.getConfig().subscribe({
      next: (config) => this.config.set(config),
      error: () => this.configError.set(true),
    });
    this.loadPayments();
  }

  loadPayments(): void {
    this.paymentsError.set(null);
    this.paymentService.getMyPayments().subscribe({
      next: (payments) => this.payments.set(payments),
      error: (err: HttpErrorResponse) => {
        // Token vencido o usuario inexistente: la sesión ya no sirve
        if (err.status === 401 || err.status === 404) {
          this.auth.logout();
          return;
        }
        this.paymentsError.set(
          err.status === 0
            ? 'No se pudo conectar con el servidor.'
            : 'No se pudieron cargar tus pagos.',
        );
      },
    });
  }

  /** Muestra u oculta el QR de un ticket activo para enseñarlo al conductor. */
  async toggleQr(payment: PaymentTransaction): Promise<void> {
    if (this.openQrId() === payment.id) {
      this.openQrId.set(null);
      return;
    }
    const qr = payment.ticket?.status === 'ACTIVE' ? payment.ticket.qr : null;
    if (!qr) return;
    if (!this.qrImages()[payment.id]) {
      const image = await toDataURL(qr, { width: 256, margin: 2 });
      this.qrImages.update((images) => ({ ...images, [payment.id]: image }));
    }
    this.openQrId.set(payment.id);
  }

  methodLabel(payment: PaymentTransaction): string {
    switch (payment.method) {
      case 'DEMO':
        return 'Pago simulado';
      case 'PAYPAL_SANDBOX':
        return 'PayPal Sandbox';
      case 'PAYPAL':
        return 'PayPal';
      default:
        return 'PayPal';
    }
  }
}

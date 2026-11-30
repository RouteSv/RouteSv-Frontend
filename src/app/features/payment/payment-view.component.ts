import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { loadScript, type PayPalButtonsComponent } from '@paypal/paypal-js';
import { toDataURL } from 'qrcode';
import { firstValueFrom } from 'rxjs';
import type { BusUnitQRData, DigitalTicket, PaymentConfig } from '../../core/models/payment.model';
import { NativeAppService, type PaypalAppResult } from '../../core/services/native-app.service';
import { PaymentService } from '../../core/services/payment.service';
import { QrReaderComponent } from '../../shared/components/qr-reader/qr-reader.component';

@Component({
  selector: 'app-payment-view',
  imports: [CurrencyPipe, DatePipe, QrReaderComponent, RouterLink],
  templateUrl: './payment-view.component.html',
})
export class PaymentViewComponent {
  private readonly router = inject(Router);
  private readonly payment = inject(PaymentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly native = inject(NativeAppService);
  private readonly paypalContainer =
    viewChild.required<ElementRef<HTMLDivElement>>('paypalContainer');
  private buttons?: PayPalButtonsComponent;
  /** Orden abierta en PayPal desde la app de Android, mientras el pasajero la aprueba. */
  private pendingOrder: string | null = null;
  private resolvingOrder = false;

  /** true en la app de Android: PayPal se abre en una pestaña segura, sin el SDK web. */
  readonly isNativeApp = this.native.isNative;
  readonly waitingPayPal = signal(false);

  readonly unit = this.payment.currentScannedUnit;
  readonly scanError = signal('');
  readonly paymentError = signal('');
  readonly paymentNotice = signal('');
  readonly busy = signal(false);
  readonly config = signal<PaymentConfig | null>(null);
  readonly approvedOrder = signal<string | null>(null);
  readonly ticket = signal<DigitalTicket | null>(null);
  readonly ticketImage = signal('');
  readonly checkoutReady = signal(false);

  constructor() {
    this.payment.clearScannedUnit();
    this.destroyRef.onDestroy(() => this.closeButtons());
    if (this.isNativeApp) {
      // PayPal devolvió al pasajero a la app con routesv://pago?resultado=...
      this.native.paypalReturns
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(({ result, orderId }) => {
          if (orderId && orderId !== this.pendingOrder) return;
          void this.finishPayPal(result);
        });
      // Cerró la pestaña de PayPal sin volver por el link: se revisa si igual pagó.
      // Se espera un momento para que el link de regreso (si llegó) se procese primero.
      this.native.browserClosed
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => setTimeout(() => void this.finishPayPal(), 1500));
    }
  }

  onReadCode(code: string): void {
    this.scanError.set(
      this.payment.parseQRContent(code)
        ? ''
        : 'Este código no corresponde a una unidad de RouteSV.',
    );
  }

  scanAnother(): void {
    this.closeButtons();
    this.scanError.set('');
    this.paymentError.set('');
    this.paymentNotice.set('');
    this.config.set(null);
    this.approvedOrder.set(null);
    this.ticket.set(null);
    this.ticketImage.set('');
    this.checkoutReady.set(false);
    this.payment.clearScannedUnit();
  }

  async prepareCheckout(): Promise<void> {
    const unit = this.unit();
    if (!unit || this.busy()) return;
    this.busy.set(true);
    this.paymentError.set('');
    try {
      const config = await firstValueFrom(this.payment.getConfig());
      if (this.destroyRef.destroyed) return;
      this.config.set(config);
      if (config.mode !== 'mock' && !this.isNativeApp) await this.renderButtons(config, unit);
      if (!this.destroyRef.destroyed) this.checkoutReady.set(true);
    } catch (error) {
      this.closeButtons();
      this.showError(error, 'No se pudo preparar el pago. Intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  async simulatePayment(): Promise<void> {
    const unit = this.unit();
    if (!unit || this.busy() || this.config()?.mode !== 'mock') return;
    this.busy.set(true);
    this.paymentError.set('');
    try {
      const orderId = await this.createOrder(unit);
      if (!this.destroyRef.destroyed) await this.capture(orderId, unit);
    } catch (error) {
      this.showError(error, 'No se pudo crear el pago de prueba.');
    } finally {
      this.busy.set(false);
    }
  }

  /** App de Android: crea la orden y abre PayPal en una pestaña segura (Custom Tab). */
  async payInPayPal(): Promise<void> {
    const unit = this.unit();
    const config = this.config();
    if (!unit || !config || config.mode === 'mock' || this.busy() || this.waitingPayPal()) return;
    this.busy.set(true);
    this.paymentError.set('');
    this.paymentNotice.set('');
    try {
      const order = await firstValueFrom(this.payment.createPayPalOrder(unit, 'app'));
      if (this.destroyRef.destroyed) return;
      this.pendingOrder = order.orderId;
      this.waitingPayPal.set(true);
      this.paymentNotice.set('Completa el pago en PayPal. Al terminar vuelves aquí solo.');
      await this.native.openInAppBrowser(
        order.approveUrl ?? paypalApproveUrl(config.mode, order.orderId),
      );
    } catch (error) {
      this.pendingOrder = null;
      this.waitingPayPal.set(false);
      this.paymentNotice.set('');
      this.showError(error, 'No se pudo abrir PayPal. Intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  /**
   * Termina el pago abierto en PayPal desde la app. `result` viene del link de regreso;
   * sin él (el pasajero cerró la pestaña), se le pregunta al backend si igual se pagó.
   */
  private async finishPayPal(result?: PaypalAppResult): Promise<void> {
    const orderId = this.pendingOrder;
    const unit = this.unit();
    if (!orderId || !unit || this.resolvingOrder) return;
    this.resolvingOrder = true;
    this.pendingOrder = null;
    this.waitingPayPal.set(false);
    try {
      if (result === 'cancelado') {
        this.paymentNotice.set('Cancelaste el pago. Puedes intentarlo de nuevo.');
        return;
      }
      await this.capture(orderId, unit, result === undefined);
    } finally {
      this.resolvingOrder = false;
    }
  }

  async confirmAgain(): Promise<void> {
    const orderId = this.approvedOrder();
    const unit = this.unit();
    if (orderId && unit && !this.busy()) await this.capture(orderId, unit);
  }

  private async renderButtons(config: PaymentConfig, unit: BusUnitQRData): Promise<void> {
    if (!config.clientId) throw new Error('Falta el Client ID de PayPal');
    const paypal = await loadScript({
      clientId: config.clientId,
      currency: config.currency,
      environment: config.mode === 'sandbox' ? 'sandbox' : 'production',
      intent: 'capture',
    });
    if (this.destroyRef.destroyed) return;
    const buttons = paypal?.Buttons?.({
      fundingSource: 'paypal',
      createOrder: () => this.createOrder(unit),
      onApprove: ({ orderID }) => this.capture(orderID, unit),
      onCancel: () => {
        this.paymentNotice.set('Cancelaste el pago. Puedes intentarlo de nuevo.');
        this.busy.set(false);
      },
      onError: () => {
        if (!this.paymentError()) this.paymentError.set('PayPal no pudo iniciar el pago.');
        this.busy.set(false);
      },
    });
    if (!buttons?.isEligible()) throw new Error('PayPal no está disponible');
    this.buttons = buttons;
    await buttons.render(this.paypalContainer().nativeElement);
  }

  private async createOrder(unit: BusUnitQRData): Promise<string> {
    this.paymentError.set('');
    this.paymentNotice.set('');
    this.busy.set(true);
    try {
      const order = await firstValueFrom(this.payment.createPayPalOrder(unit));
      return order.orderId;
    } catch (error) {
      this.showError(error, 'No se pudo crear la orden.');
      this.busy.set(false);
      throw error;
    }
  }

  /**
   * @param closedWithoutReturn el pasajero cerró PayPal sin volver por el link: si la
   * orden no está aprobada no es un error, solo no pagó.
   */
  private async capture(
    orderId: string,
    unit: BusUnitQRData,
    closedWithoutReturn = false,
  ): Promise<void> {
    this.approvedOrder.set(orderId);
    this.busy.set(true);
    this.paymentNotice.set('');
    this.paymentError.set('');
    try {
      const payment = await firstValueFrom(this.payment.capturePayPalOrder(orderId, unit));
      if (payment.status === 'pending') {
        this.paymentNotice.set('El pago sigue pendiente de confirmación.');
        return;
      }
      this.approvedOrder.set(null);
      this.closeButtons();
      this.checkoutReady.set(false);
      if (payment.status !== 'completed' || !payment.ticket) {
        this.paymentError.set(
          'El pago no generó un ticket. Revisa el estado antes de volver a pagar.',
        );
        return;
      }
      this.ticket.set(payment.ticket);
      if (payment.ticket.status === 'ACTIVE' && payment.ticket.qr) {
        this.ticketImage.set(await toDataURL(payment.ticket.qr, { width: 256, margin: 2 }));
      }
    } catch (error) {
      if (closedWithoutReturn && error instanceof HttpErrorResponse && error.status === 400) {
        this.approvedOrder.set(null);
        this.paymentNotice.set('No completaste el pago en PayPal. Puedes intentarlo de nuevo.');
        return;
      }
      this.showError(
        error,
        'No pudimos confirmar el pago. Consulta la misma orden antes de volver a pagar.',
      );
    } finally {
      this.busy.set(false);
    }
  }

  private closeButtons(): void {
    void this.buttons?.close().catch(() => undefined);
    this.buttons = undefined;
  }

  private showError(error: unknown, fallback: string): void {
    const message = error instanceof HttpErrorResponse ? error.error?.message : null;
    this.paymentError.set(typeof message === 'string' ? message : fallback);
  }

  goBack(): void {
    this.router.navigate(['/home']);
  }
}

/** Link de aprobación de PayPal, si el backend no lo mandó. */
function paypalApproveUrl(mode: PaymentConfig['mode'], orderId: string): string {
  const host = mode === 'live' ? 'www.paypal.com' : 'www.sandbox.paypal.com';
  return `https://${host}/checkoutnow?token=${encodeURIComponent(orderId)}`;
}

import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { loadScript, type PayPalButtonsComponent } from '@paypal/paypal-js';
import { toDataURL } from 'qrcode';
import { firstValueFrom } from 'rxjs';
import type {
  BusUnitQRData,
  DigitalTicket,
  PassValidationResult,
  PaymentConfig,
} from '../../core/models/payment.model';
import { AuthService } from '../../core/services/auth.service';
import { BusRouteService } from '../../core/services/bus-route.service';
import { PaymentService } from '../../core/services/payment.service';
import { QrReaderComponent } from '../../shared/components/qr-reader/qr-reader.component';

@Component({
  selector: 'app-payment-view',
  imports: [CurrencyPipe, DatePipe, FormsModule, QrReaderComponent, RouterLink],
  templateUrl: './payment-view.component.html',
})
export class PaymentViewComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly payment = inject(PaymentService);
  private readonly authService = inject(AuthService, { optional: true });
  private readonly busRouteService = inject(BusRouteService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly paypalContainer =
    viewChild.required<ElementRef<HTMLDivElement>>('paypalContainer');
  private buttons?: PayPalButtonsComponent;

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

  // Simulador de QR de unidad y validador de conductor (pruebas sin cámara física)
  readonly routes = computed(() => this.busRouteService?.routes() ?? []);
  readonly selectedSimRouteId = signal('');
  readonly simulatedUnit = computed<BusUnitQRData | null>(() => {
    const list = this.routes();
    if (list.length === 0 || !this.payment.buildSeededUnitFromRoute) return null;
    const id =
      this.selectedSimRouteId() ||
      this.busRouteService?.selectedRoute()?.id ||
      list[0].id;
    const route = list.find((r) => r.id === id) ?? list[0];
    return this.payment.buildSeededUnitFromRoute(route);
  });
  readonly simulatedUnitQrImage = signal('');
  readonly manualQrText = signal('');
  readonly copiedQr = signal(false);

  readonly isDriverOrAdmin = computed(() => {
    const role = this.authService?.currentUser()?.role;
    return role === 'DRIVER' || role === 'ADMIN';
  });
  readonly validateQrInput = signal('');
  readonly validateRouteId = signal('');
  readonly isValidating = signal(false);
  readonly validationResult = signal<PassValidationResult | null>(null);

  constructor() {
    this.payment.clearScannedUnit();
    this.destroyRef.onDestroy(() => this.closeButtons());

    effect(() => {
      const sim = this.simulatedUnit();
      if (!sim) {
        this.simulatedUnitQrImage.set('');
        return;
      }
      void toDataURL(JSON.stringify(sim), { width: 200, margin: 2 })
        .then((url) => {
          if (!this.destroyRef.destroyed) this.simulatedUnitQrImage.set(url);
        })
        .catch(() => this.simulatedUnitQrImage.set(''));
    });
  }

  ngOnInit(): void {
    const preselected = this.busRouteService?.selectedRoute();
    if (preselected) {
      this.selectedSimRouteId.set(preselected.id);
      this.validateRouteId.set(preselected.id);
    }

    if (this.busRouteService && this.busRouteService.routes().length === 0) {
      this.busRouteService.loadRoutes().subscribe({
        next: (list) => {
          if (list.length > 0 && !this.selectedSimRouteId()) {
            this.selectedSimRouteId.set(list[0].id);
          }
          if (list.length > 0 && !this.validateRouteId()) {
            this.validateRouteId.set(list[0].id);
          }
        },
        error: () => undefined,
      });
    } else if (!this.validateRouteId() && this.routes().length > 0) {
      this.validateRouteId.set(this.routes()[0].id);
    }
  }

  onReadCode(code: string): void {
    this.copiedQr.set(false);
    this.scanError.set(
      this.payment.parseQRContent(code)
        ? ''
        : 'Este código no corresponde a una unidad de RouteSV.',
    );
  }

  simulateUnitScan(): void {
    const sim = this.simulatedUnit();
    if (!sim) {
      this.scanError.set('Selecciona una ruta para simular su unidad.');
      return;
    }
    this.onReadCode(JSON.stringify(sim));
  }

  parseManualQr(): void {
    const text = this.manualQrText().trim();
    if (!text) {
      this.scanError.set('Pega el JSON del código QR de la unidad.');
      return;
    }
    this.onReadCode(text);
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
    this.copiedQr.set(false);
    this.checkoutReady.set(false);
    this.payment.clearScannedUnit();
  }

  async copyTicketQr(pass: DigitalTicket): Promise<void> {
    if (!pass.qr) return;
    try {
      await navigator.clipboard.writeText(pass.qr);
      this.copiedQr.set(true);
      if (this.isDriverOrAdmin()) {
        this.validateQrInput.set(pass.qr);
      }
    } catch {
      this.paymentNotice.set('Selecciona y copia el token manualmente.');
    }
  }

  validatePassengerTicket(): void {
    const qr = this.validateQrInput().trim();
    const routeId = this.validateRouteId();
    if (!qr || !routeId || !this.payment.validatePass) return;

    this.paymentError.set('');
    this.validationResult.set(null);
    this.isValidating.set(true);

    this.payment.validatePass(qr, routeId).subscribe({
      next: (res) => {
        this.isValidating.set(false);
        this.validationResult.set(res);
      },
      error: (error) => {
        this.isValidating.set(false);
        this.showError(error, 'No se pudo validar el ticket.');
      },
    });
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
      if (config.mode !== 'mock') await this.renderButtons(config, unit);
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

  private async capture(orderId: string, unit: BusUnitQRData): Promise<void> {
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

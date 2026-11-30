import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { toDataURL } from 'qrcode';
import { firstValueFrom } from 'rxjs';
import {
  DriverService,
  type DriverQr,
  type DriverRouteOption,
} from '../../core/services/driver.service';
import { FileSaveService } from '../../core/services/file-save.service';
import { buildQrPdf } from '../../core/utils/qr-pdf';

/**
 * Pantalla Pagar del conductor: su QR fijo de cobro (no vence, uno por cuenta)
 * y el botón para descargarlo en PDF e imprimirlo.
 */
@Component({
  selector: 'app-driver-qr',
  imports: [CurrencyPipe],
  templateUrl: './driver-qr.component.html',
})
export class DriverQrComponent {
  private readonly router = inject(Router);
  private readonly driver = inject(DriverService);
  private readonly files = inject(FileSaveService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly qr = signal<DriverQr | null>(null);
  readonly qrImage = signal('');
  readonly routes = signal<DriverRouteOption[]>([]);
  readonly selectedRoute = signal('');
  readonly canChangeRoute = computed(
    () => !!this.selectedRoute() && this.selectedRoute() !== this.qr()?.route.id,
  );

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [routes, qr] = await Promise.all([
        firstValueFrom(this.driver.getRoutes()),
        firstValueFrom(this.driver.getQr()),
      ]);
      this.routes.set(routes);
      await this.show(qr);
    } catch (error) {
      this.fail(error);
    } finally {
      this.loading.set(false);
    }
  }

  onRouteChange(event: Event): void {
    this.selectedRoute.set((event.target as HTMLSelectElement).value);
  }

  async useRoute(): Promise<void> {
    const routeId = this.selectedRoute();
    if (!routeId || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      await this.show(await firstValueFrom(this.driver.setRoute(routeId)));
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  async downloadPdf(): Promise<void> {
    const qr = this.qr();
    if (!qr || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const pdf = buildQrPdf({
        qrContent: qr.qrContent,
        routeCode: qr.route.code,
        unitNumber: qr.unitNumber,
        driverName: qr.driverName,
        fare: qr.fare,
        qrId: qr.id,
      });
      await this.files.savePdf(pdf, `routesv-qr-ruta-${safeName(qr.route.code)}.pdf`);
      this.notice.set('PDF listo.');
    } catch {
      this.error.set('No se pudo crear el PDF. Intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  goBack(): void {
    void this.router.navigate(['/home']);
  }

  private async show(qr: DriverQr | null): Promise<void> {
    this.qr.set(qr);
    this.selectedRoute.set(qr?.route.id ?? '');
    this.qrImage.set(qr ? await toDataURL(qr.qrContent, { width: 320, margin: 2 }) : '');
  }

  private fail(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.error.set('Ocurrió un error. Intenta de nuevo.');
      return;
    }
    const msg: unknown = error.error?.message;
    this.error.set(
      error.status === 403
        ? 'Esta cuenta no es de conductor.'
        : (Array.isArray(msg) ? String(msg[0]) : typeof msg === 'string' ? msg : '') ||
            'Error de conexión. Revisa tu internet.',
    );
  }
}

function safeName(value: string): string {
  return value.replace(/[^A-Za-z0-9-]/g, '') || 'qr';
}

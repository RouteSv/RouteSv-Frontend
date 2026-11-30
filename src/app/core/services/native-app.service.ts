import { inject, Injectable, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { Subject } from 'rxjs';

/** Resultado que manda el backend al volver de PayPal a la app (routesv://pago?...). */
export type PaypalAppResult = 'completado' | 'pendiente' | 'cancelado' | 'error';

export interface PaypalAppReturn {
  result: PaypalAppResult;
  orderId: string | null;
}

const RESULTS: readonly PaypalAppResult[] = ['completado', 'pendiente', 'cancelado', 'error'];

/** Pantallas desde las que el botón Atrás de Android cierra la app en vez de regresar. */
const ROOT_PATHS = ['/home', '/auth/login'];

/**
 * Funciones de la app de Android (Capacitor): botón Atrás, links routesv:// que abren
 * la app y la pantalla de inicio. En el navegador no hace nada.
 */
@Injectable({ providedIn: 'root' })
export class NativeAppService {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);

  /** true dentro de la app de Android; false en el navegador. */
  readonly isNative = Capacitor.isNativePlatform();

  /** Avisos de PayPal al volver a la app. La pantalla de pago se suscribe mientras está abierta. */
  readonly paypalReturns = new Subject<PaypalAppReturn>();

  /** Se emite cuando el pasajero cierra la pestaña segura (Custom Tab) y vuelve a la app. */
  readonly browserClosed = new Subject<void>();

  private started = false;
  /** Pantallas que quieren usar el botón Atrás primero (ej. cerrar un panel abierto). */
  private readonly backHandlers: (() => boolean)[] = [];

  /**
   * Registra una función para el botón Atrás de Android. Si devuelve true, ya lo usó y no
   * se navega hacia atrás. Devuelve la función para quitarla.
   */
  onBack(handler: () => boolean): () => void {
    this.backHandlers.push(handler);
    return () => {
      const index = this.backHandlers.indexOf(handler);
      if (index >= 0) this.backHandlers.splice(index, 1);
    };
  }

  start(): void {
    if (!this.isNative || this.started) return;
    this.started = true;

    void App.addListener('backButton', ({ canGoBack }) =>
      this.zone.run(() => {
        for (const handler of [...this.backHandlers].reverse()) {
          if (handler()) return;
        }
        const path = this.router.url.split('?')[0];
        if (!canGoBack || ROOT_PATHS.includes(path)) {
          void App.exitApp();
        } else {
          history.back();
        }
      }),
    );

    void App.addListener('appUrlOpen', ({ url }) => this.zone.run(() => this.handleAppUrl(url)));

    void Browser.addListener('browserFinished', () =>
      this.zone.run(() => this.browserClosed.next()),
    );

    // Oculta la pantalla de inicio cuando Angular ya pintó la primera vista
    setTimeout(() => void SplashScreen.hide(), 300);
  }

  /** Abre una página (ej. PayPal) en una pestaña segura de Chrome dentro de la app. */
  openInAppBrowser(url: string): Promise<void> {
    return Browser.open({ url, toolbarColor: '#0e2245' });
  }

  /** Lee routesv://pago?resultado=...&orden=... */
  parsePaypalReturn(url: string): PaypalAppReturn | null {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }
    if (parsed.protocol !== 'routesv:' || parsed.host !== 'pago') return null;
    const result = parsed.searchParams.get('resultado') as PaypalAppResult | null;
    if (!result || !RESULTS.includes(result)) return null;
    const orderId = parsed.searchParams.get('orden');
    return { result, orderId: orderId && /^[A-Z0-9]{1,36}$/.test(orderId) ? orderId : null };
  }

  private handleAppUrl(url: string): void {
    const event = this.parsePaypalReturn(url);
    if (!event) return;
    if (this.paypalReturns.observed) {
      this.paypalReturns.next(event);
      return;
    }
    // La pantalla de pago ya no está abierta: se muestra el resultado en Mis pagos
    const page =
      event.result === 'completado' || event.result === 'pendiente'
        ? '/profile/payment-methods'
        : '/payment';
    void this.router.navigate([page], { queryParams: { pago: event.result } });
  }
}

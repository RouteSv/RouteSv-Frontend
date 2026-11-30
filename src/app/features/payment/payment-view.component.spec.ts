import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { NativeAppService, type PaypalAppReturn } from '../../core/services/native-app.service';
import { PaymentService } from '../../core/services/payment.service';
import { PaymentViewComponent } from './payment-view.component';

describe('PaymentViewComponent', () => {
  let fixture: ComponentFixture<PaymentViewComponent>;
  const unit = { busId: 'micro-2-u01', routeCode: '2', unitNumber: 'MB-2-01', fare: 0.25 };
  const currentScannedUnit = signal<typeof unit | null>(null);
  const createPayPalOrder = vi.fn(() => of({ orderId: 'MOCK-1' }));
  const capturePayPalOrder = vi.fn();

  beforeEach(() => {
    createPayPalOrder.mockClear();
    capturePayPalOrder.mockReset();
    TestBed.configureTestingModule({
      imports: [PaymentViewComponent],
      providers: [
        provideRouter([]),
        {
          provide: PaymentService,
          useValue: {
            currentScannedUnit,
            clearScannedUnit: () => currentScannedUnit.set(null),
            getConfig: () => of({ mode: 'mock', currency: 'USD', clientId: null }),
            createPayPalOrder,
            capturePayPalOrder,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(PaymentViewComponent);
    currentScannedUnit.set(unit);
  });

  it('reintenta la misma orden pendiente y dibuja el QR que devuelve el backend', async () => {
    capturePayPalOrder.mockReturnValueOnce(of({ status: 'pending', ticket: null }));
    capturePayPalOrder.mockReturnValueOnce(
      of({
        status: 'completed',
        ticket: {
          ticketNumber: 'RSV-123',
          status: 'ACTIVE',
          qr: 'RSV1.abc.123.firma',
          validUntil: '2026-11-14T04:00:00Z',
        },
      }),
    );
    const page = fixture.componentInstance;
    await page.prepareCheckout();
    await page.simulatePayment();
    expect(page.ticket()).toBeNull();
    expect(page.approvedOrder()).toBe('MOCK-1');
    await page.confirmAgain();
    fixture.detectChanges();
    expect(createPayPalOrder).toHaveBeenCalledTimes(1);
    expect(capturePayPalOrder).toHaveBeenNthCalledWith(2, 'MOCK-1', unit);
    expect(fixture.nativeElement.querySelector('img').src).toMatch(/^data:image\/png/);
  });
});

describe('PaymentViewComponent en la app de Android', () => {
  let page: PaymentViewComponent;
  const unit = { busId: 'micro-2-u01', routeCode: '2', unitNumber: 'MB-2-01', fare: 0.25 };
  const currentScannedUnit = signal<typeof unit | null>(null);
  const createPayPalOrder = vi.fn();
  const capturePayPalOrder = vi.fn();
  const openInAppBrowser = vi.fn(() => Promise.resolve());
  let paypalReturns: Subject<PaypalAppReturn>;
  let browserClosed: Subject<void>;
  const ticket = {
    ticketNumber: 'RSV-9',
    status: 'ACTIVE',
    qr: 'RSV1.abc.123.firma',
    validUntil: '2026-11-14T04:00:00Z',
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    createPayPalOrder.mockReset();
    capturePayPalOrder.mockReset();
    openInAppBrowser.mockClear();
    paypalReturns = new Subject();
    browserClosed = new Subject();
    TestBed.configureTestingModule({
      imports: [PaymentViewComponent],
      providers: [
        provideRouter([]),
        {
          provide: NativeAppService,
          useValue: { isNative: true, paypalReturns, browserClosed, openInAppBrowser },
        },
        {
          provide: PaymentService,
          useValue: {
            currentScannedUnit,
            clearScannedUnit: () => currentScannedUnit.set(null),
            getConfig: () => of({ mode: 'sandbox', currency: 'USD', clientId: 'id' }),
            createPayPalOrder,
            capturePayPalOrder,
          },
        },
      ],
    });
    page = TestBed.createComponent(PaymentViewComponent).componentInstance;
    currentScannedUnit.set(unit);
  });

  afterEach(() => vi.useRealTimers());

  const openPayPal = async () => {
    createPayPalOrder.mockReturnValueOnce(
      of({
        orderId: 'ORDER1',
        approveUrl: 'https://www.sandbox.paypal.com/checkoutnow?token=ORDER1',
      }),
    );
    await page.prepareCheckout();
    await page.payInPayPal();
  };

  it('abre PayPal en la pestaña segura con una orden que vuelve a la app', async () => {
    await openPayPal();
    expect(createPayPalOrder).toHaveBeenCalledWith(unit, 'app');
    expect(openInAppBrowser).toHaveBeenCalledWith(
      'https://www.sandbox.paypal.com/checkoutnow?token=ORDER1',
    );
    expect(page.waitingPayPal()).toBe(true);
  });

  it('al volver con el pago completado muestra el ticket una sola vez', async () => {
    capturePayPalOrder.mockReturnValue(of({ status: 'completed', ticket }));
    await openPayPal();
    paypalReturns.next({ result: 'completado', orderId: 'ORDER1' });
    browserClosed.next();
    await vi.runAllTimersAsync();
    expect(capturePayPalOrder).toHaveBeenCalledTimes(1);
    expect(capturePayPalOrder).toHaveBeenCalledWith('ORDER1', unit);
    expect(page.ticket()?.ticketNumber).toBe('RSV-9');
    expect(page.waitingPayPal()).toBe(false);
  });

  it('ignora el regreso de otra orden', async () => {
    await openPayPal();
    paypalReturns.next({ result: 'completado', orderId: 'OTRA' });
    await vi.runAllTimersAsync();
    expect(capturePayPalOrder).not.toHaveBeenCalled();
    expect(page.waitingPayPal()).toBe(true);
  });

  it('si cancela en PayPal no cobra y deja intentarlo otra vez', async () => {
    await openPayPal();
    paypalReturns.next({ result: 'cancelado', orderId: 'ORDER1' });
    await vi.runAllTimersAsync();
    expect(capturePayPalOrder).not.toHaveBeenCalled();
    expect(page.paymentNotice()).toContain('Cancelaste');
    expect(page.waitingPayPal()).toBe(false);
  });

  it('si cierra la pestaña sin pagar, avisa sin error', async () => {
    capturePayPalOrder.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'El pago todavía no fue aprobado en PayPal' },
          }),
      ),
    );
    await openPayPal();
    browserClosed.next();
    await vi.runAllTimersAsync();
    expect(capturePayPalOrder).toHaveBeenCalledTimes(1);
    expect(page.paymentNotice()).toContain('No completaste el pago');
    expect(page.paymentError()).toBe('');
    expect(page.approvedOrder()).toBeNull();
  });

  it('si cierra la pestaña después de pagar, igual muestra el ticket', async () => {
    capturePayPalOrder.mockReturnValue(of({ status: 'completed', ticket }));
    await openPayPal();
    browserClosed.next();
    await vi.runAllTimersAsync();
    expect(page.ticket()?.ticketNumber).toBe('RSV-9');
  });
});

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RouteSummary } from '../../core/models/route.model';
import { BusRouteService } from '../../core/services/bus-route.service';
import { PaymentService } from '../../core/services/payment.service';
import { PaymentViewComponent } from './payment-view.component';

const demoRoute: RouteSummary = {
  id: 'micro-2',
  code: '2',
  type: 'MICROBUS',
  name: 'Microbus 2',
  fare: 0.25,
  specialFare: null,
  color: '#0284c7',
  priority: true,
};

describe('PaymentViewComponent', () => {
  let fixture: ComponentFixture<PaymentViewComponent>;
  const unit = { busId: 'micro-2-u01', routeCode: '2', unitNumber: 'MB-2-01', fare: 0.25 };
  const currentScannedUnit = signal<typeof unit | null>(null);
  const createPayPalOrder = vi.fn(() => of({ orderId: 'MOCK-1' }));
  const capturePayPalOrder = vi.fn();

  beforeEach(() => {
    createPayPalOrder.mockClear();
    capturePayPalOrder.mockReset();
    currentScannedUnit.set(null);
    TestBed.configureTestingModule({
      imports: [PaymentViewComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: PaymentService,
          useValue: {
            currentScannedUnit,
            clearScannedUnit: () => currentScannedUnit.set(null),
            parseQRContent: (raw: string) => {
              const parsed = JSON.parse(raw) as typeof unit;
              currentScannedUnit.set(parsed);
              return parsed;
            },
            buildSeededUnitFromRoute: () => ({ ...unit, driverName: 'Conductor Demo' }),
            getConfig: () => of({ mode: 'mock', currency: 'USD', clientId: null }),
            createPayPalOrder,
            capturePayPalOrder,
          },
        },
      ],
    });
    const routeService = TestBed.inject(BusRouteService);
    routeService.routes.set([demoRoute]);
    routeService.selectRoute(demoRoute);
    fixture = TestBed.createComponent(PaymentViewComponent);
  });

  it('reintenta la misma orden pendiente y dibuja el QR que devuelve el backend', async () => {
    currentScannedUnit.set(unit);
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

  it('permite simular el escaneo de la unidad seleccionada desde el simulador', () => {
    fixture.detectChanges();
    const scanBtn = fixture.nativeElement.querySelector(
      '[data-testid="simulate-unit-scan"]',
    ) as HTMLButtonElement;
    expect(scanBtn).not.toBeNull();

    scanBtn.click();
    fixture.detectChanges();

    expect(currentScannedUnit()).toEqual({ ...unit, driverName: 'Conductor Demo' });
    expect(
      fixture.nativeElement.querySelector('[data-testid="confirm-simulated-payment"]') ??
        fixture.nativeElement.querySelector('[data-testid="prepare-checkout"]'),
    ).not.toBeNull();
  });
});

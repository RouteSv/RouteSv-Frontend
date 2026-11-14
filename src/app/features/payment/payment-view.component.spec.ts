import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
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

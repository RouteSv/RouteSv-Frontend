import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import type { PaymentTransaction } from '../../../core/models/payment.model';
import { AuthService } from '../../../core/services/auth.service';
import { PaymentService } from '../../../core/services/payment.service';
import { PaymentMethodsComponent } from './payment-methods.component';

const busUnit = { busId: 'micro-2-u01', routeCode: '2', unitNumber: 'MB-2-01', fare: 0.25 };

function payment(id: string, status: 'ACTIVE' | 'USED', qr: string | null): PaymentTransaction {
  return {
    id,
    orderId: `MOCK-${id}`,
    userId: 'user-1',
    busUnit,
    amount: 0.25,
    currency: 'USD',
    status: 'completed',
    method: 'DEMO',
    createdAt: '2026-11-23T20:00:00.000Z',
    ticket: {
      ticketNumber: `RSV-${id}`,
      transactionId: id,
      routeCode: '2',
      unitNumber: 'MB-2-01',
      amount: 0.25,
      issuedAt: '2026-11-23T20:00:00.000Z',
      validUntil: '2026-11-23T22:00:00.000Z',
      status,
      qr,
    },
  };
}

describe('PaymentMethodsComponent', () => {
  const getConfig = vi.fn();
  const getMyPayments = vi.fn();
  const logout = vi.fn();

  beforeEach(async () => {
    getConfig.mockReset().mockReturnValue(of({ mode: 'mock', clientId: null, currency: 'USD' }));
    getMyPayments.mockReset();
    logout.mockReset();
    await TestBed.configureTestingModule({
      imports: [PaymentMethodsComponent],
      providers: [
        { provide: PaymentService, useValue: { getConfig, getMyPayments } },
        { provide: AuthService, useValue: { logout } },
        provideRouter([]),
      ],
    }).compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(PaymentMethodsComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('muestra PayPal en modo de prueba, Wompi próximamente y el acceso a pagar con QR', () => {
    getMyPayments.mockReturnValue(of([]));
    const text: string = render().nativeElement.textContent;

    expect(text).toContain('modo de prueba');
    expect(text).toContain('Wompi');
    expect(text).toContain('Próximamente');
    expect(text).toContain('Aún no tienes pagos');
    expect(render().nativeElement.querySelector('a[href="/payment"]')).not.toBeNull();
  });

  it('lista los pagos y solo ofrece el QR de los tickets activos', async () => {
    getMyPayments.mockReturnValue(
      of([payment('a1', 'ACTIVE', 'RSV1.a1.123.firma'), payment('u1', 'USED', null)]),
    );
    const fixture = render();
    const buttons = fixture.nativeElement.querySelectorAll('button[aria-expanded]');

    expect(fixture.nativeElement.textContent).toContain('ya se usó');
    expect(buttons.length).toBe(1);

    await fixture.componentInstance.toggleQr(payment('a1', 'ACTIVE', 'RSV1.a1.123.firma'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img').src).toMatch(/^data:image\/png/);
  });

  it('muestra un error con reintento si no se pueden cargar los pagos', () => {
    getMyPayments.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const fixture = render();

    expect(fixture.componentInstance.paymentsError()).toBe('No se pudieron cargar tus pagos.');
    expect(logout).not.toHaveBeenCalled();
  });

  it('cierra la sesión si el token ya no sirve', () => {
    getMyPayments.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    render();

    expect(logout).toHaveBeenCalled();
  });
});

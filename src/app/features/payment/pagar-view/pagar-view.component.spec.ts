import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import type { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { DriverService } from '../../../core/services/driver.service';
import { PaymentService } from '../../../core/services/payment.service';
import { PagarViewComponent } from './pagar-view.component';

function render(role: User['role']) {
  const user = signal<User>({ id: 'u1', email: 'a@b.c', name: 'Ana', role });
  TestBed.configureTestingModule({
    imports: [PagarViewComponent],
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { currentUser: user } },
      {
        provide: DriverService,
        useValue: { getQr: () => of(null), getRoutes: () => of([]), setRoute: () => of(null) },
      },
      {
        provide: PaymentService,
        useValue: { currentScannedUnit: signal(null), clearScannedUnit: () => undefined },
      },
    ],
  });
  const fixture = TestBed.createComponent(PagarViewComponent);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('PagarViewComponent', () => {
  it('el conductor ve su QR de cobro', () => {
    const el = render('DRIVER');
    expect(el.querySelector('app-driver-qr')).not.toBeNull();
    expect(el.querySelector('app-payment-view')).toBeNull();
  });

  it('el pasajero ve la pantalla para pagar', () => {
    const el = render('PASSENGER');
    expect(el.querySelector('app-payment-view')).not.toBeNull();
    expect(el.querySelector('app-driver-qr')).toBeNull();
  });
});

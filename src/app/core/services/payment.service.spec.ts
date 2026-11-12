import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { PaymentService } from './payment.service';

describe('PaymentService', () => {
  let service: PaymentService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(PaymentService);
  });

  it('reconoce el QR de una unidad y permite limpiar la selección', () => {
    const unit = { busId: 'micro-2-u01', routeCode: '2', unitNumber: 'MB-2-01', fare: 0.25 };

    expect(service.parseQRContent(JSON.stringify(unit))).toEqual(unit);
    expect(service.currentScannedUnit()).toEqual(unit);
    service.clearScannedUnit();
    expect(service.currentScannedUnit()).toBeNull();
  });

  it.each([
    'RSV1.pase.firma',
    'null',
    '{"busId":123,"routeCode":"2","fare":0.25}',
    '{"busId":"micro-2-u01","routeCode":"2","fare":-1}',
  ])('rechaza un código que no identifica una unidad válida: %s', (code) => {
    expect(service.parseQRContent(code)).toBeNull();
    expect(service.currentScannedUnit()).toBeNull();
  });
});

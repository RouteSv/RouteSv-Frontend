import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { RouteSummary } from '../models/route.model';
import { PaymentService } from './payment.service';

describe('PaymentService', () => {
  let service: PaymentService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PaymentService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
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

  it('construye la unidad seeded del backend para una ruta', () => {
    const route: RouteSummary = {
      id: 'micro-2',
      code: '2',
      type: 'MICROBUS',
      name: 'Ruta 2',
      fare: 0.25,
      specialFare: null,
      color: '#0284c7',
      priority: true,
    };

    expect(service.buildSeededUnitFromRoute(route)).toEqual({
      busId: 'micro-2-u01',
      routeCode: '2',
      unitNumber: 'MB-2-01',
      driverName: 'Conductor Demo',
      fare: 0.25,
    });
  });

  it('envía la validación de pase al endpoint de conductores', () => {
    service.validatePass('RSV1.abc.123.sig', 'micro-2').subscribe((res) => {
      expect(res.valid).toBe(true);
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/passes/validate`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ qr: 'RSV1.abc.123.sig', routeId: 'micro-2' });
    req.flush({ valid: true, reason: null, message: 'Pase válido. Puede abordar.', pass: null });
  });
});

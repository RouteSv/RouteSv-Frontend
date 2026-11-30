import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NativeAppService } from './native-app.service';

describe('NativeAppService', () => {
  let service: NativeAppService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    service = TestBed.inject(NativeAppService);
  });

  it('en el navegador no es la app nativa', () => {
    expect(service.isNative).toBe(false);
  });

  it('lee el link de regreso de PayPal', () => {
    expect(service.parsePaypalReturn('routesv://pago?resultado=completado&orden=5O19ABC')).toEqual({
      result: 'completado',
      orderId: '5O19ABC',
    });
    expect(service.parsePaypalReturn('routesv://pago?resultado=cancelado')).toEqual({
      result: 'cancelado',
      orderId: null,
    });
  });

  it('ignora links que no son de pago o con datos raros', () => {
    expect(service.parsePaypalReturn('https://routessv.up.railway.app/pago')).toBeNull();
    expect(service.parsePaypalReturn('routesv://otra?resultado=completado')).toBeNull();
    expect(service.parsePaypalReturn('routesv://pago?resultado=robado')).toBeNull();
    expect(service.parsePaypalReturn('no es un link')).toBeNull();
    expect(service.parsePaypalReturn('routesv://pago?resultado=error&orden=<script>')).toEqual({
      result: 'error',
      orderId: null,
    });
  });

  it('los manejadores del botón Atrás se registran y se quitan', () => {
    const handler = vi.fn(() => true);
    const remove = service.onBack(handler);
    expect((service as unknown as { backHandlers: unknown[] }).backHandlers).toContain(handler);
    remove();
    expect((service as unknown as { backHandlers: unknown[] }).backHandlers).not.toContain(handler);
  });
});

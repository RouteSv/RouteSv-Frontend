import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DriverService, type DriverQr } from '../../core/services/driver.service';
import { FileSaveService } from '../../core/services/file-save.service';
import { DriverQrComponent } from './driver-qr.component';

const qr: DriverQr = {
  id: 'ride-fijo-1',
  unitNumber: 'B-88A-01',
  driverName: 'Juan Pérez',
  fare: 0.25,
  route: { id: 'bus-88-a', code: '88-A', name: 'Ruta 88-A' },
  qrContent: JSON.stringify({
    busId: 'bus-88-a-u01',
    routeCode: '88-A',
    fare: 0.25,
    rideId: 'ride-fijo-1',
  }),
};
const routes = [
  { id: 'bus-88-a', code: '88-A', name: 'Ruta 88-A' },
  { id: 'micro-2', code: '2', name: 'Micro 2' },
];

async function setup(current: DriverQr | null) {
  const driver = {
    getQr: vi.fn(() => of(current)),
    getRoutes: vi.fn(() => of(routes)),
    setRoute: vi.fn(() => of({ ...qr, id: 'ride-fijo-2', route: routes[1] })),
  };
  const files = { savePdf: vi.fn(() => Promise.resolve()) };
  TestBed.configureTestingModule({
    imports: [DriverQrComponent],
    providers: [
      provideRouter([]),
      { provide: DriverService, useValue: driver },
      { provide: FileSaveService, useValue: files },
    ],
  });
  const fixture = TestBed.createComponent(DriverQrComponent);
  await fixture.componentInstance.load();
  fixture.detectChanges();
  return { fixture, driver, files, page: fixture.componentInstance };
}

describe('DriverQrComponent', () => {
  it('muestra el QR fijo del conductor, sin cuenta regresiva', async () => {
    const { fixture } = await setup(qr);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="driver-qr"]')?.textContent).toContain('Ruta 88-A');
    expect(el.querySelector('img[alt="Código QR de cobro de tu unidad"]')).not.toBeNull();
    expect(el.textContent).toContain('No vence');
    expect(el.textContent).not.toContain('Vence en');
  });

  it('descarga el PDF con el QR', async () => {
    const { fixture, files } = await setup(qr);
    (
      fixture.nativeElement.querySelector('[data-testid="download-pdf"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    expect(files.savePdf).toHaveBeenCalledTimes(1);
    const [bytes, name] = files.savePdf.mock.calls[0] as unknown as [Uint8Array, string];
    expect(name).toBe('routesv-qr-ruta-88-A.pdf');
    expect(String.fromCharCode(...bytes.subarray(0, 8))).toBe('%PDF-1.4');
  });

  it('sin ruta elegida pide la ruta y crea el QR', async () => {
    const { fixture, driver, page } = await setup(null);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="download-pdf"]')).toBeNull();
    expect(el.textContent).toContain('¿Qué ruta manejas?');
    page.selectedRoute.set('micro-2');
    await page.useRoute();
    expect(driver.setRoute).toHaveBeenCalledWith('micro-2');
    expect(page.qr()?.id).toBe('ride-fijo-2');
  });
});

import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { DriverService, type DriverEarnings } from '../../core/services/driver.service';

/** Tarjeta "Dinero ganado" del perfil del conductor. Solo en la web, no en la APK. */
@Component({
  selector: 'app-driver-earnings',
  imports: [CurrencyPipe],
  template: `
    @if (data(); as d) {
      <section
        class="rounded-3xl border-2 border-routesv-blue-800 bg-routesv-gray-50 px-5 py-4 shadow-[4px_4px_0_0_var(--color-routesv-blue-800)]"
      >
        <h3 class="text-xl font-semibold text-routesv-gray-900">Dinero ganado</h3>
        <p class="mt-1 text-3xl font-bold text-routesv-blue-800">{{ d.total | currency: 'USD' }}</p>
        <p class="text-sm text-routesv-gray-800">{{ d.count }} pagos en total</p>
        <p class="mt-2 text-sm text-routesv-gray-800">
          Hoy: <span class="font-bold">{{ d.today | currency: 'USD' }}</span> ({{ d.todayCount }} pagos)
        </p>
      </section>
    }
  `,
})
export class DriverEarningsComponent {
  private readonly driver = inject(DriverService);
  readonly data = signal<DriverEarnings | null>(null);

  constructor() {
    // En la APK no se muestra; si falla la consulta, la tarjeta no aparece
    if (Capacitor.isNativePlatform()) return;
    this.driver.getEarnings().subscribe({
      next: (d) => this.data.set(d),
      error: () => this.data.set(null),
    });
  }
}

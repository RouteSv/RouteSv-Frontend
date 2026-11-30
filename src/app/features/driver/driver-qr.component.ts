import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toDataURL } from 'qrcode';
import { environment } from '../../../environments/environment';

interface Bus { id: string; unitNumber: string; route: { code: string }; qrContent: string; qr?: string }

@Component({
  selector: 'app-driver-qr',
  standalone: true,
  template: `
    <div class="p-4 max-w-md mx-auto space-y-4">
      <h1 class="text-2xl font-bold">QR de cobro por unidad</h1>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
      @for (b of buses(); track b.id) {
        <div class="card bg-base-100 shadow p-4 items-center text-center">
          <p class="font-semibold">Ruta {{ b.route.code }} · Unidad {{ b.unitNumber }}</p>
          @if (b.qr) { <img [src]="b.qr" alt="QR de la unidad" class="w-64 h-64" /> }
        </div>
      }
    </div>
  `,
})
export class DriverQrComponent {
  private http = inject(HttpClient);
  buses = signal<Bus[]>([]);
  error = signal('');
  constructor() {
    this.http.get<Bus[]>(`${environment.apiUrl}/buses`).subscribe({
      next: async (list) =>
        this.buses.set(await Promise.all(list.map(async (b) => ({ ...b, qr: await toDataURL(b.qrContent, { width: 280 }) })))),
      error: (e) => this.error.set(e.status === 403 ? 'Esta cuenta no es de conductor.' : 'No se pudieron cargar las unidades.'),
    });
  }
}

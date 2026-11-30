import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { toDataURL } from 'qrcode';
import { environment } from '../../../environments/environment';

interface Ride {
  id: string;
  expiresAt: string;
  unitNumber: string;
  route: { code: string; name: string };
  qrContent: string;
}
interface RouteOption { id: string; code: string; name: string }

@Component({
  selector: 'app-driver-qr',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="p-4 max-w-md mx-auto space-y-4">
      <h1 class="text-2xl font-bold">Conductor</h1>
      @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
      <select class="select select-bordered w-full" [(ngModel)]="routeId">
        <option value="" disabled>¿Qué ruta manejas?</option>
        @for (r of routes(); track r.id) {
          <option [value]="r.id">Ruta {{ r.code }} · {{ r.name }}</option>
        }
      </select>
      <button class="btn btn-primary w-full" [disabled]="busy()" (click)="start()">
        Iniciar nuevo viaje
      </button>
      @if (ride(); as r) {
        <div class="card bg-base-100 shadow p-4 items-center text-center">
          <p class="font-semibold">Ruta {{ r.route.code }} · Unidad {{ r.unitNumber }}</p>
          @if (qr()) { <img [src]="qr()" alt="QR de cobro del viaje" class="w-64 h-64" /> }
          <p class="text-sm">Vence en {{ left() }}</p>
        </div>
      } @else {
        <p class="text-sm text-gray-500">No hay viaje activo.</p>
      }
    </div>
  `,
})
export class DriverQrComponent {
  private http = inject(HttpClient);
  private api = environment.apiUrl;
  routes = signal<RouteOption[]>([]);
  ride = signal<Ride | null>(null);
  qr = signal('');
  left = signal('');
  error = signal('');
  busy = signal(false);
  routeId = '';

  constructor() {
    try {
      this.routeId = JSON.parse(localStorage.getItem('routesv_user') ?? '{}').routeId ?? '';
    } catch { /* sin usuario guardado */ }
    this.http.get<unknown>(`${this.api}/routes`).subscribe((res) => {
      const r = res as { data?: unknown; items?: unknown };
      this.routes.set((Array.isArray(res) ? res : (r.data ?? r.items ?? [])) as RouteOption[]);
    });
    this.http.get<Ride | null>(`${this.api}/rides/current`).subscribe({
      next: (ride) => this.show(ride),
      error: (e: HttpErrorResponse) => this.fail(e),
    });
    const t = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  start(): void {
    this.busy.set(true);
    this.error.set('');
    this.http.post<Ride>(`${this.api}/rides`, this.routeId ? { routeId: this.routeId } : {}).subscribe({
      next: (ride) => { this.busy.set(false); this.show(ride); },
      error: (e: HttpErrorResponse) => { this.busy.set(false); this.fail(e); },
    });
  }

  private async show(ride: Ride | null) {
    this.ride.set(ride);
    this.qr.set(ride ? await toDataURL(ride.qrContent, { width: 280 }) : '');
    this.tick();
  }

  private tick(): void {
    const r = this.ride();
    if (!r) return;
    const ms = new Date(r.expiresAt).getTime() - Date.now();
    if (ms <= 0) { this.ride.set(null); this.qr.set(''); return; }
    const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    this.left.set(`${m}:${String(s).padStart(2, '0')}`);
  }

  private fail(e: HttpErrorResponse): void {
    const msg = e.error?.message;
    this.error.set(e.status === 403 ? 'Esta cuenta no es de conductor.' : (Array.isArray(msg) ? msg[0] : msg) || 'Error de conexión.');
  }
}

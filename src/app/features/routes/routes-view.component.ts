import { Component } from '@angular/core';

@Component({
  selector: 'app-routes-view',
  standalone: true,
  template: `
    <div class="p-4 h-full flex flex-col gap-4">
      <h1 class="text-2xl font-bold">Rutas de Autobús</h1>
      <p class="text-base-content/70">Aquí mostraremos el listado y detalle de las rutas.</p>
      
      <!-- Placeholder de lista de rutas -->
      <div class="flex-1 space-y-3 mt-4">
        <div class="card bg-base-100 shadow-sm border border-base-200">
          <div class="card-body p-4">
            <h2 class="card-title text-lg">Ruta 101</h2>
            <p class="text-sm text-base-content/60">Santa Tecla - San Salvador</p>
          </div>
        </div>
        <div class="card bg-base-100 shadow-sm border border-base-200">
          <div class="card-body p-4">
            <h2 class="card-title text-lg">Ruta 44</h2>
            <p class="text-sm text-base-content/60">Ayutuxtepeque - Antiguo Cuscatlán</p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RoutesViewComponent {}

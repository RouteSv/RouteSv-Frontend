import { Component } from '@angular/core';

@Component({
  selector: 'app-profile-view',
  standalone: true,
  template: `
    <div class="p-4 h-full flex flex-col items-center justify-center gap-4 text-center mt-10">
      <div class="avatar placeholder">
        <div class="bg-neutral text-neutral-content rounded-full w-24">
          <span class="text-3xl">SV</span>
        </div>
      </div>
      
      <h1 class="text-2xl font-bold">Mi Perfil</h1>
      <p class="text-base-content/70">Configuración, historial de viajes y pagos.</p>

      <button class="btn btn-primary mt-4">
        <span class="icon-[lucide--settings] text-lg"></span>
        Configuración
      </button>
    </div>
  `
})
export class ProfileViewComponent {}

import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-home-view',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="p-5 bg-white min-h-screen pb-24">
      <!-- Header -->
      <div class="flex items-center gap-3 mb-6">
        
        <!-- Logo compuesto (Autobús + Pin amarillo simulando la imagen) -->
        <div class="relative w-14 h-14 flex-shrink-0 flex items-center justify-center">
          <span class="icon-[lucide--bus] text-[40px] text-[#0e2245]"></span>
          <span class="icon-[lucide--map-pin] text-[24px] text-yellow-400 absolute -top-1 -right-1 drop-shadow-md"></span>
        </div>
        
        <div>
          <h1 class="text-xl font-bold italic text-gray-900 leading-tight">San Miguel, SV</h1>
          <p class="text-sm text-gray-600">
            ¡HOLA, <span class="font-bold text-black">{{ username() }}</span>!
          </p>
        </div>
      </div>

      <!-- Search Bar conectada a un FormControl -->
      <div class="relative mb-8">
        <span class="icon-[lucide--search] absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></span>
        <input 
          type="text" 
          [formControl]="searchControl"
          placeholder="¿A donde vamos a ir hoy?"
          class="w-full bg-[#f4f4f4] text-gray-800 rounded-full py-3.5 pl-12 pr-4 outline-none focus:ring-2 focus:ring-[#0e2245] text-sm" 
        />
      </div>

      <!-- Section Title -->
      <h2 class="text-lg font-extrabold text-black mb-4">Recientes</h2>

      <!-- Cards List -->
      <div class="flex flex-col gap-4">

        <!-- Card 1 (Expanded) -->
        <div class="bg-[#f4f5f6] rounded-2xl p-4 shadow-sm border border-gray-100">
          <div class="flex justify-between items-start mb-2">
            <span class="bg-[#0e2245] text-white px-4 py-1 rounded-full text-sm font-bold italic shadow-sm">Ruta 90</span>
            <span class="icon-[lucide--chevron-up] text-xl text-black cursor-pointer"></span>
          </div>
          <p class="font-bold italic text-[13px] text-black pr-4 leading-relaxed">Terminal de San Miguel, Mercado, Hospital, UNIVO</p>

          <hr class="my-3 border-gray-300" />

          <div class="flex justify-between items-center mt-1">
            <div>
              <p class="text-[12px] text-gray-400 italic mb-0.5">Tarifa regular</p>
              <p class="font-bold text-lg text-black leading-none">$0.35</p>
            </div>
            <button class="bg-[#3b5998] hover:bg-[#2d4373] text-white px-4 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all active:scale-95 shadow-sm">
              <span class="icon-[lucide--qr-code] text-lg text-yellow-400"></span> Pagar con QR
            </button>
          </div>
        </div>

        <!-- Card 2 (Collapsed) -->
        <div class="bg-[#f4f5f6] rounded-2xl p-4 shadow-sm border border-gray-100">
          <div class="flex justify-between items-start mb-2">
            <span class="bg-[#0e2245] text-white px-4 py-1 rounded-full text-sm font-bold italic shadow-sm">Ruta 16</span>
            <span class="icon-[lucide--chevron-down] text-xl text-black cursor-pointer"></span>
          </div>
          <p class="font-bold italic text-[13px] text-black pr-4 leading-relaxed">Terminal de San Miguel, Mercado, Chinameca, UNIVO, Cancha, La Tapa</p>
        </div>

        <!-- Card 3 (Collapsed) -->
        <div class="bg-[#f4f5f6] rounded-2xl p-4 shadow-sm border border-gray-100">
          <div class="flex justify-between items-start mb-2">
            <span class="bg-[#0e2245] text-white px-4 py-1 rounded-full text-sm font-bold italic shadow-sm">Ruta 90</span>
            <span class="icon-[lucide--chevron-down] text-xl text-black cursor-pointer"></span>
          </div>
          <p class="font-bold italic text-[13px] text-black pr-4 leading-relaxed">Terminal de San Miguel, Mercado, Hospital, UNIVO</p>
        </div>

        <!-- Card 4 (Collapsed) -->
        <div class="bg-[#f4f5f6] rounded-2xl p-4 shadow-sm border border-gray-100">
          <div class="flex justify-between items-start mb-2">
            <span class="bg-[#0e2245] text-white px-4 py-1 rounded-full text-sm font-bold italic shadow-sm">Ruta 4</span>
            <span class="icon-[lucide--chevron-down] text-xl text-black cursor-pointer"></span>
          </div>
          <p class="font-bold italic text-[13px] text-black pr-4 leading-relaxed">Terminal de San Miguel, Mercado, Hospital, UNIVO</p>
        </div>

      </div>
    </div>
  `
})
export class HomeViewComponent implements OnInit {
  authService = inject(AuthService);
  
  // Control reactivo para la barra de búsqueda
  searchControl = new FormControl('');
  
  // Signal para almacenar el nombre que viene del backend
  username = signal<string>('Cargando...');

  ngOnInit() {
    // Aquí es donde consumirías el backend (ej. Postgres via tu API en Node/NestJS)
    // Como ejemplo, leemos el usuario actual del AuthService. Si no hay, lo simulamos.
    const user = this.authService.currentUser();
    
    if (user && user.fullName) {
      this.username.set(user.fullName);
    } else {
      // Simulación de llamada al backend para obtener el perfil del usuario:
      setTimeout(() => {
        this.username.set('@Ana'); // <-- Reemplaza por el dato real de tu DB Postgres
      }, 500);
    }
  }
}


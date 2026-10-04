import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 flex justify-around items-center h-[85px] pb-3 px-2">

      <a routerLink="/" #r1="routerLinkActive" routerLinkActive [routerLinkActiveOptions]="{exact:true}"
         class="flex flex-col items-center justify-center w-[72px] h-[60px] rounded-2xl transition-colors mt-2 {{ r1.isActive ? 'bg-[#0e2245] text-[#f5d020]' : 'text-black hover:bg-gray-50' }}">
        <span class="icon-[lucide--map] text-[26px] mb-1"></span>
        <span class="text-[9px] font-extrabold tracking-wide">MAPA</span>
      </a>

      <a routerLink="/favoritas" #r2="routerLinkActive" routerLinkActive
         class="flex flex-col items-center justify-center w-[72px] h-[60px] rounded-2xl transition-colors mt-2 {{ r2.isActive ? 'bg-[#0e2245] text-[#f5d020]' : 'text-black hover:bg-gray-50' }}">
        <span class="icon-[lucide--bookmark] text-[26px] mb-1"></span>
        <span class="text-[9px] font-extrabold tracking-wide">FAVORITAS</span>
      </a>

      <a routerLink="/pagar" #r3="routerLinkActive" routerLinkActive
         class="flex flex-col items-center justify-center w-[72px] h-[60px] rounded-2xl transition-colors mt-2 {{ r3.isActive ? 'bg-[#0e2245] text-[#f5d020]' : 'text-black hover:bg-gray-50' }}">
        <span class="icon-[lucide--qr-code] text-[26px] mb-1"></span>
        <span class="text-[9px] font-extrabold tracking-wide">PAGAR</span>
      </a>

      <a routerLink="/profile" #r4="routerLinkActive" routerLinkActive
         class="flex flex-col items-center justify-center w-[72px] h-[60px] rounded-2xl transition-colors mt-2 {{ r4.isActive ? 'bg-[#0e2245] text-[#f5d020]' : 'text-black hover:bg-gray-50' }}">
        <span class="icon-[lucide--user] text-[26px] mb-1"></span>
        <span class="text-[9px] font-extrabold tracking-wide">PERFIL</span>
      </a>

    </div>
  `
})
export class BottomNavComponent {}

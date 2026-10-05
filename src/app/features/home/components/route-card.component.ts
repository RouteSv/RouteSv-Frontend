import { Component, input, signal, OnInit } from '@angular/core';
import { BusRoute } from '../../../core/models/route.model';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-route-card',
  standalone: true,
  imports: [CurrencyPipe],
  template: `
    <div class="bg-[#f4f5f6] rounded-2xl p-4 shadow-sm border border-gray-100 transition-all">
      <div 
        class="flex justify-between items-start mb-2 cursor-pointer select-none" 
        (click)="toggle()"
      >
        <span class="bg-[#0e2245] text-white px-4 py-1 rounded-full text-sm font-bold italic shadow-sm">
          Ruta {{ route().code }}
        </span>
        <span [class]="expanded() ? 'icon-[lucide--chevron-up]' : 'icon-[lucide--chevron-down]'" class="text-xl text-black"></span>
      </div>
      
      <p class="font-bold italic text-[13px] text-black pr-4 leading-relaxed cursor-pointer select-none" (click)="toggle()">
        {{ route().description }}
      </p>

      @if (expanded()) {
        <hr class="my-3 border-gray-300" />
        <div class="flex justify-between items-center mt-1">
          <div>
            <p class="text-[12px] text-gray-400 italic mb-0.5">Tarifa regular</p>
            <p class="font-bold text-lg text-black leading-none">{{ route().fare | currency:'USD':'symbol':'1.2-2' }}</p>
          </div>
          <button class="bg-[#3b5998] hover:bg-[#2d4373] text-white px-4 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all active:scale-95 shadow-sm">
            <span class="icon-[lucide--qr-code] text-lg text-yellow-400"></span> Pagar con QR
          </button>
        </div>
      }
    </div>
  `
})
export class RouteCardComponent implements OnInit {
  route = input.required<BusRoute>();
  initiallyExpanded = input<boolean>(false);
  
  expanded = signal<boolean>(false);

  ngOnInit() {
    this.expanded.set(this.initiallyExpanded());
  }

  toggle() {
    this.expanded.update(e => !e);
  }
}

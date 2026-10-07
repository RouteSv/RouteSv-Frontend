import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { RouteCardComponent } from './components/route-card.component';
import { BusRoute } from '../../core/models/route.model';

@Component({
  selector: 'app-home-view',
  standalone: true,
  imports: [ReactiveFormsModule, RouteCardComponent],
  templateUrl: './home-view.component.html'
})
export class HomeViewComponent implements OnInit {
  authService = inject(AuthService);
  router = inject(Router);
  
  // Control reactivo para la barra de búsqueda
  searchControl = new FormControl('');
  searchActive = signal<boolean>(false);
  
  // Signal para almacenar el nombre que viene del backend
  username = signal<string>('Cargando...');

  // Signal para almacenar las rutas que vendrían del backend (Postgres)
  recentRoutes = signal<BusRoute[]>([]);

  onSearchBlur() {
    // Delay hiding so clicks on the dropdown register before it disappears
    setTimeout(() => this.searchActive.set(false), 200);
  }

  goToMap() {
    this.router.navigate(['/map']);
  }

  ngOnInit() {
    // 1. Simulación de carga del usuario
    const user = this.authService.currentUser();
    // (Usando fullName como tenías en tu código)
    if (user && (user as any).fullName) {
      this.username.set((user as any).fullName);
    } else {
      setTimeout(() => this.username.set('@Ana'), 500);
    }

    // 2. Simulación de llamada HTTP al backend (ej. GET /api/routes/recent)
    setTimeout(() => {
      this.recentRoutes.set([
        {
          id: '1',
          code: '90',
          name: 'Ruta 90',
          description: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
          color: '#0e2245',
          fare: 0.35,
          path: [],
          stops: []
        },
        {
          id: '2',
          code: '16',
          name: 'Ruta 16',
          description: 'Terminal de San Miguel, Mercado, Chinameca, UNIVO, Cancha, La Tapa',
          color: '#0e2245',
          fare: 0.35,
          path: [],
          stops: []
        },
        {
          id: '3',
          code: '90', // Variante o viaje distinto
          name: 'Ruta 90',
          description: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
          color: '#0e2245',
          fare: 0.35,
          path: [],
          stops: []
        },
        {
          id: '4',
          code: '4',
          name: 'Ruta 4',
          description: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
          color: '#0e2245',
          fare: 0.35,
          path: [],
          stops: []
        }
      ]);
    }, 600); // Simulamos 600ms de latencia
  }
}

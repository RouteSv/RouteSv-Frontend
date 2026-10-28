import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: 'passenger' | 'driver' | 'admin';
}

interface TraveledRoute {
  id: string;
  routeName: string;
  type: 'Microbús' | 'Autobús';
  date: string;
  time: string;
  fromTo: string;
  fare: string;
  paymentMethod: string;
}

@Component({
  selector: 'app-profile-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile-view.component.html'
})
export class ProfileViewComponent {
  user = signal<User>({
    id: 'usr-001',
    email: 'ana.martinez@routesv.sv',
    fullName: 'Ana',
    phoneNumber: '+503 7012-3456',
    role: 'passenger'
  });

  location = signal<string>('San Miguel, SV');
  isEditing = signal<boolean>(false);

  traveledRoutes = signal<TraveledRoute[]>([
    {
      id: '1',
      routeName: 'Ruta 90',
      type: 'Microbús',
      date: 'Hoy',
      time: '08:30 AM',
      fromTo: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
      fare: '$0.35',
      paymentMethod: 'QR Escaneado'
    },
    {
      id: '2',
      routeName: 'Ruta 16',
      type: 'Autobús',
      date: 'Ayer',
      time: '05:15 PM',
      fromTo: 'Terminal de San Miguel, Mercado, Chinameca, UNIVO, Cancha, La Tapa',
      fare: '$0.35',
      paymentMethod: 'Tarjeta SV'
    },
    {
      id: '3',
      routeName: 'Ruta 4',
      type: 'Microbús',
      date: '22 Oct',
      time: '02:10 PM',
      fromTo: 'Terminal de San Miguel, Mercado, Hospital, UNIVO',
      fare: '$0.35',
      paymentMethod: 'QR Escaneado'
    }
  ]);

  userInitials = computed(() => {
    const names = this.user().fullName.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return this.user().fullName.substring(0, 2).toUpperCase();
  });

  toggleEditMode() {
    this.isEditing.update(editing => !editing);
  }

  updateFullName(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.user.update(current => ({ ...current, fullName: value }));
  }

  updatePhone(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.user.update(current => ({ ...current, phoneNumber: value }));
  }
}
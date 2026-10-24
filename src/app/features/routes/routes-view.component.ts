import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BusRouteService } from '../../core/services/bus-route.service';
import { RouteCardComponent } from '../home/components/route-card.component';
import { BusRoute } from '../../core/models/route.model';

@Component({
  selector: 'app-routes-view',
  imports: [RouteCardComponent],
  templateUrl: './routes-view.component.html',
})
export class RoutesViewComponent {
  private readonly busRouteService = inject(BusRouteService);
  private readonly router = inject(Router);

  readonly routes = this.busRouteService.routes;

  onPayRoute(route: BusRoute): void {
    this.busRouteService.selectRoute(route);
    this.router.navigate(['/payment']);
  }
}

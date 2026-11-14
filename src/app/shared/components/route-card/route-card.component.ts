import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouteSummary } from '../../../core/models/route.model';

@Component({
  selector: 'app-route-card',
  imports: [CurrencyPipe],
  templateUrl: './route-card.component.html',
})
export class RouteCardComponent {
  readonly route = input.required<RouteSummary>();
  readonly variant = input<'default' | 'map'>('default');
  readonly selected = input(false);

  readonly pay = output<RouteSummary>();
  readonly viewOnMap = output<RouteSummary>();
  readonly toggleSave = output<RouteSummary>();

  onPayClick(event: MouseEvent): void {
    event.stopPropagation();
    this.closeDropdown();
    this.pay.emit(this.route());
  }

  onViewOnMap(event: MouseEvent): void {
    event.stopPropagation();
    this.closeDropdown();
    this.viewOnMap.emit(this.route());
  }

  onToggleSave(event: MouseEvent): void {
    event.stopPropagation();
    this.closeDropdown();
    this.toggleSave.emit(this.route());
  }

  private closeDropdown(): void {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }
}

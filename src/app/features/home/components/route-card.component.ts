import { Component, input, linkedSignal, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { BusRoute } from '../../../core/models/route.model';

@Component({
  selector: 'app-route-card',
  imports: [CurrencyPipe],
  templateUrl: './route-card.component.html',
})
export class RouteCardComponent {
  readonly route = input.required<BusRoute>();
  readonly initiallyExpanded = input<boolean>(false);

  readonly pay = output<BusRoute>();
  readonly cardClick = output<BusRoute>();

  readonly expanded = linkedSignal(() => this.initiallyExpanded());

  toggle(): void {
    this.expanded.update((e) => !e);
  }

  onPayClick(event: MouseEvent): void {
    event.stopPropagation();
    this.pay.emit(this.route());
  }
}

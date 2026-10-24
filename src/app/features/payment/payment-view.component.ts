import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-payment-view',
  templateUrl: './payment-view.component.html',
})
export class PaymentViewComponent {
  private readonly router = inject(Router);

  goBack(): void {
    this.router.navigate(['/']);
  }
}

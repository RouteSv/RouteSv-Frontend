import { afterNextRender, Component, ElementRef, inject, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-terms-view',
  imports: [RouterLink],
  templateUrl: './terms-view.component.html',
})
export class TermsViewComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly pageTitle = viewChild<ElementRef<HTMLHeadingElement>>('pageTitle');

  readonly backRoute = this.getBackRoute();
  readonly backLabel = this.backRoute === '/profile' ? 'Volver al perfil' : 'Volver al registro';

  constructor() {
    afterNextRender(() => this.pageTitle()?.nativeElement.focus());
  }

  private getBackRoute(): '/auth/register' | '/profile' {
    const source = this.route.snapshot.queryParamMap.get('from');
    if (source === 'register') return '/auth/register';

    return this.route.snapshot.routeConfig?.path === 'profile/terms'
      ? '/profile'
      : '/auth/register';
  }
}

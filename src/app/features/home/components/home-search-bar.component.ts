import { Component, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-home-search-bar',
  imports: [ReactiveFormsModule],
  templateUrl: './home-search-bar.component.html',
})
export class HomeSearchBarComponent {
  readonly placeholder = input<string>('¿A donde vamos a ir hoy?');
  readonly selectDestination = output<string>();
  readonly openMap = output<void>();

  readonly searchControl = new FormControl('');
  readonly searchActive = signal<boolean>(false);

  onBlur(): void {
    // Delay hiding so clicks on options register
    setTimeout(() => this.searchActive.set(false), 200);
  }

  onSelect(destination: string): void {
    this.searchControl.setValue(destination);
    this.searchActive.set(false);
    this.selectDestination.emit(destination);
    this.openMap.emit();
  }
}

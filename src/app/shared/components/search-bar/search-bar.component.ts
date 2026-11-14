import { Component, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-search-bar',
  imports: [ReactiveFormsModule],
  templateUrl: './search-bar.component.html',
})
export class SearchBarComponent {
  readonly placeholder = input<string>('¿A donde vamos a ir hoy?');
  readonly showSuggestions = input<boolean>(true);
  readonly openMapOnFocus = input<boolean>(false);

  readonly selectDestination = output<string>();
  readonly openMap = output<void>();
  readonly searchChange = output<string>();

  readonly searchControl = new FormControl('');
  readonly searchActive = signal<boolean>(false);

  constructor() {
    this.searchControl.valueChanges.subscribe((value) => {
      this.searchChange.emit(value ?? '');
    });
  }

  onBlur(): void {
    setTimeout(() => this.searchActive.set(false), 200);
  }

  onFocus(): void {
    this.searchActive.set(true);

    if (this.openMapOnFocus()) {
      this.openMap.emit();
    }
  }

  onSelect(destination: string): void {
    this.searchControl.setValue(destination);
    this.searchActive.set(false);
    this.selectDestination.emit(destination);
    this.openMap.emit();
  }
}

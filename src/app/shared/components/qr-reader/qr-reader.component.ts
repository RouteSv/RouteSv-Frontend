import { Component, OnDestroy, output, signal } from '@angular/core';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

let nextReaderId = 0;

@Component({
  selector: 'app-qr-reader',
  templateUrl: './qr-reader.component.html',
})
export class QrReaderComponent implements OnDestroy {
  readonly codeRead = output<string>();
  readonly readerId = `qr-reader-${++nextReaderId}`;
  readonly busy = signal(false);
  readonly cameraActive = signal(false);
  readonly error = signal('');

  private scanner?: Html5Qrcode;
  private destroyed = false;

  async openCamera(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      const scanner = this.getScanner();
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10 },
        (code) => {
          if (!this.destroyed) this.codeRead.emit(code);
        },
        () => {},
      );
      if (this.destroyed) {
        await scanner.stop();
      } else {
        this.cameraActive.set(true);
      }
    } catch {
      if (!this.destroyed) {
        this.error.set('No pudimos abrir la cámara. Revisa el permiso o sube una foto del QR.');
      }
    } finally {
      this.busy.set(false);
    }
  }

  async closeCamera(): Promise<void> {
    const scanner = this.scanner;
    if (!scanner?.isScanning) return;

    this.busy.set(true);
    try {
      await scanner.stop();
      this.cameraActive.set(false);
    } catch {
      if (!this.destroyed) this.error.set('No pudimos cerrar la cámara. Intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  async readFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.busy.set(true);
    this.error.set('');
    try {
      const code = await this.getScanner().scanFile(file, false);
      if (!this.destroyed) this.codeRead.emit(code);
    } catch {
      if (!this.destroyed)
        this.error.set('No encontramos un QR en la imagen. Prueba con otra foto.');
    } finally {
      this.busy.set(false);
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.cameraActive() && !this.busy()) void this.closeCamera();
  }

  private getScanner(): Html5Qrcode {
    return (this.scanner ??= new Html5Qrcode(this.readerId, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      verbose: false,
    }));
  }
}

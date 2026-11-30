import { Injectable } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';

/** Plugin propio de la app de Android (PdfSharePlugin.java): guarda el PDF y abre Compartir. */
interface PdfSharePlugin {
  share(options: { data: string; fileName: string }): Promise<void>;
}

const PdfShare = registerPlugin<PdfSharePlugin>('PdfShare');

/**
 * Guarda un archivo generado en la app. En el navegador lo descarga; en la app
 * de Android abre el menú de compartir para guardarlo en Archivos, Drive, WhatsApp, etc.
 */
@Injectable({ providedIn: 'root' })
export class FileSaveService {
  readonly isNative = Capacitor.isNativePlatform();

  async savePdf(bytes: Uint8Array, fileName: string): Promise<void> {
    if (this.isNative) {
      await PdfShare.share({ data: toBase64(bytes), fileName });
      return;
    }
    const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

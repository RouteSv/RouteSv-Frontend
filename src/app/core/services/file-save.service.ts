import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

/**
 * Guarda un archivo generado en la app. En el navegador lo descarga; en la app
 * de Android lo deja en la caché y abre el menú de compartir para guardarlo en
 * Archivos, Drive, WhatsApp, etc.
 */
@Injectable({ providedIn: 'root' })
export class FileSaveService {
  readonly isNative = Capacitor.isNativePlatform();

  async savePdf(bytes: Uint8Array, fileName: string): Promise<void> {
    if (this.isNative) {
      await this.shareNative(bytes, fileName);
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

  private async shareNative(bytes: Uint8Array, fileName: string): Promise<void> {
    const { Directory, Filesystem } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const { uri } = await Filesystem.writeFile({
      path: fileName,
      data: toBase64(bytes),
      directory: Directory.Cache,
    });
    try {
      await Share.share({ title: fileName, files: [uri], dialogTitle: 'Guardar el PDF' });
    } catch (error) {
      // Cerrar el menú de compartir no es un error
      if (!/cancel/i.test(String((error as Error)?.message ?? error))) throw error;
    }
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

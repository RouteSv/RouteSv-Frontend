import { inject, Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { GeoPoint } from '../models/route.model';
import { NativeAppService } from './native-app.service';

/** Error de ubicación con un mensaje listo para mostrar. */
export class LocationError extends Error {}

/**
 * Ubicación actual del usuario. En la app de Android usa el plugin de Capacitor (pide el
 * permiso con el diálogo del sistema y ofrece encender el GPS); en el navegador, la API web.
 */
@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly native = inject(NativeAppService);

  async current(): Promise<GeoPoint> {
    if (this.native.isNative) {
      try {
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
        return { lat: position.coords.latitude, lng: position.coords.longitude };
      } catch (error) {
        throw new LocationError(nativeMessage(error));
      }
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      throw new LocationError('Tu navegador no permite acceder a la ubicación.');
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
        (error) => reject(new LocationError(webMessage(error.code))),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
      );
    });
  }
}

/** Errores del plugin de ubicación de Capacitor (códigos OS-PLUG-GLOC-xxxx). */
function nativeMessage(error: unknown): string {
  const code = Number(/(\d{4})$/.exec((error as { code?: string } | null)?.code ?? '')?.[1]);
  if (code === 3) {
    return 'No concediste permiso para usar tu ubicación. Actívalo en Ajustes > Aplicaciones > RouteSV > Permisos.';
  }
  if (code === 7 || code === 17)
    return 'Activa la ubicación (GPS) de tu teléfono e intenta de nuevo.';
  if (code === 9) return 'Necesitamos que actives la ubicación del teléfono para ubicarte.';
  if (code === 10) return 'La solicitud de ubicación tardó demasiado. Intenta de nuevo.';
  return 'No se pudo obtener tu ubicación.';
}

function webMessage(code: number): string {
  if (code === 1) return 'No concediste permiso para usar tu ubicación.';
  if (code === 2) return 'No se pudo determinar tu ubicación.';
  if (code === 3) return 'La solicitud de ubicación tardó demasiado. Intenta de nuevo.';
  return 'No se pudo obtener tu ubicación.';
}

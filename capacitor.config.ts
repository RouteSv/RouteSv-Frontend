import type { CapacitorConfig } from '@capacitor/cli';

/**
 * App de Android de RouteSV (Capacitor). La app lleva el frontend compilado adentro
 * (no carga la página web): `pnpm android:apk` compila Angular, lo copia a android/ y
 * genera el APK.
 */
const config: CapacitorConfig = {
  appId: 'sv.routesv.app',
  appName: 'RouteSV',
  webDir: 'dist/RouteSv-Frontend/browser',
  plugins: {
    // La app no dibuja debajo de las barras del sistema (targetSdk 34 en android/),
    // así que no hace falta ajustar márgenes.
    SystemBars: {
      insetsHandling: 'disable',
    },
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1500,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
  },
};

export default config;

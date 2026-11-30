# App de Android (Capacitor)

La app de Android lleva el frontend compilado adentro (no carga la página web) y usa
funciones nativas:

- **Ubicación:** el mapa pide el permiso con el diálogo de Android y ofrece encender el GPS.
- **PayPal:** se abre en una pestaña segura de Chrome. Al pagar o cancelar, el backend
  (`/api/payments/paypal/app-return` y `app-cancel`) devuelve al pasajero a la app con
  `routesv://pago?resultado=...` y la app muestra el ticket.
- **Cámara:** el lector de QR pide el permiso de cámara de Android.
- Botón Atrás de Android, ícono y pantalla de inicio de RouteSV.

## Generar el APK

Requisitos: Node + pnpm, JDK 21 y el Android SDK (`ANDROID_HOME`).

```bash
pnpm install
pnpm android:apk
# APK: android/app/build/outputs/apk/release/app-release.apk
```

Para que el APK salga firmado hace falta `android/keystore.properties` y el `.jks` que
indica (no se suben al repo). Sin ellos sale sin firmar. Un APK nuevo solo se instala
encima del anterior si está firmado con la misma llave.

Cada cambio del frontend necesita un APK nuevo para verse en la app.

El backend debe tener `https://localhost` en `FRONTEND_URL` (es el origen de la app) y
`PUBLIC_API_URL` configurada para que PayPal regrese a la app.

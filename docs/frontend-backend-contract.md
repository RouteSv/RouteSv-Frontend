# Contrato frontend-backend de rutas

Este documento describe el contrato que el frontend debe consumir. El backend es la fuente de verdad para estos datos y no debe modificarse como parte de la adaptación frontend.

## Lista de rutas

Endpoint: `GET /api/routes`

Respuesta conceptual:

```ts
interface RouteSummary {
  id: string;
  code: string;
  type: 'BUS' | 'MICROBUS';
  name: string;
  fare: number;
  specialFare: number | null;
  color: string;
  priority: boolean;
}
```

La lista no contiene geometría, paradas ni recorridos. Es adecuada para tarjetas y listados.

## Detalle de ruta

Endpoint: `GET /api/routes/:id`

```ts
interface GeoPoint {
  lat: number;
  lng: number;
}

interface RouteDetail extends RouteSummary {
  description: string;
  outbound: GeoPoint[][];
  inbound: GeoPoint[][];
  source: string;
}
```

`outbound` e `inbound` son listas de segmentos. Cada segmento debe dibujarse por separado. No se debe concatenar todo en un único `path` si eso conecta tramos que no son contiguos.

El backend no devuelve actualmente:

- `stops`.
- Nombres de paradas.
- Horarios de operación.
- Un campo `isActive`.
- Un `path` plano equivalente.

## Rutas cercanas

Endpoint: `GET /api/routes/nearby?lat={lat}&lng={lng}&radius={radius}`

```ts
interface NearbyRoute {
  route: RouteSummary;
  distanceMeters: number;
  nearestPoint: GeoPoint;
  direction: 'outbound' | 'inbound';
}
```

`nearestPoint` es el punto geométrico del recorrido más cercano a la ubicación consultada. No representa necesariamente una parada y no debe mostrarse como si tuviera nombre.

## Implicaciones para el frontend

- Usar modelos separados para resumen, detalle y proximidad.
- Mantener la geometría de ida y regreso.
- No inventar paradas a partir de puntos geométricos.
- No mostrar horarios, estado activo u otros campos que la API no devuelve.
- `priority` puede utilizarse para ordenar o presentar rutas prioritarias.
- `specialFare` puede ser `null` y debe mostrarse de forma condicional.

## Rutas guardadas

Requieren token.

- `GET /api/me/saved-routes` devuelve las rutas guardadas del usuario (resumen de ruta más `savedAt`).
- `PUT /api/me/saved-routes/:routeId` guarda una ruta; repetirlo no falla.
- `DELETE /api/me/saved-routes/:routeId` la quita y responde `204`; repetirlo no falla.

## Perfil

Requieren token.

- `PATCH /api/auth/me` con `{ name?, phoneNumber? }` devuelve el usuario actualizado. `phoneNumber` acepta 8 a 15 dígitos (se ignoran espacios y guiones); `null` lo borra.
- `PATCH /api/auth/me/password` con `{ currentPassword, newPassword }` responde `204`. Si la contraseña actual está mal responde `400` (no `401`), así que no debe cerrarse la sesión por ese error. La nueva debe tener 8 a 128 caracteres y ser distinta de la actual.

## Pagos

Requieren token, salvo `config`.

- `GET /api/payments/config` devuelve `{ mode, clientId, currency }`; `mode` es `mock`, `sandbox` o `live`. En `mock` no se carga el SDK de PayPal y el pago se simula.
- `POST /api/payments/paypal/create-order` con `{ busId, amount }` devuelve `{ orderId, paymentId, amount, currency }`. Si `amount` no coincide con la tarifa de la ruta responde `400`.
- `POST /api/payments/paypal/capture-order` con `{ orderId, busId }` devuelve el pago con su `ticket`.
- `GET /api/payments/me` devuelve los pagos del usuario, del más reciente al más antiguo. Cada uno trae `status` (`pending`, `completed`, `failed`), `method` (`DEMO`, `PAYPAL_SANDBOX`, `PAYPAL`) y `ticket` (o `null`). El ticket trae `status` (`ACTIVE`, `USED`, `EXPIRED`) y `qr`, que solo viene en los tickets activos.
- Wompi todavía no está disponible en el backend.

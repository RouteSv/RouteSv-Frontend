export type RouteType = 'BUS' | 'MICROBUS';
export type RouteDirection = 'outbound' | 'inbound';

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Datos disponibles en GET /api/routes. */
export interface RouteSummary {
  id: string;
  code: string;
  type: RouteType;
  name: string;
  fare: number;
  specialFare: number | null;
  color: string;
  priority: boolean;
  isSaved?: boolean;
}

/** Datos completos disponibles en GET /api/routes/:id. */
export interface RouteDetail extends RouteSummary {
  description: string;
  outbound: GeoPoint[][];
  inbound: GeoPoint[][];
  source: string;
}

/** Datos disponibles en GET /api/routes/nearby. */
export interface RouteProximityResult {
  route: RouteSummary;
  distanceMeters: number;
  nearestPoint: GeoPoint;
  direction: RouteDirection;
}

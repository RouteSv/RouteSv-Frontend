import { GeoPoint, RouteSummary } from './route.model';

/** Lugar para elegir como origen o destino (GET /api/places/...). */
export interface Place {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  source: 'popular' | 'osm';
}

/** Origen o destino elegido. */
export interface TripPoint extends GeoPoint {
  name: string;
  address?: string;
  /** De dónde salió: tu ubicación, un lugar buscado o un punto del mapa. */
  kind: 'my-location' | 'place' | 'map';
}

export interface WalkLeg {
  mode: 'walk';
  from: GeoPoint;
  to: GeoPoint;
  distanceMeters: number;
  minutes: number;
}

export interface BusLeg {
  mode: 'bus';
  route: RouteSummary;
  direction: 'ida' | 'regreso';
  board: GeoPoint;
  alight: GeoPoint;
  /** Nombre de la parada donde sube (null si no hay una cerca). */
  boardStop?: string | null;
  /** Nombre de la parada donde baja. */
  alightStop?: string | null;
  distanceMeters: number;
  minutes: number;
  path: GeoPoint[];
}

export type TripLeg = WalkLeg | BusLeg;

/** Una forma de llegar (GET /api/routes/plan). */
export interface TripOption {
  type: 'walk' | 'direct' | 'transfer';
  minutes: number;
  walkMeters: number;
  fare: number;
  legs: TripLeg[];
}

export interface TripPlan {
  from: GeoPoint;
  to: GeoPoint;
  straightDistanceMeters: number;
  options: TripOption[];
}

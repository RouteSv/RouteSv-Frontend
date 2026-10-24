export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface BusStop {
  id: string;
  name: string;
  location: GeoPoint;
  order: number;
  isTerminal?: boolean;
}

export interface BusRoute {
  id: string;
  code: string; // Ej: "42B", "101D", "52"
  name: string; // Ej: "Santa Tecla - Metrocentro"
  description?: string;
  color: string; // Color HEX para dibujar en Google Maps
  fare: number; // Tarifa en USD (ej. 0.35)
  path: GeoPoint[]; // Coordenadas que forman el recorrido en el mapa
  stops: BusStop[]; // Lista ordenada de paradas
  operatingHours?: {
    start: string; // Ej: "05:00"
    end: string; // Ej: "21:00"
  };
  isActive?: boolean;
  isSaved?: boolean;
}

export interface RouteProximityResult {
  route: BusRoute;
  nearestStop: BusStop;
  distanceMeters: number;
}

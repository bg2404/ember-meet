export type Costing = "auto" | "bicycle" | "pedestrian";

export interface Person {
  id: string;
  /** Optional first name shown instead of the neighborhood label. */
  name?: string;
  label: string;
  lat: number;
  lng: number;
  costing: Costing;
  timeMinutes: number;
}

export type IsoGeometry = GeoJSON.Polygon | GeoJSON.MultiPolygon;

export interface OriginPolygon {
  id: string;
  label: string;
  geometry: IsoGeometry;
  areaKm2: number;
}

export interface PartialOverlap {
  includedIds: string[];
  excludedIds: string[];
  geometry: IsoGeometry;
  areaKm2: number;
}

export interface AutocompleteSuggestion {
  placeId: string;
  label: string;
  name: string;
}

export interface IsochroneResponse {
  polygons: OriginPolygon[];
  intersection: IsoGeometry | null;
  intersectionAreaKm2: number | null;
  partial: PartialOverlap | null;
}

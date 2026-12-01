"use client";

import { useEffect, useRef } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import type { IsoGeometry, OriginPolygon, Person } from "@/lib/types";

export type MapMode = "light" | "dark" | "satellite";

const DARK_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#1d2c4f" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1d2c4f" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8ec3b9" }] },
  { featureType: "administrative.province", elementType: "geometry.stroke", stylers: [{ color: "#4b6878" }] },
  { featureType: "landscape.man_made", elementType: "geometry", stylers: [{ color: "#16304f" }] },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#023e58" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#263c3f" }] },
  { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#6b9a78" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#9ca5b3" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#7d8590" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#f5f5f5" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#746855" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#f3d793" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#f3d793" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#182a4a" }] },
  { featureType: "transit.station", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e1626" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4e6d94" }] },
  { featureType: "water", elementType: "labels.text.stroke", stylers: [{ color: "#17263c" }] },
];

export const PERSON_COLORS = [
  "#e63946", "#457b9d", "#2a9d8f", "#e76f51", "#f4a261",
  "#8338ec", "#3a86ff", "#ff006e", "#06d6a0", "#118ab2",
  "#ffd166", "#ef476f",
];

interface Props {
  people: Person[];
  polygons: OriginPolygon[];
  intersection: IsoGeometry | null;
  intersectionAreaKm2: number | null;
  partial: IsoGeometry | null;
  mode: MapMode;
}

function ringToPaths(ring: number[][]): google.maps.LatLngLiteral[] {
  return ring.map(([lng, lat]) => ({ lat, lng }));
}

function geometryToPolygons(
  geometry: IsoGeometry,
  opts: { strokeColor: string; fillColor: string; fillOpacity: number; strokeWeight: number },
): google.maps.Polygon[] {
  const polygons: google.maps.Polygon[] = [];
  const push = (rings: number[][][]) => {
    const [outer, ...holes] = rings;
    polygons.push(
      new google.maps.Polygon({
        paths: [
          ringToPaths(outer),
          ...holes.map(ringToPaths),
        ],
        ...opts,
      }),
    );
  };
  if (geometry.type === "Polygon") {
    push(geometry.coordinates);
  } else {
    geometry.coordinates.forEach(push);
  }
  return polygons;
}

export function EmberMap({
  people,
  polygons,
  intersection,
  intersectionAreaKm2,
  partial,
  mode,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const mapsRef = useRef<typeof google.maps | null>(null);
  const overlaysRef = useRef<google.maps.Polygon[]>([]);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);

  // Init map once
  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey || !containerRef.current) return;
    setOptions({ key: apiKey });
    let cancelled = false;
    importLibrary("maps").then((library) => {
      if (cancelled || !containerRef.current) return;
      mapsRef.current = google.maps;
      const map = new library.Map(containerRef.current, {
        center: { lat: 25.82, lng: -80.19 },
        zoom: 10,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });
      mapRef.current = map;
      infoRef.current = new google.maps.InfoWindow();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply display mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mode === "satellite") {
      map.setMapTypeId(google.maps.MapTypeId.SATELLITE);
    } else {
      map.setMapTypeId(google.maps.MapTypeId.ROADMAP);
      map.setOptions({ styles: mode === "dark" ? DARK_STYLE : [] });
    }
  }, [mode]);

  // Draw overlays
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    overlaysRef.current.forEach((p) => p.setMap(null));
    overlaysRef.current = [];
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    infoRef.current?.close();

    const bounds = new google.maps.LatLngBounds();

    people.forEach((person) => {
      const marker = new google.maps.Marker({
        position: { lat: person.lat, lng: person.lng },
        map,
        title: person.label,
      });
      markersRef.current.push(marker);
      bounds.extend({ lat: person.lat, lng: person.lng });
      marker.addListener("click", () => {
        infoRef.current?.setContent(
          `<strong>${person.label}</strong><br/>${person.timeMinutes} min by ${person.costing}`,
        );
        infoRef.current?.open({ map, anchor: marker });
      });
    });

    polygons.forEach((poly) => {
      const color = PERSON_COLORS[people.findIndex((p) => p.id === poly.id) % PERSON_COLORS.length] ?? "#888";
      geometryToPolygons(poly.geometry, {
        strokeColor: color,
        fillColor: color,
        fillOpacity: 0.12,
        strokeWeight: 2,
      }).forEach((polygon) => {
        polygon.setMap(map);
        overlaysRef.current.push(polygon);
        polygon.getPaths().forEach((path) => path.forEach((latlng) => bounds.extend(latlng)));
      });
    });

    const addHighlight = (geometry: IsoGeometry, areaKm2: number | null, label: string) => {
      geometryToPolygons(geometry, {
        strokeColor: "#ff9e00",
        fillColor: "#ff9e00",
        fillOpacity: 0.35,
        strokeWeight: 3,
      }).forEach((polygon) => {
        polygon.setMap(map);
        overlaysRef.current.push(polygon);
        polygon.getPaths().forEach((path) => path.forEach((latlng) => bounds.extend(latlng)));
        polygon.addListener("click", (event: google.maps.MapMouseEvent) => {
          infoRef.current?.setContent(
            `<strong>${label}</strong><br/>${areaKm2 != null ? `${areaKm2.toFixed(2)} km²` : ""}<br/>Click away to close`,
          );
          infoRef.current?.setPosition(event.latLng);
          infoRef.current?.open(map);
        });
      });
    };

    if (intersection) addHighlight(intersection, intersectionAreaKm2, "Everyone can reach here");
    else if (partial) addHighlight(partial, null, "Partial overlap");

    if (people.length > 0) map.fitBounds(bounds, 40);
  }, [people, polygons, intersection, intersectionAreaKm2, partial]);

  return (
    <div
      ref={containerRef}
      data-testid="ember-map"
      className="absolute inset-0 h-full w-full"
    />
  );
}

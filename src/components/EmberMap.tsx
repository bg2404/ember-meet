"use client";

import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import type { IsoGeometry, OriginPolygon, Person } from "@/lib/types";

export type MapMode = "light" | "dark" | "satellite";

export interface MapPin {
  placeId: string;
  lat: number;
  lng: number;
  rank: number;
  name: string;
  isWinner: boolean;
}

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
  /** Increment on each new reachability computation. Bounds fit ONLY on change. */
  fitKey: number;
  pins: MapPin[];
  hoveredPinId: string | null;
  onPinClick: (placeId: string) => void;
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
        paths: [ringToPaths(outer), ...holes.map(ringToPaths)],
        ...opts,
      }),
    );
  };
  if (geometry.type === "Polygon") push(geometry.coordinates);
  else geometry.coordinates.forEach(push);
  return polygons;
}

function pinIcon(color: string, scale: number): google.maps.Icon {
  const path =
    "M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z";
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${24 * scale}" height="${24 * scale}" viewBox="0 0 24 24"><path fill="${color}" stroke="#fff" stroke-width="1" d="${path}"/></svg>`,
    )}`,
    scaledSize: new google.maps.Size(24 * scale, 24 * scale),
    anchor: new google.maps.Point(12 * scale, 24 * scale),
  };
}

const sig = (value: unknown) => {
  const s = JSON.stringify(value);
  return `${s.length}:${s}`;
};

export function EmberMap({
  people,
  polygons,
  intersection,
  intersectionAreaKm2,
  partial,
  mode,
  fitKey,
  pins,
  hoveredPinId,
  onPinClick,
}: Props) {
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const overlaysRef = useRef<google.maps.Polygon[]>([]);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const pinsRef = useRef<google.maps.Marker[]>([]);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);
  const fitKeyRef = useRef<number | null>(null);
  const onPinClickRef = useRef(onPinClick);
  onPinClickRef.current = onPinClick;

  // Init map once; flip mapReady so drawing effects can run afterwards.
  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey || !containerRef.current || mapRef.current) return;
    setOptions({ key: apiKey });
    let cancelled = false;
    importLibrary("maps").then((library) => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      const initialMode = modeRef.current;
      const map = new library.Map(containerRef.current, {
        center: { lat: 25.82, lng: -80.19 },
        zoom: 10,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        // JSON `styles` are ignored on vector maps; the raster renderer is
        // what honors them, so force RASTER to guarantee the dark theme.
        renderingType: google.maps.RenderingType.RASTER,
        styles: initialMode === "dark" ? DARK_STYLE : [],
        mapTypeId: initialMode === "satellite" ? google.maps.MapTypeId.SATELLITE : google.maps.MapTypeId.ROADMAP,
      });
      mapRef.current = map;
      infoRef.current = new google.maps.InfoWindow();
      setMapReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply display mode (never touches overlays or zoom).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (mode === "satellite") {
      map.setMapTypeId(google.maps.MapTypeId.SATELLITE);
    } else {
      map.setMapTypeId(google.maps.MapTypeId.ROADMAP);
      map.setOptions({ styles: mode === "dark" ? DARK_STYLE : [] });
    }
  }, [mode, mapReady]);

  const peopleSig = sig(people.map((p) => [p.id, p.label, p.lat, p.lng, p.costing, p.timeMinutes]));
  const polygonsSig = sig(polygons.map((p) => [p.id, p.label, p.geometry]));
  const intersectionSig = sig(intersection);
  const partialSig = sig(partial);

  // Person markers — keyed by content signature, NOT array identity.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    people.forEach((person) => {
      const marker = new google.maps.Marker({
        position: { lat: person.lat, lng: person.lng },
        map,
        title: person.label,
      });
      markersRef.current.push(marker);
      marker.addListener("click", () => {
        infoRef.current?.setContent(
          `<strong>${person.label}</strong><br/>${person.timeMinutes} min by ${person.costing}`,
        );
        infoRef.current?.open({ map, anchor: marker });
      });
    });
  }, [people, peopleSig, mapReady]);

  // Isochrone polygons + intersection — keyed by content signature.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    overlaysRef.current.forEach((p) => p.setMap(null));
    overlaysRef.current = [];
    polygons.forEach((poly, index) => {
      // Polygons arrive in person order; color by position so this effect
      // never needs `people` (avoids redraws when people identity changes).
      const color = PERSON_COLORS[index % PERSON_COLORS.length] ?? "#888";
      geometryToPolygons(poly.geometry, {
        strokeColor: color,
        fillColor: color,
        fillOpacity: 0.12,
        strokeWeight: 2,
      }).forEach((polygon) => {
        polygon.setMap(map);
        overlaysRef.current.push(polygon);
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
        polygon.addListener("click", (event: google.maps.MapMouseEvent) => {
          infoRef.current?.setContent(
            `<strong>${label}</strong><br/>${areaKm2 != null ? `${areaKm2.toFixed(2)} km²` : ""}`,
          );
          infoRef.current?.setPosition(event.latLng);
          infoRef.current?.open(map);
        });
      });
    };
    if (intersection) addHighlight(intersection, intersectionAreaKm2, "Everyone can reach here");
    else if (partial) addHighlight(partial, null, "Partial overlap");
  }, [polygons, intersection, partial, polygonsSig, intersectionSig, partialSig, mapReady]);

  // Bounds fitting — ONLY when a new reachability computation arrives.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (fitKeyRef.current === fitKey) return;
    fitKeyRef.current = fitKey;
    const bounds = new google.maps.LatLngBounds();
    let hasBounds = false;
    people.forEach((p) => {
      bounds.extend({ lat: p.lat, lng: p.lng });
      hasBounds = true;
    });
    overlaysRef.current.forEach((polygon) =>
      polygon.getPaths().forEach((path) => path.forEach((latlng) => bounds.extend(latlng))),
    );
    if (hasBounds) map.fitBounds(bounds, 40);
  }, [fitKey, people, mapReady]);

  // Ranked place pins — independent effect; never redraws isochrones.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    pinsRef.current.forEach((m) => m.setMap(null));
    pinsRef.current = [];
    pins.forEach((pin) => {
      const marker = new google.maps.Marker({
        position: { lat: pin.lat, lng: pin.lng },
        map,
        title: pin.name,
        icon: pinIcon(pin.isWinner ? "#ff9e00" : "#4285f4", pin.isWinner || hoveredPinId === pin.placeId ? 1.5 : 1),
        zIndex: pin.isWinner || hoveredPinId === pin.placeId ? 1000 : 100 + (100 - pin.rank),
      });
      pinsRef.current.push(marker);
      marker.addListener("click", () => onPinClickRef.current(pin.placeId));
    });
  }, [pins, hoveredPinId, mapReady]);

  return <div ref={containerRef} data-testid="ember-map" className="absolute inset-0 h-full w-full" />;
}

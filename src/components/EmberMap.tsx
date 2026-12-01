"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import type { IsoGeometry, OriginPolygon, Person } from "@/lib/types";

export type MapMode = "light" | "dark" | "satellite";

export interface MapPin {
  placeId: string;
  lat: number;
  lng: number;
  rank: number;
  name: string;
  score: number;
  isWinner: boolean;
}

const LIGHT_STYLE: google.maps.MapTypeStyle[] = [
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  { featureType: "poi.attraction", stylers: [{ visibility: "off" }] },
  { featureType: "poi.government", stylers: [{ visibility: "off" }] },
  { featureType: "poi.school", stylers: [{ visibility: "off" }] },
  { featureType: "poi.medical", stylers: [{ visibility: "off" }] },
];

const DARK_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#1d2c4f" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1d2c4f" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8ec3b9" }] },
  { featureType: "administrative.province", elementType: "geometry.stroke", stylers: [{ color: "#4b6878" }] },
  { featureType: "landscape.man_made", elementType: "geometry", stylers: [{ color: "#16304f" }] },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#023e58" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  { featureType: "poi.attraction", stylers: [{ visibility: "off" }] },
  { featureType: "poi.government", stylers: [{ visibility: "off" }] },
  { featureType: "poi.school", stylers: [{ visibility: "off" }] },
  { featureType: "poi.medical", stylers: [{ visibility: "off" }] },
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
  selectedPinId: string | null;
  onPinClick: (placeId: string) => void;
}

function ringToPaths(ring: number[][]): google.maps.LatLngLiteral[] {
  return ring.map(([lng, lat]) => ({ lat, lng }));
}

function geometryToPolygons(
  geometry: IsoGeometry,
  opts: { strokeColor: string; fillColor: string; fillOpacity: number; strokeWeight: number; strokeOpacity?: number },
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

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Circular A/B/C badge with a small name/neighborhood tag underneath. */
function personIcon(color: string, letter: string, label: string): google.maps.Icon {
  const display = label.length > 24 ? `${label.slice(0, 23)}…` : label;
  const tagWidth = Math.max(34, Math.ceil(display.length * 6.2) + 12);
  const width = Math.max(34, tagWidth);
  const cx = width / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="52" viewBox="0 0 ${width} 52">`
    + `<circle cx="${cx}" cy="16" r="14" fill="${color}" stroke="#fff" stroke-width="2.5"/>`
    + `<text x="${cx}" y="21" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="bold" fill="#fff">${letter}</text>`
    + `<rect x="${cx - tagWidth / 2}" y="34" width="${tagWidth}" height="15" rx="4" fill="#fff" stroke="${color}" stroke-width="1.2"/>`
    + `<text x="${cx}" y="45" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" font-weight="bold" fill="#333">${escapeXml(display)}</text>`
    + `</svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(width, 52),
    anchor: new google.maps.Point(cx, 16),
  };
}

/** Ranked venue score pill: winner is a dark highlight, finalists compact. */
function scorePillIcon(score: number, isWinner: boolean, active = false, label?: string): google.maps.Icon {
  const showName = (isWinner || active) && Boolean(label);
  const shortName = label ? (label.length > 20 ? `${label.slice(0, 19)}…` : label) : "";
  const rawText = showName ? `✦ ${Math.round(score)}  ${shortName}` : `${isWinner ? "✦ " : ""}${Math.round(score)}`;
  const text = escapeXml(rawText);
  const fontSize = active ? 15 : 13;
  const height = active ? 32 : isWinner ? 26 : 22;
  const fill = active ? "#ea580c" : isWinner ? "#188038" : "#ffffff";
  const textFill = active || isWinner ? "#ffffff" : "#333333";
  const stroke = active ? "#c2410c" : isWinner ? "#188038" : "#9aa0a6";
  // Estimate width from text length so the pill never clips the name.
  const charWidth = fontSize * 0.58;
  const width = showName
    ? Math.ceil(rawText.length * charWidth) + 24
    : active ? 60 : isWinner ? 52 : 42;
  const cx = width / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + 7}" viewBox="0 0 ${width} ${height + 7}">`
    + `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${height / 2}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`
    + `<text x="${cx}" y="${height / 2 + 6}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${fontSize}" font-weight="bold" fill="${textFill}">${text}</text>`
    + `<path d="M ${cx - 4} ${height} L ${cx + 4} ${height} L ${cx} ${height + 6} Z" fill="${stroke}"/>`
    + `</svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(width, height + 7),
    anchor: new google.maps.Point(cx, height + 6),
  };
}

const sig = (value: unknown) => {
  const s = JSON.stringify(value);
  return `${s.length}:${s}`;
};

function geometryToCoords(geometry: IsoGeometry): number[][] {
  const out: number[][] = [];
  const walk = (rings: number[][][]) => rings.forEach((ring) => ring.forEach((c) => out.push(c)));
  if (geometry.type === "Polygon") walk(geometry.coordinates);
  else geometry.coordinates.forEach(walk);
  return out;
}

interface FallbackMapProps {
  people: Person[];
  polygons: OriginPolygon[];
  intersection: IsoGeometry | null;
  partial: IsoGeometry | null;
  mode: MapMode;
  pins: MapPin[];
  hoveredPinId: string | null;
  selectedPinId: string | null;
  onPinClick: (placeId: string) => void;
}

/**
 * Zero-key interactive SVG geo-map: projects (lng, lat) into a 1000×700
 * viewBox over the bbox of people + polygons + pins (with padding), drawing
 * isochrones, the emerald Fair Zone, person badges and clickable venue pills.
 */
function SvgFallbackMap({
  people,
  polygons,
  intersection,
  partial,
  mode,
  pins,
  hoveredPinId,
  selectedPinId,
  onPinClick,
}: FallbackMapProps) {
  const dark = mode === "dark" || mode === "satellite";
  const [localHoverId, setLocalHoverId] = useState<string | null>(null);

  const model = useMemo(() => {
    const coords: number[][] = [];
    people.forEach((p) => coords.push([p.lng, p.lat]));
    polygons.forEach((poly) => coords.push(...geometryToCoords(poly.geometry)));
    if (intersection) coords.push(...geometryToCoords(intersection));
    if (partial) coords.push(...geometryToCoords(partial));
    pins.forEach((pin) => coords.push([pin.lng, pin.lat]));
    if (coords.length === 0) coords.push([-80.35, 25.6], [-80.05, 26.15]);

    let minLng = Math.min(...coords.map((c) => c[0]));
    let maxLng = Math.max(...coords.map((c) => c[0]));
    let minLat = Math.min(...coords.map((c) => c[1]));
    let maxLat = Math.max(...coords.map((c) => c[1]));
    const padLng = (maxLng - minLng) * 0.12 || 0.05;
    const padLat = (maxLat - minLat) * 0.12 || 0.05;
    minLng -= padLng; maxLng += padLng; minLat -= padLat; maxLat += padLat;

    const project = ([lng, lat]: number[]): [number, number] => [
      ((lng - minLng) / (maxLng - minLng)) * 1000,
      ((maxLat - lat) / (maxLat - minLat)) * 700,
    ];
    const pathForRing = (ring: number[][]): string =>
      ring.map((c, i) => `${i === 0 ? "M" : "L"}${project(c).join(",")}`).join(" ") + " Z";
    const pathsForGeometry = (geometry: IsoGeometry): string[] =>
      geometry.type === "Polygon"
        ? [geometry.coordinates.map(pathForRing).join(" ")]
        : geometry.coordinates.map((rings) => rings.map(pathForRing).join(" "));

    const polyPaths = polygons.map((poly, index) => ({
      color: PERSON_COLORS[index % PERSON_COLORS.length] ?? "#888",
      paths: pathsForGeometry(poly.geometry),
    }));
    const fairZone = intersection ?? partial;
    const fairPaths = fairZone ? pathsForGeometry(fairZone) : [];
    return { project, polyPaths, fairPaths };
  }, [people, polygons, intersection, partial, pins]);

  const fairColor = dark ? "#34d399" : "#059669";
  const gridStroke = dark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.08)";

  return (
    <div data-testid="ember-map" className="absolute inset-0 h-full w-full overflow-hidden">
      <svg
        viewBox="0 0 1000 700"
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
        role="img"
        aria-label="Demo reachability map (SVG fallback)"
      >
        <rect x="0" y="0" width="1000" height="700" fill={dark ? "#0f172a" : "#eef3f7"} />
        {Array.from({ length: 11 }, (_, i) => (
          <line key={`v${i}`} x1={i * 100} y1="0" x2={i * 100} y2="700" stroke={gridStroke} strokeWidth="1" />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 100} x2="1000" y2={i * 100} stroke={gridStroke} strokeWidth="1" />
        ))}
        {model.polyPaths.map((entry, i) =>
          entry.paths.map((d, j) => (
            <path
              key={`poly-${i}-${j}`}
              d={d}
              fill={entry.color}
              fillOpacity="0.12"
              fillRule="evenodd"
              stroke={entry.color}
              strokeWidth="1.5"
              strokeOpacity="0.75"
            />
          )),
        )}
        {model.fairPaths.map((d, i) => (
          <path
            key={`fair-${i}`}
            d={d}
            fill={fairColor}
            fillOpacity="0.18"
            fillRule="evenodd"
            stroke={fairColor}
            strokeWidth="2.5"
          />
        ))}
        {people.map((person, index) => {
          const color = PERSON_COLORS[index % PERSON_COLORS.length] ?? "#888";
          const [x, y] = model.project([person.lng, person.lat]);
          const label = person.name ? `${person.name} · ${person.label}` : person.label;
          const display = label.length > 24 ? `${label.slice(0, 23)}…` : label;
          const tagWidth = Math.max(34, Math.ceil(display.length * 6.2) + 12);
          return (
            <g key={person.id} transform={`translate(${x},${y})`}>
              <title>{`${person.label} · ${person.timeMinutes} min by ${person.costing}`}</title>
              <circle cx="0" cy="0" r="14" fill={color} stroke="#fff" strokeWidth="2.5" />
              <text x="0" y="5" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="16" fontWeight="bold" fill="#fff">
                {String.fromCharCode(65 + index)}
              </text>
              <rect x={-tagWidth / 2} y="18" width={tagWidth} height="15" rx="4" fill="#fff" stroke={color} strokeWidth="1.2" />
              <text x="0" y="29" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="9" fontWeight="bold" fill="#333">
                {display}
              </text>
            </g>
          );
        })}
        {pins.map((pin) => {
          const [x, y] = model.project([pin.lng, pin.lat]);
          const active = pin.placeId === hoveredPinId || pin.placeId === selectedPinId || pin.placeId === localHoverId;
          const showName = (pin.isWinner || active) && pin.name.length > 0;
          const shortName = pin.name.length > 20 ? `${pin.name.slice(0, 19)}…` : pin.name;
          const text = showName ? `✦ ${Math.round(pin.score)}  ${shortName}` : `${pin.isWinner ? "✦ " : ""}${Math.round(pin.score)}`;
          const fontSize = active ? 15 : 13;
          const height = active ? 32 : pin.isWinner ? 26 : 22;
          const fill = active ? "#ea580c" : pin.isWinner ? "#188038" : "#ffffff";
          const textFill = active || pin.isWinner ? "#ffffff" : "#333333";
          const stroke = active ? "#c2410c" : pin.isWinner ? "#188038" : "#9aa0a6";
          const width = showName ? Math.ceil(text.length * fontSize * 0.58) + 24 : active ? 60 : pin.isWinner ? 52 : 42;
          return (
            <g
              key={pin.placeId}
              transform={`translate(${x},${y})`}
              onClick={() => onPinClick(pin.placeId)}
              onMouseEnter={() => setLocalHoverId(pin.placeId)}
              onMouseLeave={() => setLocalHoverId(null)}
              style={{ cursor: "pointer" }}
            >
              <title>{pin.name}</title>
              <rect x={-width / 2} y={-height} width={width} height={height} rx={height / 2} fill={fill} stroke={stroke} strokeWidth="1.5" />
              <text x="0" y={-height / 2 + 5} textAnchor="middle" fontFamily="Arial,sans-serif" fontSize={fontSize} fontWeight="bold" fill={textFill}>
                {text}
              </text>
              <path d={`M -4 0 L 4 0 L 0 6 Z`} fill={stroke} />
            </g>
          );
        })}
      </svg>
      <div className="absolute right-3 bottom-3 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur">
        Demo map · add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY for Google Maps
      </div>
    </div>
  );
}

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
  selectedPinId,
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
        fullscreenControl: false,
        // JSON `styles` are ignored on vector maps; the raster renderer is
        // what honors them, so force RASTER to guarantee the dark theme.
        renderingType: google.maps.RenderingType.RASTER,
        styles: initialMode === "dark" ? DARK_STYLE : LIGHT_STYLE,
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
      map.setOptions({ styles: mode === "dark" ? DARK_STYLE : LIGHT_STYLE });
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
    people.forEach((person, index) => {
      const color = PERSON_COLORS[index % PERSON_COLORS.length] ?? "#888";
      const marker = new google.maps.Marker({
        position: { lat: person.lat, lng: person.lng },
        map,
        title: person.label,
        icon: personIcon(
          color,
          String.fromCharCode(65 + index),
          person.name ? `${person.name} · ${person.label}` : person.label,
        ),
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
        fillOpacity: 0.08,
        strokeWeight: 1.5,
        strokeOpacity: 0.75,
      }).forEach((polygon) => {
        polygon.setMap(map);
        overlaysRef.current.push(polygon);
      });
    });
    const fairZoneColor = mode === "dark" ? "#81c995" : "#188038";
    const addHighlight = (geometry: IsoGeometry, areaKm2: number | null, label: string) => {
      geometryToPolygons(geometry, {
        strokeColor: fairZoneColor,
        fillColor: fairZoneColor,
        fillOpacity: 0.22,
        strokeWeight: 2.5,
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
  }, [polygons, intersection, partial, polygonsSig, intersectionSig, partialSig, mode, mapReady]);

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
      const active = pin.placeId === hoveredPinId || pin.placeId === selectedPinId;
      const marker = new google.maps.Marker({
        position: { lat: pin.lat, lng: pin.lng },
        map,
        title: pin.name,
        icon: scorePillIcon(pin.score, pin.isWinner, active, pin.name),
        zIndex: active ? 1000 : pin.isWinner ? 900 : 100 + (100 - pin.rank),
      });
      pinsRef.current.push(marker);
      marker.addListener("click", () => onPinClickRef.current(pin.placeId));
    });
  }, [pins, hoveredPinId, selectedPinId, mapReady]);

  // Keep the selected venue in view when its sheet opens.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedPinId) return;
    const pin = pins.find((p) => p.placeId === selectedPinId);
    if (!pin) return;
    map.panTo({ lat: pin.lat, lng: pin.lng });
    map.setZoom(Math.max(map.getZoom() ?? 12, 13));
  }, [selectedPinId, pins, mapReady]);

  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (
      <SvgFallbackMap
        people={people}
        polygons={polygons}
        intersection={intersection}
        partial={partial}
        mode={mode}
        pins={pins}
        hoveredPinId={hoveredPinId}
        selectedPinId={selectedPinId}
        onPinClick={onPinClick}
      />
    );
  }

  return <div ref={containerRef} data-testid="ember-map" className="absolute inset-0 h-full w-full" />;
}

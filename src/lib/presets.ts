import type { Person } from "./types";

export interface Preset {
  id: string;
  name: string;
  people: Omit<Person, "id">[];
  vibe?: string;
  mustHaves?: string[];
}

export const PRESETS: Preset[] = [
  {
    id: "date-night",
    name: "Date night",
    vibe: "Cozy wine & cocktails",
    mustHaves: ["Date Night", "Great Cocktails", "Easy Conversation"],
    people: [
      { name: "Jason", label: "Sunset Harbour", lat: 25.8024, lng: -80.13, costing: "bicycle", timeMinutes: 25 },
      { name: "Lucia", label: "Coral Gables", lat: 25.7215, lng: -80.2614, costing: "auto", timeMinutes: 16 },
    ],
  },
  {
    id: "mixed-commute",
    name: "Mixed commute",
    vibe: "Casual craft drinks & bites",
    mustHaves: ["Craft Drinks", "Patio", "Quick Bites"],
    people: [
      { name: "Cal", label: "Brickell", lat: 25.7617, lng: -80.1918, costing: "pedestrian", timeMinutes: 22 },
      { name: "Lucia", label: "Wynwood", lat: 25.8018, lng: -80.1997, costing: "bicycle", timeMinutes: 18 },
      { name: "Raul", label: "Key Biscayne", lat: 25.6955, lng: -80.1629, costing: "auto", timeMinutes: 17 },
    ],
  },
  {
    id: "suburb-brunch",
    name: "Suburb brunch",
    vibe: "Sunny weekend brunch",
    mustHaves: ["Great Brunch", "Outdoor Patio", "Easy Parking"],
    people: [
      { name: "Boobie", label: "Doral", lat: 25.8151, lng: -80.278, costing: "auto", timeMinutes: 25 },
      { name: "Dre", label: "Pinecrest", lat: 25.6772, lng: -80.3064, costing: "auto", timeMinutes: 20 },
      { name: "Lucia", label: "Brickell", lat: 25.7617, lng: -80.1918, costing: "bicycle", timeMinutes: 32 },
    ],
  },
  {
    id: "north-coast",
    name: "North coast",
    vibe: "Waterfront seafood & drinks",
    mustHaves: ["Waterfront", "Seafood", "Casual Vibe"],
    people: [
      { name: "Raul", label: "Fort Lauderdale", lat: 26.1224, lng: -80.1377, costing: "auto", timeMinutes: 20 },
      { name: "Lucia", label: "Hollywood Beach", lat: 26.0119, lng: -80.1317, costing: "bicycle", timeMinutes: 18 },
      { name: "Jason", label: "Bal Harbour", lat: 25.8899, lng: -80.1301, costing: "auto", timeMinutes: 18 },
    ],
  },
  {
    id: "south-fl-crew",
    name: "South FL crew",
    vibe: "Lively dinner or rooftop lounge",
    mustHaves: ["Group Friendly", "Outdoor Patio", "Late Night"],
    people: [
      { name: "Jason", label: "South Beach", lat: 25.7825, lng: -80.13, costing: "bicycle", timeMinutes: 30 },
      { name: "Lucia", label: "Doral", lat: 25.8151, lng: -80.278, costing: "auto", timeMinutes: 26 },
      { name: "Dre", label: "Aventura", lat: 25.961, lng: -80.1367, costing: "auto", timeMinutes: 26 },
      { name: "Boobie", label: "South Miami", lat: 25.7334, lng: -80.2573, costing: "auto", timeMinutes: 23 },
      { name: "Cal", label: "Key Biscayne", lat: 25.6955, lng: -80.1629, costing: "auto", timeMinutes: 22 },
    ],
  },
];

export function personId(index: number): string {
  return `person-${index}-${Math.random().toString(36).slice(2, 8)}`;
}

export function presetToPeople(preset: Preset): Person[] {
  return preset.people.map((p, i) => ({ ...p, id: personId(i) }));
}

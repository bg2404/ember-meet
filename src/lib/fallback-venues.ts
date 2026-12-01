// ---------------------------------------------------------------------------
// Curated zero-key fallback dataset: real South Florida venues + neighborhoods
// used when GOOGLE_MAPS_API_KEY is not set, so the full experience works with
// only a MODEL_API_KEY. Coordinates are approximate real addresses.
// ---------------------------------------------------------------------------

export interface FallbackReview {
  author: string;
  rating: number;
  text: string;
}

export interface FallbackVenue {
  placeId: string;
  name: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  rating: number;
  userRatingCount: number;
  priceLevel: string;
  types: string[];
  reviews: FallbackReview[];
}

export interface FallbackNeighborhood {
  placeId: string;
  name: string;
  label: string;
  lat: number;
  lng: number;
}

export const FALLBACK_VENUES: FallbackVenue[] = [
  // -- Miami Beach / South Beach / Sunset Harbour --------------------------
  {
    placeId: "demo-minibar-miami",
    name: "MiniBar Miami",
    formattedAddress: "1810 Meridian Ave, Miami Beach, FL 33139",
    lat: 25.8021, lng: -80.1298,
    rating: 4.6, userRatingCount: 812, priceLevel: "EXPENSIVE",
    types: ["bar", "cocktail_bar", "restaurant"],
    reviews: [
      { author: "Mariela G.", rating: 5, text: "Tiny, moody, perfect. The negroni here is the best I've had outside Italy." },
      { author: "Tom W.", rating: 4, text: "Great little cocktail bar in Sunset Harbour. Gets busy after 10, book ahead." },
    ],
  },
  {
    placeId: "demo-scapegoat-miami",
    name: "The Scapegoat Miami",
    formattedAddress: "1800 Sunset Harbour Dr, Miami Beach, FL 33139",
    lat: 25.8017, lng: -80.1302,
    rating: 4.7, userRatingCount: 1243, priceLevel: "MODERATE",
    types: ["bar", "restaurant", "food"],
    reviews: [
      { author: "Priya K.", rating: 5, text: "Lived up to the hype. Goat burger and the frozen espresso martini are unreal." },
      { author: "Danny R.", rating: 4, text: "Fun neighborhood spot in Sunset Harbour. Patio fills up fast on weekends." },
    ],
  },
  {
    placeId: "demo-south-pointe-tavern",
    name: "South Pointe Tavern",
    formattedAddress: "40 S Pointe Dr, Miami Beach, FL 33139",
    lat: 25.7748, lng: -80.1317,
    rating: 4.5, userRatingCount: 2107, priceLevel: "MODERATE",
    types: ["restaurant", "bar", "seafood_restaurant"],
    reviews: [
      { author: "Carol M.", rating: 5, text: "Stone crab and the branzino never miss. Best people-watching patio down south." },
      { author: "Chris P.", rating: 4, text: "Classic South Pointe dinner spot. Valet makes it easy, reservations help." },
    ],
  },
  {
    placeId: "demo-limonada",
    name: "Limonada Bar + Brunch",
    formattedAddress: "1741 Sunset Harbour Dr, Miami Beach, FL 33139",
    lat: 25.7911, lng: -80.139,
    rating: 4.4, userRatingCount: 1589, priceLevel: "MODERATE",
    types: ["restaurant", "brunch_restaurant", "bar"],
    reviews: [
      { author: "Ana S.", rating: 5, text: "Bottomless brunch with a view of the marina. The chilaquiles hit the spot." },
      { author: "Leo F.", rating: 4, text: "Bright, airy, great cocktails. Weekend brunch books out, go early." },
    ],
  },
  {
    placeId: "demo-cafe-bastille-beach",
    name: "Café Bastille Miami Beach",
    formattedAddress: "213 Lincoln Ave, Miami Beach, FL 33139",
    lat: 25.8055, lng: -80.1305,
    rating: 4.6, userRatingCount: 1934, priceLevel: "MODERATE",
    types: ["cafe", "french_restaurant", "bakery"],
    reviews: [
      { author: "Julie B.", rating: 5, text: "Croissants here rival Paris. The outdoor seating on Lincoln is lovely." },
      { author: "Marcus D.", rating: 4, text: "Great coffee and honest French pastries. Can get loud inside at lunch." },
    ],
  },
  {
    placeId: "demo-sweet-liberty",
    name: "Sweet Liberty",
    formattedAddress: "237 22nd St, Miami Beach, FL 33139",
    lat: 25.7863, lng: -80.1295,
    rating: 4.8, userRatingCount: 1672, priceLevel: "EXPENSIVE",
    types: ["bar", "cocktail_bar", "night_club"],
    reviews: [
      { author: "Nina H.", rating: 5, text: "Best cocktail bar on the beach, full stop. The team really knows their craft." },
      { author: "Omar A.", rating: 5, text: "Worth the wait for a seat at the bar. Creative drinks, zero pretension." },
    ],
  },

  // -- Brickell / Downtown / Wynwood / Midtown -----------------------------
  {
    placeId: "demo-giselle-miami",
    name: "Giselle Miami",
    formattedAddress: "1085 Biscayne Blvd, Miami, FL 33132",
    lat: 25.7678, lng: -80.1965,
    rating: 4.3, userRatingCount: 1456, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "night_club", "bar"],
    reviews: [
      { author: "Vince L.", rating: 4, text: "Dinner turns into a full scene upstairs. Sushi and the wagyu are excellent." },
      { author: "Sofia T.", rating: 4, text: "Rooftop vibes with skyline views. Pricey but a proper night out." },
    ],
  },
  {
    placeId: "demo-marion-miami",
    name: "Marion Miami",
    formattedAddress: "1111 Brickell Ave, Miami, FL 33131",
    lat: 25.7608, lng: -80.193,
    rating: 4.5, userRatingCount: 2210, priceLevel: "EXPENSIVE",
    types: ["restaurant", "bar", "night_club"],
    reviews: [
      { author: "Elena V.", rating: 5, text: "French-Mediterranean plates, beautiful room. The burrata is a must." },
      { author: "James H.", rating: 4, text: "Lively Brickell date night that keeps going. Noise level is high late." },
    ],
  },
  {
    placeId: "demo-casa-tua-cucina",
    name: "Casa Tua Cucina",
    formattedAddress: "1193 Brickell Ave, Miami, FL 33131",
    lat: 25.7632, lng: -80.1923,
    rating: 4.6, userRatingCount: 987, priceLevel: "EXPENSIVE",
    types: ["restaurant", "italian_restaurant"],
    reviews: [
      { author: "Giulia R.", rating: 5, text: "Handmade pastas, proper Italian cooking in the heart of Brickell." },
      { author: "Ben C.", rating: 4, text: "Cozy and romantic. The cacio e pepe is simple and perfect." },
    ],
  },
  {
    placeId: "demo-la-mar",
    name: "La Mar by Gastón Acurio",
    formattedAddress: "Key Biscayne, Miami, FL 33149",
    lat: 25.7576, lng: -80.1882,
    rating: 4.7, userRatingCount: 2876, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "seafood_restaurant", "peruvian_restaurant"],
    reviews: [
      { author: "Fernando P.", rating: 5, text: "The ceviche alone is worth the trip across the causeway." },
      { author: "Grace L.", rating: 5, text: "Waterfront Peruvian fine dining. Sunset table was unforgettable." },
    ],
  },
  {
    placeId: "demo-kyu-wynwood",
    name: "Kyu Wynwood",
    formattedAddress: "2512 NW 2nd Ave, Miami, FL 33127",
    lat: 25.8006, lng: -80.1992,
    rating: 4.6, userRatingCount: 1543, priceLevel: "EXPENSIVE",
    types: ["restaurant", "asian_restaurant", "bar"],
    reviews: [
      { author: "Kenji A.", rating: 5, text: "Wood-fired everything. The duck breast with plum sauce is phenomenal." },
      { author: "Maya R.", rating: 4, text: "Best Asian-inspired spot in Wynwood. The short rib bao buns are addicting." },
    ],
  },
  {
    placeId: "demo-coyo-taco",
    name: "Coyo Taco Wynwood",
    formattedAddress: "2320 NW 2nd Ave, Miami, FL 33127",
    lat: 25.8012, lng: -80.1985,
    rating: 4.5, userRatingCount: 1320, priceLevel: "MODERATE",
    types: ["mexican_restaurant", "restaurant", "bar"],
    reviews: [
      { author: "Diego M.", rating: 5, text: "The duck carnitas taco changed my life. Hidden bar in the back too." },
      { author: "Sarah K.", rating: 4, text: "Proper tacos, great mezcal. Wynwood institution for good reason." },
    ],
  },
  {
    placeId: "demo-lagniappe",
    name: "Lagniappe",
    formattedAddress: "3425 NW 2nd Ave, Miami, FL 33127",
    lat: 25.7995, lng: -80.1995,
    rating: 4.7, userRatingCount: 1987, priceLevel: "INEXPENSIVE",
    types: ["bar", "live_music_venue", "dive_bar"],
    reviews: [
      { author: "Frankie O.", rating: 5, text: "Live bluegrass, cheap beer, zero fuss. Miami's best dive bar, period." },
      { author: "Liz N.", rating: 5, text: "A Wynwood legend. Wednesday open mic is the best night to go." },
    ],
  },
  {
    placeId: "demo-bakan",
    name: "Bakan",
    formattedAddress: "2550 NW 2nd Ave, Miami, FL 33127",
    lat: 25.8002, lng: -80.199,
    rating: 4.6, userRatingCount: 1123, priceLevel: "EXPENSIVE",
    types: ["restaurant", "mexican_restaurant"],
    reviews: [
      { author: "Carmen D.", rating: 5, text: "Modern Mexican, stunning dishes. The tuna tostada is world-class." },
      { author: "Alex B.", rating: 4, text: "Beautiful room, sharp service. Great date-night pick in Wynwood." },
    ],
  },

  // -- Coral Gables / Coconut Grove / South Miami / Doral ------------------
  {
    placeId: "demo-bulla",
    name: "Bulla Gastrobar",
    formattedAddress: "2500 Ponce de Leon Blvd, Coral Gables, FL 33134",
    lat: 25.7218, lng: -80.2609,
    rating: 4.6, userRatingCount: 2045, priceLevel: "MODERATE",
    types: ["restaurant", "spanish_restaurant", "bar"],
    reviews: [
      { author: "Isabel F.", rating: 5, text: "Best patatas bravas outside Madrid. Sangria is dangerous in the best way." },
      { author: "Rob T.", rating: 4, text: "Tapas, vermouth, great patio on the Mile. A Gables staple." },
    ],
  },
  {
    placeId: "demo-glass-vine",
    name: "Glass & Vine",
    formattedAddress: "2820 McFarlane Rd, Miami, FL 33133",
    lat: 25.7281, lng: -80.2374,
    rating: 4.5, userRatingCount: 876, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "bar"],
    reviews: [
      { author: "Hannah W.", rating: 5, text: "Garden setting in the Grove, everything is fresh. The fried chicken is elite." },
      { author: "Peter S.", rating: 4, text: "Cozy neighborhood gem in Coconut Grove. Brunch on the patio is perfect." },
    ],
  },
  {
    placeId: "demo-greenstreet-cafe",
    name: "Greenstreet Cafe",
    formattedAddress: "3110 Commodore Plaza, Miami, FL 33133",
    lat: 25.728, lng: -80.2376,
    rating: 4.4, userRatingCount: 1678, priceLevel: "MODERATE",
    types: ["cafe", "restaurant", "brunch_restaurant"],
    reviews: [
      { author: "Olivia J.", rating: 5, text: "The Grove's brunch institution. Banana pancakes and iced coffee, every Sunday." },
      { author: "Mike D.", rating: 4, text: "Lively sidewalk cafe scene. Gets packed, worth the wait." },
    ],
  },
  {
    placeId: "demo-hillstone-gables",
    name: "Hillstone Coral Gables",
    formattedAddress: "2550 S Bayshore Dr, Coral Gables, FL 33134",
    lat: 25.722, lng: -80.2607,
    rating: 4.3, userRatingCount: 1932, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "bar"],
    reviews: [
      { author: "Steve K.", rating: 4, text: "Wagyu French dip and the watermelon salad are the move here." },
      { author: "Tara M.", rating: 4, text: "Reliable upscale casual on Ponce. Big portions, good happy hour." },
    ],
  },
  {
    placeId: "demo-eating-house",
    name: "Eating House",
    formattedAddress: "2360 Salzedo St, Coral Gables, FL 33134",
    lat: 25.7236, lng: -80.262,
    rating: 4.6, userRatingCount: 1145, priceLevel: "EXPENSIVE",
    types: ["restaurant", "american_restaurant"],
    reviews: [
      { author: "Ryan E.", rating: 5, text: "Farm-to-table with real soul. The charred octopus is unforgettable." },
      { author: "Beth C.", rating: 4, text: "Small dining room, big flavors. Make a reservation, it fills fast." },
    ],
  },
  {
    placeId: "demo-ariete",
    name: "Ariete",
    formattedAddress: "3162 Commodore Plaza, Miami, FL 33133",
    lat: 25.7275, lng: -80.238,
    rating: 4.8, userRatingCount: 987, priceLevel: "EXPENSIVE",
    types: ["restaurant", "new_american_restaurant"],
    reviews: [
      { author: "Chef T.", rating: 5, text: "Wood-fired perfection in Coconut Grove. The dry-aged duck is the best dish of the year." },
      { author: "Megan P.", rating: 5, text: "Worth every bit of the hype. Tiny, warm, and every plate is a revelation." },
    ],
  },
  {
    placeId: "demo-cityplace-doral",
    name: "CityPlace Doral Martini Bar",
    formattedAddress: "8300 NW 27th St, Doral, FL 33122",
    lat: 25.8155, lng: -80.2775,
    rating: 4.3, userRatingCount: 743, priceLevel: "MODERATE",
    types: ["bar", "restaurant", "cocktail_bar"],
    reviews: [
      { author: "Luis G.", rating: 4, text: "Great people-watching at CityPlace. Espresso martinis done right." },
      { author: "Katie V.", rating: 4, text: "Fun night out in Doral without the drive downtown. Gets lively on Fridays." },
    ],
  },
  {
    placeId: "demo-yardbird",
    name: "The Yardbird",
    formattedAddress: "1600 Lenox Ave, Miami Beach, FL 33139",
    lat: 25.7828, lng: -80.1312,
    rating: 4.5, userRatingCount: 3456, priceLevel: "MODERATE",
    types: ["restaurant", "southern_restaurant", "bar"],
    reviews: [
      { author: "Cody B.", rating: 5, text: "The fried chicken and deviled eggs are legendary. Bourbon list is deep too." },
      { author: "Jasmine R.", rating: 4, text: "Southern comfort classics, done perfectly. Brunch line is long but moves." },
    ],
  },

  // -- Fort Lauderdale / Hollywood Beach / Hallandale / Bal Harbour / Aventura
  {
    placeId: "demo-louie-bossi",
    name: "Louie Bossi's Las Olas",
    formattedAddress: "1035 Las Olas Blvd, Fort Lauderdale, FL 33304",
    lat: 26.1189, lng: -80.1424,
    rating: 4.5, userRatingCount: 2214, priceLevel: "EXPENSIVE",
    types: ["restaurant", "italian_restaurant", "bar"],
    reviews: [
      { author: "Tony R.", rating: 5, text: "Las Olas has many Italians, this is the one. House-made pasta, perfect wine list." },
      { author: "Dana S.", rating: 4, text: "Great date night on Las Olas. The brick oven pizzas are superb." },
    ],
  },
  {
    placeId: "demo-boatyard",
    name: "Boatyard",
    formattedAddress: "1555 SE 17th St, Fort Lauderdale, FL 33316",
    lat: 26.1186, lng: -80.1401,
    rating: 4.6, userRatingCount: 1321, priceLevel: "MODERATE",
    types: ["restaurant", "seafood_restaurant", "bar"],
    reviews: [
      { author: "Marina K.", rating: 5, text: "Waterfront seafood with a killer happy hour. The conch fritters are elite." },
      { author: "Kyle N.", rating: 4, text: "Laid-back Fort Lauderdale gem. Boats at the dock, drinks in hand." },
    ],
  },
  {
    placeId: "demo-le-tub",
    name: "Le Tub Saloon",
    formattedAddress: "6000 Hollywood Blvd, Hollywood, FL 33024",
    lat: 26.0067, lng: -80.1237,
    rating: 4.5, userRatingCount: 3102, priceLevel: "INEXPENSIVE",
    types: ["bar", "restaurant", "dive_bar"],
    reviews: [
      { author: "Pete A.", rating: 5, text: "Sand on the floor, live music, best burger on the beach. Hollywood institution." },
      { author: "Wendy Z.", rating: 4, text: "Old Florida dive bar done right. Seaside seating can't be beat." },
    ],
  },
  {
    placeId: "demo-ggs-waterfront",
    name: "GG's Waterfront",
    formattedAddress: "3108 W Sheridan St, Hollywood, FL 33021",
    lat: 26.0098, lng: -80.127,
    rating: 4.4, userRatingCount: 1876, priceLevel: "MODERATE",
    types: ["restaurant", "seafood_restaurant", "bar"],
    reviews: [
      { author: "Al H.", rating: 5, text: "Stone crabs and conch fritters on the water. Hollywood's best seat." },
      { author: "Rita C.", rating: 4, text: "Classic waterfront dining. Sunset views from the deck are stunning." },
    ],
  },
  {
    placeId: "demo-makoto-bal-harbour",
    name: "Makoto Bal Harbour",
    formattedAddress: "9700 Collins Ave, Bal Harbour, FL 33154",
    lat: 25.8908, lng: -80.129,
    rating: 4.6, userRatingCount: 1098, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "japanese_restaurant", "sushi_restaurant"],
    reviews: [
      { author: "Yuki S.", rating: 5, text: "The black cod miso is transcendent. Quiet luxury inside Bal Harbour Shops." },
      { author: "Adam F.", rating: 4, text: "Superb sushi and service. A special-occasion spot worth dressing for." },
    ],
  },
  {
    placeId: "demo-carpaccio",
    name: "Carpaccio",
    formattedAddress: "9700 Collins Ave, Bal Harbour, FL 33154",
    lat: 25.8896, lng: -80.1304,
    rating: 4.5, userRatingCount: 1543, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "italian_restaurant", "bar"],
    reviews: [
      { author: "Francesca L.", rating: 5, text: "Elegant Italian in Bal Harbour. The branzino and risotto are flawless." },
      { author: "George M.", rating: 4, text: "Old-school luxury dining. Service is impeccable, wine list is deep." },
    ],
  },
];

export const FALLBACK_NEIGHBORHOODS: FallbackNeighborhood[] = [
  { placeId: "demo-loc-sunset-harbour", name: "Sunset Harbour", label: "Sunset Harbour, Miami Beach, FL", lat: 25.8024, lng: -80.13 },
  { placeId: "demo-loc-south-beach", name: "South Beach", label: "South Beach, Miami Beach, FL", lat: 25.7825, lng: -80.13 },
  { placeId: "demo-loc-miami-beach", name: "Miami Beach", label: "Miami Beach, FL", lat: 25.7907, lng: -80.1301 },
  { placeId: "demo-loc-brickell", name: "Brickell", label: "Brickell, Miami, FL", lat: 25.7617, lng: -80.1918 },
  { placeId: "demo-loc-downtown", name: "Downtown Miami", label: "Downtown Miami, FL", lat: 25.7617, lng: -80.1918 },
  { placeId: "demo-loc-wynwood", name: "Wynwood", label: "Wynwood, Miami, FL", lat: 25.8018, lng: -80.1997 },
  { placeId: "demo-loc-midtown", name: "Midtown Miami", label: "Midtown Miami, FL", lat: 25.8067, lng: -80.1865 },
  { placeId: "demo-loc-coral-gables", name: "Coral Gables", label: "Coral Gables, FL", lat: 25.7215, lng: -80.2614 },
  { placeId: "demo-loc-coconut-grove", name: "Coconut Grove", label: "Coconut Grove, Miami, FL", lat: 25.728, lng: -80.2376 },
  { placeId: "demo-loc-south-miami", name: "South Miami", label: "South Miami, FL", lat: 25.7334, lng: -80.2573 },
  { placeId: "demo-loc-doral", name: "Doral", label: "Doral, FL", lat: 25.8151, lng: -80.278 },
  { placeId: "demo-loc-fort-lauderdale", name: "Fort Lauderdale", label: "Fort Lauderdale, FL", lat: 26.1224, lng: -80.1377 },
  { placeId: "demo-loc-hollywood-beach", name: "Hollywood Beach", label: "Hollywood Beach, FL", lat: 26.0119, lng: -80.1317 },
  { placeId: "demo-loc-hallandale", name: "Hallandale Beach", label: "Hallandale Beach, FL", lat: 25.9834, lng: -80.1466 },
  { placeId: "demo-loc-bal-harbour", name: "Bal Harbour", label: "Bal Harbour, FL", lat: 25.8899, lng: -80.1301 },
  { placeId: "demo-loc-aventura", name: "Aventura", label: "Aventura, FL", lat: 25.961, lng: -80.1367 },
  { placeId: "demo-loc-key-biscayne", name: "Key Biscayne", label: "Key Biscayne, FL", lat: 25.6955, lng: -80.1629 },
  { placeId: "demo-loc-pinecrest", name: "Pinecrest", label: "Pinecrest, FL", lat: 25.6772, lng: -80.3064 },
  { placeId: "demo-loc-surfside", name: "Surfside", label: "Surfside, FL", lat: 25.8774, lng: -80.1311 },
  { placeId: "demo-loc-sunny-isles", name: "Sunny Isles Beach", label: "Sunny Isles Beach, FL", lat: 25.9447, lng: -80.1316 },
];

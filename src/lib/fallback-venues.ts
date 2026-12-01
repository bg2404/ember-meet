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

  // -- Miami Beach expansion ---------------------------------------------
  {
    placeId: "demo-joes-stone-crab",
    name: "Joe's Stone Crab",
    formattedAddress: "11 Washington Ave, Miami Beach, FL 33139",
    lat: 25.7861, lng: -80.1312,
    rating: 4.7, userRatingCount: 7890, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "seafood_restaurant"],
    reviews: [
      { author: "Ed M.", rating: 5, text: "Stone crab season is sacred here. The claws and key lime pie never disappoint." },
      { author: "Amy L.", rating: 5, text: "Miami Beach institution for a reason. Old-school service, huge portions." },
    ],
  },
  {
    placeId: "demo-macchiadina",
    name: "Macchialina",
    formattedAddress: "820 Alton Rd, Miami Beach, FL 33139",
    lat: 25.7823, lng: -80.1301,
    rating: 4.6, userRatingCount: 2134, priceLevel: "EXPENSIVE",
    types: ["restaurant", "italian_restaurant"],
    reviews: [
      { author: "Chef R.", rating: 5, text: "Handmade pastas and the best meatballs south of Fifth." },
      { author: "Julia K.", rating: 4, text: "Cozy Italian with a great wine list. The cacio e pepe is perfect." },
    ],
  },
  {
    placeId: "demo-fratelli-bomba",
    name: "Fratelli La Bomba",
    formattedAddress: "11 Lincoln Rd, Miami Beach, FL 33139",
    lat: 25.7906, lng: -80.1301,
    rating: 4.5, userRatingCount: 1230, priceLevel: "MODERATE",
    types: ["restaurant", "cafe", "italian_restaurant"],
    reviews: [
      { author: "Marco D.", rating: 5, text: "True Florentine soul food. The bistecca is rare and perfect." },
      { author: "Lisa F.", rating: 4, text: "Charming Lincoln Road spot. Espresso and focaccia were excellent." },
    ],
  },
  {
    placeId: "demo-caffe-santo-stefano",
    name: "Caffè Santo Stefano",
    formattedAddress: "1420 Lincoln Rd, Miami Beach, FL 33139",
    lat: 25.7752, lng: -80.1302,
    rating: 4.5, userRatingCount: 987, priceLevel: "MODERATE",
    types: ["cafe", "restaurant", "italian_restaurant"],
    reviews: [
      { author: "Sofia M.", rating: 5, text: "A hidden gem on Lincoln. Panna cotta and cappuccino are spot on." },
      { author: "David P.", rating: 4, text: "Quiet cafe away from the crowds. Great breakfast spot." },
    ],
  },
  {
    placeId: "demo-broken-shaker",
    name: "The Broken Shaker",
    formattedAddress: "272 Collins Ave, Miami Beach, FL 33139",
    lat: 25.7801, lng: -80.1271,
    rating: 4.6, userRatingCount: 1876, priceLevel: "MODERATE",
    types: ["bar", "cocktail_bar"],
    reviews: [
      { author: "Nick T.", rating: 4, text: "Best live music bar on the beach. Ice-cold beers, great patio." },
      { author: "Karen W.", rating: 5, text: "Freeholder's favorite. Punk shows and cheap drinks in a hostel courtyard." },
    ],
  },
  {
    placeId: "demo-the-confidante",
    name: "The Confidante Miami Beach",
    formattedAddress: "4030 Alton Rd, Miami Beach, FL 33140",
    lat: 25.8102, lng: -80.132,
    rating: 4.3, userRatingCount: 1543, priceLevel: "EXPENSIVE",
    types: ["restaurant", "bar", "hotel"],
    reviews: [
      { author: "Brett S.", rating: 4, text: "Bamboo night market inside is a blast. Poolside dining is lovely." },
      { author: "Tina G.", rating: 4, text: "Fun hotel food hall in Mid-Beach. Book for Friday nights." },
    ],
  },
  {
    placeId: "demo-naiyara",
    name: "Naiyara",
    formattedAddress: "2370 Collins Ave, Miami Beach, FL 33139",
    lat: 25.7902, lng: -80.1301,
    rating: 4.4, userRatingCount: 1102, priceLevel: "EXPENSIVE",
    types: ["restaurant", "seafood_restaurant", "bar"],
    reviews: [
      { author: "Samir A.", rating: 4, text: "Fresh-caught fish, modern presentations. The octopus was superb." },
      { author: "Elena S.", rating: 4, text: "Classy surf-and-turf in Mid-Beach. Great date-night choice." },
    ],
  },
  {
    placeId: "demo-lokal",
    name: "Lokal",
    formattedAddress: "2000 Sunset Harbour Dr, Miami Beach, FL 33139",
    lat: 25.7951, lng: -80.13,
    rating: 4.4, userRatingCount: 876, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "bar"],
    reviews: [
      { author: "Chris B.", rating: 4, text: "Neighborhood gastropub with great burgers and local beers." },
      { author: "Mia H.", rating: 4, text: "Casual Sunset Harbour hangout. The fried chicken sandwich is a hit." },
    ],
  },
  {
    placeId: "demo-pura-vida-lincoln",
    name: "Pura Vida Miami - Lincoln Road",
    formattedAddress: "600 Lincoln Rd, Miami Beach, FL 33139",
    lat: 25.7893, lng: -80.134,
    rating: 4.5, userRatingCount: 765, priceLevel: "MODERATE",
    types: ["cafe", "juice_shop", "restaurant"],
    reviews: [
      { author: "Gabi R.", rating: 5, text: "Acai bowls and fresh juices done right. Perfect post-beach stop." },
      { author: "Jon D.", rating: 4, text: "Fast, fresh, and healthy on Lincoln. Smoothies are generous." },
    ],
  },
  {
    placeId: "demo-akashi-sushi",
    name: "Akashi Sushi",
    formattedAddress: "1186 Collins Ave, Miami Beach, FL 33139",
    lat: 25.7952, lng: -80.129,
    rating: 4.6, userRatingCount: 1345, priceLevel: "EXPENSIVE",
    types: ["restaurant", "sushi_restaurant", "japanese_restaurant"],
    reviews: [
      { author: "Kenji T.", rating: 5, text: "The Sogashi omakase is world-class. Omakase counter is intimate." },
      { author: "Rachel F.", rating: 4, text: "Best sushi on the beach. The hamachi crudo is a must-order." },
    ],
  },
  {
    placeId: "demo-south-roof-miami-beach",
    name: "SOUTHROOF Miami Beach",
    formattedAddress: "236 22nd St, Miami Beach, FL 33139",
    lat: 25.7862, lng: -80.1296,
    rating: 4.4, userRatingCount: 654, priceLevel: "EXPENSIVE",
    types: ["bar", "cocktail_bar", "rooftop_bar"],
    reviews: [
      { author: "Nate K.", rating: 4, text: "Rooftop with skyline views by the bay. Sunset cocktails are special." },
      { author: "Ivy L.", rating: 4, text: "Chill lounge above South Beach. Great for a nightcap." },
    ],
  },

  // -- Brickell / Downtown / Edgewater expansion -------------------------
  {
    placeId: "demo-komodo-brickell",
    name: "Komodo",
    formattedAddress: "136 E 39th St, Miami, FL 33132",
    lat: 25.7612, lng: -80.1935,
    rating: 4.4, userRatingCount: 2431, priceLevel: "EXPENSIVE",
    types: ["restaurant", "asian_restaurant", "night_club"],
    reviews: [
      { author: "Derek W.", rating: 4, text: "High-energy Southeast Asian spot. The surf-and-turf dumplings are legendary." },
      { author: "Priya S.", rating: 4, text: "Loud, luxe, and fun. Gets packed late, reservations advised." },
    ],
  },
  {
    placeId: "demo-sugar-e11even",
    name: "Sugar Miami",
    formattedAddress: "55 SW 8th St, Miami, FL 33130",
    lat: 25.7598, lng: -80.195,
    rating: 4.5, userRatingCount: 1876, priceLevel: "VERY_EXPENSIVE",
    types: ["bar", "rooftop_bar", "lounge"],
    reviews: [
      { author: "Alex C.", rating: 5, text: "Rooftop lounge with insane skyline views. The cocktails are art." },
      { author: "Maya B.", rating: 4, text: "Date-night heaven in East Brickell. Book the sunset slot." },
    ],
  },
  {
    placeId: "demo-beaker-goat",
    name: "Beaker & Gray",
    formattedAddress: "2637 S Bayshore Dr, Miami, FL 33133",
    lat: 25.728, lng: -80.238,
    rating: 4.5, userRatingCount: 1345, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "bar"],
    reviews: [
      { author: "Tom L.", rating: 4, text: "Comfort food elevated. The fried chicken and brussels are killer." },
      { author: "Sarah J.", rating: 4, text: "Coconut Grove favorite for a reason. Friendly, fast service." },
    ],
  },
  {
    placeId: "demo-la-petite-maison",
    name: "La Petite Maison Miami",
    formattedAddress: "53 SW 8th St, Miami, FL 33130",
    lat: 25.7595, lng: -80.1955,
    rating: 4.6, userRatingCount: 987, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "french_restaurant", "mediterranean_restaurant"],
    reviews: [
      { author: "Claire D.", rating: 5, text: "Niçoise classics done perfectly. The olive oil cake is sublime." },
      { author: "Omar F.", rating: 4, text: "Intimate French dining in Brickell. Quiet luxury, great wine." },
    ],
  },
  {
    placeId: "demo-sushi-bozu",
    name: "Sushi by Bozu",
    formattedAddress: "1101 Brickell Ave, Miami, FL 33131",
    lat: 25.762, lng: -80.1925,
    rating: 4.5, userRatingCount: 1123, priceLevel: "EXPENSIVE",
    types: ["restaurant", "sushi_restaurant", "japanese_restaurant"],
    reviews: [
      { author: "Yuki H.", rating: 5, text: "The salmon nigiri melts. Minimalist room, maximum flavor." },
      { author: "Ben N.", rating: 4, text: "Reliable Brickell sushi. The truffle edamame is addicting." },
    ],
  },
  {
    placeId: "demo-hillstone-brickell",
    name: "Hillstone Brickell",
    formattedAddress: "1657 Brickell Ave, Miami, FL 33129",
    lat: 25.758, lng: -80.191,
    rating: 4.3, userRatingCount: 2654, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "bar"],
    reviews: [
      { author: "Steve P.", rating: 4, text: "Waterfront-adjacent burgers and sushi rolls. Huge portions." },
      { author: "Amy Z", rating: 4, text: "Upscale casual with bay views. Great happy hour." },
    ],
  },
  {
    placeId: "demo-tamarindo",
    name: "Tamarindo",
    formattedAddress: "875 1st Ave, Miami, FL 33132",
    lat: 25.7685, lng: -80.1885,
    rating: 4.6, userRatingCount: 1345, priceLevel: "EXPENSIVE",
    types: ["restaurant", "mexican_restaurant", "bar"],
    reviews: [
      { author: "Diego A.", rating: 5, text: "Upscale Mexican with real technique. The chile relleno is a masterpiece." },
      { author: "Lily C.", rating: 4, text: "Beautiful dining room downtown. The margaritas are top-tier." },
    ],
  },
  {
    placeId: "demo-cantina-catrina",
    name: "Cantina Catrina",
    formattedAddress: "801 N Bayshore Dr, Miami, FL 33132",
    lat: 25.7672, lng: -80.188,
    rating: 4.4, userRatingCount: 1102, priceLevel: "MODERATE",
    types: ["restaurant", "mexican_restaurant", "bar"],
    reviews: [
      { author: "Carlos M.", rating: 4, text: "Bayfront cantina with great tacos and waterfront seating." },
      { author: "Jen T.", rating: 4, text: "Fun downtown Mexican. The elote and quesibirria tacos rock." },
    ],
  },
  {
    placeId: "demo-cafe-demarche",
    name: "Café Demarche Brickell",
    formattedAddress: "3107 S Bayshore Dr, Miami, FL 33133",
    lat: 25.7285, lng: -80.2385,
    rating: 4.5, userRatingCount: 834, priceLevel: "MODERATE",
    types: ["cafe", "french_restaurant", "bakery"],
    reviews: [
      { author: "Marie L.", rating: 5, text: "Parisian mornings in the Grove. Croissants and cafe au lait, perfect." },
      { author: "Paul R.", rating: 4, text: "Charming garden cafe. The quiche lorraine is excellent." },
    ],
  },
  {
    placeId: "demo-tutto-brickell",
    name: "Tutto Brickell",
    formattedAddress: "1551 Brickell Ave, Miami, FL 33129",
    lat: 25.759, lng: -80.1915,
    rating: 4.4, userRatingCount: 765, priceLevel: "MODERATE",
    types: ["restaurant", "italian_restaurant", "pizza_restaurant"],
    reviews: [
      { author: "Giulia B.", rating: 4, text: "Wood-fired pizzas with real Italian soul. The margherita is elite." },
      { author: "Matt C.", rating: 4, text: "Casual Brickell Italian. Great for a quick delicious dinner." },
    ],
  },
  {
    placeId: "demo-yellowtail-brickell",
    name: "Yellowtail",
    formattedAddress: "850 Tropicana Ave, Miami, FL 33132",
    lat: 25.7675, lng: -80.1882,
    rating: 4.4, userRatingCount: 1102, priceLevel: "EXPENSIVE",
    types: ["restaurant", "japanese_restaurant", "sushi_restaurant"],
    reviews: [
      { author: "Sean K.", rating: 4, text: "Japanese with bay views. The yellowtail jalapeño is a classic." },
      { author: "Ava R.", rating: 4, text: "Downtown sushi staple. Always fresh, always delicious." },
    ],
  },
  {
    placeId: "demo-la-villa-brickell",
    name: "La Villa Brickell",
    formattedAddress: "4212 1st Ave, Miami, FL 33130",
    lat: 25.7542, lng: -80.191,
    rating: 4.5, userRatingCount: 654, priceLevel: "EXPENSIVE",
    types: ["restaurant", "mediterranean_restaurant", "bar"],
    reviews: [
      { author: "Nina P.", rating: 4, text: "Mediterranean plates, leafy patio. The lamb chops are superb." },
      { author: "Leo M.", rating: 4, text: "Hidden Brickell gem. Cozy and romantic, great cocktails." },
    ],
  },
  {
    placeId: "demo-attiko",
    name: "Attiko Miami",
    formattedAddress: "403 S 1st Ave, Miami, FL 33130",
    lat: 25.754, lng: -80.1905,
    rating: 4.5, userRatingCount: 723, priceLevel: "EXPENSIVE",
    types: ["restaurant", "cocktail_bar", "lounge"],
    reviews: [
      { author: "Zoe A.", rating: 5, text: "Greek-Mediterranean with rooftop vibes. The grilled octopus sings." },
      { author: "Ravi K.", rating: 4, text: "Stylish Brickell lounge. Great sharing plates and music." },
    ],
  },
  {
    placeId: "demo-gayle-bricks",
    name: "The Gables Dockside",
    formattedAddress: "1000 Brickell Plaza, Miami, FL 33131",
    lat: 25.761, lng: -80.192,
    rating: 4.3, userRatingCount: 987, priceLevel: "MODERATE",
    types: ["restaurant", "seafood_restaurant", "bar"],
    reviews: [
      { author: "Hank D.", rating: 4, text: "Dockside seafood with boat views. The stone crabs are fresh." },
      { author: "Kelly S.", rating: 4, text: "Casual waterfront lunch in Brickell. Cold beers, good times." },
    ],
  },

  // -- Wynwood / Midtown / Design District expansion ---------------------
  {
    placeId: "demo-wynwood-kitchen",
    name: "Wynwood Kitchen & Bar",
    formattedAddress: "2550 NW 2nd Ave, Miami, FL 33127",
    lat: 25.8005, lng: -80.1991,
    rating: 4.5, userRatingCount: 1987, priceLevel: "MODERATE",
    types: ["restaurant", "bar", "live_music_venue"],
    reviews: [
      { author: "Tito V.", rating: 5, text: "Wynwood's living room. Live music, great brunch, zero ego." },
      { author: "Grace H.", rating: 4, text: "Dog-friendly patio with blunts? No — with brunches and good beer." },
    ],
  },
  {
    placeId: "demo-le-jardinier",
    name: "Le Jardinier",
    formattedAddress: "5551 40th St, Miami, FL 33137",
    lat: 25.8055, lng: -80.186,
    rating: 4.7, userRatingCount: 1234, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "vegetarian_restaurant", "french_restaurant"],
    reviews: [
      { author: "Chef M.", rating: 5, text: "Vegetable-forward French at its finest. The tasting menu is a revelation." },
      { author: "Allison B.", rating: 5, text: "Effortless luxury in the Design District. Every plate is art." },
    ],
  },
  {
    placeId: "demo-swan-design",
    name: "Swan",
    formattedAddress: "1547 N 39th St, Miami, FL 33137",
    lat: 25.8052, lng: -80.1865,
    rating: 4.4, userRatingCount: 1654, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "night_club", "bar"],
    reviews: [
      { author: "Bella W.", rating: 4, text: "Pharrell's Design District stunner. Instagram famous, actually good." },
      { author: "Cole J.", rating: 4, text: "Showy but the pork chop delivers. Great people-watching." },
    ],
  },
  {
    placeId: "demo-papi-steak",
    name: "Papi Steak",
    formattedAddress: "1256 1st Ave, Miami FL 33137",
    lat: 25.795, lng: -80.187,
    rating: 4.4, userRatingCount: 876, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "steak_house", "bar"],
    reviews: [
      { author: "Marco S.", rating: 4, text: "The Original Slider Queen. Wagyu sliders and champagne everywhere." },
      { author: "Nadia R.", rating: 4, text: "Miami's most Miami steakhouse. See-and-be-seen, delicious too." },
    ],
  },
  {
    placeId: "demo-mandolin-aegean",
    name: "Mandolin Aegean",
    formattedAddress: "3900 NE 2nd Ave, Miami, FL 33137",
    lat: 25.8105, lng: -80.1865,
    rating: 4.6, userRatingCount: 1543, priceLevel: "EXPENSIVE",
    types: ["restaurant", "mediterranean_restaurant", "greek_restaurant"],
    reviews: [
      { author: "Yanni K.", rating: 5, text: "The best Greek food in Miami, in a lush garden. The lamb is perfect." },
      { author: "Eva L.", rating: 4, text: "Date-night in the garden. The grilled octopus is a must." },
    ],
  },
  {
    placeId: "demo-phuc-yea-wynwood",
    name: "Phuc Yea",
    formattedAddress: "250 NW 27th St, Miami, FL 33127",
    lat: 25.8005, lng: -80.1998,
    rating: 4.6, userRatingCount: 1234, priceLevel: "MODERATE",
    types: ["restaurant", "vietnamese_restaurant", "asian_restaurant"],
    reviews: [
      { author: "An L.", rating: 5, text: "The duck banh mi is elite. Funky, bold Vietnamese in Wynwood." },
      { author: "Jake P.", rating: 4, text: "Trendy but tasty. The frog legs are a cult favorite." },
    ],
  },
  {
    placeId: "demo-alter-wynwood",
    name: "Alter",
    formattedAddress: "2324 NW 2nd Ave, Miami, FL 33127",
    lat: 25.801, lng: -80.1987,
    rating: 4.5, userRatingCount: 987, priceLevel: "EXPENSIVE",
    types: ["restaurant", "new_american_restaurant", "bar"],
    reviews: [
      { author: "Chef D.", rating: 5, text: "Inventive small plates, tasting menu magic. The scallop is perfect." },
      { author: "Megan S.", rating: 4, text: "Wynwood's fine-dining whisper. Quiet, precise, delicious." },
    ],
  },
  {
    placeId: "demo-margon-wynwood",
    name: "Margon Restaurant",
    formattedAddress: "1930 SW 8th St, Miami, FL 33135",
    lat: 25.795, lng: -80.21,
    rating: 4.7, userRatingCount: 3456, priceLevel: "INEXPENSIVE",
    types: ["restaurant", "cuban_restaurant", "fast_food_restaurant"],
    reviews: [
      { author: "Rafael G.", rating: 5, text: "The roasted pork is Miami royalty. Cafeteria Cuba at its best." },
      { author: "Tia M.", rating: 5, text: "Old-school Cuban lunch counter. The soup is soul-warming." },
    ],
  },
  {
    placeId: "demo-off-the-rails",
    name: "Off The Rails Miami",
    formattedAddress: "4252 2nd Ave, Miami, FL 33137",
    lat: 25.813, lng: -80.1868,
    rating: 4.4, userRatingCount: 654, priceLevel: "MODERATE",
    types: ["bar", "cocktail_bar", "brewpub"],
    reviews: [
      { author: "Ken W.", rating: 4, text: "Neighborhood cocktail bar with great bartenders. Hidden gem." },
      { author: "Priya N.", rating: 4, text: "Craft cocktails in a chill rail yard. Not pretentious at all." },
    ],
  },
  {
    placeId: "demo-bazaar-mar",
    name: "Bazaar Mar by José Andrés",
    formattedAddress: "1700 26th St, Miami, FL 33127",
    lat: 25.798, lng: -80.199,
    rating: 4.6, userRatingCount: 1102, priceLevel: "EXPENSIVE",
    types: ["restaurant", "spanish_restaurant", "seafood_restaurant"],
    reviews: [
      { author: "José F.", rating: 5, text: "Avant-garde Spanish seafood. The cotton candy is pure theatre." },
      { author: "Kim D.", rating: 4, text: "Wynwood's wildest dining experience. Fun and delicious." },
    ],
  },
  {
    placeId: "demo-fratelli-milano",
    name: "Fratelli Milano",
    formattedAddress: "IGI E3 40th Ave, Miami, FL 33137",
    lat: 25.806, lng: -80.1862,
    rating: 4.5, userRatingCount: 876, priceLevel: "EXPENSIVE",
    types: ["restaurant", "italian_restaurant"],
    reviews: [
      { author: "Luca M.", rating: 5, text: "Handmade pastas and Milanese classics. The veal is textbook." },
      { author: "Ana B.", rating: 4, text: "Design District Italian done right. Cozy and refined." },
    ],
  },
  {
    placeId: "demo-rabbit-hole",
    name: "The Rabbit Hole Miami",
    formattedAddress: "8063 75th St, Miami, FL 33122",
    lat: 25.8108, lng: -80.28,
    rating: 4.5, userRatingCount: 765, priceLevel: "MODERATE",
    types: ["bar", "cocktail_bar", "distillery"],
    reviews: [
      { author: "Hank B.", rating: 4, text: "Miami's rum distillery and cocktail bar. Tourists love it, locals too." },
      { author: "Sue K.", rating: 4, text: "Cocktails and live music in Doral. The rum is legit." },
    ],
  },

  // -- Coral Gables / Grove / Little Havana expansion --------------------
  {
    placeId: "demo-versailles",
    name: "Versailles Restaurant",
    formattedAddress: "3555 SW 8th St, Miami, FL 33135",
    lat: 25.766, lng: -80.219,
    rating: 4.6, userRatingCount: 9876, priceLevel: "MODERATE",
    types: ["restaurant", "cuban_restaurant", "cafeteria"],
    reviews: [
      { author: "Jorge M.", rating: 5, text: "The Cuban sandwich and boliche are Miami history. Still perfect." },
      { author: "Maria E.", rating: 5, text: "A pilgrimage for Cuban-American comfort. Cafecito outside is mandatory." },
    ],
  },
  {
    placeId: "demo-la-carreta",
    name: "La Carreta",
    formattedAddress: "3632 SW 8th St, Miami, FL 33135",
    lat: 25.7658, lng: -80.223,
    rating: 4.5, userRatingCount: 7654, priceLevel: "INEXPENSIVE",
    types: ["restaurant", "cuban_restaurant", "cafe"],
    reviews: [
      { author: "Abuelita's Niece", rating: 5, text: "Ropa vieja like grandma makes. 24 hours, always hits." },
      { author: "Tom R.", rating: 4, text: "Calle Ocho institution. The picadillo is hearty and true." },
    ],
  },
  {
    placeId: "demo-ball-chain",
    name: "Ball & Chain",
    formattedAddress: "1513 SW 8th St, Miami, FL 33135",
    lat: 25.7662, lng: -80.215,
    rating: 4.5, userRatingCount: 5678, priceLevel: "MODERATE",
    types: ["restaurant", "bar", "live_music_venue", "latin_restaurant"],
    reviews: [
      { author: "Salsa N.", rating: 5, text: "Live salsa on Calle Ocho. The mofongo and mojitos are legendary." },
      { author: "Dan F.", rating: 4, text: "Little Havana's party headquarters. Smoky, sweaty, perfect." },
    ],
  },
  {
    placeId: "demo-azabache",
    name: "Azabache",
    formattedAddress: "1643 SW 8th St, Miami, FL 33135",
    lat: 25.7665, lng: -80.217,
    rating: 4.6, userRatingCount: 987, priceLevel: "EXPENSIVE",
    types: ["restaurant", "spanish_restaurant", "mediterranean_restaurant"],
    reviews: [
      { author: "Carmen L.", rating: 5, text: "Spanish tapas with soul on Calle Ocho. The crudo is immaculate." },
      { author: "Luis P.", rating: 4, text: "Upscale tapas in Little Havana. Beautiful room, bold flavors." },
    ],
  },
  {
    placeId: "demo-pinch-kitchen",
    name: "Pinch Kitchen",
    formattedAddress: "39 Giralda Ave, Coral Gables, FL 33134",
    lat: 25.7222, lng: -80.261,
    rating: 4.5, userRatingCount: 876, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "seafood_restaurant"],
    reviews: [
      { author: "Chef K.", rating: 4, text: "Seafood-forward, farm-to-table in the Gables. The snapper is great." },
      { author: "Beth A.", rating: 4, text: "Garden patio dining on Giralda Plaza. Fresh and friendly." },
    ],
  },
  {
    placeId: "demo-saveur-gables",
    name: "Saveur",
    formattedAddress: "495 S 3rd St, Coral Gables, FL 33134",
    lat: 25.723, lng: -80.262,
    rating: 4.5, userRatingCount: 765, priceLevel: "EXPENSIVE",
    types: ["restaurant", "french_restaurant"],
    reviews: [
      { author: "Nathalie B.", rating: 4, text: "Classic French in Coral Gables. The sole meunière is delicate." },
      { author: "Greg M.", rating: 4, text: "Intimate French dining. Service is warm and precise." },
    ],
  },
  {
    placeId: "demo-terrace-gables",
    name: "Terrace Restaurant",
    formattedAddress: "522 S 3rd St, Coral Gables, FL 33134",
    lat: 25.7225, lng: -80.2615,
    rating: 4.4, userRatingCount: 654, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "bar"],
    reviews: [
      { author: "John M.", rating: 4, text: "Al fresco Gables dining. The burgers and rooftop vibes are nice." },
      { author: "Patty S.", rating: 4, text: "Sunny terrace lunch spot. Good for groups and families." },
    ],
  },
  {
    placeId: "demo-bachour-grove",
    name: "Bachour",
    formattedAddress: "3411 SW 8th St, Miami, FL 33133",
    lat: 25.728, lng: -80.2365,
    rating: 4.7, userRatingCount: 1123, priceLevel: "EXPENSIVE",
    types: ["restaurant", "french_restaurant", "bakery"],
    reviews: [
      { author: "Chef P.", rating: 5, text: "French pastry and seasonal plates in the Grove. The duck is sublime." },
      { author: "Lily W.", rating: 5, text: "Worth the pilgrimage to Coconut Grove. Each dish is a painting." },
    ],
  },
  {
    placeId: "demo-switch-miami",
    name: "Switch",
    formattedAddress: "77 Giralda Ave, Coral Gables, FL 33134",
    lat: 25.7228, lng: -80.2612,
    rating: 4.4, userRatingCount: 765, priceLevel: "MODERATE",
    types: ["restaurant", "vegetarian_restaurant", "american_restaurant"],
    reviews: [
      { author: "Veggie V.", rating: 4, text: "Creative vegetarian-friendly with a great lounge. The beet tartare slaps." },
      { author: "Ron D.", rating: 4, text: "Giralda Plaza favorite. Fun cocktails, solid plates." },
    ],
  },
  {
    placeId: "demo-salty-donut-grove",
    name: "The Salty Donut - Grove",
    formattedAddress: "31 SW 27th Ave, Miami, FL 33133",
    lat: 25.727, lng: -80.235,
    rating: 4.6, userRatingCount: 1543, priceLevel: "INEXPENSIVE",
    types: ["cafe", "bakery", "donut_shop"],
    reviews: [
      { author: "Donut D.", rating: 5, text: "The guava cheese danish is life-changing. Line moves fast." },
      { author: "Kate O.", rating: 4, text: "Miami's favorite donut. Campfire s'mores is the order." },
    ],
  },

  // -- Doral / South Miami / Pinecrest / Kendall expansion --------------
  {
    placeId: "demo-casa-luca-doral",
    name: "Casa Luca Doral",
    formattedAddress: "10724 NW 58th St, Doral, FL 33178",
    lat: 25.815, lng: -80.2755,
    rating: 4.5, userRatingCount: 1234, priceLevel: "MODERATE",
    types: ["restaurant", "italian_restaurant", "bar"],
    reviews: [
      { author: "Luca B.", rating: 4, text: "Doral's Italian living room. The truffle pasta is indulgent." },
      { author: "Elena R.", rating: 4, text: "Family-friendly Italian in Doral. Portions are generous." },
    ],
  },
  {
    placeId: "demo-siam-rice-doral",
    name: "Siam Rice",
    formattedAddress: "3468 NW 7th St, Doral, FL 33126",
    lat: 25.8155, lng: -80.276,
    rating: 4.5, userRatingCount: 987, priceLevel: "MODERATE",
    types: ["restaurant", "thai_restaurant", "asian_restaurant"],
    reviews: [
      { author: "Nok S.", rating: 5, text: "The best green curry in Doral. Authentic Thai, real heat." },
      { author: "Chris V.", rating: 4, text: "Tiny Thai spot with big flavors. The pad thai is spot on." },
    ],
  },
  {
    placeId: "demo-dragonfly-doral",
    name: "Dragonfly",
    formattedAddress: "8300 NW 27th St, Doral, FL 33122",
    lat: 25.8152, lng: -80.2778,
    rating: 4.4, userRatingCount: 876, priceLevel: "MODERATE",
    types: ["restaurant", "asian_restaurant", "bar"],
    reviews: [
      { author: "Kevin L.", rating: 4, text: "Pan-Asian comfort in Doral. The noodles are wok-tossed perfectly." },
      { author: "Sofia A.", rating: 4, text: "Casual Doral Asian. Great for a family dinner." },
    ],
  },
  {
    placeId: "demo-new-vegan",
    name: "The New Vegan",
    formattedAddress: "7185 SW 57th Ave, South Miami, FL 33143",
    lat: 25.7215, lng: -80.259,
    rating: 4.6, userRatingCount: 765, priceLevel: "MODERATE",
    types: ["restaurant", "vegan_restaurant", "cafe"],
    reviews: [
      { author: "Vegan V.", rating: 5, text: "The jackfruit tacos fooled my carnivore dad. Miami vegan gold." },
      { author: "Alex F.", rating: 4, text: "South Miami's plant-based staple. Smoothies and bowls are great." },
    ],
  },
  {
    placeId: "demo-the-saloon-mahal",
    name: "The Salty Donut Kendall",
    formattedAddress: "8459 SW 124th St, Kendall, FL 33183",
    lat: 25.678, lng: -80.39,
    rating: 4.5, userRatingCount: 1123, priceLevel: "INEXPENSIVE",
    types: ["cafe", "bakery", "donut_shop"],
    reviews: [
      { author: "Mikey C.", rating: 4, text: "Kendall's donut headquarters. Maple bacon is the move." },
      { author: "Jill P.", rating: 4, text: "Worth the drive from Miami Beach. Coffee is excellent too." },
    ],
  },
  {
    placeId: "demo-limes-kendall",
    name: "Limes Oakwood Grill",
    formattedAddress: "8459 SW 136th St, Kendall, FL 33183",
    lat: 25.691, lng: -80.395,
    rating: 4.5, userRatingCount: 1345, priceLevel: "MODERATE",
    types: ["restaurant", "mexican_restaurant", "seafood_restaurant"],
    reviews: [
      { author: "Carlos D.", rating: 4, text: "Fresh seafood tacos in Kendall. The mahi is grilled perfectly." },
      { author: "Maria G.", rating: 4, text: "Kendall's Mexican-seafood gem. Margaritas on point." },
    ],
  },
  {
    placeId: "demo-misha-pinecrest",
    name: "Misha's Bakery",
    formattedAddress: "97676 SW 56th St, Pinecrest, FL 33165",
    lat: 25.6772, lng: -80.3064,
    rating: 4.6, userRatingCount: 654, priceLevel: "INEXPENSIVE",
    types: ["cafe", "bakery", "coffee_shop"],
    reviews: [
      { author: "Olga R.", rating: 5, text: "Pinecrest mornings start here. The rugalach tastes like Kyiv." },
      { author: "Sam B.", rating: 4, text: "European bakery gem. Croissants are flaky masterpieces." },
    ],
  },
  {
    placeId: "demo-pinecrest-tavern",
    name: "Pinecrest Tavern",
    formattedAddress: "14205 S Dixie Hwy, Pinecrest, FL 33165",
    lat: 25.6605, lng: -80.302,
    rating: 4.3, userRatingCount: 1102, priceLevel: "MODERATE",
    types: ["bar", "restaurant", "sports_bar"],
    reviews: [
      { author: "Angus T.", rating: 4, text: "Neighborhood dive with great wings and live music Thursdays." },
      { author: "Deb K.", rating: 4, text: "Old Florida tavern feel. Cold beers, friendly regulars." },
    ],
  },
  {
    placeId: "demo-mahal-kendall",
    name: "Mahal Kendall",
    formattedAddress: "8565 SW 124th St, Kendall, FL 33183",
    lat: 25.644, lng: -80.423,
    rating: 4.4, userRatingCount: 765, priceLevel: "MODERATE",
    types: ["restaurant", "indian_restaurant", "asian_restaurant"],
    reviews: [
      { author: "Raj P.", rating: 4, text: "The best Indian in Kendall. Butter chicken is creamy perfection." },
      { author: "Amy H.", rating: 4, text: "Family-owned Indian, generous portions. Naan is fresh." },
    ],
  },
  {
    placeId: "demo-doral-henhouse",
    name: "The Henhouse Kitchen",
    formattedAddress: "6976 NW 112th Ave, Doral, FL 33178",
    lat: 25.816, lng: -80.28,
    rating: 4.5, userRatingCount: 654, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "brunch_restaurant"],
    reviews: [
      { author: "Henry T.", rating: 4, text: "Bottomless brunch in Doral. Eggs benedict done right." },
      { author: "Carla V.", rating: 4, text: "Cozy brunch spot near the airport. Fast, friendly service." },
    ],
  },
  {
    placeId: "demo-bravas-doral",
    name: "Bravas",
    formattedAddress: "8663 NW 74th Dr, Doral, FL 33178",
    lat: 25.8145, lng: -80.274,
    rating: 4.4, userRatingCount: 876, priceLevel: "MODERATE",
    types: ["restaurant", "spanish_restaurant", "tapas_restaurant"],
    reviews: [
      { author: "Paco L.", rating: 4, text: "Spanish tapas in Doral. The patatas bravas rival Madrid." },
      { author: "Jenny S.", rating: 4, text: "Great for sharing. Sangria is generous and fruity." },
    ],
  },
  {
    placeId: "demo-sushi-mura",
    name: "Sushi Mura",
    formattedAddress: "8461 SW 24th St, Miami, FL 33155",
    lat: 25.743, lng: -80.379,
    rating: 4.6, userRatingCount: 654, priceLevel: "MODERATE",
    types: ["restaurant", "sushi_restaurant", "japanese_restaurant"],
    reviews: [
      { author: "Taro N.", rating: 5, text: "No-frills sushi done the right way. The chef is a master." },
      { author: "Mike A.", rating: 4, text: "Hidden Kendall sushi. Affordable omakase, excellent fish." },
    ],
  },
  {
    placeId: "demo-tropical-acres",
    name: "Tropical Acres",
    formattedAddress: "7215 S 125th St, Kendall, FL 33183",
    lat: 25.679, lng: -80.392,
    rating: 4.4, userRatingCount: 1876, priceLevel: "MODERATE",
    types: ["restaurant", "seafood_restaurant", "american_restaurant"],
    reviews: [
      { author: "Cal M.", rating: 4, text: "Kendall institution for stone crabs and steaks. Old Florida charm." },
      { author: "Linda F.", rating: 4, text: "Go for the stone crabs, stay for the pianobar. Classic." },
    ],
  },

  // -- Key Biscayne / Biscayne Corridor / Miami Shores -------------------
  {
    placeId: "demo-leau-de-vie",
    name: "L'Eau de Vie",
    formattedAddress: "519 Crandon Blvd, Key Biscayne, FL 33149",
    lat: 25.6945, lng: -80.165,
    rating: 4.5, userRatingCount: 987, priceLevel: "MODERATE",
    types: ["restaurant", "french_restaurant", "afternoon_tea"],
    reviews: [
      { author: "Isabelle P.", rating: 4, text: "So French, so Key Biscayne. The lobster bisque is divine." },
      { author: "Bobby R.", rating: 4, text: "Old-school French with a view. Special-occasion spot on Crandon." },
    ],
  },
  {
    placeId: "demo-village-inn-kb",
    name: "The Village Inn",
    formattedAddress: "330 Crandon Blvd, Key Biscayne, FL 33149",
    lat: 25.6955, lng: -80.163,
    rating: 4.3, userRatingCount: 1102, priceLevel: "MODERATE",
    types: ["restaurant", "bar", "shoreobar"],
    reviews: [
      { author: "Jack B.", rating: 4, text: "Key Biscayne's living room. Sunset at the bar, every night." },
      { author: "Tara M.", rating: 4, text: "Casual island bar. The wings and grouper sandwich are great." },
    ],
  },
  {
    placeId: "demo-essensia",
    name: "Essensia",
    formattedAddress: "3500 Rickenbacker Causeway, Key Biscayne, FL 33149",
    lat: 25.735, lng: -80.178,
    rating: 4.4, userRatingCount: 876, priceLevel: "EXPENSIVE",
    types: ["restaurant", "seafood_restaurant", "hotel"],
    reviews: [
      { author: "Sara J.", rating: 4, text: "Waterfront dining on the causeway. The ceviche is fresh and bright." },
      { author: "Omar S.", rating: 4, text: "Hotel restaurant with bay views. Great sunset dinner." },
    ],
  },
  {
    placeId: "demo-andiamo",
    name: "Andiamo!",
    formattedAddress: "9469 NE 2nd Ave, Miami Shores, FL 33138",
    lat: 25.867, lng: -80.192,
    rating: 4.5, userRatingCount: 987, priceLevel: "MODERATE",
    types: ["restaurant", "italian_restaurant"],
    reviews: [
      { author: "Tony V.", rating: 5, text: "Miami Shores Italian, family-owned, perfect pasta. The veal parm is huge." },
      { author: "Lisa D.", rating: 4, text: "Neighborhood gem on 2nd Ave. Old-school charm, big portions." },
    ],
  },
  {
    placeId: "demo-harrys-shores",
    name: "Harry's Pizzeria",
    formattedAddress: "10042 NE 2nd Ave, Miami Shores, FL 33138",
    lat: 25.8685, lng: -80.1925,
    rating: 4.5, userRatingCount: 765, priceLevel: "INEXPENSIVE",
    types: ["restaurant", "pizza_restaurant", "italian_restaurant"],
    reviews: [
      { author: "Pizza Pete", rating: 4, text: "Wood-fired Naples-style in Miami Shores. The margherita is elite." },
      { author: "Rose A.", rating: 4, text: "Casual pizza and wine. Crust is blistered and perfect." },
    ],
  },
  {
    placeId: "demo-monamo",
    name: "MonaMO",
    formattedAddress: "5020 NE 4th St, Miami Beach, FL 33140",
    lat: 25.837, lng: -80.136,
    rating: 4.4, userRatingCount: 654, priceLevel: "MODERATE",
    types: ["restaurant", "seafood_restaurant", "mediterranean_restaurant"],
    reviews: [
      { author: "Gazi T.", rating: 4, text: "Biscayne Corridor Mediterranean. The grilled branzino is a standout." },
      { author: "Nora P.", rating: 4, text: "Quiet corner with bay views. Great for a calm dinner." },
    ],
  },
  {
    placeId: "demo-miami-shores-cc",
    name: "Miami Shores Country Club",
    formattedAddress: "10000 NE 2nd Ave, Miami Shores, FL 33138",
    lat: 25.866, lng: -80.191,
    rating: 4.3, userRatingCount: 543, priceLevel: "MODERATE",
    types: ["restaurant", "bar", "golf_course"],
    reviews: [
      { author: "Golfer G.", rating: 4, text: "Post-round lunch with a great view of the course. Burgers are solid." },
      { author: "Frank H.", rating: 4, text: "Classic clubhouse dining. Open to the public, friendly staff." },
    ],
  },

  // -- Aventura / Bal Harbour / Surfside / Sunny Isles -------------------
  {
    placeId: "demo-fuego-aventura",
    name: "Fuego",
    formattedAddress: "2785 NE 207th St, Aventura, FL 33162",
    lat: 25.961, lng: -80.1367,
    rating: 4.5, userRatingCount: 1234, priceLevel: "EXPENSIVE",
    types: ["restaurant", "brasileiro_restaurant", "steak_house"],
    reviews: [
      { author: "Rafa B.", rating: 5, text: "Brazilian churrasco in Aventura. The picanha melts in your mouth." },
      { author: "Julia M.", rating: 4, text: "All-you-can-eat meat, endless salad bar. Special occasion worthy." },
    ],
  },
  {
    placeId: "demo-avra-aventura",
    name: "Avra Madison Aventura",
    formattedAddress: "19501 Biscayne Blvd, Aventura, FL 33180",
    lat: 25.962, lng: -80.139,
    rating: 4.5, userRatingCount: 987, priceLevel: "EXPENSIVE",
    types: ["restaurant", "greek_restaurant", "mediterranean_restaurant"],
    reviews: [
      { author: "Greek G.", rating: 4, text: "Upscale Greek with tableside flambé. The lamb chops are superb." },
      { author: "Allie S.", rating: 4, text: "Aventura Greek fine dining. Beautiful room, generous portions." },
    ],
  },
  {
    placeId: "demo-mika-aventura",
    name: "MIKA",
    formattedAddress: "2350 NE 207th St, Aventura, FL 33162",
    lat: 25.9625, lng: -80.137,
    rating: 4.4, userRatingCount: 765, priceLevel: "EXPENSIVE",
    types: ["restaurant", "mediterranean_restaurant", "modern_european_restaurant"],
    reviews: [
      { author: "Mika K.", rating: 4, text: "Modern Mediterranean in Aventura mall. The branzino is flawless." },
      { author: "Carl E.", rating: 4, text: "Shopping break done right. Fresh, bright, and healthy." },
    ],
  },
  {
    placeId: "demo-flemings-aventura",
    name: "Fleming's Prime Steakhouse",
    formattedAddress: "2765 NE 207th St, Aventura, FL 33162",
    lat: 25.9615, lng: -80.1362,
    rating: 4.6, userRatingCount: 1543, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "steak_house", "wine_bar"],
    reviews: [
      { author: "Steak Guy", rating: 5, text: "Dry-aged ribeye and the wine list is deep. Aventura's best steak." },
      { author: "Elaine R.", rating: 4, text: "Special-occasion steakhouse. Service is impeccable." },
    ],
  },
  {
    placeId: "demo-nobu-aventura",
    name: "Nobu Aventura",
    formattedAddress: "19501 Biscayne Blvd, Aventura, FL 33180",
    lat: 25.9618, lng: -80.1385,
    rating: 4.4, userRatingCount: 1123, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "japanese_restaurant", "sushi_restaurant"],
    reviews: [
      { author: "Ken T.", rating: 4, text: "Black cod and yellowtail jalapeño, Nobu style. Worth the splurge." },
      { author: "Vicky M.", rating: 4, text: "Aventura's sceney sushi. Reservations are a must." },
    ],
  },
  {
    placeId: "demo-servant-surfside",
    name: "The Servant",
    formattedAddress: "9773 Collins Ave, Surfside, FL 33154",
    lat: 25.8774, lng: -80.1311,
    rating: 4.6, userRatingCount: 876, priceLevel: "EXPENSIVE",
    types: ["restaurant", "beach_bar", "surf_bar"],
    reviews: [
      { author: "Surf Rat", rating: 5, text: "Barefoot luxury in Surfside. The fish tacos and rum cocktails are perfect." },
      { author: "Alina V.", rating: 4, text: "Beach bar with a chef's touch. Sunset seating is gold." },
    ],
  },
  {
    placeId: "demo-caviar-russe",
    name: "Caviar Russe",
    formattedAddress: "401 E 7th St, Sunny Isles Beach, FL 33132",
    lat: 25.9447, lng: -80.1316,
    rating: 4.5, userRatingCount: 654, priceLevel: "VERY_EXPENSIVE",
    types: ["restaurant", "russian_restaurant", "bar"],
    reviews: [
      { author: "Olga K.", rating: 5, text: "Caviar and blinis done the Russian way. Elegant and indulgent." },
      { author: "David F.", rating: 4, text: "Sunny Isles special occasion. The caviar tasting is unforgettable." },
    ],
  },
  {
    placeId: "demo-aqua-melbourne",
    name: "Aqua Melbourne",
    formattedAddress: "19308 NE 5th Ave, Sunny Isles Beach, FL 33160",
    lat: 25.925, lng: -80.135,
    rating: 4.4, userRatingCount: 765, priceLevel: "EXPENSIVE",
    types: ["restaurant", "mediterranean_restaurant", "seafood_restaurant"],
    reviews: [
      { author: "Mia Z.", rating: 4, text: "Mediterranean seafood by the bay. The grilled octopus is tender." },
      { author: "Josh L.", rating: 4, text: "Casual upscale in Sunny Isles. Great for a sunset dinner." },
    ],
  },

  // -- Hollywood / Hallandale / Fort Lauderdale / Las Olas ---------------
  {
    placeId: "demo-coconuts-ft",
    name: "Coconuts",
    formattedAddress: "4290 N 20th St, Fort Lauderdale, FL 33305",
    lat: 26.123, lng: -80.135,
    rating: 4.4, userRatingCount: 1876, priceLevel: "MODERATE",
    types: ["restaurant", "seafood_restaurant", "bar"],
    reviews: [
      { author: "Beach Bum", rating: 4, text: "Fort Lauderdale's crab boil headquarters. Messy, fun, delicious." },
      { author: "Katie H.", rating: 4, text: "Laid-back waterfront with live music. The shrimp is sweet." },
    ],
  },
  {
    placeId: "demo-s3-ft",
    name: "S3",
    formattedAddress: "4300 N 6th St, Fort Lauderdale, FL 33305",
    lat: 26.1225, lng: -80.134,
    rating: 4.5, userRatingCount: 1543, priceLevel: "EXPENSIVE",
    types: ["restaurant", "sushi_restaurant", "lounge"],
    reviews: [
      { author: "Sushi Sam", rating: 4, text: "Fort Laud sushi lounge. The crispy rice is addictive." },
      { author: "Beth J.", rating: 4, text: "Trendy beachfront dining. Great cocktails, fresh sushi." },
    ],
  },
  {
    placeId: "demo-burlock-coast",
    name: "Burlock Coast",
    formattedAddress: "3400 N 34th Ave, Fort Lauderdale, FL 33306",
    lat: 26.198, lng: -80.127,
    rating: 4.5, userRatingCount: 1234, priceLevel: "EXPENSIVE",
    types: ["restaurant", "seafood_restaurant", "bar"],
    reviews: [
      { author: "Coast Lover", rating: 5, text: "Waterfront seafood with a modern edge. The whole fish is perfect." },
      { author: "Mark W.", rating: 4, text: "Bahia Mar breezes and fresh catch. Sunset views are lovely." },
    ],
  },
  {
    placeId: "demo-yolo-ft",
    name: "YOLO",
    formattedAddress: "840 E Broward Blvd, Fort Lauderdale, FL 33301",
    lat: 26.121, lng: -80.14,
    rating: 4.4, userRatingCount: 987, priceLevel: "MODERATE",
    types: ["restaurant", "american_restaurant", "bar"],
    reviews: [
      { author: "Yolo Y.", rating: 4, text: "Las Olas energy, burgers and beers. Great happy hour." },
      { author: "Dana K.", rating: 4, text: "Downtown Fort Laud hangout. Nachos and cocktails are solid." },
    ],
  },
  {
    placeId: "demo-elbo-room",
    name: "The Elbo Room",
    formattedAddress: "2872 Seabreeze Blvd, Fort Lauderdale, FL 33304",
    lat: 26.1215, lng: -80.109,
    rating: 4.2, userRatingCount: 1432, priceLevel: "INEXPENSIVE",
    types: ["bar", "dive_bar", "live_music_venue"],
    reviews: [
      { author: "Dive Dan", rating: 4, text: "Fort Laud's grittiest dive. Cold beer, no pretense, legendary." },
      { author: "Sue M.", rating: 4, text: "Old-school beach dive. Karaoke on Tuesdays is a blast." },
    ],
  },
  {
    placeId: "demo-aruba-beach-cafe",
    name: "Aruba Beach Cafe",
    formattedAddress: "1 N Fort Lauderdale Beach Blvd, Fort Lauderdale, FL 33304",
    lat: 26.123, lng: -80.108,
    rating: 4.4, userRatingCount: 2765, priceLevel: "MODERATE",
    types: ["restaurant", "cafe", "seafood_restaurant"],
    reviews: [
      { author: "Beach Fan", rating: 4, text: "Breakfast with your toes in the sand. The lobster benedict is a hit." },
      { author: "Tom E.", rating: 4, text: "Sunrise at this cafe is pure magic. Tourist-friendly and tasty." },
    ],
  },
  {
    placeId: "demo-giuseppes-hallandale",
    name: "Giuseppe's",
    formattedAddress: "900 E Hallandale Beach Blvd, Hallandale Beach, FL 33009",
    lat: 25.9834, lng: -80.1466,
    rating: 4.5, userRatingCount: 876, priceLevel: "MODERATE",
    types: ["restaurant", "italian_restaurant"],
    reviews: [
      { author: "Nonna's Kid", rating: 5, text: "Hallandale Italian like nonna makes. The eggplant parm is huge." },
      { author: "Joe P.", rating: 4, text: "Red-sauce Italian, generous portions. Family keeps coming back." },
    ],
  },
  {
    placeId: "demo-toasted-hallandale",
    name: "Toasted",
    formattedAddress: "1953 E Hallandale Beach Blvd, Hallandale Beach, FL 33009",
    lat: 25.983, lng: -80.144,
    rating: 4.3, userRatingCount: 654, priceLevel: "INEXPENSIVE",
    types: ["restaurant", "cafe", "american_restaurant"],
    reviews: [
      { author: "Egghead", rating: 4, text: "Cheap beach breakfast in Hallandale. Pancakes are fluffy." },
      { author: "Sam K.", rating: 4, text: "No-frills beach cafe. Great for a morning meetup." },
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

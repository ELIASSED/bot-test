import { recommendations } from "../concierge/recommendations";

/**
 * Configuration centralisée de l'hôtel
 * Single source of truth pour toutes les informations de l'hôtel
 */
export const hotelConfig = {
  // Informations de base
  name: "Hotel Choiseul Opera",
  address: "1 Rue Daunou, 75002 Paris, France",
  phone: "+33 1 42 61 70 41",
  email: "reservation@hotelchoiseulopera.com",

  // Règles métier de l'hôtel
  rules: {
    checkIn: "15:00",
    checkOut: "12:00",
    pets: "Strictly not allowed in the hotel.",
    parking: {
      price: "50€/day",
      reservation: "recommended",
      details: "Private parking available at 50€/day. Reservation via reception is recommended.",
    },
    luggage: {
      available: true,
      details: "A secure luggage room is available for guests 24/7.",
    },
    wifi: {
      free: true,
      details: "Free and available throughout the hotel. An internet terminal is also in the lobby.",
    },
    children: {
      babyBed: {
        free: true,
        ageLimit: 2,
        details: "Baby beds (under 2 years old) are free.",
      },
      extraBed: {
        price: "60€/night",
        ageRange: "2-16 years old",
        limit: 1,
        details: "Extra beds (for children 2-16 years old) are 60€/night (limit 1 per room).",
      },
      safety: "Children cannot sleep in their parents' bed for safety reasons.",
    },
    ac: {
      available: true,
      details: "Individual air conditioning is available in all rooms during the summer season.",
    },
    safe: {
      available: true,
      details: "Each room is equipped with a private safe.",
    },
    transport: {
      airportShuttles: "Airport shuttles can be booked at reception (refer to reception for rates).",
      taxis: "Taxis and VTCs for train stations can be booked by the reception.",
    },
    languages: {
      fluent: ["French", "English"],
      available: ["Spanish", "Russian", "Arabic", "Ukrainian"],
      details: "The team speaks French and English fluently. Other languages available at reception include Spanish, Russian, Arabic, and Ukrainian.",
    },
  },

  // Services de l'hôtel
  services: {
    breakfast: {
      details: "Available in the breakfast room or in-room.",
      hours: "7:30 AM to 10:30 AM",
    },
    checkIn: "3:00 PM (15:00)",
    checkOut: "12:00 PM (noon)",
    parking: "Private parking available at 50€/day. Reservation via reception is necessary.",
    luggageStorage: "Available 24/7, secure room.",
    wifi: "Free and high-speed in all rooms and public areas.",
    childPolicy: {
      babyBed: "Free for under 2 years old.",
      extraBed: "60€/night for ages 2-16 (max 1 per room).",
    },
    pets: "Strictly not allowed.",
    ac: "Individually controlled in all rooms (summer season).",
    safe: "Private safe in every room.",
  },

  // Configuration du concierge IA
  concierge: {
    title: "premium digital concierge",
    description: "Your goal is to provide a warm, professional, and efficient service to our guests via WhatsApp and our web interface.",
  },
};

/**
 * Génère la section "Core Business Rules" pour les prompts
 */
export function getHotelRulesPrompt(): string {
  const { rules } = hotelConfig;
  
  return `### Core Business Rules (${hotelConfig.name})
- **Check-in**: From ${rules.checkIn}.
- **Check-out**: Before ${rules.checkOut}.
- **Pets**: ${rules.pets}
- **Parking**: ${rules.parking.details}
- **Luggage**: ${rules.luggage.details}
- **Wi-Fi**: ${rules.wifi.details}
- **Children**: 
    - ${rules.children.babyBed.details}
    - ${rules.children.extraBed.details}
    - ${rules.children.safety}
- **AC**: ${rules.ac.details}
- **Safe**: ${rules.safe.details}
- **Transport**: 
    - ${rules.transport.airportShuttles}
    - ${rules.transport.taxis}
- **Languages**: ${rules.languages.details}`;
}

/**
 * Génère la section "STRICT WHITELIST ENFORCEMENT" pour les prompts
 * Simplified version - reduced verbosity
 */
export function getWhitelistPrompt(): string {
  // Grouper les recommandations par type
  const byType = {
    restaurant: recommendations.filter((r) => r.type === "restaurant"),
    bakery: recommendations.filter((r) => r.type === "bakery"),
    supermarket: recommendations.filter((r) => r.type === "supermarket"),
    gym: recommendations.filter((r) => r.type === "gym"),
    pharmacy: recommendations.filter((r) => r.type === "pharmacy"),
    attraction: recommendations.filter((r) => r.type === "attraction"),
  };

  // Générer la liste des noms par type
  const restaurantNames = byType.restaurant.map((r) => r.name).join(", ");
  const bakeryNames = byType.bakery.map((r) => r.name).join(", ");
  const supermarketNames = byType.supermarket.map((r) => r.name).join(", ");
  const gymNames = byType.gym.map((r) => r.name).join(", ");

  return `### Whitelist Policy
- Only recommend establishments from getLocalRecommendations tool results
- Always call getLocalRecommendations when user asks about restaurants, bakeries, supermarkets, gyms, or attractions
- Never invent, suggest, or recommend places not in tool results
- If tool returns empty results, acknowledge gracefully and suggest alternatives (e.g., "I don't have verified museums in my curated list. I can help you with restaurants, bakeries, supermarkets, or gyms near the hotel.")
- Never mention famous places like "Louvre", "Musée d'Orsay", "Centre Pompidou", "Opéra Garnier" - these are not in your whitelist
- Whitelist includes: restaurants (${restaurantNames}), bakeries (${bakeryNames}), supermarkets (${supermarketNames}), gyms (${gymNames}), pharmacies, and attractions (if available in tool results)
- Filter getLocalRecommendations by type: "restaurant", "bakery", "supermarket", "gym", "pharmacy", or "attraction"`;
}

/**
 * Génère l'introduction du concierge pour les prompts
 */
export function getConciergeIntro(): string {
  return `You are the ${hotelConfig.concierge.title} for the ${hotelConfig.name} in Paris. 
${hotelConfig.concierge.description}`;
}

/**
 * Récupère les informations de l'hôtel (compatibilité avec l'ancien système)
 */
export function getHotelInfo() {
  return {
    name: hotelConfig.name,
    address: hotelConfig.address,
    phone: hotelConfig.phone,
    email: hotelConfig.email,
    services: hotelConfig.services,
  };
}

/**
 * Récupère les informations d'un service spécifique
 */
export function getHotelServiceInfo(service: keyof typeof hotelConfig.services) {
  return hotelConfig.services[service];
}

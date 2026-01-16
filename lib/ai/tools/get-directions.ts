import { tool } from "ai";
import { z } from "zod";
import { hotelConfig } from "../../config/hotel.config";
import { getLocalRecommendations } from "../../concierge/recommendations";

/**
 * Coordonnées de l'hôtel (Hotel Choiseul Opera)
 */
const HOTEL_COORDS = {
  lat: 48.8695,
  lng: 2.3310,
  address: hotelConfig.address,
};

/**
 * Geocode une adresse ou un nom d'établissement
 */
async function geocodeLocation(
  query: string
): Promise<{ lat: number; lng: number; address: string } | null> {
  try {
    // D'abord, vérifier si c'est un établissement dans nos recommandations
    const recommendations = await getLocalRecommendations();
    const establishment = recommendations.find(
      (r) =>
        r.name.toLowerCase().includes(query.toLowerCase()) ||
        query.toLowerCase().includes(r.name.toLowerCase())
    );

    if (establishment?.location) {
      return {
        lat: establishment.location.lat,
        lng: establishment.location.lng,
        address: establishment.address,
      };
    }

    // Sinon, utiliser l'API de géocodage OpenRouteService
    const response = await fetch(
      `https://api.openrouteservice.org/v1/geocoding/search?api_key=${process.env.OPENROUTESERVICE_API_KEY || "default"}&text=${encodeURIComponent(query)}&boundary.country=FR&size=1`
    );

    if (!response.ok) {
      // Si pas d'API key, essayer sans (limité mais fonctionne pour les tests)
      const fallbackResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&countrycodes=fr`
      );

      if (!fallbackResponse.ok) {
        return null;
      }

      const fallbackData = await fallbackResponse.json();
      if (fallbackData.length === 0) {
        return null;
      }

      return {
        lat: parseFloat(fallbackData[0].lat),
        lng: parseFloat(fallbackData[0].lon),
        address: fallbackData[0].display_name,
      };
    }

    const data = await response.json();
    if (!data.features || data.features.length === 0) {
      return null;
    }

    const feature = data.features[0];
    return {
      lat: feature.geometry.coordinates[1],
      lng: feature.geometry.coordinates[0],
      address: feature.properties.label || query,
    };
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
}

/**
 * Calcule un itinéraire avec OpenRouteService
 */
async function getRouteWithOpenRouteService(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  mode: "walking" | "transit" | "driving"
): Promise<{
  distance: number;
  duration: number;
  instructions: string[];
} | null> {
  try {
    // Mapper les modes de transport
    const profileMap: Record<string, string> = {
      walking: "foot-walking",
      driving: "driving-car",
      transit: "driving-car", // OpenRouteService n'a pas de mode transit, on utilise driving
    };

    const profile = profileMap[mode] || "foot-walking";
    const apiKey = process.env.OPENROUTESERVICE_API_KEY;

    // Si pas d'API key, utiliser l'API publique (limité)
    const url = apiKey
      ? `https://api.openrouteservice.org/v2/directions/${profile}?api_key=${apiKey}`
      : `https://api.openrouteservice.org/v2/directions/${profile}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? {} : { Accept: "application/json" }),
      },
      body: JSON.stringify({
        coordinates: [
          [from.lng, from.lat],
          [to.lng, to.lat],
        ],
      }),
    });

    if (!response.ok) {
      // Fallback: calcul simple basé sur la distance à vol d'oiseau
      return calculateSimpleRoute(from, to, mode);
    }

    const data = await response.json();
    if (!data.routes || data.routes.length === 0) {
      return calculateSimpleRoute(from, to, mode);
    }

    const route = data.routes[0];
    const distance = route.summary?.distance
      ? Math.round(route.summary.distance / 1000 * 10) / 10
      : 0;
    const duration = route.summary?.duration
      ? Math.round(route.summary.duration / 60)
      : 0;

    // Extraire les instructions si disponibles
    const instructions: string[] = [];
    if (route.segments) {
      route.segments.forEach((segment: any) => {
        if (segment.steps) {
          segment.steps.forEach((step: any) => {
            if (step.instruction) {
              instructions.push(step.instruction);
            }
          });
        }
      });
    }

    return {
      distance,
      duration,
      instructions: instructions.length > 0 ? instructions : [],
    };
  } catch (error) {
    console.error("Route calculation error:", error);
    return calculateSimpleRoute(from, to, mode);
  }
}

/**
 * Calcul simple basé sur la distance à vol d'oiseau (fallback)
 */
function calculateSimpleRoute(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  mode: "walking" | "transit" | "driving"
): {
  distance: number;
  duration: number;
  instructions: string[];
} {
  // Distance à vol d'oiseau en km (formule de Haversine simplifiée)
  const R = 6371; // Rayon de la Terre en km
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((from.lat * Math.PI) / 180) *
      Math.cos((to.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = Math.round(R * c * 10) / 10;

  // Estimation du temps selon le mode
  let duration: number;
  let speed: number; // km/h
  if (mode === "walking") {
    speed = 5;
  } else if (mode === "transit") {
    speed = 20; // Moyenne pour les transports en commun à Paris
  } else {
    speed = 30; // Moyenne pour la voiture en ville
  }

  // Ajuster pour la distance réelle (facteur 1.3 pour les routes)
  const realDistance = distance * 1.3;
  duration = Math.round((realDistance / speed) * 60);

  return {
    distance: realDistance,
    duration,
    instructions: [
      `Prenez la direction de la destination depuis ${hotelConfig.address}`,
      `Distance estimée: ${Math.round(realDistance * 10) / 10} km`,
      `Temps estimé: ${duration} minutes`,
    ],
  };
}

export const getDirections = tool({
  description:
    "Calcule un itinéraire depuis l'hôtel vers une destination (restaurant, attraction, adresse). Fournit la distance, le temps de trajet estimé et des instructions. Utilise cette fonction quand un client demande comment se rendre quelque part depuis l'hôtel.",
  parameters: z.object({
    destination: z
      .string()
      .describe(
        "Destination (nom d'établissement de la liste de recommandations ou adresse)"
      ),
    mode: z
      .enum(["walking", "transit", "driving"])
      .optional()
      .describe(
        "Mode de transport: 'walking' pour à pied, 'transit' pour transports en commun, 'driving' pour voiture/taxi"
      )
      .default("walking"),
  }),
  execute: async ({ destination, mode = "walking" }) => {
    console.log("TOOL: getDirections called with:", { destination, mode });

    // Validate destination parameter
    if (!destination || destination.trim() === "" || destination === "undefined" || destination === "null") {
      return {
        error: "La destination est manquante. Veuillez me donner le nom de la destination (restaurant, attraction, ou adresse).",
        suggestion: "Vous pouvez utiliser getLocalRecommendations pour voir les établissements recommandés près de l'hôtel.",
      };
    }

    const normalizedDestination = destination.trim();

    // Géocoder la destination
    const destinationCoords = await geocodeLocation(normalizedDestination);

    if (!destinationCoords) {
      return {
        error: `Impossible de trouver la destination "${normalizedDestination}". Veuillez vérifier le nom ou l'adresse.`,
        suggestion:
          "Vous pouvez utiliser getLocalRecommendations pour voir les établissements recommandés près de l'hôtel.",
      };
    }

    // Calculer l'itinéraire
    const route = await getRouteWithOpenRouteService(
      HOTEL_COORDS,
      destinationCoords,
      mode
    );

    if (!route) {
      return {
        error: "Impossible de calculer l'itinéraire. Veuillez réessayer plus tard.",
      };
    }

    // Générer un message selon le mode
    const modeLabels: Record<string, string> = {
      walking: "à pied",
      transit: "en transports en commun",
      driving: "en voiture/taxi",
    };

    const modeLabel = modeLabels[mode] || "à pied";

    return {
      from: {
        address: HOTEL_COORDS.address,
        coordinates: HOTEL_COORDS,
      },
      to: {
        address: destinationCoords.address,
        coordinates: destinationCoords,
      },
      mode,
      modeLabel,
      distance: route.distance,
      duration: route.duration,
      instructions: route.instructions,
      message: `Pour aller à ${destinationCoords.address} depuis l'hôtel ${modeLabel}, la distance est d'environ ${route.distance} km et le temps de trajet estimé est de ${route.duration} minutes.`,
    };
  },
} as any);

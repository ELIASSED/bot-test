import { tool } from "ai";
import { z } from "zod";
import { hotelConfig } from "../../config/hotel.config";

/**
 * Coordonnées de l'hôtel (Hotel Choiseul Opera)
 */
const HOTEL_COORDS = {
  lat: 48.8695,
  lng: 2.3310,
  address: hotelConfig.address,
};

/**
 * Stations de métro/RER proches de l'hôtel avec leurs lignes
 * Données de référence basées sur la zone Opéra
 */
const NEARBY_STATIONS = [
  {
    name: "Opéra",
    lines: ["3", "7", "8"],
    type: "metro",
    distance: 0.1, // km
    coordinates: { lat: 48.8702, lng: 2.3312 },
  },
  {
    name: "Havre-Caumartin",
    lines: ["3", "9"],
    type: "metro",
    distance: 0.2,
    coordinates: { lat: 48.8730, lng: 2.3270 },
  },
  {
    name: "Madeleine",
    lines: ["8", "12", "14"],
    type: "metro",
    distance: 0.3,
    coordinates: { lat: 48.8698, lng: 2.3245 },
  },
  {
    name: "Pyramides",
    lines: ["7", "14"],
    type: "metro",
    distance: 0.4,
    coordinates: { lat: 48.8650, lng: 2.3320 },
  },
  {
    name: "Auber",
    lines: ["3", "7", "8"],
    type: "metro",
    distance: 0.3,
    coordinates: { lat: 48.8720, lng: 2.3300 },
  },
];

/**
 * Destinations populaires avec leurs stations les plus proches
 */
const POPULAR_DESTINATIONS: Record<
  string,
  { station: string; lines: string[]; walkingTime?: number }
> = {
  louvre: {
    station: "Palais Royal - Musée du Louvre",
    lines: ["7"],
    walkingTime: 15,
  },
  "le louvre": {
    station: "Palais Royal - Musée du Louvre",
    lines: ["7"],
    walkingTime: 15,
  },
  "musée du louvre": {
    station: "Palais Royal - Musée du Louvre",
    lines: ["7"],
    walkingTime: 15,
  },
  "champs-élysées": {
    station: "Champs-Élysées - Clemenceau",
    lines: ["1", "13"],
    walkingTime: 20,
  },
  "tour eiffel": {
    station: "Bir-Hakeim",
    lines: ["6"],
    walkingTime: 25,
  },
  "notre-dame": {
    station: "Cité",
    lines: ["4"],
    walkingTime: 30,
  },
  "montmartre": {
    station: "Anvers",
    lines: ["2"],
    walkingTime: 35,
  },
  "sacré-cœur": {
    station: "Anvers",
    lines: ["2"],
    walkingTime: 35,
  },
  "gare du nord": {
    station: "Gare du Nord",
    lines: ["4", "5"],
    walkingTime: 20,
  },
  "gare de l'est": {
    station: "Gare de l'Est",
    lines: ["4", "5", "7"],
    walkingTime: 25,
  },
  "gare de lyon": {
    station: "Gare de Lyon",
    lines: ["1", "14"],
    walkingTime: 30,
  },
  "aéroport charles de gaulle": {
    station: "Aéroport Charles de Gaulle 1",
    lines: ["RER B"],
    walkingTime: 45,
  },
  "aéroport orly": {
    station: "Orly",
    lines: ["Orlyval", "RER B"],
    walkingTime: 50,
  },
};

/**
 * Trouve les stations proches de l'hôtel ou d'une destination
 */
function findNearbyStations(
  origin?: string
): Array<{
  name: string;
  lines: string[];
  type: string;
  distance: number;
  coordinates: { lat: number; lng: number };
}> {
  // Si pas d'origine spécifiée, retourner les stations proches de l'hôtel
  if (!origin || origin.toLowerCase().includes("hôtel") || origin.toLowerCase().includes("hotel")) {
    return NEARBY_STATIONS;
  }

  // Sinon, chercher dans les destinations populaires
  const destKey = origin.toLowerCase().trim();
  const destination = POPULAR_DESTINATIONS[destKey];

  if (destination) {
    return [
      {
        name: destination.station,
        lines: destination.lines,
        type: "metro",
        distance: destination.walkingTime ? destination.walkingTime / 60 : 0.5,
        coordinates: { lat: 0, lng: 0 }, // Coordonnées à compléter si nécessaire
      },
    ];
  }

  // Fallback: retourner les stations proches de l'hôtel
  return NEARBY_STATIONS;
}

/**
 * Calcule un itinéraire en transports en commun
 * Note: Cette fonction utilise des données statiques. 
 * Pour une implémentation complète, intégrer l'API PRIM ou RATP.
 */
function calculateTransitRoute(
  from: string,
  to: string
): {
  route: string[];
  estimatedTime: number;
  transfers: number;
  lines: string[];
} | null {
  const fromLower = from.toLowerCase();
  const toLower = to.toLowerCase();

  // Itinéraires prédéfinis depuis l'hôtel (station Opéra)
  if (fromLower.includes("hôtel") || fromLower.includes("hotel") || fromLower.includes("opéra")) {
    const destination = POPULAR_DESTINATIONS[toLower];

    if (destination) {
      // Calculer l'itinéraire depuis Opéra
      let route: string[] = [];
      let transfers = 0;
      let estimatedTime = destination.walkingTime || 30;

      // Exemples d'itinéraires depuis Opéra
      if (destination.lines.includes("7")) {
        // Opéra (ligne 7) → destination
        route = [
          `Prenez la ligne 7 depuis Opéra`,
          `Descendez à ${destination.station}`,
        ];
        estimatedTime = 20;
        transfers = 0;
      } else if (destination.lines.includes("3")) {
        // Opéra (ligne 3) → correspondance si nécessaire
        route = [
          `Prenez la ligne 3 depuis Opéra`,
          `Descendez à ${destination.station}`,
        ];
        estimatedTime = 25;
        transfers = 0;
      } else {
        // Itinéraire avec correspondance
        route = [
          `Prenez la ligne 7 depuis Opéra`,
          `Faites une correspondance pour la ligne ${destination.lines[0]}`,
          `Descendez à ${destination.station}`,
        ];
        estimatedTime = 30;
        transfers = 1;
      }

      return {
        route,
        estimatedTime,
        transfers,
        lines: ["7", ...destination.lines],
      };
    }
  }

  return null;
}

/**
 * Nettoie une destination en enlevant les articles et normalisant le texte
 */
function cleanDestination(dest: string): string {
  let cleaned = dest.toLowerCase().trim();
  // Enlever les articles courants
  cleaned = cleaned.replace(/^(le |la |les |l'|the )/i, "");
  return cleaned.trim();
}

/**
 * Formate les lignes de métro pour l'affichage
 */
function formatLines(lines: string[]): string {
  return lines.map((line) => `M${line}`).join(", ");
}

export const getPublicTransport = tool({
  description:
    "Fournit des informations sur les transports en commun (métro, bus, RER) à Paris. Peut trouver les stations proches de l'hôtel, calculer des itinéraires en transports en commun, et fournir des informations sur les lignes disponibles. Utilisez cette fonction quand un client demande des informations sur le métro, les bus, les stations proches, ou comment se rendre quelque part en transports en commun.",
  parameters: z.object({
    destination: z
      .string()
      .optional()
      .describe(
        "Destination (ex: 'Louvre', 'Champs-Élysées', 'Tour Eiffel'). Si non fourni, retourne les stations proches de l'hôtel."
      ),
    origin: z
      .string()
      .optional()
      .describe(
        "Point de départ (défaut: hôtel). Utilisez 'hôtel' ou 'hotel' pour partir de l'hôtel."
      ),
    line: z
      .string()
      .optional()
      .describe(
        "Ligne spécifique à rechercher (ex: '7', 'M7', 'RER A'). Si fourni, filtre les résultats pour cette ligne."
      ),
    action: z
      .enum(["stations", "route", "info"])
      .optional()
      .describe(
        "Type d'action: 'stations' pour trouver les stations proches, 'route' pour calculer un itinéraire, 'info' pour informations générales. Par défaut, détecte automatiquement selon les paramètres."
      ),
  }),
  execute: async ({ destination, origin, line, action }) => {
    console.log("TOOL: getPublicTransport called with:", {
      destination,
      origin,
      line,
      action,
    });

    // Déterminer l'action automatiquement si non spécifiée
    const actualAction =
      action ||
      (destination ? "route" : origin && origin !== "hôtel" && origin !== "hotel" ? "route" : "stations");

    const originPoint = origin || "hôtel";

    if (actualAction === "stations") {
      // Trouver les stations proches
      const stations = findNearbyStations(originPoint);

      // Filtrer par ligne si spécifiée
      const filteredStations = line
        ? stations.filter((s) =>
            s.lines.some((l) => l.toLowerCase() === line.toLowerCase().replace("m", "").replace("rer ", ""))
          )
        : stations;

      if (filteredStations.length === 0) {
        return {
          error: `Aucune station trouvée pour la ligne ${line} près de ${originPoint}.`,
          suggestion: "Les stations proches de l'hôtel sont: Opéra (lignes 3, 7, 8), Havre-Caumartin (lignes 3, 9), Madeleine (lignes 8, 12, 14), et Pyramides (lignes 7, 14).",
        };
      }

      return {
        origin: originPoint === "hôtel" || originPoint === "hotel" ? HOTEL_COORDS.address : originPoint,
        stations: filteredStations.map((s) => ({
          name: s.name,
          lines: s.lines,
          formattedLines: formatLines(s.lines),
          distance: s.distance,
          type: s.type,
        })),
        message: `Voici les stations de métro proches de ${originPoint === "hôtel" || originPoint === "hotel" ? "l'hôtel" : originPoint}: ${filteredStations.map((s) => `${s.name} (${formatLines(s.lines)})`).join(", ")}.`,
      };
    }

    if (actualAction === "route" && destination) {
      // Nettoyer la destination (enlever articles comme "le", "la", etc.)
      const cleanedDestination = cleanDestination(destination);
      
      // Calculer un itinéraire
      const route = calculateTransitRoute(originPoint, cleanedDestination);

      if (!route) {
        // Fallback: informations basiques
        const destinationInfo = POPULAR_DESTINATIONS[cleanedDestination];
        if (destinationInfo) {
          return {
            from: originPoint === "hôtel" || originPoint === "hotel" ? HOTEL_COORDS.address : originPoint,
            to: destination,
            route: [
              `Depuis l'hôtel, marchez jusqu'à la station Opéra (lignes 3, 7, 8) - environ 2 minutes à pied`,
              `Prenez la ligne appropriée vers ${destinationInfo.station}`,
              `Temps de trajet estimé: ${destinationInfo.walkingTime || 30} minutes`,
            ],
            estimatedTime: destinationInfo.walkingTime || 30,
            transfers: 1,
            lines: ["7", ...destinationInfo.lines],
            message: `Pour aller à ${destination} depuis ${originPoint === "hôtel" || originPoint === "hotel" ? "l'hôtel" : originPoint}, prenez le métro depuis la station Opéra (lignes 3, 7, 8) située à 2 minutes à pied. La station la plus proche de ${destination} est ${destinationInfo.station} (lignes ${formatLines(destinationInfo.lines)}). Temps de trajet estimé: ${destinationInfo.walkingTime || 30} minutes.`,
          };
        }

        return {
          error: `Impossible de calculer un itinéraire vers "${destination}".`,
          suggestion:
            "Je peux vous aider avec des destinations populaires comme le Louvre, les Champs-Élysées, la Tour Eiffel, ou les gares principales.",
        };
      }

      return {
        from: originPoint === "hôtel" || originPoint === "hotel" ? HOTEL_COORDS.address : originPoint,
        to: destination,
        route: route.route,
        estimatedTime: route.estimatedTime,
        transfers: route.transfers,
        lines: route.lines,
        message: `Pour aller à ${destination} depuis ${originPoint === "hôtel" || originPoint === "hotel" ? "l'hôtel" : originPoint}: ${route.route.join(". ")}. Temps de trajet estimé: ${route.estimatedTime} minutes${route.transfers > 0 ? ` avec ${route.transfers} correspondance(s)` : ""}.`,
      };
    }

    // Action "info" ou par défaut
    return {
      info: "Informations sur les transports en commun à Paris",
      hotelLocation: HOTEL_COORDS.address,
      nearbyStations: NEARBY_STATIONS.map((s) => ({
        name: s.name,
        lines: formatLines(s.lines),
        distance: `${s.distance} km`,
      })),
      message: `L'hôtel est situé près de la station Opéra, desservie par les lignes 3, 7 et 8. Les stations proches incluent Havre-Caumartin (lignes 3, 9), Madeleine (lignes 8, 12, 14), et Pyramides (lignes 7, 14). Toutes ces stations sont accessibles à pied en moins de 5 minutes depuis l'hôtel.`,
    };
  },
} as any);

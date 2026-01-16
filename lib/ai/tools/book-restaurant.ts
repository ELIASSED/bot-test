import { tool } from "ai";
import { z } from "zod";
import { getLocalRecommendations, Recommendation } from "../../concierge/recommendations";

/**
 * Normalise un nom de restaurant en enlevant les articles et en normalisant la casse
 */
function normalizeRestaurantName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/^(le |la |les |l'|the )/i, "") // Remove articles
    .replace(/[éèêë]/g, "e")
    .replace(/[àâä]/g, "a")
    .replace(/[îï]/g, "i")
    .replace(/[ôö]/g, "o")
    .replace(/[ûùü]/g, "u")
    .replace(/[ç]/g, "c")
    .replace(/[-\s]+/g, " ") // Normalize spaces and hyphens
    .trim();
}

/**
 * Calcule la similarité entre deux chaînes (algorithme simple basé sur Jaro-Winkler)
 */
function similarity(s1: string, s2: string): number {
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 1.0;
  
  // Exact match
  if (longer === shorter) return 1.0;
  
  // Contains match
  if (longer.includes(shorter) || shorter.includes(longer)) {
    return 0.8 + (shorter.length / longer.length) * 0.2;
  }
  
  // Calculate character matches
  let matches = 0;
  const window = Math.floor(longer.length / 2) - 1;
  const matchFlags = new Array(longer.length).fill(false);
  const shortMatchFlags = new Array(shorter.length).fill(false);
  
  for (let i = 0; i < shorter.length; i++) {
    const start = Math.max(0, i - window);
    const end = Math.min(i + window + 1, longer.length);
    
    for (let j = start; j < end; j++) {
      if (matchFlags[j] || shorter[i] !== longer[j]) continue;
      matchFlags[j] = true;
      shortMatchFlags[i] = true;
      matches++;
      break;
    }
  }
  
  if (matches === 0) return 0.0;
  
  // Count transpositions
  let transpositions = 0;
  let k = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (!shortMatchFlags[i]) continue;
    while (!matchFlags[k]) k++;
    if (shorter[i] !== longer[k]) transpositions++;
    k++;
  }
  
  const jaro = (matches / shorter.length + matches / longer.length + (matches - transpositions / 2) / matches) / 3.0;
  
  // Prefix bonus
  let prefix = 0;
  for (let i = 0; i < Math.min(4, Math.min(shorter.length, longer.length)); i++) {
    if (shorter[i] === longer[i]) prefix++;
    else break;
  }
  
  return jaro + (prefix * 0.1 * (1 - jaro));
}

/**
 * Trouve un restaurant par nom avec fuzzy matching
 */
function findRestaurantByName(name: string, restaurants: Recommendation[]): {
  restaurant: Recommendation | null;
  suggestion: string | null;
} {
  if (!name || name.trim() === "" || name === "undefined") {
    return { restaurant: null, suggestion: null };
  }

  const normalizedInput = normalizeRestaurantName(name);
  const restaurantList = restaurants.filter((r) => r.type === "restaurant");

  // 1. Try exact match (case-insensitive)
  let exactMatch = restaurantList.find(
    (r) => normalizeRestaurantName(r.name) === normalizedInput
  );
  if (exactMatch) {
    return { restaurant: exactMatch, suggestion: null };
  }

  // 2. Try contains match (user input contained in restaurant name or vice versa)
  let containsMatch = restaurantList.find((r) => {
    const normalizedRestaurant = normalizeRestaurantName(r.name);
    return (
      normalizedRestaurant.includes(normalizedInput) ||
      normalizedInput.includes(normalizedRestaurant)
    );
  });
  if (containsMatch) {
    return { restaurant: containsMatch, suggestion: null };
  }

  // 3. Try fuzzy match (similarity-based)
  const similarities = restaurantList.map((r) => ({
    restaurant: r,
    similarity: similarity(normalizedInput, normalizeRestaurantName(r.name)),
  }));

  similarities.sort((a, b) => b.similarity - a.similarity);
  const bestMatch = similarities[0];

  if (bestMatch && bestMatch.similarity >= 0.6) {
    // Good enough match
    return { restaurant: bestMatch.restaurant, suggestion: null };
  }

  // No good match found - suggest closest matches
  const suggestions = similarities
    .slice(0, 3)
    .filter((s) => s.similarity > 0.3)
    .map((s) => s.restaurant.name);

  return {
    restaurant: null,
    suggestion: suggestions.length > 0 ? suggestions[0] : null,
  };
}

/**
 * Génère un lien de réservation TheFork
 */
function generateTheForkLink(
  slug: string,
  id: string,
  date?: string,
  time?: string,
  guests?: number
): string {
  const baseUrl = `https://www.thefork.fr/restaurant/${slug}/r${id}`;
  const params = new URLSearchParams();

  if (date) {
    params.append("date", date);
  }
  if (time) {
    params.append("time", time);
  }
  if (guests) {
    params.append("guests", guests.toString());
  }

  const queryString = params.toString();
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

/**
 * Génère un lien de réservation ZenChef
 */
function generateZenChefLink(
  slug: string,
  date?: string,
  time?: string,
  guests?: number
): string {
  const baseUrl = `https://www.zenchef.com/reservations/${slug}`;
  const params = new URLSearchParams();

  if (date) {
    params.append("date", date);
  }
  if (time) {
    params.append("time", time);
  }
  if (guests) {
    params.append("covers", guests.toString());
  }

  const queryString = params.toString();
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

export const bookRestaurant = tool({
  description:
    "Réserve une table dans un restaurant recommandé via TheFork ou ZenChef. Recherche le restaurant dans la liste des recommandations vérifiées et génère un lien de réservation. Utilise cette fonction quand un client demande à réserver un restaurant.",
  parameters: z.object({
    restaurantName: z
      .string()
      .describe(
        "Nom du restaurant à réserver. Peut être le nom complet (ex: 'Le Mesturet') ou une variation (ex: 'mesturet', 'Mesturet'). Le système cherchera automatiquement le restaurant correspondant."
      ),
    date: z
      .string()
      .optional()
      .describe("Date de réservation au format YYYY-MM-DD (ex: 2025-01-16)"),
    time: z
      .string()
      .optional()
      .describe("Heure souhaitée au format HH:MM (ex: 20:00)"),
    guests: z
      .number()
      .optional()
      .describe("Nombre de convives"),
  }),
  execute: async ({ restaurantName, date, time, guests }: { restaurantName: string, date?: string, time?: string, guests?: number }) => {
    console.log("TOOL: bookRestaurant called with:", {
      restaurantName,
      date,
      time,
      guests,
    });
    
    // Validate restaurantName parameter
    if (!restaurantName || restaurantName.trim() === "" || restaurantName === "undefined" || restaurantName === "null") {
      return {
        error: "Le nom du restaurant est manquant. Veuillez me donner le nom du restaurant que vous souhaitez réserver.",
        suggestion: "Vous pouvez utiliser getLocalRecommendations pour voir la liste des restaurants disponibles près de l'hôtel.",
      };
    }

    // Normalize inputs
    const normalizedRestaurantName = restaurantName.trim();
    const normalizedDate = date?.trim() || undefined;
    const normalizedTime = time?.trim() || undefined;

    // Récupérer toutes les recommandations
    const recommendations = await getLocalRecommendations();

    // Rechercher le restaurant avec fuzzy matching
    const { restaurant, suggestion } = findRestaurantByName(normalizedRestaurantName, recommendations);

    if (!restaurant) {
      const availableRestaurants = recommendations
        .filter((r) => r.type === "restaurant")
        .map((r) => r.name);

      let errorMessage = `Restaurant "${normalizedRestaurantName}" non trouvé dans nos recommandations vérifiées.`;
      
      if (suggestion) {
        errorMessage += ` Voulez-vous peut-être dire "${suggestion}" ?`;
      } else {
        errorMessage += ` Les restaurants disponibles sont: ${availableRestaurants.join(", ")}.`;
      }

      return {
        error: errorMessage,
        availableRestaurants,
        suggestion: suggestion || undefined,
      };
    }

    // Vérifier si le restaurant a un système de réservation
    if (!restaurant.thefork && !restaurant.zenchef) {
      return {
        restaurant: {
          name: restaurant.name,
          address: restaurant.address,
          phone: restaurant.phone,
        },
        message:
          "Ce restaurant n'a pas de système de réservation en ligne disponible. Veuillez les contacter directement par téléphone pour réserver.",
        bookingLink: null,
      };
    }

    // Générer le lien de réservation
    let bookingLink: string;
    let platform: "thefork" | "zenchef";

    if (restaurant.thefork) {
      bookingLink = generateTheForkLink(
        restaurant.thefork.slug,
        restaurant.thefork.id,
        date,
        time,
        guests
      );
      platform = "thefork";
    } else if (restaurant.zenchef) {
      bookingLink = generateZenChefLink(
        restaurant.zenchef,
        date,
        time,
        guests
      );
      platform = "zenchef";
    } else {
      // Fallback (ne devrait jamais arriver)
      return {
        error: "Erreur lors de la génération du lien de réservation.",
      };
    }

    return {
      restaurant: {
        name: restaurant.name,
        address: restaurant.address,
        phone: restaurant.phone,
        hours: restaurant.hours,
      },
      bookingLink,
      platform,
      date: date || null,
      time: time || null,
      guests: guests || null,
      message: `Lien de réservation généré pour ${restaurant.name}. Cliquez sur le lien pour compléter votre réservation.`,
    };
  },
} as any);

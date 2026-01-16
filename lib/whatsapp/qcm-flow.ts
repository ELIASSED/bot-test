import { hotelConfig } from "../config/hotel.config";
import { recommendations, type Recommendation } from "../concierge/recommendations";
import type { FlowState } from "./flow-state";

/**
 * Response from a flow node execution.
 */
export interface FlowResponse {
  text: string;
  buttons?: string[]; // Optional buttons for interactive messages
  isComplete: boolean; // Whether the flow is finished
  nextNodeId?: string; // Next node to transition to
  bookingRequest?: { // Optional: request to book a restaurant
    restaurantName: string;
    date?: string;
    time?: string;
    guests?: number;
  };
}

/**
 * Flow node definition.
 */
export interface FlowNode {
  id: string;
  type: 'menu' | 'question' | 'answer';
  getResponse: (language: 'french' | 'english', data: Record<string, any>, userInput?: string) => FlowResponse;
}

/**
 * Flow definition.
 */
export interface Flow {
  id: string;
  nodes: Record<string, FlowNode>;
  startNodeId: string;
}

/**
 * Cache for hotel info responses (static content, computed once).
 */
const HOTEL_INFO_CACHE: Record<string, Record<'french' | 'english', string>> = {
  'check-in': {
    french: `Le check-in se fait à partir de 15h00 et le check-out avant 12h00. Si vous avez besoin de modifier ces horaires, n'hésitez pas à contacter la réception.`,
    english: `Check-in is from 3:00 PM and check-out is before 12:00 PM. If you need to modify these times, please contact reception.`,
  },
  'parking': {
    french: `Un parking privé est disponible à 50 euros par jour. La réservation est recommandée et peut être effectuée à la réception.`,
    english: `Private parking is available at 50 euros per day. Reservation is recommended and can be made at reception.`,
  },
  'wifi': {
    french: `Le Wi-Fi est gratuit et disponible dans tout l'hôtel, y compris dans toutes les chambres et les espaces publics. Un terminal internet est également disponible dans le lobby.`,
    english: `Free Wi-Fi is available throughout the hotel, including all rooms and public areas. An internet terminal is also available in the lobby.`,
  },
  'luggage': {
    french: `Une consigne sécurisée est accessible 24h sur 24 pour vos bagages. Vous pouvez y déposer vos bagages avant le check-in ou après le check-out.`,
    english: `Secure luggage storage is accessible 24/7. You can store your luggage there before check-in or after check-out.`,
  },
  'pets': {
    french: `Les animaux ne sont pas autorisés dans l'hôtel.`,
    english: `Pets are not allowed in the hotel.`,
  },
  'children': {
    french: `Pour les enfants, les lits bébé sont gratuits pour les moins de 2 ans. Un lit supplémentaire coûte 60 euros par nuit pour les enfants de 2 à 16 ans, avec un maximum d'un lit supplémentaire par chambre. Les enfants ne peuvent pas dormir dans le lit de leurs parents pour des raisons de sécurité.`,
    english: `For children, baby beds are free for under 2 years old. An extra bed costs 60 euros per night for children ages 2-16, with a maximum of one extra bed per room. Children cannot sleep in their parents' bed for safety reasons.`,
  },
  'breakfast': {
    french: `Le petit déjeuner est disponible dans la salle de petit déjeuner ou en chambre. Les horaires sont de 7h30 à 10h30.`,
    english: `Breakfast is available in the breakfast room or in-room. Hours are from 7:30 AM to 10:30 AM.`,
  },
  'ac': {
    french: `La climatisation individuelle est disponible dans toutes les chambres pendant la saison estivale.`,
    english: `Individual air conditioning is available in all rooms during the summer season.`,
  },
  'safe': {
    french: `Chaque chambre dispose d'un coffre-fort privé pour vos objets de valeur.`,
    english: `Each room has a private safe for your valuables.`,
  },
  'default': {
    french: `Je n'ai pas trouvé d'information spécifique sur ce service. Pour plus de détails, contactez la réception.`,
    english: `I couldn't find specific information about this service. For more details, please contact reception.`,
  },
};

/**
 * Service key mapping: maps various input strings to canonical service keys.
 */
const SERVICE_KEY_MAP: Record<string, string> = {
  'check-in': 'check-in',
  'checkout': 'check-in',
  'check out': 'check-in',
  'parking': 'parking',
  'wifi': 'wifi',
  'wi-fi': 'wifi',
  'internet': 'wifi',
  'luggage': 'luggage',
  'bagagerie': 'luggage',
  'bagages': 'luggage',
  'pets': 'pets',
  'animaux': 'pets',
  'children': 'children',
  'enfants': 'children',
  'kids': 'children',
  'breakfast': 'breakfast',
  'petit déjeuner': 'breakfast',
  'petit-dejeuner': 'breakfast',
  'ac': 'ac',
  'climatisation': 'ac',
  'air conditioning': 'ac',
  'safe': 'safe',
  'coffre-fort': 'safe',
  'coffre': 'safe',
};

/**
 * Normalizes user input for matching (lowercase, trim, remove extra spaces).
 */
function normalizeInput(input: string): string {
  return input.toLowerCase().trim().replace(/\s+/g, ' ');
}

/**
 * Get hotel info text based on service key.
 * Uses cached responses and service key mapping for better performance.
 */
function getHotelInfoText(service: string, language: 'french' | 'english'): string {
  const normalized = normalizeInput(service);
  const serviceKey = SERVICE_KEY_MAP[normalized] || normalized;
  const cacheEntry = HOTEL_INFO_CACHE[serviceKey] || HOTEL_INFO_CACHE['default'];
  return cacheEntry[language];
}

/**
 * Get full hotel information text in conversational format.
 * Generates all hotel information in paragraphs (no lists, no markdown).
 */
function getFullHotelInfoText(language: 'french' | 'english'): string {
  const { rules } = hotelConfig;
  const parts: string[] = [];
  
  if (language === 'french') {
    // Check-in / Check-out
    parts.push(`Le check-in se fait à partir de ${rules.checkIn} et le check-out avant ${rules.checkOut}. Si vous avez besoin de modifier ces horaires, n'hésitez pas à contacter la réception.`);
    
    // Parking
    parts.push(`Un parking privé est disponible à 50 euros par jour. La réservation est recommandée et peut être effectuée à la réception.`);
    
    // WiFi
    parts.push(`Le Wi-Fi est gratuit et disponible dans tout l'hôtel, y compris dans toutes les chambres et les espaces publics. Un terminal internet est également disponible dans le lobby.`);
    
    // Bagages
    parts.push(`Une consigne sécurisée est accessible 24h sur 24 pour vos bagages. Vous pouvez y déposer vos bagages avant le check-in ou après le check-out.`);
    
    // Animaux
    parts.push(`Les animaux ne sont pas autorisés dans l'hôtel.`);
    
    // Enfants
    parts.push(`Pour les enfants, les lits bébé sont gratuits pour les moins de 2 ans. Un lit supplémentaire coûte 60 euros par nuit pour les enfants de 2 à 16 ans, avec un maximum d'un lit supplémentaire par chambre. Les enfants ne peuvent pas dormir dans le lit de leurs parents pour des raisons de sécurité.`);
    
    // Petit-déjeuner
    parts.push(`Le petit déjeuner est disponible dans la salle de petit déjeuner ou en chambre. Les horaires sont de 7h30 à 10h30.`);
    
    // Climatisation
    parts.push(`La climatisation individuelle est disponible dans toutes les chambres pendant la saison estivale.`);
    
    // Coffre-fort
    parts.push(`Chaque chambre dispose d'un coffre-fort privé pour vos objets de valeur.`);
    
    // Transport
    parts.push(`Les navettes aéroport peuvent être réservées à la réception. Les taxis et VTC pour les gares peuvent être réservés par la réception.`);
    
    // Langues
    parts.push(`L'équipe parle français et anglais couramment. D'autres langues sont disponibles à la réception : espagnol, russe, arabe et ukrainien.`);
  } else {
    // Check-in / Check-out
    parts.push(`Check-in is from ${rules.checkIn} and check-out is before ${rules.checkOut}. If you need to modify these times, please contact reception.`);
    
    // Parking
    parts.push(`Private parking is available at 50 euros per day. Reservation is recommended and can be made at reception.`);
    
    // WiFi
    parts.push(`Free Wi-Fi is available throughout the hotel, including all rooms and public areas. An internet terminal is also available in the lobby.`);
    
    // Luggage
    parts.push(`Secure luggage storage is accessible 24/7. You can store your luggage there before check-in or after check-out.`);
    
    // Pets
    parts.push(`Pets are not allowed in the hotel.`);
    
    // Children
    parts.push(`For children, baby beds are free for under 2 years old. An extra bed costs 60 euros per night for children ages 2-16, with a maximum of one extra bed per room. Children cannot sleep in their parents' bed for safety reasons.`);
    
    // Breakfast
    parts.push(`Breakfast is available in the breakfast room or in-room. Hours are from 7:30 AM to 10:30 AM.`);
    
    // AC
    parts.push(`Individual air conditioning is available in all rooms during the summer season.`);
    
    // Safe
    parts.push(`Each room has a private safe for your valuables.`);
    
    // Transport
    parts.push(`Airport shuttles can be booked at reception. Taxis and VTCs for train stations can be booked by the reception.`);
    
    // Languages
    parts.push(`The team speaks French and English fluently. Other languages available at reception include Spanish, Russian, Arabic, and Ukrainian.`);
  }
  
  return parts.join('\n\n');
}

/**
 * Format recommendation list as conversational text.
 */
function formatRecommendationsList(items: Recommendation[], language: 'french' | 'english'): string {
  if (items.length === 0) {
    return language === 'french'
      ? `Je n'ai pas de recommandations dans cette catégorie pour le moment.`
      : `I don't have recommendations in this category at the moment.`;
  }
  
  const names = items.map(item => item.name).join(', ');
  
  if (language === 'french') {
    return `Voici nos recommandations : ${names}. Souhaitez-vous plus d'informations sur l'un d'entre eux ?`;
  }
  
  return `Here are our recommendations: ${names}. Would you like more information about one of them?`;
}

/**
 * Get recommendation details text.
 */
function getRecommendationDetails(rec: Recommendation, language: 'french' | 'english'): string {
  const parts: string[] = [];
  
  if (language === 'french') {
    parts.push(`${rec.name} est situé au ${rec.address}.`);
    if (rec.phone) {
      parts.push(`Vous pouvez les contacter au ${rec.phone}.`);
    }
    if (rec.hours) {
      parts.push(`Les horaires sont : ${rec.hours}.`);
    }
    if (rec.specialties && rec.specialties.length > 0) {
      parts.push(`Spécialités : ${rec.specialties.join(', ')}.`);
    }
  } else {
    parts.push(`${rec.name} is located at ${rec.address}.`);
    if (rec.phone) {
      parts.push(`You can contact them at ${rec.phone}.`);
    }
    if (rec.hours) {
      parts.push(`Hours are: ${rec.hours}.`);
    }
    if (rec.specialties && rec.specialties.length > 0) {
      parts.push(`Specialties: ${rec.specialties.join(', ')}.`);
    }
  }
  
  return parts.join(' ');
}

// ===== HOTEL INFO FLOW =====

const hotelInfoFlow: Flow = {
  id: 'hotel-info',
  startNodeId: 'menu',
  nodes: {
    menu: {
      id: 'menu',
      type: 'menu',
      getResponse: (language) => {
        // Display all hotel information directly - no follow-up questions
        const text = getFullHotelInfoText(language);
        
        // No buttons, complete immediately
        return { text, isComplete: true };
      },
    },
    'handle-menu': {
      id: 'handle-menu',
      type: 'question',
      getResponse: (language, data, userInput) => {
        const input = normalizeInput(userInput || '');
        
        // Map of menu options to service keys or actions
        const menuOptionMap: Record<string, string | 'services' | 'other'> = {
          'check-in': 'check-in',
          'checkout': 'check-in',
          'check out': 'check-in',
          'check-in & out': 'check-in',
          'parking': 'parking',
          'wifi': 'wifi',
          'wi-fi': 'wifi',
          'internet': 'wifi',
          'services': 'services',
          'service': 'services',
          'autre': 'other',
          'other': 'other',
        };
        
        // Try exact match first
        const matchedOption = menuOptionMap[input];
        if (matchedOption === 'services') {
          const text = language === 'french'
            ? `Quel service vous intéresse ?`
            : `Which service are you interested in?`;
          
          const buttons = language === 'french'
            ? ['Wifi & Parking', 'Petit déjeuner', 'Autre']
            : ['Wifi & Parking', 'Breakfast', 'Other'];
          
          return { text, buttons, isComplete: false, nextNodeId: 'handle-services' };
        }
        
        if (matchedOption === 'other') {
          return { text: '', isComplete: true }; // Signal to use AI
        }
        
        if (matchedOption && typeof matchedOption === 'string') {
          const text = getHotelInfoText(matchedOption, language);
          return { text, isComplete: true };
        }
        
        // Try partial match for common services
        for (const [key, value] of Object.entries(menuOptionMap)) {
          if (input.includes(key) && typeof value === 'string' && value !== 'services' && value !== 'other') {
            const text = getHotelInfoText(value, language);
            return { text, isComplete: true };
          }
        }
        
        // Default: try to match any hotel service
        const text = getHotelInfoText(input, language);
        return { text, isComplete: true };
      },
    },
    'handle-services': {
      id: 'handle-services',
      type: 'answer',
      getResponse: (language, data, userInput) => {
        const input = normalizeInput(userInput || '');
        
        // Map service keywords to service keys
        const serviceKeywordMap: Record<string, string> = {
          'bagage': 'luggage',
          'luggage': 'luggage',
          'bagagerie': 'luggage',
          'animal': 'pets',
          'pet': 'pets',
          'animaux': 'pets',
          'enfant': 'children',
          'children': 'children',
          'kids': 'children',
          'enfants': 'children',
          'petit déjeuner': 'breakfast',
          'breakfast': 'breakfast',
          'climatisation': 'ac',
          'ac': 'ac',
          'air conditioning': 'ac',
          'coffre': 'safe',
          'safe': 'safe',
          'coffre-fort': 'safe',
          'wifi & parking': 'wifi_parking',
        };
        
        // Try exact match first
        if (serviceKeywordMap[input]) {
          const key = serviceKeywordMap[input];
          if (key === 'wifi_parking') {
            const text = `${getHotelInfoText('wifi', language)}\n\n${getHotelInfoText('parking', language)}`;
            return { text, isComplete: true };
          }
          const text = getHotelInfoText(key, language);
          return { text, isComplete: true };
        }
        
        // Try partial match
        for (const [keyword, serviceKey] of Object.entries(serviceKeywordMap)) {
          if (input.includes(keyword)) {
            if (serviceKey === 'wifi_parking') {
              const text = `${getHotelInfoText('wifi', language)}\n\n${getHotelInfoText('parking', language)}`;
              return { text, isComplete: true };
            }
            const text = getHotelInfoText(serviceKey, language);
            return { text, isComplete: true };
          }
        }
        
        // Default: use AI
        return { text: '', isComplete: true };
      },
    },
  },
};

// ===== RECOMMENDATIONS FLOW =====

const recommendationsFlow: Flow = {
  id: 'recommendations',
  startNodeId: 'menu',
  nodes: {
    menu: {
      id: 'menu',
      type: 'menu',
      getResponse: (language) => {
        const text = language === 'french'
          ? `Quel type de recommandation cherchez-vous ?`
          : `What type of recommendation are you looking for ?`;
        
        const buttons = language === 'french'
          ? [
              'Restaurants',
              'Boulangeries',
              'Autre'
            ]
          : [
              'Restaurants',
              'Bakeries',
              'Other'
            ];
        
        return { text, buttons, isComplete: false, nextNodeId: 'handle-category' };
      },
    },
    'handle-category': {
      id: 'handle-category',
      type: 'question',
      getResponse: (language, data, userInput) => {
        const input = normalizeInput(userInput || '');
        
        // Map category keywords to recommendation types
        const categoryMap: Record<string, 'restaurant' | 'bakery' | 'supermarket' | 'gym' | 'other'> = {
          'restaurant': 'restaurant',
          'restaurants': 'restaurant',
          'boulangerie': 'bakery',
          'boulangeries': 'bakery',
          'bakery': 'bakery',
          'bakeries': 'bakery',
          'supermarché': 'supermarket',
          'supermarchés': 'supermarket',
          'supermarket': 'supermarket',
          'supermarkets': 'supermarket',
          'salle de sport': 'gym',
          'salles de sport': 'gym',
          'gym': 'gym',
          'gyms': 'gym',
          'fitness': 'gym',
          'autre': 'other',
          'other': 'other',
        };
        
        // Try exact match first
        const category = categoryMap[input];
        if (category === 'other') {
          return { text: '', isComplete: true };
        }
        
        if (category) {
          const items = recommendations.filter(r => r.type === category as any);
          const text = formatRecommendationsList(items, language);
          
          // For restaurants and gyms, offer detail buttons
          if (category === 'restaurant' && items.length > 0) {
            // Max 2 restaurant buttons + "See more" or "No thanks"
            const buttons = items.map(r => r.name).slice(0, 2);
            buttons.push(language === 'french' ? 'Non merci' : 'No thanks');
            return { text, buttons, isComplete: false, nextNodeId: 'handle-restaurant-detail' };
          }
          
          return { text, isComplete: true };
        }
        
        // Try partial match
        for (const [keyword, cat] of Object.entries(categoryMap)) {
          if (input.includes(keyword) && cat !== 'other') {
            const items = recommendations.filter(r => r.type === cat);
            const text = formatRecommendationsList(items, language);
            
            if ((cat === 'restaurant' || cat === 'gym') && items.length > 0) {
              const buttons = items.map(r => r.name).slice(0, 3);
              buttons.push(language === 'french' ? 'Non merci' : 'No thanks');
              const nextNodeId = cat === 'restaurant' ? 'handle-restaurant-detail' : 'handle-gym-detail';
              return { text, buttons, isComplete: false, nextNodeId };
            }
            
            return { text, isComplete: true };
          }
        }
        
        // Default: use AI
        return { text: '', isComplete: true };
      },
    },
    'handle-restaurant-detail': {
      id: 'handle-restaurant-detail',
      type: 'answer',
      getResponse: (language, data, userInput) => {
        const input = normalizeInput(userInput || '');
        
        // Debug log
        console.log('[QCM] handle-restaurant-detail - Input:', input);
        
        // Check for exit keywords
        const exitKeywords = ['non', 'no', 'merci', 'thanks', 'no thanks', 'non merci'];
        if (exitKeywords.some(keyword => input === keyword || input.includes(keyword))) {
          const text = language === 'french'
            ? `Parfait ! N'hésitez pas si vous avez d'autres questions.`
            : `Perfect! Feel free to ask if you have other questions.`;
          return { text, isComplete: true };
        }
        
        // Check for booking keywords - more comprehensive patterns
        const bookingPatterns = language === 'french' 
          ? [
              /\b(réserver|reservation|reserve|réserve)\b/i,
              /\b(table|place)\b/i,
              /\b(pour|à)\s+(\d+)\s*(personnes?|gens)/i,
              /\b(je\s+veux|je\s+voudrais|peux|peut|pouvez)\s+(réserver|reserver)/i,
            ]
          : [
              /\b(book|reserve|reservation|booking)\b/i,
              /\b(table|place)\b/i,
              /\b(for|with)\s+(\d+)\s*(people|persons?|guests?)/i,
              /\b(i\s+want|i\s+would\s+like|can\s+you|could\s+you)\s+(book|reserve)/i,
            ];
        
        const isBookingRequest = bookingPatterns.some(pattern => pattern.test(input));
        
        // Get all restaurants
        const restaurants = recommendations.filter(r => r.type === 'restaurant');
        
        // Helper: remove articles (le, la, les, the) for matching
        const removeArticles = (str: string): string => {
          return str.replace(/^(le|la|les|the)\s+/i, '').trim();
        };
        
        // Helper: extract name without articles
        const normalizeRestaurantName = (name: string): string => {
          const normalized = normalizeInput(name);
          const withoutArticles = removeArticles(normalized);
          return withoutArticles;
        };
        
        // Find restaurant by name - improved matching strategy:
        // 1. Exact match (normalized)
        // 2. Exact match without articles
        // 3. Contains match (normalized)
        // 4. Contains match without articles
        let restaurant = restaurants.find(r => {
          const normalizedName = normalizeInput(r.name);
          const nameWithoutArticles = normalizeRestaurantName(r.name);
          const inputWithoutArticles = removeArticles(input);
          
          // Exact match (normalized)
          if (normalizedName === input) {
            console.log('[QCM] Restaurant found - exact match:', r.name);
            return true;
          }
          
          // Exact match without articles
          if (nameWithoutArticles === inputWithoutArticles) {
            console.log('[QCM] Restaurant found - exact match without articles:', r.name);
            return true;
          }
          
          // Contains match (normalized)
          if (normalizedName.includes(input) || input.includes(normalizedName)) {
            console.log('[QCM] Restaurant found - contains match:', r.name);
            return true;
          }
          
          // Contains match without articles
          if (nameWithoutArticles.includes(inputWithoutArticles) || inputWithoutArticles.includes(nameWithoutArticles)) {
            console.log('[QCM] Restaurant found - contains match without articles:', r.name);
            return true;
          }
          
          return false;
        });
        
        // Debug log if not found
        if (!restaurant) {
          console.log('[QCM] Restaurant not found for input:', input);
          console.log('[QCM] Available restaurants:', restaurants.map(r => normalizeInput(r.name)));
          console.log('[QCM] Available without articles:', restaurants.map(r => normalizeRestaurantName(r.name)));
        }
        
        if (restaurant && isBookingRequest) {
          // Extract number of guests if mentioned
          const guestMatch = input.match(/(\d+)\s*(personnes?|people|guests?|personne)/i);
          const guests = guestMatch ? parseInt(guestMatch[1], 10) : undefined;
          
          console.log('[QCM] Booking request detected:', { restaurant: restaurant.name, guests });
          
          // Return booking request
          return {
            text: language === 'french'
              ? `Je prépare votre réservation pour ${restaurant.name}...`
              : `Preparing your reservation for ${restaurant.name}...`,
            isComplete: false,
            bookingRequest: {
              restaurantName: restaurant.name,
              guests,
            },
          };
        }
        
        if (restaurant) {
          console.log('[QCM] Restaurant details requested:', restaurant.name);
          const text = getRecommendationDetails(restaurant, language);
          return { text, isComplete: true };
        }
        
        // Restaurant not found - return error message instead of using AI
        const errorText = language === 'french'
          ? `Je n'ai pas trouvé de restaurant correspondant à "${userInput}". Pouvez-vous réessayer avec un nom plus précis ou voir la liste complète des restaurants ?`
          : `I couldn't find a restaurant matching "${userInput}". Could you try again with a more specific name or see the full list of restaurants?`;
        
        console.log('[QCM] Restaurant not found, returning error message');
        return { text: errorText, isComplete: true };
      },
    },
    'handle-gym-detail': {
      id: 'handle-gym-detail',
      type: 'answer',
      getResponse: (language, data, userInput) => {
        const input = normalizeInput(userInput || '');
        
        // Check for exit keywords
        const exitKeywords = ['non', 'no', 'merci', 'thanks', 'no thanks', 'non merci'];
        if (exitKeywords.some(keyword => input === keyword || input.includes(keyword))) {
          const text = language === 'french'
            ? `Parfait ! N'hésitez pas si vous avez d'autres questions.`
            : `Perfect! Feel free to ask if you have other questions.`;
          return { text, isComplete: true };
        }
        
        // Find gym by name (case-insensitive, partial match)
        const gym = recommendations.find(r => 
          r.type === 'gym' && 
          (normalizeInput(r.name).includes(input) || input.includes(normalizeInput(r.name)))
        );
        
        if (gym) {
          const text = getRecommendationDetails(gym, language);
          return { text, isComplete: true };
        }
        
        // Default: use AI
        return { text: '', isComplete: true };
      },
    },
  },
};

/**
 * All available flows.
 */
export const flows: Record<string, Flow> = {
  'hotel-info': hotelInfoFlow,
  'recommendations': recommendationsFlow,
};

/**
 * Execute a flow node and get the response.
 * @param flowId - The flow ID
 * @param state - Current flow state
 * @param userInput - User's input message
 * @returns Flow response or null if should use AI
 */
export function executeFlowNode(
  flowId: string,
  state: FlowState,
  userInput: string
): FlowResponse | null {
  const flow = flows[flowId];
  if (!flow) {
    return null;
  }
  
  const node = flow.nodes[state.currentNodeId];
  if (!node) {
    return null;
  }
  
  const response = node.getResponse(state.language, state.data, userInput);
  
  // If response text is empty, it means we should use AI
  if (!response.text && response.isComplete) {
    return null;
  }
  
  return response;
}

/**
 * Get the initial flow response (start node).
 * @param flowId - The flow ID
 * @param language - User's language
 * @returns Initial flow response
 */
export function getInitialFlowResponse(
  flowId: string,
  language: 'french' | 'english'
): FlowResponse | null {
  const flow = flows[flowId];
  if (!flow) {
    return null;
  }
  
  const startNode = flow.nodes[flow.startNodeId];
  if (!startNode) {
    return null;
  }
  
  return startNode.getResponse(language, {});
}

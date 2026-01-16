import { detectFrench } from "./utils";

// Precompiled regex patterns for better performance
const FRENCH_CHARS_REGEX = /[àâäéèêëïîôùûüÿç]/i;
const ENGLISH_WORDS_REGEX = /\b(hello|hi|hey|thanks|thank you|yes|no|hotel|restaurant|restaurants|check-in|checkout|check out|parking|wifi|wi-fi|internet|weather|temperature|gym|gyms|fitness|bakery|bakeries|supermarket|supermarkets|info|information|help|assistance|recommendations|recommendation)\b/i;

// Cached patterns for intent detection (compiled once at module load)
const HOTEL_PATTERNS_FR = [
  /\b(questions?\s+hôtel|hotel\s+info|infos?\s+hôtel)\b/i,
  /\b(check-in|checkout|check\s+out|check-in\/check-out)\b/i,
  /\b(parking|wifi|wi-fi|internet|bagagerie|bagages)\b/i,
  /\b(animaux|animaux\s+autorisés|pets|enfants|enfants\s+autorisés)\b/i,
  /\b(petit\s+déjeuner|petit-déjeuner|breakfast|déjeuner)\b/i,
  /\b(climatisation|ac|coffre-fort|safe)\b/i,
];

const HOTEL_PATTERNS_EN = [
  /\b(hotel\s+info|hotel\s+information|questions?\s+hotel)\b/i,
  /\b(check-in|checkout|check\s+out|check-in\/check-out)\b/i,
  /\b(parking|wifi|wi-fi|internet|luggage|luggage\s+storage)\b/i,
  /\b(pets|pets\s+allowed|children|kids)\b/i,
  /\b(breakfast|air\s+conditioning|ac|safe)\b/i,
];

const RECOMMENDATIONS_PATTERNS_FR = [
  /\b(restaurants?|boulangeries?|supermarchés?|supermarket)\b/i,
  /\b(salle\s+de\s+sport|salles?\s+de\s+sport|gym|gyms)\b/i,
  /\b(recommandations?|recommandé)\b/i,
];

const RECOMMENDATIONS_PATTERNS_EN = [
  /\b(restaurants?|bakery|bakeries|supermarket|supermarkets)\b/i,
  /\b(gym|gyms|fitness|fitness\s+center)\b/i,
  /\b(recommendations?|recommended)\b/i,
];

const WEATHER_PATTERNS_FR = [
  /^météo\s+(aujourd'hui|maintenant)?$/i,
  /^meteo\s+(aujourd'hui|maintenant)?$/i,
  /^température$/i,
];

const WEATHER_PATTERNS_EN = [
  /^weather\s+(today|now)?$/i,
  /^temperature$/i,
];

/**
 * Detects if a message is likely in English based on common English words.
 * @param text - The text to analyze
 * @returns true if the text appears to be in English
 */
export function detectEnglish(text: string): boolean {
  // Check for English-specific patterns (no French accents)
  const hasNoFrenchChars = !FRENCH_CHARS_REGEX.test(text);
  
  // Check for common English words using regex for better performance
  const hasEnglishWords = ENGLISH_WORDS_REGEX.test(text);
  
  return hasEnglishWords && hasNoFrenchChars;
}

/**
 * Detects the language of a message.
 * @param text - The text to analyze
 * @returns 'french' | 'english' | 'other'
 */
export function detectLanguage(text: string): 'french' | 'english' | 'other' {
  // First check for French (priority)
  if (detectFrench(text)) {
    return 'french';
  }
  
  // Then check for English
  if (detectEnglish(text)) {
    return 'english';
  }
  
  // For common button words that are the same in both languages, check context
  // If it's a single common word like "Restaurants", "Recommendations", prefer French
  // as the default since the hotel is in Paris
  const normalized = text.trim().toLowerCase();
  const commonButtonWords = ['restaurants', 'recommendations', 'restaurant', 'recommendation', 'hotel info', 'questions hôtel'];
  if (commonButtonWords.includes(normalized)) {
    return 'french'; // Default to French for common button words in Paris hotel context
  }
  
  return 'other';
}

/**
 * Determines if QCM flow should be used (only for French/English).
 * @param text - The user's message text
 * @returns true if QCM can be used, false if should use AI
 */
export function shouldUseQCM(text: string): boolean {
  const language = detectLanguage(text);
  return language === 'french' || language === 'english';
}

/**
 * Detects the specific intent for QCM routing.
 * Uses precompiled regex patterns for better performance and accuracy.
 * @param text - The user's message text
 * @param language - The detected language
 * @returns The detected QCM intent or null if should use AI
 */
export type QCMIntent = 'hotel-info' | 'recommendations' | 'weather' | null;

export function detectQCMIntent(text: string, language: 'french' | 'english'): QCMIntent {
  // Hotel info patterns (highest priority)
  const hotelPatterns = language === 'french' ? HOTEL_PATTERNS_FR : HOTEL_PATTERNS_EN;
  const matchesHotel = hotelPatterns.some(pattern => pattern.test(text));
  
  if (matchesHotel) {
    return 'hotel-info';
  }
  
  // Recommendations patterns
  const recommendationsPatterns = language === 'french' ? RECOMMENDATIONS_PATTERNS_FR : RECOMMENDATIONS_PATTERNS_EN;
  const matchesRecommendations = recommendationsPatterns.some(pattern => pattern.test(text));
  
  if (matchesRecommendations) {
    return 'recommendations';
  }
  
  // Weather patterns (simple weather only, not forecasts)
  const weatherPatterns = language === 'french' ? WEATHER_PATTERNS_FR : WEATHER_PATTERNS_EN;
  const matchesWeather = weatherPatterns.some(pattern => pattern.test(text));
  
  if (matchesWeather) {
    return 'weather';
  }
  
  // If no specific QCM intent matches, return null (use AI)
  return null;
}

/**
 * Main function to determine routing: QCM or AI.
 * Optimized to avoid redundant language detection calls.
 * @param text - The user's message text
 * @returns Object with routing decision and detected language/intent
 */
export function determineRouting(text: string): {
  useQCM: boolean;
  language: 'french' | 'english' | 'other';
  intent: QCMIntent;
} {
  // Early exit: detect language once
  const language = detectLanguage(text);
  
  // If language is not French or English, always use AI (early exit)
  if (language === 'other') {
    return {
      useQCM: false,
      language: 'other',
      intent: null,
    };
  }
  
  // For French/English, detect QCM intent (language already known, no need to detect again)
  const intent = detectQCMIntent(text, language);
  
  return {
    useQCM: intent !== null,
    language,
    intent,
  };
}

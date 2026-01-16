/**
 * Detects if a message is likely in French based on common French characters and words.
 * @param text - The text to analyze
 * @returns true if the text appears to be in French
 */
export function detectFrench(text: string): boolean {
  const normalizedText = text.toLowerCase();
  
  // Check for French-specific characters
  const hasFrenchChars = /[àâäéèêëïîôùûüÿç]/i.test(text);
  
  // Check for common French words
  const frenchWords = [
    'bonjour', 'salut', 'bonsoir', 'bonne', 'merci', 'oui', 'non',
    'salle', 'sport', 'recommandation', 'hôtel', 'hotel', 'restaurant',
    'météo', 'boulangerie', 'supermarché'
  ];
  
  const hasFrenchWords = frenchWords.some(word => 
    normalizedText.includes(word)
  );
  
  return hasFrenchChars || hasFrenchWords;
}

/**
 * Cleans markdown formatting and emojis from text to make it WhatsApp-friendly.
 * Removes all markdown syntax, converts lists to paragraphs, and removes emojis.
 * @param text - The text to clean
 * @returns The cleaned text without markdown or emojis
 */
export function cleanMarkdownForWhatsApp(text: string): string {
  let cleaned = text;

  // First pass: remove all known bullet point characters (including zero-width spaces)
  cleaned = cleaned
    .replace(/[\u2022\u00B7\u2023\u2043\u2219\u25E6\u25AA\u25AB\u25CF\u25CB\u25A0\u25A1\u25C6\u2024\u204C\u204D\u22C5\u2027\u2218\u2219]/g, '')
    .replace(/•/g, '')
    .replace(/\u200B/g, '') // Zero-width space
    .replace(/\uFEFF/g, ''); // Zero-width no-break space
  
  // Second pass: standard markdown cleanup
  cleaned = cleaned
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Remove bold **text**
    .replace(/\*([^*]+)\*/g, '$1') // Remove italic *text*
    .replace(/#{1,6}\s+/g, '') // Remove headers
    .replace(/`([^`]+)`/g, '$1') // Remove code backticks
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // Remove markdown links, keep text
    .replace(/---+/g, '') // Remove horizontal rules
    .replace(/\n{3,}/g, '\n\n') // Limit multiple newlines to max 2
    .trim();
  
  // Third pass: convert structured lists to paragraphs (WhatsApp-friendly format)
  const lines = cleaned.split('\n');
  const convertedLines: string[] = [];
  let currentParagraph = '';
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    
    // If line starts with dash/bullet, convert to sentence
    if (/^\s*[-*]\s+/.test(line)) {
      const content = trimmedLine.replace(/^\s*[-*]\s+/, '');
      if (content) {
        currentParagraph += (currentParagraph ? ' ' : '') + content + '.';
      }
    } else if (trimmedLine) {
      // If we have accumulated a paragraph, add it
      if (currentParagraph) {
        convertedLines.push(currentParagraph);
        currentParagraph = '';
      }
      convertedLines.push(trimmedLine);
    } else {
      // Empty line - preserve paragraph break if we have content
      if (currentParagraph) {
        convertedLines.push(currentParagraph);
        currentParagraph = '';
      }
      // Only add empty line if previous line wasn't empty (avoid triple breaks)
      if (convertedLines[convertedLines.length - 1] !== '') {
        convertedLines.push('');
      }
    }
  }
  
  // Add any remaining paragraph
  if (currentParagraph) {
    convertedLines.push(currentParagraph);
  }
  
  cleaned = convertedLines.join('\n')
    .replace(/\n{3,}/g, '\n\n') // Limit multiple line breaks to max 2
    .trim();
  
  // Remove emojis and special Unicode symbols (comprehensive emoji ranges)
  cleaned = cleaned
    .replace(/[\u{1F600}-\u{1F64F}]/gu, '') // Emoticons (😀-🙏)
    .replace(/[\u{1F300}-\u{1F5FF}]/gu, '') // Misc Symbols and Pictographs
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '') // Transport and Map
    .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '') // Flags
    .replace(/[\u{2600}-\u{26FF}]/gu, '') // Misc symbols
    .replace(/[\u{2700}-\u{27BF}]/gu, '') // Dingbats
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '') // Supplemental Symbols and Pictographs
    .replace(/[\u{1FA00}-\u{1FAFF}]/gu, '') // Chess Symbols, Symbols and Pictographs Extended-A
    .replace(/[\u{FE00}-\u{FE0F}]/gu, '') // Variation Selectors
    .replace(/[\u{200D}]/gu, '') // Zero Width Joiner
    .replace(/[\u{FEFF}]/gu, '') // Zero Width No-Break Space
    .replace(/[\u{20E3}]/gu, '') // Combining Enclosing Keycap
    .replace(/[\u{FE0F}]/gu, '') // Variation Selector-16
    .trim();
  
  // Final safety check: if cleanup failed, apply aggressive removal
  const stillHasBullet = cleaned.includes('•');
  const stillHasEmoji = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(cleaned);
  
  if (stillHasBullet || stillHasEmoji) {
    // Aggressive final pass - remove any remaining problematic characters
    cleaned = cleaned
      .replace(/[•\u2022\u00B7\u2023\u2043\u2219\u25E6\u25AA\u25AB\u25CF\u25CB\u25A0\u25A1\u25C6\u2024\u204C\u204D\u22C5\u2027\u2218\u2219]/g, '-')
      .replace(/[\u{1F600}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .replace(/[\u{FE00}-\u{FE0F}\u{200D}\u{FEFF}\u{20E3}]/gu, '')
      .trim();
  }
  
  return cleaned;
}

/**
 * Gets an appropriate acknowledgment message based on language.
 * @param isFrench - Whether the user is using French
 * @returns An acknowledgment message in the appropriate language
 */
export function getAcknowledgmentMessage(isFrench: boolean): string {
  if (isFrench) {
    return "Recherche en cours... Je reviens dans un instant.";
  }
  return "Looking into that for you... I'll be right back.";
}

/**
 * Detects user intent from message text.
 * @param text - The user's message text
 * @returns The detected intent category
 */
export function detectUserIntent(text: string): 'restaurant' | 'hotel' | 'weather' | 'other' {
  const normalizedText = text.toLowerCase();
  
  // Restaurant keywords
  const restaurantKeywords = ['restaurant', 'restaurants', 'manger', 'diner', 'dejeuner', 'déjeuner', 'dîner', 'manger', 'food', 'eat', 'lunch', 'dinner'];
  const hasRestaurant = restaurantKeywords.some(keyword => normalizedText.includes(keyword));
  if (hasRestaurant) return 'restaurant';
  
  // Hotel keywords
  const hotelKeywords = ['hotel', 'hôtel', 'reception', 'réception', 'check-in', 'checkout', 'check-out', 'parking', 'wifi', 'wifi', 'luggage', 'bagage', 'breakfast', 'petit dejeuner', 'petit-déjeuner', 'room', 'chambre'];
  const hasHotel = hotelKeywords.some(keyword => normalizedText.includes(keyword));
  if (hasHotel) return 'hotel';
  
  // Weather keywords
  const weatherKeywords = ['weather', 'météo', 'meteo', 'temperature', 'température', 'sunny', 'soleil', 'rain', 'pluie', 'cloud', 'nuage'];
  const hasWeather = weatherKeywords.some(keyword => normalizedText.includes(keyword));
  if (hasWeather) return 'weather';
  
  return 'other';
}

/**
 * Gets a contextual error fallback message with actionable buttons.
 * @param intent - The detected user intent
 * @param isFrench - Whether the user is using French
 * @returns An object with error message text and suggested buttons
 */
export function getContextualErrorFallback(intent: string, isFrench: boolean): { text: string; buttons: string[] } {
  const contactInfo = isFrench 
    ? "Pour une assistance immédiate, contactez notre réception."
    : "For immediate assistance, please contact our reception.";
  
  if (intent === 'restaurant') {
    return {
      text: isFrench
        ? `Je n'ai pas pu traiter votre demande de recommandations. ${contactInfo} Voulez-vous essayer autre chose ?`
        : `I couldn't process your restaurant request. ${contactInfo} Would you like to try something else?`,
      buttons: isFrench
        ? ["Restaurants", "Questions hôtel", "Recommandations"]
        : ["Restaurants", "Hotel info", "Recommendations"]
    };
  }
  
  if (intent === 'hotel') {
    return {
      text: isFrench
        ? `Je n'ai pas pu récupérer les informations de l'hôtel. ${contactInfo} Que souhaitez-vous savoir ?`
        : `I couldn't retrieve hotel information. ${contactInfo} What would you like to know?`,
      buttons: isFrench
        ? ["Questions hôtel", "Restaurants", "Recommandations"]
        : ["Hotel info", "Restaurants", "Recommendations"]
    };
  }
  
  if (intent === 'weather') {
    return {
      text: isFrench
        ? `Je n'ai pas pu obtenir la météo. ${contactInfo} Je peux vous aider avec autre chose ?`
        : `I couldn't get the weather. ${contactInfo} Can I help you with something else?`,
      buttons: isFrench
        ? ["Questions hôtel", "Restaurants", "Recommandations"]
        : ["Hotel info", "Restaurants", "Recommendations"]
    };
  }
  
  // Generic fallback
  return {
    text: isFrench
      ? `Je m'excuse, mais j'ai des difficultés à traiter votre demande. ${contactInfo} Comment puis-je vous aider ?`
      : `I apologize, but I'm having trouble processing your request. ${contactInfo} How can I help you?`,
    buttons: isFrench
      ? ["Questions hôtel", "Restaurants", "Recommandations"]
      : ["Hotel info", "Restaurants", "Recommendations"]
  };
}

/**
 * Sends a chunked message via WhatsApp with optional delay between chunks.
 * @param sendMessage - Function to send a single message
 * @param text - The text to send
 * @param maxLength - Maximum length per chunk (default: 200 characters)
 * @param delayMs - Delay between chunks in milliseconds (default: 200ms)
 */
export async function sendChunkedMessage(
  sendMessage: (text: string) => Promise<void>,
  text: string,
  maxLength = 4000,
  delayMs = 200
): Promise<void> {
  const chunks = chunkResponseForWhatsApp(text, maxLength);
  
  if (chunks.length === 1) {
    // Single chunk, send immediately
    await sendMessage(chunks[0]);
    return;
  }
  
  // Multiple chunks: send first immediately, then others with delay
  await sendMessage(chunks[0]);
  for (let i = 1; i < chunks.length; i++) {
    await new Promise(resolve => setTimeout(resolve, delayMs));
    await sendMessage(chunks[i]);
  }
}

/**
 * Chunks a long response into multiple smaller messages for WhatsApp.
 * Splits at sentence boundaries to maintain readability.
 * @param text - The text to chunk
 * @param maxLength - Maximum length per chunk (default: 200 characters)
 * @returns Array of text chunks
 */
export function chunkResponseForWhatsApp(text: string, maxLength = 4000): string[] {
  if (text.length <= maxLength) {
    return [text];
  }
  
  const chunks: string[] = [];
  
  // Split by sentences (ending with . ! ? followed by space or end of string)
  const sentenceRegex = /[^.!?\n]+[.!?\n]+(?:\s|$)/g;
  const sentences = text.match(sentenceRegex);
  
  if (!sentences || sentences.length === 0) {
    // If no sentence boundaries found, split by newlines
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length > 0) {
      let currentChunk = '';
      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;
        
        if (currentChunk && (currentChunk.length + trimmedLine.length + 1) > maxLength) {
          chunks.push(currentChunk.trim());
          currentChunk = trimmedLine;
        } else {
          currentChunk += (currentChunk ? ' ' : '') + trimmedLine;
        }
      }
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
      return chunks;
    }
    // Final fallback: hard split
    while (text.length > maxLength) {
      chunks.push(text.substring(0, maxLength).trim());
      text = text.substring(maxLength).trim();
    }
    if (text.trim()) {
      chunks.push(text.trim());
    }
    return chunks;
  }
  
  let currentChunk = '';
  
  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;
    
    // If adding this sentence would exceed maxLength, save current chunk and start new one
    const potentialChunk = currentChunk ? `${currentChunk} ${trimmedSentence}` : trimmedSentence;
    
    if (potentialChunk.length > maxLength) {
      // If current chunk exists, save it
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
      // Start new chunk with current sentence
      // If sentence itself is too long, split it
      if (trimmedSentence.length > maxLength) {
        // Try splitting by commas
        const commaParts = trimmedSentence.split(',').map(p => p.trim()).filter(Boolean);
        let tempChunk = '';
        for (const part of commaParts) {
          const potential = tempChunk ? `${tempChunk}, ${part}` : part;
          if (potential.length > maxLength && tempChunk) {
            chunks.push(tempChunk.trim());
            tempChunk = part;
          } else {
            tempChunk = potential;
          }
        }
        currentChunk = tempChunk;
      } else {
        currentChunk = trimmedSentence;
      }
    } else {
      currentChunk = potentialChunk;
    }
  }
  
  // Add remaining chunk
  if (currentChunk.trim()) {
    // If last chunk is still too long, do final split
    if (currentChunk.length > maxLength) {
      while (currentChunk.length > maxLength) {
        chunks.push(currentChunk.substring(0, maxLength).trim());
        currentChunk = currentChunk.substring(maxLength).trim();
      }
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
    } else {
      chunks.push(currentChunk.trim());
    }
  }
  
  return chunks.filter(chunk => chunk.length > 0);
}

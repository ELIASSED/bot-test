#!/usr/bin/env tsx
/**
 * Script to test sending a welcome message with interactive buttons
 * Usage: npx tsx scripts/test-welcome-message.ts <phone_number>
 */

// Load environment variables
import { config } from "dotenv";
import { resolve } from "path";

// Try to load .env.local first, then .env
config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") });

import { sendWhatsAppInteractiveMessage } from "../lib/whatsapp";
import { hotelConfig } from "../lib/config/hotel.config";

const phoneNumber = process.argv[2];

if (!phoneNumber) {
  console.error("❌ Please provide a phone number as argument");
  console.log("Usage: npx tsx scripts/test-welcome-message.ts <phone_number>");
  console.log("Example: npx tsx scripts/test-welcome-message.ts 33612345678");
  process.exit(1);
}

// Remove any spaces, dashes, or plus signs from phone number
const cleanPhoneNumber = phoneNumber.replace(/[\s\-+]/g, "");

console.log(`📱 Sending welcome message to ${cleanPhoneNumber}...`);

// French version
const welcomeTextFr = `Bonjour ! Bienvenue à l'${hotelConfig.name}. Je suis votre concierge numérique. Comment puis-je vous aider aujourd'hui ?`;
const welcomeButtonsFr = [
  "Questions hôtel",
  "Restaurants",
  "Recommandations"
];

// English version
const welcomeTextEn = `Hello! Welcome to ${hotelConfig.name}. I'm your digital concierge. How can I help you today?`;
const welcomeButtonsEn = [
  "Hotel info",
  "Restaurants",
  "Recommendations"
];

// Try French first, fallback to English if it fails
sendWhatsAppInteractiveMessage(cleanPhoneNumber, welcomeTextFr, welcomeButtonsFr)
  .then((result) => {
    console.log("✅ Welcome message sent successfully!");
    console.log("Response:", JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Error sending French message:", error);
    console.log("Trying English version...");
    
    return sendWhatsAppInteractiveMessage(cleanPhoneNumber, welcomeTextEn, welcomeButtonsEn);
  })
  .then((result) => {
    console.log("✅ Welcome message sent successfully (English)!");
    console.log("Response:", JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Error sending welcome message:", error);
    if (error instanceof Error) {
      console.error("Error message:", error.message);
    }
    process.exit(1);
  });

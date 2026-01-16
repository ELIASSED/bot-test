import { generateAIText } from "../lib/ai/service";
import { personas } from "../lib/ai/personas";
import * as dotenv from "dotenv";

dotenv.config();

const testQuery = "Bonjour, qui êtes-vous et que pouvez-vous faire pour moi ?";

async function runTests() {
  console.log("=== TESTING PERSONAS ===\n");
  console.log(`Query: "${testQuery}"\n`);

  // Test 5 distinct personas
  const selectedPersonaIds = ["jean-pierre", "lea", "marcel", "sophie", "victor"];

  for (const personaId of selectedPersonaIds) {
    const persona = personas.find(p => p.id === personaId);
    if (!persona) continue;

    console.log(`--- Testing Persona: ${persona.name} (${persona.description}) ---`);
    
    try {
      const { text } = await generateAIText({
        messages: [{ 
          id: "1", 
          role: "user", 
          parts: [{ type: "text", text: testQuery }]
        }] as any,
        requestHints: {
          latitude: 48.866667,
          longitude: 2.333333,
          city: "Paris",
          country: "France"
        },
        isWhatsApp: true, // Use WhatsApp mode for plain text responses
        personaId: personaId
      });

      console.log(`Response: \n${text}\n`);
    } catch (error) {
      console.error(`Error with persona ${personaId}:`, error);
    }
  }
}

runTests();

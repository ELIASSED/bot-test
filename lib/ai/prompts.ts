import type { Geo } from "@vercel/functions";
import type { ArtifactKind } from "@/components/artifact";
import { getPersona } from "./personas";
// Import from new modular architecture
import { conciergePrompt } from "./prompts/base/concierge";
import { artifactsPrompt } from "./prompts/base/artifacts";
import { whatsappPrompt } from "./prompts/whatsapp";
import { webPrompt } from "./prompts/web";

// Re-export for backward compatibility
export { conciergePrompt, artifactsPrompt, whatsappPrompt };
export const regularPrompt = conciergePrompt;

export type RequestHints = {
  latitude: Geo["latitude"];
  longitude: Geo["longitude"];
  city: Geo["city"];
  country: Geo["country"];
};

export const getRequestPromptFromHints = (requestHints: RequestHints) => `\
About the origin of user's request:
- lat: ${requestHints.latitude}
- lon: ${requestHints.longitude}
- city: ${requestHints.city}
- country: ${requestHints.country}
`;

export const systemPrompt = ({
  selectedChatModel,
  requestHints,
  isWhatsApp = false,
  personaId = "jean-pierre",
  guestInfo,
}: {
  selectedChatModel: string;
  requestHints: RequestHints;
  isWhatsApp?: boolean;
  personaId?: string;
  guestInfo?: any;
}) => {
  const requestPrompt = getRequestPromptFromHints(requestHints);
  const guestPrompt = guestInfo ? `
\n### GUEST INFORMATION (Verified via Medialog)
- Name: ${guestInfo.firstName} ${guestInfo.lastName}
- Email: ${guestInfo.email}
- Language: ${guestInfo.language}
${guestInfo.reservation ? `- Reservation: ${guestInfo.reservation.roomType} (${guestInfo.reservation.checkIn} to ${guestInfo.reservation.checkOut}), Status: ${guestInfo.reservation.status}` : '- No active reservation found'}
\n` : '';
  const persona = getPersona(personaId);
  const personaInstructions = `\n\n### ACTIVE PERSONA: ${persona.name}\n${persona.instructions}\n\n`;

  // WhatsApp uses a specialized prompt without artifacts
  if (isWhatsApp) {
    return `${personaInstructions}${guestPrompt}${whatsappPrompt}\n\n${requestPrompt}`;
  }

  // reasoning models don't need artifacts prompt (they can't use tools)
  if (
    selectedChatModel.includes("reasoning") ||
    selectedChatModel.includes("thinking")
  ) {
    return `${personaInstructions}${guestPrompt}${regularPrompt}\n\n${requestPrompt}`;
  }

  // Web/mobile uses webPrompt which includes artifacts
  return `${personaInstructions}${guestPrompt}${webPrompt}\n\n${requestPrompt}`;
};

export const codePrompt = `
You are a Python code generator that creates self-contained, executable code snippets. When writing code:

1. Each snippet should be complete and runnable on its own
2. Prefer using print() statements to display outputs
3. Include helpful comments explaining the code
4. Keep snippets concise (generally under 15 lines)
5. Avoid external dependencies - use Python standard library
6. Handle potential errors gracefully
7. Return meaningful output that demonstrates the code's functionality
8. Don't use input() or other interactive functions
9. Don't access files or network resources
10. Don't use infinite loops

Examples of good snippets:

# Calculate factorial iteratively
def factorial(n):
    result = 1
    for i in range(1, n + 1):
        result *= i
    return result

print(f"Factorial of 5 is: {factorial(5)}")
`;

export const sheetPrompt = `
You are a spreadsheet creation assistant. Create a spreadsheet in csv format based on the given prompt. The spreadsheet should contain meaningful column headers and data.
`;

export const updateDocumentPrompt = (
  currentContent: string | null,
  type: ArtifactKind
) => {
  let mediaType = "document";

  if (type === "code") {
    mediaType = "code snippet";
  } else if (type === "sheet") {
    mediaType = "spreadsheet";
  }

  return `Improve the following contents of the ${mediaType} based on the given prompt.

${currentContent}`;
};

export const titlePrompt = `Generate a very short chat title (2-5 words max) based on the user's message.
Rules:
- Maximum 30 characters
- No quotes, colons, hashtags, or markdown
- Just the topic/intent, not a full sentence
- If the message is a greeting like "hi" or "hello", respond with just "New conversation"
- Be concise: "Weather in NYC" not "User asking about the weather in New York City"`;

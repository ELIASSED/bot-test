import {
  convertToModelMessages,
  streamText,
  generateText,
  stepCountIs,
  smoothStream,
} from "ai";
import { getLanguageModel } from "./providers";
import { systemPrompt, RequestHints } from "./prompts";
import { isProductionEnvironment } from "../constants";
import { ChatMessage } from "../types";

// Tools
import { getWeather } from "./tools/get-weather";
// Note: Document tools are highly tied to the artifacts UI, 
// so we might need to be careful with them for WhatsApp.
import { createDocument } from "./tools/create-document";
import { updateDocument } from "./tools/update-document";
import { requestSuggestions } from "./tools/request-suggestions";
import { getLocalRecommendations } from "./tools/get-local-recommendations";
import { bookRestaurant } from "./tools/book-restaurant";
import { getDirections } from "./tools/get-directions";
import { getPublicTransport } from "./tools/get-public-transport";

interface GenerateAIResponseOptions {
  messages: ChatMessage[];
  selectedChatModel?: string;
  requestHints: RequestHints;
  session?: any; // To support tool permissions/auth
  isWhatsApp?: boolean; // Use WhatsApp-specific prompt and settings
  personaId?: string; // Persona ID for personalized responses
  guestInfo?: any; // Medialog guest information
}

export async function generateAIStream({
  messages,
  selectedChatModel = "mistral-large-latest",
  requestHints,
  session,
  guestInfo,
}: GenerateAIResponseOptions) {
  const model = getLanguageModel(selectedChatModel) as any;

  return streamText({
    model,
    system: systemPrompt({ selectedChatModel, requestHints, guestInfo }),
    messages: await convertToModelMessages(messages),
    experimental_maxSteps: 5,
    experimental_transform: smoothStream({ chunking: "word" }),
    tools: {
      getWeather,
      getLocalRecommendations,
      bookRestaurant,
      getDirections,
      getPublicTransport,
    },
    experimental_telemetry: {
      isEnabled: isProductionEnvironment,
      functionId: "stream-text",
    },
  } as any);
}

/**
 * Generates a non-streaming response for WhatsApp or other async interfaces.
 */
export async function generateAIText({
  messages,
  selectedChatModel = "mistral-large-latest",
  requestHints,
  isWhatsApp = false,
  personaId = "jean-pierre",
  guestInfo,
}: GenerateAIResponseOptions) {
  const model = getLanguageModel(selectedChatModel) as any;

  const convertedMessages = await convertToModelMessages(messages);

  const result = await generateText({
    model,
    system: systemPrompt({ selectedChatModel, requestHints, isWhatsApp, personaId, guestInfo }),
    messages: convertedMessages,
    maxSteps: isWhatsApp ? 25 : 10, // More steps for WhatsApp to ensure tool results are processed and text is generated
    onStepFinish: (step: any) => {
      console.log(`--- STEP FINISHED (WhatsApp: ${isWhatsApp}) ---`);
      console.log(`Step Keys: ${Object.keys(step).join(', ')}`);
      console.log(`Step Type: ${step.stepType || step.type}`);
      console.log(`Text: "${step.text || ""}"`);
      console.log(`Tool Calls: ${step.toolCalls?.length || 0}`);
      if (step.toolResults && step.toolResults.length > 0) {
        console.log(`Tool Results: ${step.toolResults.length}`);
        // Log tool result summaries for debugging
        step.toolResults.forEach((tr: any, idx: number) => {
          try {
            const resultStr = JSON.stringify(tr.result || tr);
            const truncated = resultStr.length > 100 ? resultStr.substring(0, 100) + "..." : resultStr;
            console.log(`  Tool Result ${idx + 1}: ${truncated}`);
          } catch (e) {
            console.log(`  Tool Result ${idx + 1}: [Error serializing result]`);
          }
        });
      }
      if (isWhatsApp && step.stepType === "tool-call" && !step.text) {
        console.log("⚠️ Tool called but no text yet - expecting follow-up step");
      }
    },
    tools: {
      getWeather,
      getLocalRecommendations,
      bookRestaurant,
      getDirections,
      getPublicTransport,
    },
    experimental_telemetry: {
      isEnabled: isProductionEnvironment,
      functionId: "generate-text",
    },
  } as any);

  // Enhanced logging for WhatsApp mode
  if (isWhatsApp) {
    console.log(`\n📱 WhatsApp AI Response Summary:`);
    console.log(`  Final Text: "${result.text || "(empty)"}"`);
    console.log(`  Finish Reason:`, result.finishReason);
    console.log(`  Total Steps: ${result.steps.length}`);
    if (!result.text || !result.text.trim()) {
      console.error("❌ WARNING: Empty response generated for WhatsApp!");
      console.log(`  Steps breakdown:`, result.steps.map((s: any) => ({
        type: s.stepType,
        hasText: !!s.text,
        toolCalls: s.toolCalls?.length || 0,
      })));
    }
  }

  return result;
}

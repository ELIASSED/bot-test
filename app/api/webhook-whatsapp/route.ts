import { NextResponse } from "next/server";
import { generateAIText } from "@/lib/ai/service";
import { 
  getMessagesByChatId 
} from "@/lib/db/queries";
import { sendWhatsAppMessage, markWhatsAppMessageAsRead, sendWhatsAppInteractiveMessage } from "@/lib/whatsapp";
// Note: TypeScript may show error for @/lib/whatsapp but the file exists
import { 
  detectFrench, 
  cleanMarkdownForWhatsApp,
  getAcknowledgmentMessage,
  detectUserIntent,
  getContextualErrorFallback,
  sendChunkedMessage
} from "@/lib/whatsapp/utils";
import { getOrCreateWhatsAppUser, getOrCreateWhatsAppChat } from "@/lib/whatsapp/session";
import { saveUserMessage, saveAssistantMessage } from "@/lib/whatsapp/messages";
import { convertDBMessagesToChatMessages } from "@/lib/db/converters";
import { verifyWebhook } from "@/lib/whatsapp/webhook-verification";
import { determineRouting, type QCMIntent } from "@/lib/whatsapp/intent-detector";
import { getInitialFlowResponse, executeFlowNode, flows, type FlowResponse } from "@/lib/whatsapp/qcm-flow";
import { loadFlowState, saveFlowState, clearFlowState, type FlowState } from "@/lib/whatsapp/flow-state";
import { ChatMessage } from "@/lib/types";
import { hotelConfig } from "@/lib/config/hotel.config";

/**
 * Helper function to send flow response (handles buttons and chunking).
 * Uses unified chunking logic from utils.
 */
async function sendFlowResponse(
  from: string,
  response: FlowResponse
): Promise<void> {
  if (response.buttons && response.buttons.length > 0) {
    // Send interactive message with buttons
    await sendWhatsAppInteractiveMessage(from, response.text, response.buttons);
  } else {
    // Send simple text message with unified chunking (200ms delay)
    await sendChunkedMessage(
      (text) => sendWhatsAppMessage(from, text),
      response.text,
      200,
      200
    );
  }
}

/**
 * Handle Meta Webhook Verification (GET)
 */
export async function GET(request: Request) {
  return verifyWebhook(request);
}

/**
 * Handle Incoming Messages (POST)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json() as unknown;

    // Validate basic structure
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request format" }, { status: 400 });
    }

    // Type guard for webhook structure
    const webhookBody = body as {
      object?: string;
      entry?: Array<{
        changes?: Array<{
          value?: {
            messages?: Array<{
              type?: string;
              from?: string;
              id?: string;
              text?: { body?: string };
            }>;
          };
        }>;
      }>;
    };

    // Check if it's a WhatsApp message event
    if (webhookBody.object === "whatsapp_business_account" && webhookBody.entry) {
      for (const entry of webhookBody.entry) {
        if (!entry.changes) continue;
        for (const change of entry.changes) {
          if (change.value?.messages) {
            for (const message of change.value.messages) {
              if (message.type === "text" && message.from && message.id && message.text?.body) {
                const from = message.from;
                const messageText = message.text.body;
                const messageId = message.id;

                // Basic input validation
                if (from.length > 20 || messageText.length > 4096 || messageId.length > 100) {
                  console.warn("Invalid message data received, skipping");
                  continue;
                }

                await processWhatsAppMessage(from, messageText, messageId);
              }
            }
          }
        }
      }
      return NextResponse.json({ status: "success" });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error) {
    console.error("WhatsApp Webhook Error:", error);
    // Don't expose internal error details to client
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function processWhatsAppMessage(from: string, text: string, whatsappMessageId: string) {
  // 0. Mark message as read (blue tick)
  await markWhatsAppMessageAsRead(whatsappMessageId);

  // 1. Get or create user and chat session
  const userId = await getOrCreateWhatsAppUser(from);
  const { chatId, isNewChat } = await getOrCreateWhatsAppChat(userId);

  // 2.5. Check if this is the first message in the chat (welcome message)
  const existingMessages = await getMessagesByChatId({ id: chatId });
  const isFirstMessage = existingMessages.length === 0;

  // 3. If this is the first message, send welcome message with interactive buttons
  if (isFirstMessage) {
    try {
      // Detect language from user message
      const isFrench = detectFrench(text);
      
      const welcomeText = isFrench
        ? `Bonjour ! Bienvenue à l'${hotelConfig.name}. Je suis votre concierge numérique. Comment puis-je vous aider aujourd'hui ?`
        : `Hello! Welcome to ${hotelConfig.name}. I'm your digital concierge. How can I help you today?`;
      
      const welcomeButtons = isFrench
        ? [
            "Questions hôtel",
            "Restaurants",
            "Recommandations"
          ]
        : [
            "Hotel info",
            "Restaurants",
            "Recommendations"
          ];

      await sendWhatsAppInteractiveMessage(from, welcomeText, welcomeButtons);
      
      // Save welcome message to DB
      await saveAssistantMessage(chatId, welcomeText);
      
      console.log(`✅ Welcome message sent to ${from}`);
    } catch (error) {
      console.error(`❌ Failed to send welcome message to ${from}:`, error);
      // Continue with normal flow even if welcome message fails
    }
  }

  // 4. Save user message to DB
  await saveUserMessage(chatId, text);

  // 4.5. Determine routing: QCM or AI
  const routing = determineRouting(text);
  console.log(`[Routing] Language: ${routing.language}, UseQCM: ${routing.useQCM}, Intent: ${routing.intent}`);
  
  // Only load flow state if we might need it (QCM routing or language is FR/EN)
  let currentFlowState: FlowState | null = null;
  if (routing.useQCM || routing.language !== 'other') {
    currentFlowState = await loadFlowState(chatId);
  }
  
  // If we have an active flow state, try to continue it
  if (currentFlowState && routing.language !== 'other') {
    const flowResponse = executeFlowNode(currentFlowState.flowId, currentFlowState, text);
    
    if (flowResponse && flowResponse.text) {
      // Flow handled the response - use helper functions
      await sendFlowResponse(from, flowResponse);
      await saveAssistantMessage(chatId, flowResponse.text);
      
      // Update flow state
      if (flowResponse.isComplete) {
        await clearFlowState(chatId);
        console.log(`✅ QCM flow completed (${currentFlowState.flowId})`);
      } else if (flowResponse.nextNodeId) {
        currentFlowState.currentNodeId = flowResponse.nextNodeId;
        await saveFlowState(chatId, currentFlowState);
        console.log(`✅ QCM flow continued to node: ${flowResponse.nextNodeId}`);
      }
      
      return; // Exit early, flow handled the response
    } else {
      // Flow returned null, should use AI - clear flow state
      console.log(`[QCM] Flow returned null, switching to AI`);
      await clearFlowState(chatId);
      currentFlowState = null;
    }
  }
  
  // If routing says use QCM and no active flow, start a new flow
  if (routing.useQCM && routing.intent && routing.language !== 'other' && !currentFlowState) {
    const initialResponse = getInitialFlowResponse(routing.intent, routing.language);
    
    if (initialResponse && initialResponse.text) {
      // Start new flow - use helper functions
      await sendFlowResponse(from, initialResponse);
      await saveAssistantMessage(chatId, initialResponse.text);
      
      // Save flow state if not complete
      if (!initialResponse.isComplete) {
        const newFlowState: FlowState = {
          flowId: routing.intent,
          currentNodeId: initialResponse.nextNodeId || 'menu',
          data: {},
          language: routing.language as 'french' | 'english',
          startedAt: Date.now(),
        };
        await saveFlowState(chatId, newFlowState);
      }
      
      console.log(`✅ QCM flow started (${routing.intent})`);
      return; // Exit early, flow started
    }
  }
  
  // If language is not FR/EN, or routing says use AI, continue with AI flow
  // 4.6. Send immediate acknowledgment message (skip for first message to avoid duplicate with welcome)
  if (!isFirstMessage && !routing.useQCM) {
    try {
      const isFrench = detectFrench(text);
      const acknowledgment = getAcknowledgmentMessage(isFrench);
      await sendWhatsAppMessage(from, acknowledgment);
    } catch (error) {
      // Don't fail the whole flow if acknowledgment fails
      console.warn(`Failed to send acknowledgment to ${from}:`, error);
    }
  }

  // 5. Get context (last 10 messages) - limit to prevent context bloat
  const previousMessages = await getMessagesByChatId({ id: chatId });
  // Convert to ChatMessage type and filter out invalid assistant messages
  // Limit to last 20 messages max to prevent context bloat and maintain performance
  const limitedMessages = previousMessages.slice(-20);
  const allContextMessages = convertDBMessagesToChatMessages(limitedMessages);
  const context: ChatMessage[] = allContextMessages.filter(m => {
    if (m.role === "assistant") {
      const hasText = m.parts.some((p) => p.type === "text" && (p as { text?: string }).text?.trim());
      const hasTools = m.parts.some((p) => typeof p.type === "string" && p.type.startsWith("tool-"));
      return hasText || hasTools;
    }
    return true;
  });


  // 7. Generate AI response with WhatsApp mode enabled
  let aiResponse: string | undefined;
  let resultDetails: any = null;
  
  try {
    const result = await generateAIText({
      messages: context,
      requestHints: {
        latitude: undefined,
        longitude: undefined,
        city: "Paris",
        country: "France",
      },
      isWhatsApp: true, // Enable WhatsApp-specific prompt and settings
    });
    
    // Log detailed structure of steps and toolResults for debugging
    if (result.steps && result.steps.length > 0) {
      const lastStep = result.steps[result.steps.length - 1] as any;
      console.log(`[WhatsApp Response] Last step structure:`, {
        stepType: lastStep?.stepType,
        hasText: !!lastStep?.text,
        toolCalls: lastStep?.toolCalls?.length || 0,
        toolResults: lastStep?.toolResults?.length || 0,
        toolResultsStructure: lastStep?.toolResults?.map((tr: any) => ({
          toolName: tr?.toolName || (tr as any)?.toolCall?.toolName,
          hasResult: !!tr?.result,
          hasOutput: !!tr?.output,
          resultType: tr?.result ? (Array.isArray(tr.result) ? 'array' : typeof tr.result) : 'none',
          keys: tr ? Object.keys(tr).join(', ') : 'none',
        })) || [],
      });
    }
    
    resultDetails = {
      hasText: !!result.text,
      textLength: result.text?.length || 0,
      finishReason: result.finishReason,
      stepsCount: result.steps?.length || 0,
      lastStepType: (result.steps?.[result.steps.length - 1] as any)?.stepType,
      lastStepHasText: !!(result.steps?.[result.steps.length - 1] as any)?.text,
      toolCallsCount: result.steps?.filter((s: any) => s.toolCalls?.length > 0).length || 0,
    };
    
    aiResponse = result.text;
    
    console.log(`[WhatsApp Response] Generated - hasText: ${!!aiResponse}, finishReason: ${result.finishReason}, steps: ${result.steps?.length || 0}`);
    
    // Si le texte est vide mais qu'il y a eu des appels d'outils, on peut extraire du texte des étapes
    if (!aiResponse && result.steps && result.steps.length > 0) {
      // Chercher du texte dans les dernières étapes
      for (let i = result.steps.length - 1; i >= 0; i--) {
        const step = result.steps[i] as any;
        if (step?.text && typeof step.text === 'string' && step.text.trim()) {
          aiResponse = step.text.trim();
          if (aiResponse) {
            console.log(`[WhatsApp Response] Found text in step ${i}: "${aiResponse.substring(0, 100)}"`);
          }
          break;
        }
      }
      
      // Si toujours pas de texte mais qu'il y a des résultats d'outils, forcer le modèle à générer une réponse
      if (!aiResponse && result.steps && result.steps.length > 0) {
        // Collecter tous les résultats d'outils
        const allToolResults: Array<{ toolName: string; result: any }> = [];
        for (let i = result.steps.length - 1; i >= 0; i--) {
          const step = result.steps[i] as any;
          const toolResults = step?.toolResults || [];
          for (const toolResult of toolResults) {
            const actualResult = toolResult?.result || toolResult?.output || toolResult;
            const toolName = toolResult?.toolName || (toolResult as any)?.toolCall?.toolName;
            if (toolName && actualResult) {
              allToolResults.push({ toolName, result: actualResult });
            }
          }
        }
        
        // Si on a des résultats d'outils mais pas de texte, forcer une nouvelle génération
        if (allToolResults.length > 0) {
          console.log(`[WhatsApp Response] Found ${allToolResults.length} tool results but no text - forcing text generation`);
          
          try {
            // Créer un message système qui force la génération de texte à partir des résultats
            const toolResultsContext = allToolResults.map(tr => {
              if (tr.toolName === 'getLocalRecommendations' && Array.isArray(tr.result)) {
                return `Tool ${tr.toolName} returned ${tr.result.length} recommendations: ${tr.result.map((r: any) => r.name).filter(Boolean).join(', ')}`;
              } else if (tr.toolName === 'getWeather' && tr.result) {
                const w = tr.result as any;
                return `Tool ${tr.toolName} returned: temperature ${w.temperature}${w.unit || '°C'}, condition: ${w.condition}`;
              }
              return `Tool ${tr.toolName} returned results`;
            }).join('\n');
            
            // Demander au modèle de générer une réponse à partir des résultats
            const { generateUUID } = await import("@/lib/utils");
            const followUpMessage: ChatMessage = {
              id: generateUUID(),
              role: "user",
              parts: [{ 
                type: "text", 
                text: `The previous tools returned the following results. Please provide a natural, conversational response in the same language as my original question ("${text}"). Summarize the tool results in friendly, plain text paragraphs (NO markdown, NO emojis):\n\n${toolResultsContext}` 
              }],
              metadata: {
                createdAt: new Date().toISOString(),
              },
            };
            
            const followUpResult = await generateAIText({
              messages: [...context, followUpMessage],
              selectedChatModel: "mistral-large-latest",
              requestHints: {
                latitude: undefined,
                longitude: undefined,
                city: "Paris",
                country: "France",
              },
              isWhatsApp: true,
            });
            
            if (followUpResult?.text?.trim()) {
              aiResponse = followUpResult.text.trim();
              console.log(`[WhatsApp Response] Generated follow-up response from tool results: "${aiResponse.substring(0, 100)}"`);
            }
          } catch (followUpError) {
            console.error("[WhatsApp Response] Error generating follow-up response:", followUpError);
          }
        }
      }
    }
    
    // Si finishReason est 'tool-calls' mais qu'on a du texte, on l'utilise quand même
    if (result.finishReason === 'tool-calls' && !aiResponse) {
      console.warn("[WhatsApp Response] Finished with tool-calls but no text - generated fallback from tool results");
    }
    
  } catch (error) {
    console.error("[WhatsApp Response] Error generating AI response:", error);
    const errorObj = error instanceof Error ? {
      message: error.message,
      stack: error.stack?.substring(0, 500),
      name: error.name,
    } : { message: String(error) };
    console.error("[WhatsApp Response] Error details:", errorObj);
    aiResponse = undefined;
  }

  // 8. Handle response - use context-aware fallback if empty
  if (!aiResponse || !aiResponse.trim()) {
    console.error("[WhatsApp Response] Empty response detected despite all attempts!");
    console.error("[WhatsApp Response] Result details:", JSON.stringify(resultDetails, null, 2));
    
    // Context-aware fallback with actionable options
    const isFrench = detectFrench(text);
    const intent = detectUserIntent(text);
    const fallback = getContextualErrorFallback(intent, isFrench);
    
    // Send interactive message with fallback and buttons
    try {
      await sendWhatsAppInteractiveMessage(from, fallback.text, fallback.buttons);
      console.warn("[WhatsApp Response] Sent contextual fallback message with buttons");
      // Don't continue to normal message flow for fallbacks
      return;
    } catch (error) {
      console.error("[WhatsApp Response] Failed to send fallback interactive message:", error);
      // Fall back to simple text message
      aiResponse = fallback.text;
    }
  }

  // 8.5. Clean markdown and emojis from response (post-processing safety net)
  // CRITICAL: This cleanup MUST be applied to ALL responses, no exceptions
  if (aiResponse && typeof aiResponse === 'string') {
    aiResponse = cleanMarkdownForWhatsApp(aiResponse);
    console.log("Cleaned response (removed markdown/emojis):", aiResponse.substring(0, 100) + "...");
  }

  // 9. Save AI message to DB
  await saveAssistantMessage(chatId, aiResponse);

  // 10. Chunk and send message(s) via WhatsApp
  try {
    // Use unified chunking logic (200ms delay between chunks)
    await sendChunkedMessage(
      (text) => sendWhatsAppMessage(from, text),
      aiResponse,
      200,
      200
    );
    
    const chunks = aiResponse.length > 200 ? Math.ceil(aiResponse.length / 200) : 1;
    console.log(`✅ WhatsApp message sent successfully to ${from} (${chunks} chunk${chunks > 1 ? 's' : ''})`);
  } catch (error) {
    console.error(`❌ Failed to send WhatsApp message to ${from}:`, error);
    // Message is saved in DB even if sending fails, so user can see it in web interface
  }
}

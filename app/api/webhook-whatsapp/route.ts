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
import { identifyGuest } from "@/lib/medialog";
import { bookRestaurant } from "@/lib/ai/tools/book-restaurant";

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
      4000,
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
              let from = message.from;
              let messageText = "";
              let messageId = message.id;

              if (message.type === "text" && message.text?.body) {
                messageText = message.text.body;
              } else if (message.type === "interactive") {
                const interactive = (message as any).interactive;
                if (interactive?.type === "button_reply" && interactive.button_reply?.title) {
                  messageText = interactive.button_reply.title;
                } else if (interactive?.type === "list_reply" && interactive.list_reply?.title) {
                  messageText = interactive.list_reply.title;
                }
              }

              if (from && messageId && messageText) {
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

  // 1.5. Try to identify guest via Medialog
  let guestInfo = null;
  try {
    guestInfo = await identifyGuest(from);
    if (guestInfo) {
      console.log(`[Medialog] Guest identified: ${guestInfo.firstName} ${guestInfo.lastName}`);
    }
  } catch (error) {
    console.error(`[Medialog] Error identifying guest for ${from}:`, error);
  }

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
      // Check if this is a booking request
      if (flowResponse.bookingRequest) {
        try {
          // Call bookRestaurant tool - access execute function from the tool
          const bookingResult = await (bookRestaurant as any).execute(flowResponse.bookingRequest);
          
          // Format the response based on booking result
          let bookingMessage = '';
          if (bookingResult.error) {
            bookingMessage = currentFlowState.language === 'french'
              ? `Désolé, ${bookingResult.error}`
              : `Sorry, ${bookingResult.error}`;
          } else if (bookingResult.bookingLink) {
            bookingMessage = currentFlowState.language === 'french'
              ? `Voici le lien de réservation pour ${bookingResult.restaurant.name}: ${bookingResult.bookingLink}\n\n${bookingResult.restaurant.address}${bookingResult.restaurant.phone ? `\nTéléphone: ${bookingResult.restaurant.phone}` : ''}`
              : `Here is the booking link for ${bookingResult.restaurant.name}: ${bookingResult.bookingLink}\n\n${bookingResult.restaurant.address}${bookingResult.restaurant.phone ? `\nPhone: ${bookingResult.restaurant.phone}` : ''}`;
          } else if (bookingResult.restaurant) {
            bookingMessage = currentFlowState.language === 'french'
              ? `${bookingResult.message || "Ce restaurant n'a pas de réservation en ligne. Veuillez les contacter directement."}\n\n${bookingResult.restaurant.address}${bookingResult.restaurant.phone ? `\nTéléphone: ${bookingResult.restaurant.phone}` : ''}`
              : `${bookingResult.message || "This restaurant doesn't have online booking. Please contact them directly."}\n\n${bookingResult.restaurant.address}${bookingResult.restaurant.phone ? `\nPhone: ${bookingResult.restaurant.phone}` : ''}`;
          }
          
          // Send booking response
            await sendChunkedMessage(
              (text) => sendWhatsAppMessage(from, text),
              bookingMessage,
              4000,
              200
            );
          await saveAssistantMessage(chatId, bookingMessage);
          
          // Clear flow state after booking
          await clearFlowState(chatId);
          console.log(`✅ Restaurant booking completed for ${flowResponse.bookingRequest.restaurantName}`);
          return;
        } catch (error) {
          console.error('Error booking restaurant:', error);
          // Fall through to send the flow response text
        }
      }
      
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
  // 4.6. Acknowledgment message disabled - users don't want "Looking into that..." messages
  // Removed acknowledgment to provide faster, direct responses

  // 5. Get context (last 10 messages) - limit to prevent context bloat
  const previousMessages = await getMessagesByChatId({ id: chatId });
  // Convert to ChatMessage type and filter out invalid assistant messages
  // Limit to last 20 messages max to prevent context bloat and maintain performance
  const limitedMessages = previousMessages.slice(-20);
  const allContextMessages = convertDBMessagesToChatMessages(limitedMessages);
  let context: ChatMessage[] = allContextMessages.filter(m => {
    if (m.role === "assistant") {
      const hasText = m.parts.some((p) => p.type === "text" && (p as { text?: string }).text?.trim());
      const hasTools = m.parts.some((p) => typeof p.type === "string" && p.type.startsWith("tool-"));
      return hasText || hasTools;
    }
    return true;
  });
  
  // If the last user message is just "Autre" or "Other", replace it with a more explicit message
  // This prevents AI from hallucinating responses based on previous context
  if (context.length > 0) {
    const lastMessage = context[context.length - 1];
    if (lastMessage.role === "user") {
      const lastText = lastMessage.parts.find(p => p.type === "text") as { text?: string } | undefined;
      if (lastText?.text && (lastText.text.toLowerCase().trim() === 'autre' || lastText.text.toLowerCase().trim() === 'other')) {
        const isFrench = routing.language === 'french';
        lastText.text = isFrench ? "J'ai une autre question" : "I have another question";
        console.log(`[QCM] Replaced "Autre"/"Other" with explicit question in context`);
      }
    }
  }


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
      guestInfo, // Inject identified guest information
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
      console.log(`[WhatsApp Response] Initial text empty. Total steps: ${result.steps.length}`);
      
      // Chercher du texte dans toutes les étapes (pas seulement la dernière)
      for (const step of result.steps) {
        const anyStep = step as any;
        if (anyStep?.text && typeof anyStep.text === 'string' && anyStep.text.trim()) {
          const foundText = anyStep.text.trim();
          aiResponse = foundText;
          console.log(`[WhatsApp Response] Found text in step: "${foundText.substring(0, 50)}..."`);
          break;
        }
      }
      
      // Si toujours pas de texte mais qu'il y a des résultats d'outils, forcer le modèle à générer une réponse
      if (!aiResponse && result.steps && result.steps.length > 0) {
        // Collecter tous les résultats d'outils
        const allToolResults: Array<{ toolName: string; result: any }> = [];
        for (const step of result.steps) {
          const anyStep = step as any;
          const toolResults = anyStep?.toolResults || [];
          for (const toolResult of toolResults) {
            // New structure: toolResult.result or toolResult.output
            const actualResult = toolResult?.result || toolResult?.output || toolResult;
            const toolName = toolResult?.toolName || (toolResult as any)?.toolCall?.toolName;
            if (toolName && actualResult) {
              allToolResults.push({ toolName, result: actualResult });
            }
          }
        }
        
        // Si on a des résultats d'outils mais pas de texte, forcer une nouvelle génération
        if (allToolResults.length > 0) {
          console.log(`[WhatsApp Response] Found ${allToolResults.length} tool results but no text - forcing text generation from results`);
          
          try {
            // Créer un contexte textuel détaillé à partir des résultats d'outils
            const toolResultsContext = allToolResults.map(tr => {
              const res = tr.result;
              if (tr.toolName === 'getLocalRecommendations' && Array.isArray(res)) {
                return `Tool ${tr.toolName} returned ${res.length} recommendations: ${res.map((r: any) => `${r.name} (${r.address})`).join(', ')}`;
              } else if (tr.toolName === 'getWeather' && res) {
                return `Tool ${tr.toolName} returned: ${res.temperature}°C, ${res.condition}`;
              } else if (tr.toolName === 'bookRestaurant' && res) {
                if (res.error) return `Tool ${tr.toolName} failed: ${res.error}`;
                return `Tool ${tr.toolName} generated link for ${res.restaurant?.name || 'restaurant'}: ${res.bookingLink || 'no link available'}. Message: ${res.message || ''}`;
              }
              return `Tool ${tr.toolName} returned: ${JSON.stringify(res).substring(0, 200)}`;
            }).join('\n\n');
            
            console.log(`[WhatsApp Response] Forced context: ${toolResultsContext.substring(0, 100)}...`);
            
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
              guestInfo,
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
    const actualFinishReason = typeof result.finishReason === 'string' 
      ? result.finishReason 
      : (result.finishReason as any)?.unified || (result.finishReason as any)?.raw;
      
    if (actualFinishReason === 'tool-calls' && !aiResponse) {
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
    if (aiResponse) {
      console.log("Cleaned response (removed markdown/emojis):", aiResponse.substring(0, 100) + "...");
    }
  }

  // 9. Save AI message to DB
  await saveAssistantMessage(chatId, aiResponse);

  // 10. Chunk and send message(s) via WhatsApp
  try {
    // Use unified chunking logic (200ms delay between chunks)
    await sendChunkedMessage(
      (text) => sendWhatsAppMessage(from, text),
      aiResponse,
      4000,
      200
    );
    
    const chunks = aiResponse.length > 200 ? Math.ceil(aiResponse.length / 200) : 1;
    console.log(`✅ WhatsApp message sent successfully to ${from} (${chunks} chunk${chunks > 1 ? 's' : ''})`);
  } catch (error) {
    console.error(`❌ Failed to send WhatsApp message to ${from}:`, error);
    // Message is saved in DB even if sending fails, so user can see it in web interface
  }
}

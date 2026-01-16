import { NextResponse } from "next/server";
import { generateAIText } from "@/lib/ai/service";
import { 
  getMessagesByChatId 
} from "@/lib/db/queries";
import { sendWhatsAppMessage, markWhatsAppMessageAsRead } from "@/lib/whatsapp";
import { sendChunkedMessage } from "@/lib/whatsapp/utils";
import { getOrCreateWhatsAppUser, getOrCreateWhatsAppChat } from "@/lib/whatsapp/session";
import { saveUserMessage, saveAssistantMessage } from "@/lib/whatsapp/messages";
import { convertDBMessagesToChatMessages } from "@/lib/db/converters";
import { verifyWebhook } from "@/lib/whatsapp/webhook-verification";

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
    const body = await request.json();

    // Check if it's a WhatsApp message event
    if (body.object === "whatsapp_business_account") {
      for (const entry of body.entry) {
        for (const change of entry.changes) {
          if (change.value.messages) {
            for (const message of change.value.messages) {
              if (message.type === "text") {
                const from = message.from; // sender phone number
                const messageText = message.text.body;
                const messageId = message.id;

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
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function processWhatsAppMessage(from: string, text: string, whatsappMessageId: string) {
  // 0. Mark message as read (blue tick)
  await markWhatsAppMessageAsRead(whatsappMessageId);

  // 1. Get or create user and chat session
  const userId = await getOrCreateWhatsAppUser(from);
  const { chatId } = await getOrCreateWhatsAppChat(userId);

  // 2. Save user message to DB
  await saveUserMessage(chatId, text);

  // 3. Get context (last 10 messages)
  const previousMessages = await getMessagesByChatId({ id: chatId });
  // Convert to ChatMessage type for the AI SDK
  const context = convertDBMessagesToChatMessages(previousMessages);

  // 4. Generate AI response
  const { text: aiResponse } = await generateAIText({
    messages: context,
    requestHints: {
      latitude: undefined,
      longitude: undefined,
      city: "Paris",
      country: "France",
    },
    isWhatsApp: true, // CRITICAL: Enable WhatsApp-specific prompt
  });

  // 5. Save AI message to DB
  await saveAssistantMessage(chatId, aiResponse || "");

  // 6. Send message back via WhatsApp (with chunking if needed)
  if (aiResponse) {
    await sendChunkedMessage(
      (text) => sendWhatsAppMessage(from, text),
      aiResponse,
      200,
      200
    );
  }
}

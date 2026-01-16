import { ChatSDKError } from "./errors";

export async function sendWhatsAppMessage(to: string, text: string) {
  const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_TOKEN;
  const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_ID;

  if (!WHATSAPP_ACCESS_TOKEN || !PHONE_NUMBER_ID) {
    throw new ChatSDKError(
      "bad_request:api",
      "WhatsApp configuration missing (WHATSAPP_TOKEN or WHATSAPP_PHONE_ID)"
    );
  }

  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { body: text },
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    // Log full error details server-side only
    console.error("WhatsApp API Error:", data);
    // Don't expose internal API error details to clients
    const errorMessage = (data as { error?: { message?: string } })?.error?.message;
    throw new ChatSDKError("bad_request:api", errorMessage ? `WhatsApp API Error: ${errorMessage}` : "Failed to send WhatsApp message");
  }

  return data;
}

export async function markWhatsAppMessageAsRead(messageId: string) {
  const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_TOKEN;
  const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_ID;

  if (!WHATSAPP_ACCESS_TOKEN || !PHONE_NUMBER_ID) {
    throw new ChatSDKError(
      "bad_request:api",
      "WhatsApp configuration missing (WHATSAPP_TOKEN or WHATSAPP_PHONE_ID)"
    );
  }

  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("WhatsApp Mark as Read Error:", data);
  }

  return data;
}

/**
 * Send an interactive message with reply buttons (up to 3 buttons)
 * @param to - Recipient phone number
 * @param text - Main message text
 * @param buttons - Array of button labels (max 3 buttons, each label max 20 characters)
 */
export async function sendWhatsAppInteractiveMessage(
  to: string,
  text: string,
  buttons: string[]
) {
  const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_TOKEN;
  const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_ID;

  if (!WHATSAPP_ACCESS_TOKEN || !PHONE_NUMBER_ID) {
    throw new ChatSDKError(
      "bad_request:api",
      "WhatsApp configuration missing (WHATSAPP_TOKEN or WHATSAPP_PHONE_ID)"
    );
  }

  if (buttons.length === 0) {
    throw new ChatSDKError(
      "bad_request:api",
      "WhatsApp interactive messages require at least 1 button"
    );
  }

  // Slice buttons to max 3 (WhatsApp limit)
  const finalButtons = buttons.slice(0, 3);

  // Truncate button labels to 20 characters (WhatsApp limit)
  const normalizedButtons = finalButtons.map(btn => ({
    type: "reply",
    reply: {
      id: btn.toLowerCase().replace(/\s+/g, "_").substring(0, 20),
      title: btn.substring(0, 20),
    },
  }));

  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: {
          text: text.substring(0, 1024), // WhatsApp limit
        },
        action: {
          buttons: normalizedButtons,
        },
      },
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    // Log full error details server-side only
    console.error("WhatsApp Interactive Message Error:", data);
    // Don't expose internal API error details to clients
    const errorMessage = (data as { error?: { message?: string } })?.error?.message;
    throw new ChatSDKError(
      "bad_request:api",
      errorMessage ? `WhatsApp API Error: ${errorMessage}` : "Failed to send WhatsApp interactive message"
    );
  }

  return data;
}
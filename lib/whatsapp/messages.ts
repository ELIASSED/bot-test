/**
 * Message saving helpers for WhatsApp.
 * Consolidates the pattern of saving messages to the database.
 */

import { saveMessages } from "@/lib/db/queries";
import { generateUUID } from "@/lib/utils";

/**
 * Saves a user message to the database.
 * @param chatId - The chat ID
 * @param text - The message text
 */
export async function saveUserMessage(chatId: string, text: string): Promise<void> {
  const messageId = generateUUID();
  await saveMessages({
    messages: [{
      id: messageId,
      chatId,
      role: "user",
      parts: [{ type: "text", text }],
      attachments: [],
      createdAt: new Date(),
    }]
  });
}

/**
 * Saves an assistant message to the database.
 * @param chatId - The chat ID
 * @param text - The message text
 */
export async function saveAssistantMessage(chatId: string, text: string): Promise<void> {
  const messageId = generateUUID();
  await saveMessages({
    messages: [{
      id: messageId,
      chatId,
      role: "assistant",
      parts: [{ type: "text", text }],
      attachments: [],
      createdAt: new Date(),
    }]
  });
}

/**
 * Generic function to save a message (user or assistant).
 * @param chatId - The chat ID
 * @param role - The message role
 * @param text - The message text
 */
export async function saveMessage(
  chatId: string, 
  role: "user" | "assistant", 
  text: string
): Promise<void> {
  const messageId = generateUUID();
  await saveMessages({
    messages: [{
      id: messageId,
      chatId,
      role,
      parts: [{ type: "text", text }],
      attachments: [],
      createdAt: new Date(),
    }]
  });
}

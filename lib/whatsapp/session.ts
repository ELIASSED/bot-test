/**
 * Session management helpers for WhatsApp users and chats.
 * Consolidates the logic for getting or creating users and chat sessions.
 */

import { 
  getUserByWhatsAppNumber, 
  createWhatsAppUser, 
  getChatsByUserId, 
  saveChat 
} from "@/lib/db/queries";
import { generateUUID } from "@/lib/utils";

/**
 * Gets or creates a WhatsApp user by phone number.
 * @param phoneNumber - The WhatsApp phone number
 * @returns The user ID
 */
export async function getOrCreateWhatsAppUser(phoneNumber: string): Promise<string> {
  const users = await getUserByWhatsAppNumber(phoneNumber);
  
  if (users.length === 0) {
    const newUser = await createWhatsAppUser(phoneNumber);
    return newUser[0].id;
  }
  
  return users[0].id;
}

/**
 * Gets or creates a WhatsApp chat session for a user.
 * @param userId - The user ID
 * @returns Object with chatId and isNewChat flag
 */
export async function getOrCreateWhatsAppChat(userId: string): Promise<{
  chatId: string;
  isNewChat: boolean;
}> {
  const { chats } = await getChatsByUserId({ 
    id: userId, 
    limit: 1, 
    startingAfter: null, 
    endingBefore: null 
  });
  
  const whatsappChat = chats.find(c => c.platform === "whatsapp");
  
  if (!whatsappChat) {
    const chatId = generateUUID();
    await saveChat({
      id: chatId,
      userId,
      title: "WhatsApp Chat",
      visibility: "private",
      platform: "whatsapp",
    });
    return { chatId, isNewChat: true };
  }
  
  return { chatId: whatsappChat.id, isNewChat: false };
}

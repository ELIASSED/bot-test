/**
 * Database to UI type converters.
 * Consolidates the conversion logic from DB types to UI types.
 */

import type { DBMessage } from "./schema";
import type { ChatMessage } from "../types";

/**
 * Converts database messages to ChatMessage format for the AI SDK.
 * @param messages - Array of database messages
 * @returns Array of ChatMessage objects
 */
export function convertDBMessagesToChatMessages(messages: DBMessage[]): ChatMessage[] {
  return messages.map(m => ({
    id: m.id,
    role: m.role as 'user' | 'assistant' | 'system',
    parts: m.parts as ChatMessage['parts'],
    metadata: {
      createdAt: m.createdAt.toISOString(),
    },
  }));
}

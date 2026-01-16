/**
 * Flow state management for QCM conversation flows.
 * Handles saving and loading conversation state from database.
 */

export interface FlowState {
  flowId: string; // 'hotel-info' | 'recommendations'
  currentNodeId: string;
  data: Record<string, any>; // Collected data during the flow
  language: 'french' | 'english';
  startedAt: number; // Timestamp
}

// Flow state expiration timeout: 30 minutes
const FLOW_STATE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Saves flow state to chat metadata.
 * @param chatId - The chat ID
 * @param state - The flow state to save
 */
export async function saveFlowState(chatId: string, state: FlowState | null): Promise<void> {
  const { updateChat } = await import("../db/queries");
  
  try {
    await updateChat({
      id: chatId,
      flowState: state ? JSON.stringify(state) : null,
    });
  } catch (error) {
    console.error("Failed to save flow state:", error);
    // Don't throw - flow can continue without state persistence
  }
}

/**
 * Validates that a flow state is still valid (not expired and flow exists).
 * @param state - The flow state to validate
 * @returns true if the state is valid, false otherwise
 */
function isValidFlowState(state: FlowState): boolean {
  // Check expiration (30 minutes timeout)
  const now = Date.now();
  const age = now - state.startedAt;
  if (age > FLOW_STATE_TIMEOUT_MS) {
    return false; // Expired
  }
  
  // Validate flow exists
  const { flows } = require("./qcm-flow");
  if (!flows[state.flowId]) {
    return false; // Flow doesn't exist
  }
  
  // Validate node exists in flow
  const flow = flows[state.flowId];
  if (!flow.nodes[state.currentNodeId]) {
    return false; // Node doesn't exist
  }
  
  return true;
}

/**
 * Loads flow state from chat metadata.
 * Automatically expires and cleans up old flow states (> 30 minutes).
 * @param chatId - The chat ID
 * @returns The flow state or null if none exists or expired
 */
export async function loadFlowState(chatId: string): Promise<FlowState | null> {
  const { getChatById } = await import("../db/queries");
  
  try {
    const chat = await getChatById({ id: chatId });
    if (!chat) {
      return null;
    }
    
    // @ts-ignore - flowState is added to schema but TypeScript doesn't know about it yet
    const flowStateJson = chat.flowState;
    if (!flowStateJson || typeof flowStateJson !== 'string') {
      return null;
    }
    
    const state = JSON.parse(flowStateJson) as FlowState;
    
    // Validate and auto-expire old flow states
    if (!isValidFlowState(state)) {
      // Auto-cleanup expired or invalid flow state
      await clearFlowState(chatId);
      return null;
    }
    
    return state;
  } catch (error) {
    console.error("Error loading flow state:", error);
    return null;
  }
}

/**
 * Clears flow state (when flow is completed or user exits).
 * @param chatId - The chat ID
 */
export async function clearFlowState(chatId: string): Promise<void> {
  await saveFlowState(chatId, null);
}

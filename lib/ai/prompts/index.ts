/**
 * Main entry point for prompts system
 * Modular architecture for better maintainability
 */
export { conciergePrompt } from "./base/concierge";
export { artifactsPrompt } from "./base/artifacts";
export { whatsappPrompt } from "./whatsapp";
export { webPrompt } from "./web";

// Re-export for backward compatibility
export const regularPrompt = conciergePrompt;

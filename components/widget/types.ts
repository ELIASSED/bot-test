/**
 * Types pour le widget de chat
 */

export interface ChatWidgetConfig {
  apiUrl?: string;
  model?: string;
  position?: "bottom-right" | "bottom-left" | "top-right" | "top-left";
  theme?: "light" | "dark";
  primaryColor?: string;
  buttonText?: string;
  placeholder?: string;
  title?: string;
}

export interface ChatWidgetInstance {
  openChat: () => void;
  closeChat: () => void;
  toggleChat: () => void;
  destroy?: () => void;
}

declare global {
  interface Window {
    ChatWidget?: {
      init: (config?: ChatWidgetConfig) => ChatWidgetInstance;
    };
    chatWidgetInstance?: ChatWidgetInstance;
  }
}

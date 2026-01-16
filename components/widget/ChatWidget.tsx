"use client";

import { useEffect, useRef } from "react";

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

interface ChatWidgetProps {
  config?: ChatWidgetConfig;
}

/**
 * Composant React pour intégrer le widget de chat
 * 
 * @example
 * ```tsx
 * import { ChatWidget } from '@/components/widget/ChatWidget';
 * 
 * export default function Page() {
 *   return (
 *     <div>
 *       <h1>Mon Site</h1>
 *       <ChatWidget config={{
 *         apiUrl: 'https://mon-domaine.com',
 *         model: 'mistral-large-latest',
 *         position: 'bottom-right'
 *       }} />
 *     </div>
 *   );
 * }
 * ```
 */
export function ChatWidget({ config = {} }: ChatWidgetProps) {
  const widgetInitialized = useRef(false);
  const instanceRef = useRef<any>(null);

  useEffect(() => {
    // Ne pas initialiser plusieurs fois
    if (widgetInitialized.current) return;

    // Charger le script du widget si pas déjà chargé
    const loadWidget = async () => {
      // Vérifier si le script est déjà chargé
      if (typeof window !== "undefined" && (window as any).ChatWidget) {
        initializeWidget();
        return;
      }

      // Charger le script
      const script = document.createElement("script");
      script.src = "/widget.js";
      script.async = true;
      script.onload = () => {
        initializeWidget();
      };
      script.onerror = () => {
        console.error("Erreur lors du chargement du widget de chat");
      };
      document.body.appendChild(script);
    };

    const initializeWidget = () => {
      if (typeof window !== "undefined" && (window as any).ChatWidget) {
        const defaultConfig: ChatWidgetConfig = {
          apiUrl: typeof window !== "undefined" ? window.location.origin : "",
          model: "mistral-large-latest",
          position: "bottom-right",
          theme: "light",
          primaryColor: "#667eea",
          buttonText: "💬 Chat",
          placeholder: "Tapez votre message...",
          title: "Assistant Chat",
          ...config,
        };

        instanceRef.current = (window as any).ChatWidget.init(defaultConfig);
        widgetInitialized.current = true;
      }
    };

    loadWidget();

    // Cleanup: détruire le widget au démontage
    return () => {
      if (instanceRef.current && typeof instanceRef.current.destroy === "function") {
        instanceRef.current.destroy();
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Le widget s'affiche automatiquement, pas besoin de retourner du JSX
  return null;
}

"use client";

import type { UseChatHelpers } from "@ai-sdk/react";
import { motion } from "framer-motion";
import type { ChatMessage } from "@/lib/types";
import { hotelConfig } from "@/lib/config/hotel.config";

interface GreetingProps {
  sendMessage?: UseChatHelpers<ChatMessage>["sendMessage"];
}

export const Greeting = ({ sendMessage }: GreetingProps) => {
  const handleButtonClick = (text: string) => {
    if (sendMessage) {
      sendMessage({
        role: "user",
        parts: [{ type: "text", text }],
      });
    }
  };

  const suggestions = [
    { fr: "Questions hôtel", en: "Hotel info", text: "Questions hôtel" },
    { fr: "Restaurants", en: "Restaurants", text: "Restaurants" },
    { fr: "Recommandations", en: "Recommendations", text: "Recommandations" },
    { fr: "Météo", en: "Weather", text: "Météo" },
  ];

  return (
    <div
      className="mx-auto mt-4 flex size-full max-w-3xl flex-col justify-center px-4 md:mt-16 md:px-8"
      key="overview"
    >
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="font-semibold text-xl md:text-2xl mb-3"
        exit={{ opacity: 0, y: 10 }}
        initial={{ opacity: 0, y: 10 }}
        transition={{ delay: 0.5 }}
      >
        Bienvenue à l'{hotelConfig.name}
      </motion.div>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="font-semibold text-xl md:text-2xl mb-4"
        exit={{ opacity: 0, y: 10 }}
        initial={{ opacity: 0, y: 10 }}
        transition={{ delay: 0.55 }}
      >
        Welcome to {hotelConfig.name}
      </motion.div>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="text-lg text-zinc-500 md:text-xl mb-6"
        exit={{ opacity: 0, y: 10 }}
        initial={{ opacity: 0, y: 10 }}
        transition={{ delay: 0.6 }}
      >
        Bonjour ! Bienvenue à l'{hotelConfig.name}. Je suis votre concierge numérique. Comment puis-je vous aider aujourd'hui ?
      </motion.div>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="text-lg text-zinc-500 md:text-xl mb-8"
        exit={{ opacity: 0, y: 10 }}
        initial={{ opacity: 0, y: 10 }}
        transition={{ delay: 0.65 }}
      >
        Hello! Welcome to {hotelConfig.name}. I'm your digital concierge. How can I help you today?
      </motion.div>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap gap-3 text-sm md:text-base"
        exit={{ opacity: 0, y: 10 }}
        initial={{ opacity: 0, y: 10 }}
        transition={{ delay: 0.7 }}
      >
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.text}
            type="button"
            onClick={() => handleButtonClick(suggestion.text)}
            className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-full text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer border border-transparent hover:border-zinc-300 dark:hover:border-zinc-600"
            disabled={!sendMessage}
          >
            {suggestion.fr} {suggestion.fr !== suggestion.en && `/ ${suggestion.en}`}
          </button>
        ))}
      </motion.div>
    </div>
  );
};

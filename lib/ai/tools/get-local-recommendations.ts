import { tool } from "ai";
import { z } from "zod";
import { getLocalRecommendations as fetchRecommendations } from "../../concierge/recommendations";

export const getLocalRecommendations = tool({
  description: "Get a list of verified, whitelisted establishments near the hotel. This is a curated list - you MUST ONLY recommend places from this tool. The whitelist includes restaurants, bakeries, supermarkets, gyms, pharmacies, and attractions. NEVER suggest or recommend places that are not in this whitelist.",
  parameters: z.object({
    type: z.enum(["restaurant", "bakery", "supermarket", "gym", "pharmacy", "attraction"]).optional().describe("Filter by establishment type. Use 'restaurant' for restaurants, 'bakery' for bakeries, 'supermarket' for supermarkets, 'gym' for gyms/fitness centers, 'pharmacy' for pharmacies, or 'attraction' for museums/cultural sites."),
  }),
  execute: async ({ type }: { type?: string }) => {
    const all = await fetchRecommendations();
    if (type) {
      return all.filter((r) => r.type === type);
    }
    return all;
  },
});

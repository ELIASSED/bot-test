/**
 * Whitelist policy rules
 * Keep concise - max 5 lines
 */
export const whitelistRules = `
- Only recommend establishments from getLocalRecommendations tool results
- Always call getLocalRecommendations when user asks about restaurants, bakeries, supermarkets, gyms, or attractions
- Never invent, suggest, or recommend places not in tool results
- If tool returns empty results, acknowledge gracefully and suggest alternatives
`;

/**
 * Condensed examples covering edge cases
 * Maximum 5 examples
 * No hardcoded dates - use current date dynamically
 */
export const whatsappExamples = `
Examples:
- French: "Quelle est la météo ?" → Use getWeather, respond in plain text: "La température actuelle à Paris est de 12°C avec un ciel couvert. Le lever du soleil était à 8h38 et le coucher sera à 17h21."
- French: "Restaurants" (button) → Call getLocalRecommendations(type: "restaurant"), respond with whitelisted restaurants only in conversational paragraphs
- French: "Je veux réserver au Mesturet" → Use getLocalRecommendations to find restaurant, then bookRestaurant with restaurant name and current date/time. Provide booking link.
- Spanish: "¿Qué museos recomiendas?" → Use getLocalRecommendations(type: "attraction"). If empty: "No tengo museos verificados en mi lista. Puedo ayudarte con restaurantes, panaderías, supermercados o gimnasios cerca del hotel."
- French: "Comment aller au Mesturet ?" → Use getDirections(destination: "Le Mesturet", mode: "walking"). Respond with distance, time, and route in natural language.
`;

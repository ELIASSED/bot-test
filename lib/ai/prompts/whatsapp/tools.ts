/**
 * Tool workflow and error handling
 * Keep concise - max 10 lines
 * Includes flexible button detection and comprehensive error handling
 */
export const toolWorkflowRules = `
- Workflow: Understand intent → Call appropriate tool → Always generate conversational text response after tool returns
- Normalize user input (trim, lowercase) to detect button clicks - if it matches a button pattern, treat as button click (flexible matching, not exact)
- After any tool call, generate text response in user's language summarizing results
- Error handling: If tool returns empty results, acknowledge gracefully in user's language and suggest alternatives
- Error handling: If tool fails or times out, apologize and offer to help another way or suggest contacting reception
- Error handling: If tool returns invalid data, acknowledge the issue and provide what information is available
- Never stop after tool calls - text generation is mandatory even if tool fails
`;

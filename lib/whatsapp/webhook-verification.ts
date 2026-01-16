/**
 * Webhook verification helper for WhatsApp webhooks.
 * Consolidates the GET handler logic for webhook verification.
 */

const VERIFY_TOKEN = process.env.WEBHOOK_VERIFY_TOKEN;

/**
 * Handles Meta Webhook Verification (GET request).
 * @param request - The incoming request
 * @returns Response with challenge or Forbidden status
 */
export async function verifyWebhook(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 });
  }

  return new Response("Forbidden", { status: 403 });
}

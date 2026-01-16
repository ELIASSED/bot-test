import crypto from 'node:crypto';

/**
 * Generates the daily dynamic password for Medialog API identification.
 * Format: Base64(SHA512(DDYYYYpartnerPasswordMMidHotel))
 */
export function generateDailyPassword(partnerPassword: string, hotelId: string): string {
  const now = new Date();
  
  // Day (2 digits)
  const dd = String(now.getUTCDate()).padStart(2, '0');
  // Year (4 digits)
  const yyyy = String(now.getUTCFullYear());
  // Month (2 digits)
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');

  // Seed format: DDYYYYpasswordMMidHotel
  const seed = `${dd}${yyyy}${partnerPassword}${mm}${hotelId}`;
  
  // Hash SHA512 and encode in Base64
  return crypto
    .createHash('sha512')
    .update(seed)
    .digest('base64');
}

/**
 * Generates a unique MessageId (UUID v4)
 */
export function generateMessageId(): string {
  return crypto.randomUUID();
}

/**
 * Returns common Medialog API headers
 */
export function getMedialogHeaders() {
  const login = process.env.MEDIALOG_LOGIN;
  const password = process.env.MEDIALOG_PASSWORD;
  const hotelId = process.env.MEDIALOG_HOTEL_ID;
  const culture = process.env.MEDIALOG_CULTURE || 'fr-FR';

  if (!login || !password || !hotelId) {
    throw new Error('Missing Medialog configuration environment variables (MEDIALOG_LOGIN, MEDIALOG_PASSWORD, MEDIALOG_HOTEL_ID)');
  }

  const dynamicPassword = generateDailyPassword(password, hotelId);
  const messageId = generateMessageId();

  return {
    'Login': login,
    'Password': dynamicPassword,
    'IdHotel': hotelId,
    'MessageId': messageId,
    'Culture': culture,
    'Content-Type': 'application/json',
  };
}

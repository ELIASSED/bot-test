export const MEDIALOG_ENDPOINTS = {
  SEARCH_KARDEX_BY_PHONE: '/SearchKardexByPhoneNumber',
  GET_KARDEX: (id: string) => `/GetKardex/${id}`,
  GET_KARDEX_IDS: '/GetKardexIds',
  GET_BOOKING: (id: string) => `/GetBooking/${id}`,
  SEARCH_BOOKING_BY_KARDEX: '/SearchCurrentAndFuturBookingByIdKardex',
  GET_ARRIVALS: '/GetArrivals',
  TEST_CONNECTION: '/GetLastKardexes', // Common way to test if API responds
};

export function buildMedialogUrl(endpoint: string): string {
  const baseUrl = process.env.MEDIALOG_API_URL || 'https://interfaces.medialog.fr/Interface';
  // Ensure we don't have double slashes
  const sanitizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const sanitizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  
  return `${sanitizedBase}${sanitizedEndpoint}`;
}

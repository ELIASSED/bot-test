import axios from 'axios';
import { getMedialogHeaders } from './medialog-auth';
import { MEDIALOG_ENDPOINTS, buildMedialogUrl } from './medialog-endpoints';

export interface MedialogClient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  language?: string;
}

export interface MedialogBooking {
  id: string;
  status: string;
  checkIn: string;
  checkOut: string;
  roomType: string;
  guestId: string;
}

/**
 * Searches for a guest by phone number in Medialog.
 * Note: Medialog might return multiple results or a single Kardex.
 */
export async function searchKardexByPhone(phone: string): Promise<MedialogClient[]> {
  const url = buildMedialogUrl(MEDIALOG_ENDPOINTS.SEARCH_KARDEX_BY_PHONE);
  const headers = getMedialogHeaders();
  
  try {
    const response = await axios.post(url, { Phone: phone }, { headers, timeout: 10000 });
    const data = response.data;

    if (data.error) {
      console.error('Medialog API Error (SearchKardex):', data.error);
      return [];
    }

    const results = data.serverReturn;
    if (!results || !Array.isArray(results)) {
      // Sometimes it might return a single object or null
      return results ? [mapKardex(results)] : [];
    }

    return results.map(mapKardex);
  } catch (error: any) {
    // 404 is expected when phone number doesn't exist in Medialog - not a critical error
    const status = error?.response?.status || error?.status;
    if (status === 404) {
      // Log at debug level only - this is a normal case
      console.log(`[Medialog] No guest found for phone: ${phone.substring(0, 4)}****`);
      return [];
    }
    
    // Log other errors (500, timeout, network issues) as actual errors
    console.error('Failed to search Kardex by phone:', status || error?.code || 'Unknown error');
    return [];
  }
}

/**
 * Gets booking details for a Kardex ID.
 */
export async function getBookingsByKardex(kardexId: string): Promise<MedialogBooking[]> {
  const url = buildMedialogUrl(MEDIALOG_ENDPOINTS.SEARCH_BOOKING_BY_KARDEX);
  const headers = getMedialogHeaders();

  try {
    const response = await axios.post(url, { IdKardex: kardexId }, { headers, timeout: 10000 });
    const data = response.data;

    if (data.error) {
      console.error('Medialog API Error (GetBookings):', data.error);
      return [];
    }

    const results = data.serverReturn;
    if (!results || !Array.isArray(results)) {
      return results ? [mapBooking(results)] : [];
    }

    return results.map(mapBooking);
  } catch (error: any) {
    // 404 is expected when Kardex has no bookings - not a critical error
    const status = error?.response?.status || error?.status;
    if (status === 404) {
      console.log(`[Medialog] No bookings found for Kardex: ${kardexId}`);
      return [];
    }
    
    // Log other errors (500, timeout, network issues) as actual errors
    console.error('Failed to get bookings by Kardex:', status || error?.code || 'Unknown error');
    return [];
  }
}

/**
 * Test the connection to Medialog.
 */
export async function testMedialogConnection(): Promise<boolean> {
  const url = buildMedialogUrl(MEDIALOG_ENDPOINTS.TEST_CONNECTION);
  const headers = getMedialogHeaders();

  try {
    const response = await axios.get(url, { headers, timeout: 5000 });
    return response.status === 200;
  } catch (error) {
    console.error('Medialog Connection Test Failed:', error);
    return false;
  }
}

/**
 * Mappers to internal types
 */
function mapKardex(item: any): MedialogClient {
  return {
    id: item.Id || item.id,
    firstName: item.FirstName || item.prenom || '',
    lastName: item.LastName || item.nom || '',
    email: item.Email || item.email || '',
    phone: item.Telephone?.Mobile || item.Mobile || item.phone,
    language: mapLanguage(item.IdLangue),
  };
}

function mapBooking(item: any): MedialogBooking {
  return {
    id: item.Id || item.id,
    status: item.Statut || item.status,
    checkIn: item.DateArrivee || item.checkIn,
    checkOut: item.DateDepart || item.checkOut,
    roomType: item.LibelleTypeChambre || item.roomType,
    guestId: item.IdKardex || item.guestId,
  };
}

function mapLanguage(langId: any): string {
  const languages: Record<number, string> = {
    1: 'fr',
    2: 'en',
    3: 'es',
    4: 'it',
    5: 'de',
  };
  return languages[Number(langId)] || 'fr';
}

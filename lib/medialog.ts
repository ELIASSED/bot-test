import { searchKardexByPhone, getBookingsByKardex, type MedialogClient, type MedialogBooking } from './medialog-api';

export interface GuestInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  language: string;
  isGuest: boolean;
  reservation?: {
    id: string;
    checkIn: string;
    checkOut: string;
    roomType: string;
    status: string;
  };
}

/**
 * Identifies a guest by phone number.
 * Returns null if no guest is found.
 */
export async function identifyGuest(phone: string): Promise<GuestInfo | null> {
  // 1. Clean phone number (remove spaces, dots, etc.)
  const cleanPhone = phone.replace(/[^\d+]/g, '');
  
  // 2. Search for Kardex
  const clients = await searchKardexByPhone(cleanPhone);
  
  if (clients.length === 0) {
    return null;
  }

  // 3. Take the first match (for now)
  const client = clients[0];

  // 4. Try to find an active/future booking
  const bookings = await getBookingsByKardex(client.id);
  
  // Find the 'most relevant' booking (e.g., status 'R' for Reservation or 'I' for In-house)
  const activeBooking = bookings.find(b => ['R', 'I', 'CONFIRMED', 'CHECKED_IN'].includes(b.status.toUpperCase())) 
                       || bookings[0];

  return {
    firstName: client.firstName,
    lastName: client.lastName,
    email: client.email,
    phone: cleanPhone,
    language: client.language || 'fr',
    isGuest: true,
    reservation: activeBooking ? {
      id: activeBooking.id,
      checkIn: activeBooking.checkIn,
      checkOut: activeBooking.checkOut,
      roomType: activeBooking.roomType,
      status: activeBooking.status,
    } : undefined,
  };
}

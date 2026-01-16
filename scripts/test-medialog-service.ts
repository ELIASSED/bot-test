import * as medialogApi from '../lib/medialog-api';
import { identifyGuest } from '../lib/medialog';

// Mock the API methods
Object.defineProperty(medialogApi, 'searchKardexByPhone', {
  value: async (phone: string) => {
    console.log(`[Mock] Searching for phone: ${phone}`);
    if (phone === '33628787580') {
      return [{
        id: '960K@369106U',
        firstName: 'Jean',
        lastName: 'Dupont',
        email: 'jean.dupont@example.com',
        phone: '33628787580',
        language: 'fr'
      }];
    }
    return [];
  }
});

Object.defineProperty(medialogApi, 'getBookingsByKardex', {
  value: async (id: string) => {
    console.log(`[Mock] Getting bookings for Kardex: ${id}`);
    if (id === '960K@369106U') {
      return [{
        id: 'MLG-2025-001',
        status: 'R',
        checkIn: '2025-07-15',
        checkOut: '2025-07-20',
        roomType: 'Chambre Supérieure',
        guestId: '960K@369106U'
      }];
    }
    return [];
  }
});

async function runTest() {
  console.log('--- Medialog Service Mock Test ---');
  
  console.log('\nTest 1: Known guest (+33 6 28 78 75 80)');
  const guest1 = await identifyGuest('+33 6 28 78 75 80');
  console.log('Result:', JSON.stringify(guest1, null, 2));

  console.log('\nTest 2: Unknown guest (0000000000)');
  const guest2 = await identifyGuest('0000000000');
  console.log('Result:', guest2 === null ? 'null (Correct)' : 'FAIL');
}

runTest().catch(console.error);

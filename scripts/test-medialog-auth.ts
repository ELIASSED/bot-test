import { generateDailyPassword } from '../lib/medialog-auth';

// Mock data for testing
const testPassword = 'testPassword';
const testHotelId = '315';

console.log('--- Medialog Auth Test ---');
const hash = generateDailyPassword(testPassword, testHotelId);
console.log(`Generated Hash (SHA512 + Base64): ${hash}`);
console.log(`Length: ${hash.length}`);

// Simple check: Base64 SHA512 is usually 88 characters
if (hash.length === 88) {
  console.log('✅ Hash length looks correct for SHA512+Base64');
} else {
  console.log('⚠️ Hash length unexpected. Check SHA512 implementation.');
}

console.log('Note: To verify the actual value, we would need a known test vector from Medialog.');

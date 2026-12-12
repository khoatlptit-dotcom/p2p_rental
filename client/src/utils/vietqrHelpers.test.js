import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTransferReference, buildVietQRPayload } from './vietqrHelpers.js';

test('buildTransferReference extracts clean alphanumeric booking reference', () => {
  assert.equal(buildTransferReference('abc-1234567890'), 'P2PCOC34567890');
  assert.equal(buildTransferReference(''), 'P2PCOCRENTAL');
});

test('buildVietQRPayload builds valid EMVCo VietQR string with CRC checksum', () => {
  const qr = buildVietQRPayload({
    bankBin: '970436',
    accountNumber: '1028889999',
    amount: 500000,
    addInfo: 'P2PCOC DEMO123',
  });

  assert.ok(qr.startsWith('000201'));
  assert.ok(qr.includes('A000000727'));
  assert.ok(qr.includes('5303704')); // VND currency code
  assert.ok(qr.includes('5406500000')); // Amount field
  assert.ok(qr.includes('5802VN'));
  assert.match(qr, /6304[0-9A-F]{4}$/);
});

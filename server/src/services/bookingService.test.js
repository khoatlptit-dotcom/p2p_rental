import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateRentalPricing,
  hasDateOverlap,
  isValidStatusTransition,
  normalizeDateUTC,
} from './bookingService.js';

test('calculateRentalPricing computes days, 10% platform fee, and totalAmount server-side', () => {
  const result = calculateRentalPricing({
    startDate: '2026-12-10',
    endDate: '2026-12-13',
    pricePerDay: 200000,
    depositAmount: 1000000,
  });

  assert.equal(result.rentalDays, 3);
  assert.equal(result.rentalFee, 600000);
  assert.equal(result.platformFee, 60000);
  assert.equal(result.depositAmount, 1000000);
  assert.equal(result.totalAmount, 1600000);
});

test('calculateRentalPricing charges minimum 1 day for same-day rental', () => {
  const result = calculateRentalPricing({
    startDate: '2026-12-10',
    endDate: '2026-12-10',
    pricePerDay: 150000,
    depositAmount: 500000,
  });

  assert.equal(result.rentalDays, 1);
  assert.equal(result.totalAmount, 650000);
});

test('calculateRentalPricing rejects endDate earlier than startDate', () => {
  assert.throws(
    () =>
      calculateRentalPricing({
        startDate: '2026-12-15',
        endDate: '2026-12-12',
        pricePerDay: 100000,
        depositAmount: 200000,
      }),
    /Ngày kết thúc/
  );
});

test('hasDateOverlap detects overlapping and non-overlapping ranges accurately', () => {
  assert.equal(
    hasDateOverlap('2026-12-10', '2026-12-14', '2026-12-12', '2026-12-16'),
    true
  );
  assert.equal(
    hasDateOverlap('2026-12-10', '2026-12-14', '2026-12-14', '2026-12-18'),
    true
  );
  assert.equal(
    hasDateOverlap('2026-12-10', '2026-12-14', '2026-12-15', '2026-12-18'),
    false
  );
  assert.ok(normalizeDateUTC('2026-12-10T15:30:00Z') instanceof Date);
});

test('isValidStatusTransition blocks illegal jumps like PENDING -> COMPLETED', () => {
  assert.equal(isValidStatusTransition('PENDING', 'APPROVED'), true);
  assert.equal(isValidStatusTransition('PENDING', 'CANCELLED'), true);
  assert.equal(isValidStatusTransition('PENDING', 'COMPLETED'), false);
  assert.equal(isValidStatusTransition('APPROVED', 'RETURNED'), false);
  assert.equal(isValidStatusTransition('RETURNED', 'COMPLETED'), true);
  assert.equal(isValidStatusTransition('COMPLETED', 'CANCELLED'), false);
});

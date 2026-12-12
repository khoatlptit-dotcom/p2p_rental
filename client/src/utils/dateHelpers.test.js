import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateDraftSummary, calculateRentalDays, hasRangeOverlap } from './dateHelpers.js';

test('calculateRentalDays calculates integer day spans with minimum 1 day', () => {
  assert.equal(calculateRentalDays('2026-12-10', '2026-12-13'), 3);
  assert.equal(calculateRentalDays('2026-12-10', '2026-12-10'), 1);
  assert.equal(calculateRentalDays('2026-12-13', '2026-12-10'), 0);
});

test('calculateDraftSummary computes rentalFee and totalAmount accurately', () => {
  const summary = calculateDraftSummary({
    startDate: '2026-12-10',
    endDate: '2026-12-12',
    pricePerDay: 250000,
    depositAmount: 1000000,
  });

  assert.equal(summary.rentalDays, 2);
  assert.equal(summary.rentalFee, 500000);
  assert.equal(summary.totalAmount, 1500000);
});

test('hasRangeOverlap identifies conflicting booked ranges', () => {
  const blocked = [{ startDate: '2026-12-15T00:00:00.000Z', endDate: '2026-12-18T00:00:00.000Z' }];
  assert.equal(hasRangeOverlap('2026-12-14', '2026-12-16', blocked), true);
  assert.equal(hasRangeOverlap('2026-12-19', '2026-12-21', blocked), false);
});

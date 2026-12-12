import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLocationCoordinates } from './geoHelpers.js';

test('resolveLocationCoordinates maps Vietnamese districts accurately', () => {
  const q3 = resolveLocationCoordinates('Quận 3, TP.HCM');
  assert.ok(q3.lat > 10.7 && q3.lat < 10.9);
  assert.ok(q3.lng > 106.6 && q3.lng < 106.8);

  const hn = resolveLocationCoordinates('Cầu Giấy, Hà Nội');
  assert.ok(hn.lat > 20.9 && hn.lat < 21.2);
  assert.ok(hn.lng > 105.7 && hn.lng < 106.0);
});

test('resolveLocationCoordinates produces deterministic distinct jitter per item id', () => {
  const a1 = resolveLocationCoordinates('Quận 3, TP.HCM', 'item-alpha');
  const a2 = resolveLocationCoordinates('Quận 3, TP.HCM', 'item-alpha');
  const b1 = resolveLocationCoordinates('Quận 3, TP.HCM', 'item-beta');

  assert.deepEqual(a1, a2);
  assert.notEqual(a1.lat, b1.lat);
});

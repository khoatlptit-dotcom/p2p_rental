import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSOLE_THEMES,
  SHOWCASE_ITEMS,
  START_INDEX,
  THEME_KEYS,
  mergeLiveItemsWithShowcase,
} from './arcadeShowcaseData.js';

test('all 12 console themes include every required hex color token', () => {
  assert.equal(SHOWCASE_ITEMS.length, 12);
  assert.equal(START_INDEX, 5);
  for (const item of SHOWCASE_ITEMS) {
    const theme = CONSOLE_THEMES[item.themeKey];
    assert.ok(theme, `Missing theme for ${item.themeKey}`);
    for (const key of THEME_KEYS) {
      assert.match(
        theme[key],
        /^#[0-9A-Fa-f]{6}$/,
        `Invalid hex color ${item.themeKey}.${key}: ${theme[key]}`
      );
    }
  }
});

test('all 12 showcase items use distinct local community photos and 2-word giant titles', () => {
  const uniquePhotos = new Set(SHOWCASE_ITEMS.map((item) => item.image));
  assert.equal(uniquePhotos.size, 12);
  for (const item of SHOWCASE_ITEMS) {
    assert.ok(item.image.startsWith('/uploads/seed/'), `Expected local photo for ${item.shortName}`);
    assert.equal(item.words.length, 2, `Expected 2-word giant title for ${item.shortName}`);
  }
});

test('mergeLiveItemsWithShowcase merges backend item IDs and pricing cleanly', () => {
  const merged = mergeLiveItemsWithShowcase([
    {
      _id: 'live-gimbal-id',
      title: 'Gimbal chống rung DJI RS 3 Mini',
      pricePerDay: 210000,
      depositAmount: 2200000,
      location: 'Quận 1, TP.HCM',
      images: ['/uploads/seed/gimbal.jpg'],
      ratingAvg: 4.9,
      rentCount: 8,
    },
  ]);

  const ember = merged[START_INDEX];
  assert.equal(ember._id, 'live-gimbal-id');
  assert.equal(ember.pricePerDay, 210000);
  assert.equal(ember.location, 'Quận 1, TP.HCM');
  assert.equal(ember.theme.bgA, '#EC8961');
  assert.equal(merged[0]._id, null);
});

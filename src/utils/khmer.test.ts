import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPdfBatches,
  clampCropBox,
  computeNextNonConsecutiveLayout,
  formatKhmerQuote,
  formatKhmerStepBadge,
  formatSlideNumber,
  getRevealStepCount,
  sanitizeGeneratedSlides,
  toKhmerDigits,
} from './khmer';
import { STARTER_DECK } from '../data/starterDeck';

test('toKhmerDigits converts ASCII digits to Khmer numerals while preserving text', () => {
  assert.equal(toKhmerDigits(2026), '២០២៦');
  assert.equal(toKhmerDigits('ទំព័រ 103 (74 ឧបករណ៍)'), 'ទំព័រ ១០៣ (៧៤ ឧបករណ៍)');
  assert.equal(toKhmerDigits('0123456789'), '០១២៣៤៥៦៧៨៩');
});

test('formatSlideNumber zero-pads single digits and keeps multi-digit numbers', () => {
  assert.equal(formatSlideNumber(1), '០១');
  assert.equal(formatSlideNumber(9), '០៩');
  assert.equal(formatSlideNumber(10), '១០');
  assert.equal(formatSlideNumber(105), '១០៥');
});

test('formatKhmerStepBadge and formatKhmerQuote produce formal Khmer punctuation', () => {
  assert.equal(formatKhmerStepBadge('level', 1), 'កម្រិតទី ១');
  assert.equal(formatKhmerStepBadge('step', 4), 'ជំហានទី ៤');
  assert.equal(formatKhmerQuote('ចំណុចសំខាន់'), '« ចំណុចសំខាន់ »');
  assert.equal(formatKhmerQuote('« ចំណុចសំខាន់ »'), '« ចំណុចសំខាន់ »');
});

test('clampCropBox enforces 0..1000 bounds, ordering, and minimum span', () => {
  assert.deepEqual(clampCropBox([-50, 900, 1200, 100]), [0, 100, 1000, 900]);
  const tiny = clampCropBox([500, 500, 505, 505]);
  assert.ok(tiny[2] - tiny[0] >= 40);
  assert.ok(tiny[3] - tiny[1] >= 40);
});

test('computeNextNonConsecutiveLayout prevents consecutive identical layouts', () => {
  assert.equal(computeNextNonConsecutiveLayout(6, 5), 6);
  const adjusted = computeNextNonConsecutiveLayout(6, 6);
  assert.notEqual(adjusted, 6);
  assert.ok(adjusted >= 2 && adjusted <= 10);
});

test('buildPdfBatches segments pages 2..103 into complete contiguous batches', () => {
  const batches = buildPdfBatches(2, 103, 5);
  assert.equal(batches[0].startPage, 2);
  assert.equal(batches[batches.length - 1].endPage, 103);
  for (let i = 1; i < batches.length; i += 1) {
    assert.equal(batches[i].startPage, batches[i - 1].endPage + 1);
  }
});

test('sanitizeGeneratedSlides enforces non-consecutive layouts and safe defaults', () => {
  const slides = sanitizeGeneratedSlides(
    [
      { layout: 6, title: 'ស្លាយ ក', speakerNotes: 'កំណត់ចំណាំ ក' },
      { layout: 6, title: 'ស្លាយ ខ', speakerNotes: 'កំណត់ចំណាំ ខ' },
    ],
    3
  );
  assert.equal(slides.length, 2);
  assert.equal(slides[0].layout, 6);
  assert.notEqual(slides[1].layout, 6);
});

test('starter deck contains 10 slides covering all layout archetypes with valid reveal counts', () => {
  assert.equal(STARTER_DECK.slides.length, 10);
  const layouts = new Set(STARTER_DECK.slides.map((s) => s.layout));
  assert.equal(layouts.size, 10);
  for (const slide of STARTER_DECK.slides) {
    assert.ok(getRevealStepCount(slide) >= 1);
  }
});

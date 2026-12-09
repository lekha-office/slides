import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialHistory, deckHistoryReducer } from './deckReducer';
import { STARTER_DECK } from '../data/starterDeck';

test('deckHistoryReducer updates slide inline and supports Undo/Redo', () => {
  let state = createInitialHistory(STARTER_DECK);
  const originalTitle = state.present.slides[1].title;

  state = deckHistoryReducer(state, {
    type: 'UPDATE_SLIDE',
    slideId: 'starter-02',
    updater: (s) => ({ ...s, title: 'ចំណងជើងកែសម្រួលថ្មី' }),
  });
  assert.equal(state.present.slides[1].title, 'ចំណងជើងកែសម្រួលថ្មី');
  assert.equal(state.past.length, 1);

  state = deckHistoryReducer(state, { type: 'UNDO' });
  assert.equal(state.present.slides[1].title, originalTitle);
  assert.equal(state.future.length, 1);

  state = deckHistoryReducer(state, { type: 'REDO' });
  assert.equal(state.present.slides[1].title, 'ចំណងជើងកែសម្រួលថ្មី');
});

test('deckHistoryReducer adds, duplicates, reorders, and deletes slides cleanly', () => {
  let state = createInitialHistory(STARTER_DECK);

  state = deckHistoryReducer(state, { type: 'ADD_SLIDE', afterSlideId: 'starter-02' });
  assert.equal(state.present.slides.length, 11);
  assert.notEqual(state.present.slides[2].layout, state.present.slides[1].layout);

  const addedId = state.present.slides[2].id;
  state = deckHistoryReducer(state, { type: 'DUPLICATE_SLIDE', slideId: addedId });
  assert.equal(state.present.slides.length, 12);

  state = deckHistoryReducer(state, { type: 'REORDER_SLIDES', fromIndex: 2, toIndex: 4 });
  assert.equal(state.present.slides[4].id, addedId);

  state = deckHistoryReducer(state, { type: 'DELETE_SLIDE', slideId: addedId });
  assert.equal(state.present.slides.length, 11);
});

test('deckHistoryReducer clamps fontScale between 0.9 and 1.25', () => {
  let state = createInitialHistory(STARTER_DECK);
  state = deckHistoryReducer(state, { type: 'SET_FONT_SCALE', fontScale: 2.0 });
  assert.equal(state.present.fontScale, 1.25);
  state = deckHistoryReducer(state, { type: 'SET_FONT_SCALE', fontScale: 0.5 });
  assert.equal(state.present.fontScale, 0.9);
});

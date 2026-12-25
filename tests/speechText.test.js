import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chunkText, detectLanguage, normalizeLang } from '../shared/speechText.js';
test('speech text helpers', () => {
  assert.equal(detectLanguage('శుభోదయం'), 'te');
  assert.equal(detectLanguage('Hello'), 'en');
  assert.equal(normalizeLang('en_IN'), 'en-in');
  const chunks = chunkText('Hello there. ' + 'word '.repeat(100));
  assert.equal(chunks[0], 'Hello there.');
  assert.ok(chunks.every(chunk => chunk.length <= 160));
});

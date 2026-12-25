import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleAssist, validateInput } from '../server/assist.js';

const translation = { action: 'translate', text: 'Good morning', source: 'en', target: 'te' };
const simplification = { action: 'simplify', text: 'Please proceed to the designated location.', language: 'en' };

async function request(body = translation, options = {}, reqOverrides = {}) {
  let status, headers, data;
  const req = { method: 'POST', headers: { 'content-type': 'application/json', host: 'localhost' }, body, ...reqOverrides };
  const res = { writeHead(s, h) { status = s; headers = h; }, end(value) { data = JSON.parse(value); } };
  await handleAssist(req, res, { apiKey: 'test-only-not-a-real-key', limit: false, ...options });
  return { status, headers, data };
}
test('validates supported actions, languages and text limits', () => {
  assert.ok(validateInput(translation).value);
  assert.ok(validateInput(simplification).value);
  for (const invalid of [null, [], { ...translation, text: '' }, { ...translation, text: 'a'.repeat(4001) },
    { ...translation, action: 'chat' }, { ...translation, source: 'xx' }, { ...translation, target: 'auto' },
    { ...translation, target: 'en' }, { ...simplification, language: 'xx' }]) {
    assert.ok(validateInput(invalid).error);
  }
});
test('translation uses Gemini REST, headers and an explicit transformation instruction', async () => {
  const res = await request(translation, { fetchImpl: async (url, init) => {
    assert.match(url, /^https:\/\/generativelanguage.googleapis.com\/v1beta\/models\/.+:generateContent$/);
    assert.equal(init.headers['x-goog-api-key'], 'test-only-not-a-real-key');
    const payload = JSON.parse(init.body);
    assert.match(payload.systemInstruction.parts[0].text, /English into Telugu/);
    assert.equal(payload.contents[0].parts[0].text, 'Good morning');
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'శుభోదయం' }] }, finishReason: 'STOP' }] }), { status: 200 });
  } });
  assert.equal(res.status, 200);
  assert.deepEqual(res.data, { result: 'శుభోదయం' });
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.doesNotMatch(JSON.stringify(res.data), /test-only-not-a-real-key/);
});
test('simplification requests meaning preservation and ignores thought parts', async () => {
  const res = await request(simplification, { fetchImpl: async (_, init) => {
    const prompt = JSON.parse(init.body).systemInstruction.parts[0].text;
    assert.match(prompt, /simple, everyday language/);
    assert.match(prompt, /Preserve all important facts/);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'private reasoning', thought: true }, { text: 'Please go to the assigned place.' }] }, finishReason: 'STOP' }] }));
  } });
  assert.deepEqual(res.data, { result: 'Please go to the assigned place.' });
});
test('missing API key, invalid method, body, and cross-origin requests receive meaningful errors', async () => {
  assert.equal((await request(translation, { apiKey: '' })).status, 503);
  assert.equal((await request(translation, {}, { method: 'GET' })).status, 405);
  assert.equal((await request('{bad')).status, 400);
  assert.equal((await request({ ...translation, text: 'a'.repeat(70_000) })).status, 413);
  assert.equal((await request(translation, {}, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await request(translation, {}, { headers: { 'content-type': 'application/json', origin: 'https://other.example', host: 'localhost' } })).status, 403);
});
test('upstream quota, invalid config, server errors and timeout are handled without leaking upstream details', async () => {
  for (const [upstream, expected] of [[429,429],[403,502],[404,502],[500,502]]) {
    const res = await request(translation, { fetchImpl: async () => new Response('secret upstream details', { status: upstream }) });
    assert.equal(res.status, expected);
    assert.ok(res.data.error);
    assert.doesNotMatch(res.data.error, /secret upstream details/);
  }
  const res = await request(translation, { fetchImpl: async () => { throw new DOMException('timeout','TimeoutError'); } });
  assert.equal(res.status, 504);
});
test('blocked, empty, and truncated responses do not masquerade as valid results', async () => {
  for (const body of [{ candidates: [] }, { candidates: [{ finishReason: 'SAFETY' }] }, { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'partial' }] } }] }]) {
    assert.equal((await request(translation, { fetchImpl: async () => new Response(JSON.stringify(body)) })).status, 422);
  }
});
test('best-effort rate limit returns 429 with Retry-After', async () => {
  const config = { limit: true, fetchImpl: async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'test' }] } }] })) };
  const req = { socket: { remoteAddress: 'test-only-ip' } };
  for(let i=0; i<15; i++) assert.equal((await request(translation, config, req)).status, 200);
  const res = await request(translation, config, req);
  assert.equal(res.status, 429);
  assert.equal(res.headers['Retry-After'], '60');
});

export const normalizeLang = lang => String(lang).toLowerCase().replace('_', '-');
const SCRIPTS = [['hi', /\p{Script=Devanagari}/u], ['te', /\p{Script=Telugu}/u], ['ta', /\p{Script=Tamil}/u], ['kn', /\p{Script=Kannada}/u], ['ml', /\p{Script=Malayalam}/u]];
export const detectLanguage = text => SCRIPTS.find(([, pattern]) => pattern.test(text))?.[0] || 'en';
// Short pieces avoid Chrome cutting off long utterances, and allow reliable pause/resume.
export function chunkText(text, max = 160) {
  const chunks = [];
  for (let part of text.split(/(?<=[.!?।])\s+|\n+/)) {
    part = part.trim();
    while (part.length > max) {
      const space = part.lastIndexOf(' ', max);
      const cut = space > 0 ? space : max;
      chunks.push(part.slice(0, cut).trim());
      part = part.slice(cut).trim();
    }
    if (part) chunks.push(part);
  }
  return chunks;
}

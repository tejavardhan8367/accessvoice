import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleAssist } from './server/assist.js';
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

// Bundle hashed assets into the offline cache manifest at build time.
function pwaAssets() {
  let output;
  return {
    name: 'accessvoice-pwa',
    apply: 'build',
    configResolved(config) { output = path.resolve(config.root, config.build.outDir); },
    async closeBundle() {
      async function list(dir) {
        const entries = await readdir(dir, { withFileTypes: true });
        const files = await Promise.all(entries.map(entry => entry.isDirectory()
          ? list(path.join(dir, entry.name)) : path.join(dir, entry.name)));
        return files.flat();
      }
      const { readFile } = await import('node:fs/promises');
      const assets = (await list(output)).filter(file => !/[/\\](service-worker\.js|precache-manifest\.js)$/.test(file)).sort();
      const hash = createHash('sha256');
      for (const file of [...assets, path.join(output, 'service-worker.js')]) hash.update(await readFile(file));
      const urls = assets.map(file => '/' + path.relative(output, file).split(path.sep).join('/'));
      await writeFile(path.join(output, 'precache-manifest.js'), `self.ACCESSVOICE_BUILD = ${JSON.stringify(hash.digest('hex').slice(0, 12))};\nself.ACCESSVOICE_ASSETS = ${JSON.stringify(urls)};\n`);
    },
  };
}
function localApi(env) {
  const handler = (req, res, next) => {
    if (req.url?.split('?')[0] !== '/api/assist') return next();
    return handleAssist(req, res, { apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || 'gemini-3.8-flash' });
  };
  return {
    name: 'accessvoice-local-api',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}
export default defineConfig(({ mode }) => ({
  plugins: [react(), localApi({ ...loadEnv(mode, process.cwd(), ''), ...process.env }), pwaAssets()],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
}));

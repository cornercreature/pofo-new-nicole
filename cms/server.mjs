import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createServer as createViteServer } from 'vite';
import { createStore, CmsError } from './store.mjs';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const port = Number(process.env.CMS_PORT || 5180);
const host = '127.0.0.1';
const origin = `http://${host}:${port}`;
// Tests use an isolated content directory, never the real portfolio's drafts.
const store = createStore(process.env.CMS_CONTENT_ROOT || projectRoot);
const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const json = (res, value, status = 200) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(value)); };
async function body(req, limit) {
  const chunks = []; let length = 0;
  for await (const chunk of req) { length += chunk.length; if (length > limit) throw new CmsError(`File/request exceeds ${Math.round(limit / 1024 / 1024)} MB.`, 413); chunks.push(chunk); }
  return Buffer.concat(chunks);
}
const server = createServer();
const vite = await createViteServer({ root: projectRoot, appType: 'custom', server: { middlewareMode: true, hmr: { server }, watch: { ignored: ['**/.cms/**'] } } });
server.on('request', async (req, res) => {
  try {
    if (req.headers.host !== `${host}:${port}` && req.headers.host !== `localhost:${port}`) throw new CmsError('Local requests only.', 403);
    const requestOrigin = `http://${req.headers.host}`;
    if (req.headers.origin && req.headers.origin !== requestOrigin) throw new CmsError('Cross-origin requests are not allowed.', 403);
    const url = new URL(req.url, requestOrigin);
    const path = decodeURIComponent(url.pathname);
    if (path.includes('/.cms') || path.includes('\\')) throw new CmsError('Not found.', 404);
    if (path.startsWith('/api/')) {
      if (req.method === 'GET' && path === '/api/content') return json(res, { ...await store.read(), media: await store.media() });
      if (req.method === 'POST' && path === '/api/upload') {
        if (req.headers['x-cms-request'] !== '1') throw new CmsError('Invalid editor request.', 403);
        const result = await store.upload(await body(req, 100 * 1024 * 1024), decodeURIComponent(String(req.headers['x-file-name'] || 'upload')));
        return json(res, result, 201);
      }
      if (['PUT', 'POST'].includes(req.method)) {
        if (req.headers['x-cms-request'] !== '1' || !req.headers['content-type']?.startsWith('application/json')) throw new CmsError('Invalid editor request.', 403);
        let data; try { data = JSON.parse((await body(req, 5 * 1024 * 1024)).toString()); } catch (error) { if (error instanceof CmsError) throw error; throw new CmsError('Invalid JSON.'); }
        if (req.method === 'PUT' && path === '/api/content') return json(res, await store.save(data.content, data.revision));
        if (req.method === 'POST' && path === '/api/publish') return json(res, await store.publish(data.revision));
      }
      throw new CmsError('Not found.', 404);
    }
    if (path.startsWith('/media/')) {
      const name = path.slice(7);
      if (!/^[a-f0-9-]{36}-[a-zA-Z0-9._-]+$/.test(name)) throw new CmsError('Not found.', 404);
      let file = join(store.uploads, name), info;
      try { info = await stat(file); } catch { file = join(store.mediaDir, name); try { info = await stat(file); } catch { throw new CmsError('Not found.', 404); } }
      let start = 0, end = info.size - 1, status = 200;
      const headers = { 'Content-Type': mime[extname(name).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
      if (req.headers.range) {
        const match = req.headers.range.match(/^bytes=(\d+)-(\d*)$/);
        if (!match) throw new CmsError('Unsupported range.', 416);
        start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), end) : end;
        if (start > end) throw new CmsError('Invalid range.', 416);
        headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`; status = 206;
      }
      res.writeHead(status, { ...headers, 'Content-Length': end - start + 1 });
      if (req.method === 'HEAD') return res.end();
      createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res); return;
    }
    vite.middlewares(req, res, async () => {
      try {
        const entry = path === '/cms' || path === '/cms/' ? 'cms/index.html' : 'index.html';
        const html = await vite.transformIndexHtml(req.url, await readFile(join(projectRoot, entry), 'utf8'));
        res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }); res.end(html);
      } catch (error) { json(res, { error: error.message }, 500); }
    });
  } catch (error) { if (!res.headersSent) json(res, { error: error instanceof CmsError ? error.message : 'Unable to complete the request. Check the CMS terminal.' }, error.status || 500); if (!(error instanceof CmsError)) console.error(error); }
});
server.on('error', async (error) => { console.error(`Could not start CMS: ${error.message}`); await vite.close(); process.exit(1); });
server.listen(port, host, () => {
  console.log(`\nPortfolio CMS: ${origin}/cms/\nPreview: ${origin}/?cms-preview=1\nDrafts stay local. Publishing prepares the next static build.\n`);
  if (!process.argv.includes('--no-open')) {
    const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer.exe' : 'xdg-open';
    const browser = spawn(command, [`${origin}/cms/`], { stdio: 'ignore' });
    browser.on('error', () => console.log('Open the CMS URL above in your browser.'));
  }
});
async function stop() { await vite.close(); server.close(); server.closeAllConnections(); }
process.on('SIGINT', stop); process.on('SIGTERM', stop);

import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundleToPayload } from './to-payload.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const astroDir = path.join(root, 'astro');
const payloadPath = path.join(astroDir, 'src/data/payload.json');
const port = Number(process.env.PORT ?? 8789);
const host = process.env.HOST ?? '127.0.0.1';
const base = `http://${host}:${port}`;

async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    chunks.push(chunk);
    size += chunk.length;
    if (size > 20 * 1024 * 1024) throw new Error('payload too large');
  }
  return Buffer.concat(chunks).toString('utf8');
}

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json;charset=utf-8' });
  response.end(JSON.stringify(body));
}

const contentTypes = {
  '.css': 'text/css;charset=utf-8',
  '.js': 'text/javascript;charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function serveStatic(response, pathname) {
  const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  const target = path.resolve(astroDir, 'dist', rel);
  const distRoot = path.resolve(astroDir, 'dist');
  if (!target.startsWith(`${distRoot}${path.sep}`) || !existsSync(target)) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }
  const ext = path.extname(target).toLowerCase();
  response.writeHead(200, { 'Content-Type': contentTypes[ext] ?? 'application/octet-stream' });
  response.end(readFileSync(target));
}

/** 每次预览重新编译 Astro（PREVIEW=true 输出 data-field + 桥接） */
function renderAstro(bundle, values = {}) {
  writeFileSync(payloadPath, JSON.stringify(bundleToPayload(bundle, values), null, 2));
  const result = spawnSync('pnpm', ['astro:build'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PREVIEW: 'true' },
  });
  const htmlPath = path.join(astroDir, 'dist/index.html');
  if (!existsSync(htmlPath)) {
    throw new Error(`astro preview build failed: ${result.stderr || result.stdout || `status ${result.status}`}`);
  }
  let html = readFileSync(htmlPath, 'utf8');
  // iframe srcDoc 场景：把根相对资源改成绝对 URL 指向本服务
  html = html.replace(/(src|href)="\/([^"]+)"/g, (m, attr, p) => `${attr}="${base}/${p}"`);
  return html;
}

const server = createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Headers', 'content-type');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const pathname = new URL(request.url ?? '/', base).pathname;
  if (pathname === '/healthz' && request.method === 'GET') {
    json(response, 200, { ok: true, renderer: 'astro', contract: { contractVersion: '1.0', protocolVersion: 'edit-bridge@1' } });
    return;
  }
  if (pathname === '/manifest' && request.method === 'GET') {
    const manifest = JSON.parse(readFileSync(path.join(root, 'template.manifest.json'), 'utf8'));
    json(response, 200, manifest);
    return;
  }
  if (pathname === '/render' && request.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(request));
      if (!body.bundle || typeof body.bundle !== 'object') throw new Error('missing bundle');
      const html = renderAstro(body.bundle, body.values ?? {});
      response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
      response.end(html);
    } catch (error) {
      json(response, 400, { ok: false, error: error instanceof Error ? error.message : 'bad request' });
    }
    return;
  }
  if (request.method === 'GET' && pathname !== '/manifest') {
    serveStatic(response, pathname);
    return;
  }
  json(response, 404, { ok: false, error: 'not found' });
});

server.listen(port, host, () => {
  console.log(`astro template preview listening on ${base}`);
});

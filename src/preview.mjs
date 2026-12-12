import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { renderPage } from '@safari-systems-studio/template-engine';
import { manifest, render, withSlug } from './index.ts';

const port = Number(process.env.PORT ?? 8789);
const host = process.env.HOST ?? '127.0.0.1';
const url = import.meta.url;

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

const server = createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Headers', 'content-type');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const pathname = new URL(request.url ?? '/', `http://${request.headers.host ?? host}`).pathname;
  if (pathname === '/healthz' && request.method === 'GET') {
    json(response, 200, { ok: true, contract: manifest.contract });
    return;
  }
  if (pathname === '/manifest' && request.method === 'GET') {
    json(response, 200, manifest);
    return;
  }
  if (pathname === '/render' && request.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(request));
      const bundle = body.bundle;
      if (!bundle || typeof bundle !== 'object') throw new Error('missing bundle');
      const pageId = String(body.pageId ?? 'home');
      const source = body.slug ? withSlug(bundle, String(body.slug)) : bundle;
      const { html } = renderPage(manifest, source, pageId, (ctx) => render(ctx, true));
      response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
      response.end(html);
    } catch (error) {
      json(response, 400, { ok: false, error: error instanceof Error ? error.message : 'bad request' });
    }
    return;
  }
  json(response, 404, { ok: false, error: 'not found' });
});

server.listen(port, host, () => {
  console.log(`template preview listening on http://${host}:${port} (contract ${manifest.contract.contractVersion})`);
});

if (process.argv[1] && pathToFileURL(process.argv[1]).href === url) {
  process.on('SIGTERM', () => server.close());
}

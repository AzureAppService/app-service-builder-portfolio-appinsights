import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';

export function createPortfolioServer(track) {
  const dist = new URL('../dist/', import.meta.url);
  const serve = sirv(fileURLToPath(dist), { etag: true });
  const notFound = readFileSync(new URL('404.html', dist));

  return createServer((request, response) => {
    const path = (request.url ?? '/').split('?', 1)[0];
    if (path === '/health' && (request.method === 'GET' || request.method === 'HEAD')) {
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(request.method === 'HEAD' ? undefined : 'OK');
      return;
    }

    // Report only a fixed route label, never the incoming URL, IP, headers or query.
    const route = path === '/' ? '/' : /^\/projects\/[^/]+\/?$/.test(path) ? '/projects/:id' : undefined;
    if (track && route && request.method === 'GET') track(route, response);

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    serve(request, response, () => {
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(request.method === 'HEAD' ? undefined : notFound);
    });
  });
}

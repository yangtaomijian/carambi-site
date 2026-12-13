import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { extname, join } from 'node:path';
import { files } from './boundary.mjs';

export async function serve(dir) {
  const known = new Set(files(dir));
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.txt': 'text/plain',
    '.xml': 'application/xml',
    '.js': 'text/javascript',
  };
  const server = createServer((req, res) => {
    const key = new URL(req.url, 'http://127.0.0.1').pathname.slice(1).replace(/(^|\/)$/, '$1index.html');
    const file = known.has(key) ? key : '404.html';
    res.writeHead(file === key ? 200 : 404, {
      'Content-Type': types[extname(file)],
      'Cache-Control': 'no-store',
    });
    res.end(readFileSync(join(dir, file)));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { origin: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}

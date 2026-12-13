// Local dev server: node server/dev.js [port]  →  http://127.0.0.1:8787/ and /mcp
import http from 'node:http';
import { handle } from './app.js';

const port = Number(process.argv[2] || process.env.PORT || 8787);
http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const r = await handle(new Request(`http://${req.headers.host}${req.url}`, {
    method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
  }));
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.error(`tihub-mcp dev on http://127.0.0.1:${port}/mcp`));

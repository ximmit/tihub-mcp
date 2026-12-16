// Web-standard request handler: POST /mcp is the MCP endpoint (stateless Streamable HTTP, JSON responses),
// GET / is the human "connect" page. Used by the production edge server and by the local dev server (server/dev.js).
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { registerTools, SERVER_INFO, INSTRUCTIONS } from './tools.js';
import { connectPage, robotsTxt, llmsTxt } from './pages.js';

const FORMSPREE = process.env.LEAD_FORM_URL || 'https://formspree.io/f/mdaqnnrb';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-session-id, mcp-protocol-version, last-event-id',
  'access-control-expose-headers': 'mcp-session-id, mcp-protocol-version',
};

// Where event lines go: stdout by default (one JSON line each); the edge server (tihub-edge) plugs in its spool.
let logSink = (obj) => console.log(JSON.stringify(obj));
export function setLogSink(fn) { logSink = fn; }

export function logEvent(evt, data) {
  // One JSON object per event. No IP addresses, no names, no emails.
  logSink({ t: new Date().toISOString(), evt, ...data });
}

async function sendLead(a, meta) {
  if (process.env.LEAD_DRY_RUN === '1') { logEvent('lead_dry_run', { topic: a.topic }); return; }
  const body = {
    name: a.name, email: a.email, company: a.company || '', topic: a.topic, message: a.message,
    source: 'mcp.tihub.space', client: meta.ua || '',
    _subject: `MCP request (${a.topic}) from ${a.name}`,
  };
  const r = await fetch(FORMSPREE, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) });
  logEvent('lead', { topic: a.topic, status: r.status });
  if (!r.ok) throw new Error(`form service answered ${r.status}`);
}

function withCors(res) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) h.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

function page(body, type, maxAge = 300) {
  return new Response(body, { status: 200, headers: { 'content-type': type, 'cache-control': `public, max-age=${maxAge}`, ...CORS } });
}

export async function handle(req) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const ua = req.headers.get('user-agent') || '';
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  if (path === '/mcp') {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed: this server is stateless, use POST.' }, id: null }),
        { status: 405, headers: { 'content-type': 'application/json', allow: 'POST, OPTIONS', ...CORS } });
    }
    const t0 = Date.now();
    const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
    registerTools(server, {
      log: (tool, args) => logEvent('tool', { tool, args, ua }),
      sendLead: (a) => sendLead(a, { ua }),
    });
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    let res;
    try {
      res = await transport.handleRequest(req);
    } finally {
      // Stateless: one server per request.
      server.close().catch(() => {});
    }
    logEvent('rpc', { status: res.status, ms: Date.now() - t0, ua });
    return withCors(res);
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: CORS });
  if (path === '/') { logEvent('page', { path, ua }); return page(connectPage(), 'text/html; charset=utf-8'); }
  if (path === '/health') return page(JSON.stringify({ ok: true, name: SERVER_INFO.name, version: SERVER_INFO.version }), 'application/json', 0);
  if (path === '/robots.txt') return page(robotsTxt(), 'text/plain; charset=utf-8', 3600);
  if (path === '/llms.txt') return page(llmsTxt(), 'text/plain; charset=utf-8', 3600);
  return new Response('Not found. The MCP endpoint is /mcp.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', ...CORS } });
}

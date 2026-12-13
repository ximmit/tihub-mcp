// AWS Lambda entry for API Gateway HTTP API (payload format 2.0).
import { handle } from './app.js';

export async function handler(event) {
  const host = event.headers?.host || 'mcp.tihub.space';
  const qs = event.rawQueryString ? `?${event.rawQueryString}` : '';
  const method = event.requestContext?.http?.method || 'GET';
  const headers = new Headers();
  for (const [k, v] of Object.entries(event.headers || {})) if (v != null) headers.set(k, v);
  if (event.cookies?.length) headers.set('cookie', event.cookies.join('; '));
  const body = event.body == null || method === 'GET' || method === 'HEAD'
    ? undefined
    : (event.isBase64Encoded ? Buffer.from(event.body, 'base64') : event.body);
  const res = await handle(new Request(`https://${host}${event.rawPath || '/'}${qs}`, { method, headers, body }));
  const outHeaders = {};
  res.headers.forEach((v, k) => { outHeaders[k] = v; });
  return { statusCode: res.status, headers: outHeaders, body: method === 'HEAD' ? '' : await res.text(), isBase64Encoded: false };
}

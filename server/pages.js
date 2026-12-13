// The human-facing pages of mcp.tihub.space: how to connect, what the tools do, what is logged.
import { CONTACT } from '../engine/company.js';
import { PRICES } from '../engine/prices.js';

export const ENDPOINT = 'https://mcp.tihub.space/mcp';

const TOOLS = [
  ['Cloud and data costs', CONTACT.sites.finops, [
    ['finops_databricks_estimate', 'Databricks cost by SKU and what jobs compute, auto-termination and spot would save.'],
    ['finops_snowflake_estimate', 'Snowflake warehouse and storage cost, idle time and right-sizing.'],
    ['finops_redshift_compare', 'Redshift provisioned, reserved, paused and Serverless side by side.'],
    ['finops_glue_estimate', 'AWS Glue standard vs Flex vs the same capacity on EMR Serverless.'],
    ['finops_aws_quick_wins', 'gp2 to gp3, S3 tiers, NAT Gateway traffic and egress.'],
  ]],
  ['Ai for your business', CONTACT.sites.ai, [
    ['ai_business_ideas', 'What Ai can take off your plate, by industry.'],
    ['ai_automation_value', 'Hours and money freed by automating repeat work.'],
  ]],
  ['TiHub', CONTACT.sites.main, [
    ['tihub_services', 'Services, prices and how an engagement runs.'],
    ['tihub_contact', 'Book a free 30-minute call, email or WhatsApp.'],
    ['tihub_request_proposal', 'Send the team a request, only after you say yes.'],
  ]],
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function connectPage() {
  const groups = TOOLS.map(([title, site, tools]) => `
      <div class="group">
        <h3>${esc(title)} <a href="${site}">${esc(site.replace('https://', ''))}</a></h3>
        <ul>${tools.map(([n, d]) => `<li><code>${n}</code><span>${esc(d)}</span></li>`).join('')}</ul>
      </div>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TiHub MCP server: cloud and data cost calculators in ChatGPT, Claude and Cursor</title>
<meta name="description" content="Connect TiHub to ChatGPT, Claude, Cursor or Claude Code: Databricks, Snowflake, Redshift, Glue and AWS cost calculators, Ai-for-business tools, and a direct line to senior engineers. Free, no sign-up.">
<link rel="canonical" href="https://mcp.tihub.space/">
<link rel="icon" href="https://tihub.space/logo.svg?v=2" type="image/svg+xml">
<meta property="og:title" content="TiHub MCP server">
<meta property="og:description" content="Cloud and data cost calculators and Ai-for-business tools inside your AI assistant.">
<meta property="og:url" content="https://mcp.tihub.space/">
<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'TiHub MCP server', applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (remote MCP over HTTPS)', url: 'https://mcp.tihub.space/', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: 'TiHub', url: 'https://tihub.space' },
  })}</script>
<style>
:root{--ink:#0b0d12;--mute:#5b6270;--line:#e4e6eb;--paper:#fbfbf9;--card:#fff;--acc:#1843d0}
@media (prefers-color-scheme:dark){:root{--ink:#eef0f4;--mute:#9aa1ad;--line:#262a33;--paper:#0d0f14;--card:#14171e;--acc:#7c9bff}}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.55 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--acc)}.wrap{max-width:980px;margin:0 auto;padding:28px 20px 64px}
header{display:flex;justify-content:space-between;align-items:center;margin-bottom:40px}.logo{font-weight:700;font-size:20px;color:var(--ink);text-decoration:none}
.logo b{font-weight:500;color:var(--mute);margin-left:6px;font-size:14px;border:1px solid var(--line);border-radius:99px;padding:2px 10px}
.btn{display:inline-block;background:var(--ink);color:var(--paper);text-decoration:none;border-radius:99px;padding:10px 18px;font-weight:600;font-size:15px}
h1{font-size:clamp(30px,5vw,48px);line-height:1.08;letter-spacing:-.02em;margin:0 0 14px}.lead{color:var(--mute);font-size:18px;max-width:680px;margin:0 0 26px}
.url{display:flex;gap:8px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 10px 10px 16px;max-width:620px}
.url code{flex:1;font-size:16px;overflow:auto;white-space:nowrap}.url button{border:0;background:var(--acc);color:#fff;border-radius:10px;padding:8px 14px;font-weight:600;cursor:pointer}
h2{font-size:24px;margin:48px 0 14px;letter-spacing:-.01em}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px}.card h3{margin:0 0 8px;font-size:17px}
.card p{margin:0 0 10px;color:var(--mute);font-size:15px}pre{margin:0;background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:10px;overflow:auto;font-size:13px}
.group{margin-bottom:22px}.group h3{font-size:17px;margin:0 0 8px}.group h3 a{font-weight:400;font-size:14px;margin-left:8px}
.group ul{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}.group li{display:grid;grid-template-columns:260px 1fr;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}
.group li span{color:var(--mute)}@media(max-width:640px){.group li{grid-template-columns:1fr;gap:2px}}
.note{color:var(--mute);font-size:14px}footer{margin-top:56px;padding-top:18px;border-top:1px solid var(--line);color:var(--mute);font-size:14px;display:flex;gap:18px;flex-wrap:wrap}
</style>
</head>
<body><div class="wrap">
<header><a class="logo" href="https://tihub.space">TiHub<b>MCP</b></a><a class="btn" href="${CONTACT.book_call}" target="_blank" rel="noopener">Talk to an engineer</a></header>
<main>
<h1>TiHub inside your AI assistant</h1>
<p class="lead">Ask ChatGPT, Claude or Cursor what your Databricks, Snowflake, Redshift, Glue or AWS bill should cost, and where the waste is. Or what Ai could take off your business. Free, no sign-up, no access to your systems.</p>
<div class="url"><code id="u">${ENDPOINT}</code><button type="button" onclick="navigator.clipboard.writeText(document.getElementById('u').textContent);this.textContent='Copied'">Copy</button></div>
<p class="note">Remote MCP server, Streamable HTTP, no authentication.</p>

<h2>Connect</h2>
<div class="grid">
  <div class="card"><h3>ChatGPT</h3><p>Settings → Apps and connectors → add a custom connector (developer mode), paste the URL, no authentication.</p></div>
  <div class="card"><h3>Claude</h3><p>Settings → Connectors → Add custom connector, paste the URL.</p></div>
  <div class="card"><h3>Claude Code</h3><pre>claude mcp add --transport http tihub ${ENDPOINT}</pre></div>
  <div class="card"><h3>Cursor, VS Code and others</h3><pre>{ "mcpServers": { "tihub": { "url": "${ENDPOINT}" } } }</pre></div>
</div>

<h2>What it can do</h2>
${groups}
<p class="note">Prices are public list prices checked ${PRICES.checked}, with the source in every answer. Estimates, not quotes: your contract and real usage change the numbers. The calculators also return read-only SQL and CLI commands to get your real inputs.</p>

<h2>Privacy</h2>
<p class="note">The calculators work only on the numbers you type and never connect to your systems. We log which tool was called and when, without IP addresses, names or emails. A request reaches the team only if you ask the assistant to send it and confirm; it goes to our inbox by email.</p>
</main>
<footer><span>© 2026 TiHub</span><a href="${CONTACT.sites.main}">tihub.space</a><a href="${CONTACT.sites.finops}">finops.tihub.space</a><a href="${CONTACT.sites.ai}">ai.tihub.space</a><a href="${CONTACT.sites.security}">security.tihub.space</a><a href="https://tihub.space/privacy">Privacy</a><a href="https://github.com/ximmit/tihub-mcp">Source code (MIT)</a><a href="https://registry.modelcontextprotocol.io/v0/servers?search=space.tihub">MCP Registry: space.tihub/tihub</a><a href="https://glama.ai/mcp/connectors/space.tihub/tihub">TiHub on Glama</a></footer>
</div></body></html>`;
}

export function robotsTxt() {
  return 'User-agent: *\nAllow: /\n';
}

export function llmsTxt() {
  return `# TiHub MCP server

> Remote MCP server (Streamable HTTP, no auth) at ${ENDPOINT}. Cloud and data cost calculators (Databricks, Snowflake, Redshift, AWS Glue, AWS), Ai-for-business tools, and TiHub services and contacts.

- [Connect page](https://mcp.tihub.space/): how to add it to ChatGPT, Claude, Claude Code and Cursor
- [TiHub](https://tihub.space): senior-only data, cloud and AI engineering team
- [FinOps](https://finops.tihub.space): cloud and data cost optimization, paid from savings
- [Ai for business](https://ai.tihub.space): Ai setup for small businesses, worldwide
`;
}

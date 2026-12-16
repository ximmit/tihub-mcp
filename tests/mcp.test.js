// End-to-end over the real MCP protocol: SDK client → web handler (same code the edge server runs), no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { handle, setLogSink } from '../server/app.js';

process.env.LEAD_DRY_RUN = '1';
const BASE = 'https://mcp.tihub.space';

async function client() {
  const c = new Client({ name: 'tihub-test', version: '0.0.1' });
  await c.connect(new StreamableHTTPClientTransport(new URL(BASE + '/mcp'), { fetch: (u, init) => handle(new Request(u, init)) }));
  return c;
}

test('tools/list: every tool is there with annotations, and instructions are sent', async () => {
  const c = await client();
  const { tools } = await c.listTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, ['ai_automation_value', 'ai_business_ideas', 'finops_aws_quick_wins', 'finops_databricks_estimate', 'finops_glue_estimate',
    'finops_redshift_compare', 'finops_snowflake_estimate', 'tihub_contact', 'tihub_request_proposal', 'tihub_services']);
  for (const t of tools) {
    assert.ok(t.description.length > 40, t.name + ' description');
    assert.ok(t.annotations, t.name + ' annotations');
    assert.equal(t.annotations.readOnlyHint, t.name !== 'tihub_request_proposal', t.name + ' readOnlyHint');
  }
  assert.match(c.getInstructions(), /never present them as guaranteed savings/);
  assert.equal(c.getServerVersion().name, 'tihub');
  await c.close();
});

test('calculators answer with numbers, prices and the next step', async () => {
  const c = await client();
  const calls = [
    ['finops_databricks_estimate', { dbus_per_month: { jobs: 10000, all_purpose: 5000, sql_serverless: 1000 }, cloud_vm_cost_per_month: 8000, all_purpose_idle_share: 0.3 }],
    ['finops_snowflake_estimate', { warehouses: [{ name: 'ETL', size: 'l', hours_per_day: 10 }, { name: 'BI', credits_per_month: 900, idle_share: 0.4 }], storage_tb: 20 }],
    ['finops_redshift_compare', { node_type: 'ra3.4xlarge', nodes: 2, busy_hours_per_day: 8, storage_tb: 10 }],
    ['finops_glue_estimate', { jobs: [{ name: 'nightly', worker_type: 'G.1X', workers: 10, minutes_per_run: 45, runs_per_month: 30 }], flex_eligible_share: 0.5 }],
    ['finops_aws_quick_wins', { ebs_gp2_gb: 20000, s3_standard_tb: 50, nat_gateways: 3, nat_gb_per_month: 15000, nat_share_to_s3_or_dynamodb: 0.6 }],
    ['ai_automation_value', { tasks: [{ name: 'Follow-ups', hours_per_week: 6, hourly_cost: 40 }, { name: 'Invoices', hours_per_week: 3, people: 2 }] }],
    ['ai_business_ideas', { industry: 'contractors' }],
    ['tihub_services', { area: 'finops' }],
    ['tihub_contact', {}],
  ];
  for (const [name, args] of calls) {
    const r = await c.callTool({ name, arguments: args });
    assert.ok(!r.isError, `${name}: ${r.content?.[0]?.text}`);
    assert.ok(r.structuredContent, name + ' structuredContent');
    const nx = r.structuredContent.next_step || r.structuredContent.contact;
    assert.ok(nx, name + ' has next_step or contact');
    if (name.startsWith('finops_')) {
      assert.ok(r.structuredContent.prices.sources.length > 0, name + ' sources');
      assert.match(r.structuredContent.prices.list_prices_checked, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(r.structuredContent.levers.length > 0, name + ' levers');
    }
  }
  await c.close();
});

test('bad input comes back as a tool error, not a crash', async () => {
  const c = await client();
  const r = await c.callTool({ name: 'finops_snowflake_estimate', arguments: { warehouses: [{ name: 'x' }] } });
  assert.ok(r.isError);
  assert.match(r.content[0].text, /size must be one of/);
  await c.close();
});

test('request_proposal needs explicit confirmation, then sends', async () => {
  const c = await client();
  const base = { name: 'Test Person', email: 'test@example.com', topic: 'finops', message: 'Our Snowflake bill doubled this year.' };
  const no = await c.callTool({ name: 'tihub_request_proposal', arguments: base }).catch((e) => ({ isError: true, content: [{ text: e.message }] }));
  assert.ok(no.isError, 'refused without confirmed_by_user');
  const yes = await c.callTool({ name: 'tihub_request_proposal', arguments: { ...base, confirmed_by_user: true } });
  assert.ok(!yes.isError, yes.content?.[0]?.text);
  assert.equal(yes.structuredContent.sent, true);
  await c.close();
});

test('pages, CORS and methods', async () => {
  const home = await handle(new Request(BASE + '/'));
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /https:\/\/mcp\.tihub\.space\/mcp/);
  assert.match(html, /finops_databricks_estimate/);
  assert.equal((await handle(new Request(BASE + '/mcp'))).status, 405);
  const pre = await handle(new Request(BASE + '/mcp', { method: 'OPTIONS' }));
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), '*');
  assert.equal((await handle(new Request(BASE + '/nope'))).status, 404);
  assert.equal((await handle(new Request(BASE + '/health'))).status, 200);
});

test('event log goes to the sink set with setLogSink, without IP addresses', async () => {
  const got = [];
  setLogSink((o) => got.push(o));
  try {
    const c = await client();
    await c.callTool({ name: 'ai_business_ideas', arguments: { industry: 'restaurants' } });
  } finally {
    setLogSink((o) => console.log(JSON.stringify(o)));
  }
  const tool = got.find((o) => o.evt === 'tool');
  assert.equal(tool.tool, 'ai_business_ideas');
  assert.deepEqual(tool.args, { industry: 'restaurants' });
  assert.ok(got.some((o) => o.evt === 'rpc'));
  assert.ok(got.every((o) => !('ip' in o)));
});

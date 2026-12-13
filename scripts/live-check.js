// Live check of the deployed server with the official MCP client: node scripts/live-check.js [url]
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const URL_ = process.argv[2] || 'https://mcp.tihub.space/mcp';
const c = new Client({ name: 'tihub-live-check', version: '1.0.0' });
await c.connect(new StreamableHTTPClientTransport(new URL(URL_)));
const { tools } = await c.listTools();
console.log('server', c.getServerVersion().name, c.getServerVersion().version, '| tools', tools.length);
const calls = [
  ['finops_databricks_estimate', { dbus_per_month: { jobs: 12000, all_purpose: 6000, sql_serverless: 1500 }, cloud_vm_cost_per_month: 9000, all_purpose_idle_share: 0.25 }],
  ['finops_snowflake_estimate', { warehouses: [{ name: 'ETL', size: 'l', hours_per_day: 10 }, { name: 'BI', size: 'm', hours_per_day: 16, idle_share: 0.4 }], storage_tb: 40 }],
  ['finops_redshift_compare', { node_type: 'ra3.4xlarge', nodes: 2, busy_hours_per_day: 9, storage_tb: 12 }],
  ['finops_glue_estimate', { jobs: [{ name: 'nightly', worker_type: 'G.2X', workers: 10, minutes_per_run: 50, runs_per_month: 30 }], flex_eligible_share: 0.5 }],
  ['finops_aws_quick_wins', { ebs_gp2_gb: 30000, s3_standard_tb: 120, s3_rarely_read_share: 0.4, nat_gateways: 3, nat_gb_per_month: 20000, nat_share_to_s3_or_dynamodb: 0.5 }],
  ['ai_business_ideas', { industry: 'restaurants' }],
  ['ai_automation_value', { tasks: [{ name: 'Inquiries', hours_per_week: 8, hourly_cost: 35 }] }],
  ['tihub_services', { area: 'finops' }],
  ['tihub_contact', {}],
];
let bad = 0;
for (const [name, args] of calls) {
  const t0 = Date.now();
  const r = await c.callTool({ name, arguments: args });
  if (r.isError) bad++;
  console.log(`${r.isError ? 'FAIL' : 'ok  '} ${name} ${Date.now() - t0}ms | ${(r.content[0].text.split('\n\n')[0] || '').replace(/\n/g, ' / ').slice(0, 150)}`);
}
await c.close();
process.exit(bad ? 1 : 0);

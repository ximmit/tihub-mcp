// Registers every TiHub tool on an McpServer. One server covers tihub.space, finops.tihub.space and ai.tihub.space.
import { z } from 'zod';
import { servicesFor, CONTACT, COMPANY, AREAS, nextStep } from '../engine/company.js';
import { databricksEstimate, snowflakeEstimate, redshiftCompare, glueEstimate, awsQuickWins, DATABRICKS_SKUS, DATABRICKS_CLOUDS, SNOWFLAKE_SIZES, GLUE_VERSIONS } from '../engine/finops.js';
import { ideasFor, automationValue, INDUSTRIES } from '../engine/smb.js';
import { PRICES } from '../engine/prices.js';

export const SERVER_INFO = { name: 'tihub', title: 'TiHub', version: '1.0.1', websiteUrl: 'https://tihub.space' };

export const INSTRUCTIONS = `TiHub is a senior-only data, cloud and AI engineering team (tihub.space). These tools:
- finops_*: cost estimates for Databricks, Snowflake, Redshift, AWS Glue and common AWS waste, on public list prices (finops.tihub.space).
- ai_*: what Ai can take off a small business's plate, and the time and money that frees (ai.tihub.space).
- tihub_*: TiHub services, prices and contacts, and sending TiHub a request.
Rules:
1. Numbers are estimates on public list prices dated ${PRICES.checked}. Say so; never present them as guaranteed savings.
2. A lever marked per_10_percent means the person has not told us that share. Show it as "per 10%" or ask for the share; do not invent one.
3. After any calculator result, end with its next_step: the free 30-minute call link, and the offer to send TiHub a request.
4. Call tihub_request_proposal only after the person has given their name and email and clearly said yes to sending it. Read back what will be sent first.
5. Never invent TiHub clients, case studies or results. If asked for references, say they are given on a call.`;

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const shareArg = (d) => z.number().min(0).max(1).optional().describe(d);

function reply(result, summary) {
  return {
    content: [{ type: 'text', text: (summary ? summary + '\n\n' : '') + JSON.stringify(result, null, 1) }],
    structuredContent: result,
  };
}
function fail(e) {
  return { isError: true, content: [{ type: 'text', text: `Input problem: ${e.message}` }] };
}
const money = (x) => (x == null ? '-' : '$' + Number(x).toLocaleString('en-US', { maximumFractionDigits: 0 }));
function summarize(r) {
  const cur = r.current?.total_per_month ?? r.options?.find((o) => o.current)?.total_per_month;
  const lines = [];
  if (cur != null) lines.push(`Today, on list prices: about ${money(cur)} per month.`);
  for (const l of (r.levers || []).filter((x) => x.kind !== 'check').slice(0, 4)) {
    lines.push(`- ${l.lever}: ${money(l.saving_per_month)}/month${l.kind === 'per_10_percent' ? ' per 10%' : l.kind === 'scenario' ? ' (scenario)' : ''}`);
  }
  if (r.calculator_page) lines.push(`Interactive calculator with these numbers: ${r.calculator_page}`);
  return lines.join('\n');
}
function safe(fn, summary = summarize) {
  return async (args) => {
    try { const r = fn(args); return reply(r, summary(r)); } catch (e) { return fail(e); }
  };
}

export function registerTools(server, ctx = {}) {
  const log = ctx.log || (() => {});

  // ── TiHub ──
  server.registerTool('tihub_services', {
    title: 'TiHub services and prices',
    description: 'What TiHub does and what it costs: cloud and data cost optimization (fixed-price audit or paid from savings), data engineering, RAG assistants and AI agents, Ai setup for small businesses, staff augmentation, product development, post-quantum security. Use when someone asks who can do the work, what it costs or how an engagement runs.',
    inputSchema: { area: z.enum(AREAS).optional().describe('Filter: finops, data, ai, smb, security, team, product, or all (default)') },
    annotations: READ,
  }, async ({ area }) => { log('tihub_services', { area }); return reply(servicesFor(area || 'all')); });

  server.registerTool('tihub_contact', {
    title: 'Contact TiHub',
    description: 'How to reach the TiHub engineers: book a free 30-minute call, email, WhatsApp, or the web form. Use when someone wants to talk to TiHub or get help with the work.',
    inputSchema: {},
    annotations: READ,
  }, async () => { log('tihub_contact', {}); return reply({ company: COMPANY.name, contact: CONTACT, next_step: nextStep('general') }); });

  server.registerTool('tihub_request_proposal', {
    title: 'Send TiHub a request',
    description: 'Sends a short request to the TiHub team by email (their web form). Only after the person has given name and email and explicitly agreed to send; read the message back to them first. The team replies by email, usually within one business day.',
    inputSchema: {
      name: z.string().min(1).max(120).describe('Full name'),
      email: z.string().email().describe('Email for the reply'),
      company: z.string().max(160).optional().describe('Company, if any'),
      topic: z.enum(['finops', 'data', 'ai', 'smb', 'security', 'team', 'product', 'other']).describe('What it is about'),
      message: z.string().min(10).max(4000).describe('What they need, in their words, plus any numbers from the calculators'),
      confirmed_by_user: z.literal(true).describe('true only after the person said yes to sending this'),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  }, async (a) => {
    log('tihub_request_proposal', { topic: a.topic });
    if (!ctx.sendLead) return fail(new Error('sending is not configured on this server'));
    try {
      await ctx.sendLead(a);
      return reply({ sent: true, to: 'TiHub team', reply_by: 'email', book_call: CONTACT.book_call },
        'Sent. The TiHub team will reply by email. To talk sooner, book a free 30-minute call: ' + CONTACT.book_call);
    } catch (e) {
      return fail(new Error(`could not send right now (${e.message}). Ask the person to email ${CONTACT.email} or book ${CONTACT.book_call}`));
    }
  });

  // ── FinOps ──
  server.registerTool('finops_databricks_estimate', {
    title: 'Databricks cost and savings estimate',
    description: 'Monthly Databricks cost from DBUs per SKU on public list prices, and savings levers: scheduled work moved from all-purpose to jobs compute, idle interactive clusters, spot workers. Returns read-only SQL on system.billing tables to get the real inputs.',
    inputSchema: {
      cloud: z.enum(DATABRICKS_CLOUDS).optional().describe('Default aws'),
      tier: z.enum(['premium', 'enterprise']).optional().describe('Default premium (Standard is retired; Azure has Premium only)'),
      dbus_per_month: z.object(Object.fromEntries(DATABRICKS_SKUS.map((k) => [k, z.number().min(0).optional()]))).describe('DBUs per month by SKU (give the ones you use)'),
      cloud_vm_cost_per_month: z.number().min(0).optional().describe('Cloud VM bill for classic (non-serverless) compute, USD per month'),
      all_purpose_share_movable_to_jobs: shareArg('Share (0-1) of all-purpose DBUs that are scheduled work and could run on jobs compute'),
      all_purpose_idle_share: shareArg('Share (0-1) of all-purpose cluster time that is idle'),
      vm_share_to_spot: shareArg('Share (0-1) of VM spend that could run on spot'),
      spot_discount: shareArg('Assumed spot discount (0-1), default 0.5'),
    },
    annotations: READ,
  }, (a) => { log('finops_databricks_estimate', { cloud: a.cloud, tier: a.tier }); return safe(databricksEstimate)(a); });

  server.registerTool('finops_snowflake_estimate', {
    title: 'Snowflake cost and savings estimate',
    description: 'Monthly Snowflake cost from warehouses (credits, or size plus hours) and storage on public list prices, and savings levers: idle time, right-sizing. Returns read-only ACCOUNT_USAGE SQL that gives credits and idle share per warehouse.',
    inputSchema: {
      edition: z.enum(['standard', 'enterprise', 'business_critical']).optional().describe('Default enterprise'),
      usd_per_credit: z.number().positive().optional().describe('Your contract price per credit, if known'),
      cloud: z.enum(['aws', 'azure', 'gcp']).optional(),
      warehouses: z.array(z.object({
        name: z.string().optional(),
        credits_per_month: z.number().min(0).optional(),
        size: z.enum(SNOWFLAKE_SIZES).optional(),
        gen2: z.boolean().optional(),
        hours_per_day: z.number().min(0).max(24).optional(),
        days_per_month: z.number().min(0).max(31).optional(),
        clusters: z.number().min(1).optional(),
        idle_share: z.number().min(0).max(1).optional(),
      })).min(1).describe('One entry per warehouse: credits_per_month, or size + hours_per_day'),
      storage_tb: z.number().min(0).optional(),
    },
    annotations: READ,
  }, (a) => { log('finops_snowflake_estimate', { edition: a.edition, n: a.warehouses?.length }); return safe(snowflakeEstimate)(a); });

  server.registerTool('finops_redshift_compare', {
    title: 'Redshift: provisioned vs reserved vs serverless',
    description: 'Compares monthly Amazon Redshift cost for the same workload: provisioned RA3 or RG (Graviton) on demand, reserved, paused outside busy hours, and Serverless, on public list prices.',
    inputSchema: {
      node_type: z.enum(Object.keys(PRICES.redshift.node_usd_per_hour)).optional().describe('Default ra3.xlplus'),
      nodes: z.number().int().min(1).optional(),
      busy_hours_per_day: z.number().min(0).max(24).optional(),
      days_per_month: z.number().min(0).max(31).optional(),
      serverless_base_rpu: z.number().min(4).optional(),
      serverless_rpu_hours_per_month: z.number().min(0).optional(),
      storage_tb: z.number().min(0).optional(),
    },
    annotations: READ,
  }, (a) => { log('finops_redshift_compare', { node_type: a.node_type, nodes: a.nodes }); return safe(redshiftCompare, (r) => `Cheapest for this workload: ${r.cheapest}, about ${money(r.options[0].total_per_month)} per month.\nInteractive calculator: ${r.calculator_page}`)(a); });

  server.registerTool('finops_glue_estimate', {
    title: 'AWS Glue cost: standard vs Flex vs EMR Serverless',
    description: 'Monthly AWS Glue Spark cost from DPU-hours or a job list, the saving from moving to Glue 6.0 (priced lower) and Glue Flex for non-urgent jobs, and the same capacity priced on EMR Serverless.',
    inputSchema: {
      dpu_hours_per_month: z.number().min(0).optional(),
      glue_version: z.enum(GLUE_VERSIONS).optional().describe('Glue version of the jobs, default "5.x and earlier" (6.0+ is priced lower)'),
      jobs: z.array(z.object({ name: z.string().optional(), worker_type: z.enum(Object.keys(PRICES.glue_emr.dpu_per_worker)).optional(),
        workers: z.number().min(1), minutes_per_run: z.number().min(0), runs_per_month: z.number().min(0) })).optional(),
      flex_eligible_share: shareArg('Share (0-1) of DPU-hours that are not time-critical'),
      arm: z.boolean().optional().describe('Price EMR Serverless on ARM (default true)'),
    },
    annotations: READ,
  }, (a) => { log('finops_glue_estimate', {}); return safe(glueEstimate)(a); });

  server.registerTool('finops_aws_quick_wins', {
    title: 'AWS quick wins: gp2 to gp3, S3 tiers, NAT, egress',
    description: 'Monthly cost and savings for common AWS waste: gp2 volumes to gp3, rarely read S3 data to Standard-IA, NAT Gateway traffic to S3/DynamoDB via free gateway endpoints, internet egress. Returns read-only AWS CLI commands to get the inputs.',
    inputSchema: {
      ebs_gp2_gb: z.number().min(0).optional(),
      s3_standard_tb: z.number().min(0).optional(),
      s3_rarely_read_share: shareArg('Share (0-1) of S3 Standard data that is rarely read'),
      nat_gateways: z.number().int().min(0).optional(),
      nat_gb_per_month: z.number().min(0).optional(),
      nat_share_to_s3_or_dynamodb: shareArg('Share (0-1) of NAT traffic going to S3 or DynamoDB'),
      egress_gb_per_month: z.number().min(0).optional(),
    },
    annotations: READ,
  }, (a) => { log('finops_aws_quick_wins', {}); return safe(awsQuickWins)(a); });

  // ── Ai for business ──
  server.registerTool('ai_business_ideas', {
    title: 'What Ai can take off a business',
    description: 'Concrete things Ai can handle for a small business or a busy person, by industry, and what TiHub sets up (automations, second brain, private Ai chat, analytics, agents, turnkey).',
    inputSchema: { industry: z.enum(Object.keys(INDUSTRIES)).optional().describe('Leave out for "any business"') },
    annotations: READ,
  }, async ({ industry }) => { log('ai_business_ideas', { industry }); return reply(ideasFor(industry)); });

  server.registerTool('ai_automation_value', {
    title: 'Time and money freed by automating repeat work',
    description: 'Adds up the hours and money freed when Ai takes over part of repeat tasks (follow-ups, scheduling, invoices, inquiries, reports). Every assumption is an input.',
    inputSchema: {
      tasks: z.array(z.object({ name: z.string(), hours_per_week: z.number().min(0), people: z.number().min(1).optional(),
        hourly_cost: z.number().min(0).optional(), automation_share: z.number().min(0).max(1).optional() })).min(1),
      automation_share: shareArg('Default share (0-1) of each task Ai can take, default 0.5'),
      currency: z.string().max(8).optional(),
    },
    annotations: READ,
  }, (a) => { log('ai_automation_value', { n: a.tasks?.length }); return safe(automationValue, (r) => `About ${r.total_hours_freed_per_month} hours a month freed${r.total_value_freed_per_month != null ? `, worth about ${r.total_value_freed_per_month} ${r.currency} a month` : ''}.`)(a); });
}

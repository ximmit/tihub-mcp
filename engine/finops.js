// FinOps calculators for finops.tihub.space and the MCP server.
// Rule: today's cost is exact arithmetic on public list prices (engine/prices.js, each with a source and a date).
// A saving is computed only from numbers the person gives us. Where we would have to guess a share
// (how much is idle, how much can move), we return the saving "per 10%" instead of inventing a share.
import { PRICES } from './prices.js';
import { nextStep } from './company.js';

const HOURS_PER_MONTH = 730;
const r2 = (x) => Math.round(x * 100) / 100;
const yearly = (m) => r2(m * 12);
const num = (x, name) => {
  if (x == null) return 0;
  if (typeof x !== 'number' || !isFinite(x) || x < 0) throw new Error(`${name} must be a number >= 0`);
  return x;
};
const share = (x, name) => {
  if (x == null) return null;
  if (typeof x !== 'number' || x < 0 || x > 1) throw new Error(`${name} must be between 0 and 1`);
  return x;
};
function lever(name, monthly, how, kind = 'computed') {
  return { lever: name, saving_per_month: r2(monthly), saving_per_year: yearly(monthly), how, kind };
}
function finish(out, sources) {
  out.levers = (out.levers || []).filter((l) => l.saving_per_month > 0 || l.kind === 'check');
  out.levers.sort((a, b) => b.saving_per_month - a.saving_per_month);
  const computed = out.levers.filter((l) => l.kind === 'computed');
  out.total_saving_per_month_from_your_inputs = r2(computed.reduce((a, l) => a + l.saving_per_month, 0));
  out.prices = { list_prices_checked: PRICES.checked, sources };
  out.disclaimer = 'Estimate on public list prices. Your contract discounts, region and real usage change the numbers; a review of your actual bill replaces this estimate.';
  out.next_step = nextStep('finops');
  return out;
}

// ───────────────────────── Databricks ─────────────────────────
export const DATABRICKS_SKUS = ['jobs', 'jobs_photon', 'all_purpose', 'all_purpose_photon', 'serverless_jobs', 'serverless_all_purpose',
  'sql_classic', 'sql_pro', 'sql_serverless', 'dlt_core', 'dlt_pro', 'dlt_advanced', 'dlt_serverless'];
const DBX_META = ['sources', 'photon_dbu_multiplier', 'regions'];
export const DATABRICKS_CLOUDS = Object.keys(PRICES.databricks).filter((k) => !DBX_META.includes(k));

export function databricksRates(cloud = 'aws', tier = 'premium') {
  const c = PRICES.databricks[cloud];
  if (!c || DBX_META.includes(cloud)) throw new Error(`cloud must be one of ${DATABRICKS_CLOUDS.join(', ')}`);
  const t = c[tier];
  if (!t) throw new Error(`tier for ${cloud} must be one of ${Object.keys(c).join(', ')} (the Standard tier is retired)`);
  return t;
}

export function databricksEstimate({ cloud = 'aws', tier = 'premium', dbus_per_month = {}, cloud_vm_cost_per_month = 0,
  all_purpose_share_movable_to_jobs = null, all_purpose_idle_share = null, vm_share_to_spot = null, spot_discount = 0.5 } = {}) {
  const rates = databricksRates(cloud, tier);
  const rows = [];
  let dbuCost = 0;
  for (const [sku, dbus] of Object.entries(dbus_per_month)) {
    if (!DATABRICKS_SKUS.includes(sku)) throw new Error(`unknown SKU ${sku}; use ${DATABRICKS_SKUS.join(', ')}`);
    if (dbus == null || dbus === 0) continue;
    num(dbus, `dbus_per_month.${sku}`);
    const rate = rates[sku];
    if (rate == null) throw new Error(`no public list price for ${sku} on ${cloud} ${tier}`);
    rows.push({ sku, dbus_per_month: dbus, usd_per_dbu: rate, cost_per_month: r2(dbus * rate) });
    dbuCost += dbus * rate;
  }
  if (!rows.length) throw new Error('dbus_per_month: give DBUs per month for at least one SKU (see how_to_get_inputs)');
  const vm = num(cloud_vm_cost_per_month, 'cloud_vm_cost_per_month');
  const out = {
    cloud, tier, region: PRICES.databricks.regions[cloud],
    current: { by_sku: rows.sort((a, b) => b.cost_per_month - a.cost_per_month), databricks_cost_per_month: r2(dbuCost),
      cloud_vm_cost_per_month: vm, total_per_month: r2(dbuCost + vm), total_per_year: yearly(dbuCost + vm) },
    levers: [],
  };
  const ap = (dbus_per_month.all_purpose || 0);
  const apPh = (dbus_per_month.all_purpose_photon || 0);
  const apDbus = ap + apPh;
  // 1. Scheduled work on all-purpose clusters → jobs compute (same work, cheaper DBU rate)
  if (apDbus > 0) {
    const diff = ap * (rates.all_purpose - rates.jobs) + apPh * ((rates.all_purpose_photon ?? rates.all_purpose) - (rates.jobs_photon ?? rates.jobs));
    const m = share(all_purpose_share_movable_to_jobs, 'all_purpose_share_movable_to_jobs');
    out.levers.push(m != null
      ? lever('Run scheduled work on jobs compute instead of all-purpose clusters', diff * m,
        `${Math.round(m * 100)}% of all-purpose DBUs moved to jobs compute: same DBUs, rate ${rates.all_purpose} → ${rates.jobs} $/DBU.`)
      : lever('Run scheduled work on jobs compute instead of all-purpose clusters', diff * 0.1,
        `Per 10% of all-purpose DBUs moved (rate ${rates.all_purpose} → ${rates.jobs} $/DBU). Tell us the share that is scheduled work to get the full number.`, 'per_10_percent'));
    // 2. Idle interactive clusters (auto-termination, cluster policies)
    const apCost = ap * rates.all_purpose + apPh * (rates.all_purpose_photon ?? rates.all_purpose);
    const vmShareOfAp = dbuCost > 0 ? vm * (apCost / dbuCost) : 0; // VM spend split in proportion to DBU spend
    const idle = share(all_purpose_idle_share, 'all_purpose_idle_share');
    out.levers.push(idle != null
      ? lever('Stop idle all-purpose clusters (auto-termination, cluster policies)', (apCost + vmShareOfAp) * idle,
        `${Math.round(idle * 100)}% of all-purpose time is idle; DBUs and the matching share of VM cost go away.`)
      : lever('Stop idle all-purpose clusters (auto-termination, cluster policies)', (apCost + vmShareOfAp) * 0.1,
        'Per 10% of all-purpose time that is idle (DBUs plus the matching share of VM cost).', 'per_10_percent'));
  }
  // 3. Spot instances for workers on classic compute (VM bill only)
  if (vm > 0) {
    const s = share(vm_share_to_spot, 'vm_share_to_spot');
    const d = share(spot_discount, 'spot_discount') ?? 0.5;
    out.levers.push(s != null
      ? lever('Spot instances for worker nodes', vm * s * d, `${Math.round(s * 100)}% of VM spend moved to spot at your assumed ${Math.round(d * 100)}% discount (cloud spot prices vary by instance and hour).`)
      : lever('Spot instances for worker nodes', vm * 0.1 * d, `Per 10% of VM spend moved to spot, at an assumed ${Math.round(d * 100)}% discount (your assumption, adjustable).`, 'per_10_percent'));
  }
  out.levers.push({ lever: 'Checks a review adds', saving_per_month: 0, saving_per_year: 0, kind: 'check',
    how: `Photon only where it pays back (same price per DBU, but ${PRICES.databricks.photon_dbu_multiplier.all_purpose}x DBUs per hour on all-purpose and up to ${PRICES.databricks.photon_dbu_multiplier.jobs_aws}x on AWS jobs), right-sized and autoscaled clusters, serverless where idle time dominates (serverless rates include the VMs), liquid clustering and file compaction, committed-use discount, tags and budgets per team.` });
  out.how_to_get_inputs = {
    dbus_by_sku_last_30_days: `SELECT billing_origin_product, sku_name, ROUND(SUM(usage_quantity), 1) AS dbus
FROM system.billing.usage
WHERE usage_unit = 'DBU' AND usage_date >= date_sub(current_date(), 30)
GROUP BY 1, 2 ORDER BY dbus DESC;`,
    list_cost_by_product_last_30_days: `SELECT u.billing_origin_product, ROUND(SUM(u.usage_quantity * lp.pricing.default), 2) AS list_usd
FROM system.billing.usage u
JOIN system.billing.list_prices lp
  ON u.sku_name = lp.sku_name AND u.cloud = lp.cloud AND u.usage_unit = lp.usage_unit
 AND u.usage_end_time >= lp.price_start_time
 AND (lp.price_end_time IS NULL OR u.usage_end_time < lp.price_end_time)
WHERE u.usage_date >= date_sub(current_date(), 30)
GROUP BY 1 ORDER BY list_usd DESC;`,
    note: 'Read-only queries on Databricks system tables. Nothing leaves your workspace unless you paste the result.',
  };
  out.calculator_page = 'https://finops.tihub.space/databricks-cost-calculator';
  return finish(out, PRICES.databricks.sources);
}

// ───────────────────────── Snowflake ─────────────────────────
export const SNOWFLAKE_SIZES = Object.keys(PRICES.snowflake.credits_per_hour);

export function snowflakeEstimate({ edition = 'enterprise', usd_per_credit = null, cloud = 'aws', warehouses = [], storage_tb = 0 } = {}) {
  const S = PRICES.snowflake;
  const price = usd_per_credit ?? S.usd_per_credit[edition];
  if (price == null) throw new Error(`edition must be one of ${Object.keys(S.usd_per_credit).join(', ')} (or give usd_per_credit from your contract)`);
  if (!Array.isArray(warehouses) || !warehouses.length) throw new Error('warehouses: give at least one warehouse (credits_per_month, or size + hours_per_day)');
  const rows = warehouses.map((w, i) => {
    const name = w.name || `warehouse_${i + 1}`;
    let credits;
    if (w.credits_per_month != null) credits = num(w.credits_per_month, `${name}.credits_per_month`);
    else {
      const size = String(w.size || '').toLowerCase();
      const base = S.credits_per_hour[size];
      if (base == null) throw new Error(`${name}: size must be one of ${SNOWFLAKE_SIZES.join(', ')}`);
      const mult = w.gen2 ? (S.gen2_multiplier[cloud] ?? null) : 1;
      if (mult == null) throw new Error(`${name}: no published Gen2 multiplier for ${cloud}`);
      if (w.gen2 && SNOWFLAKE_SIZES.indexOf(size) > SNOWFLAKE_SIZES.indexOf(S.gen2_max_size)) throw new Error(`${name}: Gen2 warehouses go up to ${S.gen2_max_size.toUpperCase()}`);
      credits = base * mult * num(w.hours_per_day ?? 24, `${name}.hours_per_day`) * num(w.days_per_month ?? 30.4, `${name}.days_per_month`) * (w.clusters ?? 1);
    }
    return { name, size: w.size || null, credits_per_month: r2(credits), cost_per_month: r2(credits * price), idle_share: share(w.idle_share, `${name}.idle_share`) };
  }).sort((a, b) => b.cost_per_month - a.cost_per_month);
  const compute = rows.reduce((a, x) => a + x.cost_per_month, 0);
  const storage = num(storage_tb, 'storage_tb') * S.storage_usd_per_tb_month;
  const out = {
    edition: usd_per_credit ? 'your contract price' : edition, usd_per_credit: price, price_basis: S.region,
    current: { warehouses: rows, compute_cost_per_month: r2(compute), storage_cost_per_month: r2(storage),
      total_per_month: r2(compute + storage), total_per_year: yearly(compute + storage) },
    levers: [],
  };
  const withIdle = rows.filter((x) => x.idle_share != null);
  if (withIdle.length) {
    const m = withIdle.reduce((a, x) => a + x.cost_per_month * x.idle_share, 0);
    out.levers.push(lever('Cut idle warehouse time (auto-suspend 60 s, fewer always-on warehouses)', m,
      'Idle share per warehouse as you gave it; idle credits go away. ' + withIdle.map((x) => `${x.name}: ${Math.round(x.idle_share * 100)}%`).join(', ')));
  } else {
    out.levers.push(lever('Cut idle warehouse time (auto-suspend 60 s, fewer always-on warehouses)', compute * 0.1,
      'Per 10% of warehouse time that is idle. The idle-share query in how_to_get_inputs gives the real number.', 'per_10_percent'));
  }
  const top = rows[0];
  if (top && top.size && SNOWFLAKE_SIZES.indexOf(String(top.size).toLowerCase()) > 0) {
    out.levers.push(lever(`Right-size ${top.name} one size down, if its queries still meet their deadline`, top.cost_per_month * 0.5,
      'One size down halves credits per hour. Only worth it when the workload fits: a review checks query times and queueing first.', 'scenario'));
  }
  out.levers.push({ lever: 'Checks a review adds', saving_per_month: 0, saving_per_year: 0, kind: 'check',
    how: `Gen2 warehouses use ${S.gen2_multiplier.aws}x credits per hour on AWS (${S.gen2_multiplier.azure}x on Azure): worth it only where queries finish that much faster. Expensive and repeated queries, clustering and search optimization that do not pay back, Time Travel retention and transient tables, serverless features (tasks, Snowpipe, materialized views), resource monitors and budgets, capacity contract.` });
  out.how_to_get_inputs = {
    credits_by_warehouse_last_30_days: `SELECT warehouse_name, ROUND(SUM(credits_used), 1) AS credits
FROM snowflake.account_usage.warehouse_metering_history
WHERE start_time >= DATEADD(day, -30, CURRENT_TIMESTAMP())
GROUP BY 1 ORDER BY credits DESC;`,
    idle_share_by_warehouse_last_30_days: `WITH m AS (
  SELECT warehouse_name, SUM(credits_used_compute) AS c
  FROM snowflake.account_usage.warehouse_metering_history
  WHERE start_time >= DATEADD(day, -30, CURRENT_TIMESTAMP()) GROUP BY 1),
q AS (
  SELECT warehouse_name, SUM(credits_attributed_compute) AS a
  FROM snowflake.account_usage.query_attribution_history
  WHERE start_time >= DATEADD(day, -30, CURRENT_TIMESTAMP()) GROUP BY 1)
SELECT m.warehouse_name, ROUND(m.c, 1) AS credits,
       ROUND(1 - COALESCE(q.a, 0) / NULLIF(m.c, 0), 2) AS idle_share
FROM m LEFT JOIN q USING (warehouse_name) ORDER BY credits DESC;`,
    note: 'Read-only ACCOUNT_USAGE views (needs a role with access to the SNOWFLAKE database). Nothing leaves your account unless you paste the result.',
  };
  out.calculator_page = 'https://finops.tihub.space/snowflake-cost-calculator';
  return finish(out, S.sources);
}

// ───────────────────────── Redshift ─────────────────────────
export function redshiftCompare({ node_type = 'ra3.xlplus', nodes = 2, busy_hours_per_day = 24, days_per_month = 30.4,
  serverless_base_rpu = null, serverless_rpu_hours_per_month = null, storage_tb = 0 } = {}) {
  const R = PRICES.redshift;
  const hourly = R.node_usd_per_hour[node_type];
  if (hourly == null) throw new Error(`node_type must be one of ${Object.keys(R.node_usd_per_hour).join(', ')}`);
  num(nodes, 'nodes'); num(busy_hours_per_day, 'busy_hours_per_day');
  const storage = num(storage_tb, 'storage_tb') * 1024 * R.rms_usd_per_gb_month;
  const options = [];
  options.push({ option: `Provisioned ${nodes} × ${node_type}, on demand, always on`, compute_per_month: r2(nodes * hourly * HOURS_PER_MONTH), current: true });
  for (const [term, eff] of Object.entries(R.reserved_effective_usd_per_hour[node_type] || {})) {
    options.push({ option: `Provisioned ${nodes} × ${node_type}, reserved ${term}`, compute_per_month: r2(nodes * eff * HOURS_PER_MONTH) });
  }
  if (busy_hours_per_day < 24) {
    options.push({ option: `Provisioned ${nodes} × ${node_type}, on demand, paused outside ${busy_hours_per_day} busy hours a day`,
      compute_per_month: r2(nodes * hourly * busy_hours_per_day * days_per_month), note: 'Only if nothing needs the cluster while paused.' });
  }
  const RG = { 'ra3.large': 'rg.large', 'ra3.xlplus': 'rg.xlarge', 'ra3.4xlarge': 'rg.4xlarge', 'ra3.16xlarge': 'rg.12xlarge' }[node_type];
  if (RG) {
    options.push({ option: `Provisioned ${nodes} × ${RG} (Graviton, current generation), on demand, always on`, compute_per_month: r2(nodes * R.node_usd_per_hour[RG] * HOURS_PER_MONTH),
      note: 'AWS prices RG about 30% below RA3 per vCPU and recommends it over RA3. Check sizing on your workload before switching.' });
  }
  // AWS publishes no node-to-RPU mapping. Our labelled assumption: the same memory (1 RPU = 16 GB per AWS),
  // rounded up to an allowed base capacity (4, then steps of 8).
  const memGb = nodes * R.node_memory_gib[node_type];
  const sameMem = Math.min(R.serverless_max_base_rpu, Math.max(R.serverless_min_base_rpu, memGb / R.serverless_memory_gb_per_rpu <= 4 ? 4 : Math.ceil(memGb / R.serverless_memory_gb_per_rpu / 8) * 8));
  const base = serverless_base_rpu ?? sameMem;
  const rpuHours = serverless_rpu_hours_per_month ?? base * busy_hours_per_day * days_per_month;
  options.push({ option: `Serverless at ${base} RPU`, compute_per_month: r2(rpuHours * R.serverless_usd_per_rpu_hour),
    note: serverless_rpu_hours_per_month != null ? 'From your RPU-hours.'
      : (serverless_base_rpu != null ? `Assumes ${base} RPU during busy hours and idle otherwise.`
        : `Our assumption: ${base} RPU matches the cluster's ${memGb} GiB of memory (AWS: 1 RPU = 16 GB; AWS publishes no node-to-RPU mapping), running during busy hours and idle otherwise. Real RPU use scales with queries.`) });
  options.forEach((o) => { o.storage_per_month = r2(storage); o.total_per_month = r2(o.compute_per_month + storage); o.total_per_year = yearly(o.total_per_month); });
  options.sort((a, b) => a.total_per_month - b.total_per_month);
  const now = options.find((o) => o.current);
  const best = options[0];
  const out = {
    options,
    cheapest: best.option,
    levers: best !== now ? [lever(`Switch to: ${best.option}`, now.total_per_month - best.total_per_month,
      `Compared with ${now.option}. Check workload fit (concurrency, latency, pause windows) before switching.`, 'scenario')] : [],
    how_to_get_inputs: {
      busy_hours_last_7_days: `SELECT COUNT(DISTINCT DATE_TRUNC('hour', start_time)) AS busy_hours_7d
FROM sys_query_history
WHERE start_time >= DATEADD(day, -7, GETDATE()) AND user_id > 1;`,
      note: 'Divide by 7 for busy hours per day. Read-only system view.',
    },
  };
  out.calculator_page = 'https://finops.tihub.space/redshift-cost-calculator';
  return finish(out, R.sources);
}

// ───────────────────────── Glue vs Flex vs EMR Serverless ─────────────────────────
export const GLUE_VERSIONS = Object.keys(PRICES.glue_emr.glue_usd_per_dpu_hour);

export function glueEstimate({ dpu_hours_per_month = null, jobs = [], glue_version = '5.x and earlier', flex_eligible_share = null, arm = true } = {}) {
  const G = PRICES.glue_emr;
  const rate = G.glue_usd_per_dpu_hour[glue_version];
  const flexRate = G.glue_flex_usd_per_dpu_hour[glue_version];
  if (rate == null) throw new Error(`glue_version must be one of ${GLUE_VERSIONS.join(', ')}`);
  let dpuh = dpu_hours_per_month;
  const rows = [];
  if (dpuh == null) {
    if (!jobs.length) throw new Error('give dpu_hours_per_month, or jobs [{name, worker_type, workers, minutes_per_run, runs_per_month}]');
    dpuh = 0;
    for (const j of jobs) {
      const per = G.dpu_per_worker[j.worker_type || 'G.1X'];
      if (per == null) throw new Error(`worker_type must be one of ${Object.keys(G.dpu_per_worker).join(', ')}`);
      const billedMin = Math.max(num(j.minutes_per_run, 'minutes_per_run'), G.glue_min_billed_minutes);
      const h = per * num(j.workers, 'workers') * (billedMin / 60) * num(j.runs_per_month, 'runs_per_month');
      rows.push({ job: j.name || j.worker_type || 'G.1X', dpu_hours_per_month: r2(h), cost_per_month: r2(h * rate) });
      dpuh += h;
    }
  }
  num(dpuh, 'dpu_hours_per_month');
  const glue = dpuh * rate;
  // One Glue DPU = 4 vCPU and 16 GB memory. EMR Serverless bills vCPU-hours and GB-hours.
  const emrRate = arm ? (4 * G.emr_serverless_usd_per_vcpu_hour_arm + 16 * G.emr_serverless_usd_per_gb_hour_arm)
    : (4 * G.emr_serverless_usd_per_vcpu_hour_x86 + 16 * G.emr_serverless_usd_per_gb_hour_x86);
  const emr = dpuh * emrRate;
  const out = {
    glue_version, region: G.region,
    current: { jobs: rows, dpu_hours_per_month: r2(dpuh), usd_per_dpu_hour: rate, total_per_month: r2(glue), total_per_year: yearly(glue) },
    comparison: { emr_serverless_same_capacity_per_month: r2(emr), emr_architecture: arm ? 'ARM (Graviton)' : 'x86',
      note: 'Same vCPU and memory for the same hours, standard (not Flex) EMR Serverless rates. EMR Serverless needs more setup (images, permissions, job submission).' },
    levers: [],
  };
  if (glue_version === '5.x and earlier') {
    const g6 = G.glue_usd_per_dpu_hour['6.0+ Graviton'];
    out.levers.push(lever('Move jobs to Glue 6.0 on Graviton workers', dpuh * (rate - g6),
      `Glue 6.0+ is priced lower: ${rate} → ${G.glue_usd_per_dpu_hour['6.0+']} $/DPU-hour, ${g6} on Graviton. Needs a test run of each job on the newer Spark version.`, 'scenario'));
  }
  const f = share(flex_eligible_share, 'flex_eligible_share');
  const flexDiff = dpuh * (rate - flexRate);
  out.levers.push(f != null
    ? lever('Run non-urgent jobs with Glue Flex', flexDiff * f, `${Math.round(f * 100)}% of DPU-hours are not time-critical and move to Flex (${rate} → ${flexRate} $/DPU-hour).`)
    : lever('Run non-urgent jobs with Glue Flex', flexDiff * 0.1, `Per 10% of DPU-hours moved to Flex (${rate} → ${flexRate} $/DPU-hour).`, 'per_10_percent'));
  if (emr < glue) out.levers.push(lever('Move heavy Spark jobs to EMR Serverless', glue - emr, 'Same capacity priced on EMR Serverless. Worth it for large, steady jobs; small jobs rarely pay back the migration.', 'scenario'));
  out.levers.push({ lever: 'Checks a review adds', saving_per_month: 0, saving_per_year: 0, kind: 'check',
    how: 'Right number and size of workers, auto scaling, job bookmarks to avoid reprocessing, small-file compaction, partition pruning, EMR Serverless Flex for executors.' });
  out.how_to_get_inputs = {
    cost_explorer_cli: `aws ce get-cost-and-usage --time-period Start=$(date -v-30d +%F),End=$(date +%F) \\
  --granularity MONTHLY --metrics UsageQuantity UnblendedCost \\
  --filter '{"Dimensions":{"Key":"SERVICE","Values":["AWS Glue"]}}' \\
  --group-by Type=DIMENSION,Key=USAGE_TYPE`,
    note: 'Usage types ending in DPU-Hour are your DPU-hours. On Linux use date -d "-30 days" +%F. Glue version per job: aws glue get-jobs --query "Jobs[].[Name,GlueVersion]".',
  };
  out.calculator_page = 'https://finops.tihub.space/aws-glue-cost-calculator';
  return finish(out, G.sources);
}

// ───────────────────────── AWS quick wins ─────────────────────────
export function awsQuickWins({ ebs_gp2_gb = 0, s3_standard_tb = 0, s3_rarely_read_share = null, nat_gateways = 0, nat_gb_per_month = 0,
  nat_share_to_s3_or_dynamodb = null, egress_gb_per_month = 0 } = {}) {
  const A = PRICES.aws_general;
  const out = { current: {}, levers: [] };
  const gp2 = num(ebs_gp2_gb, 'ebs_gp2_gb');
  if (gp2 > 0) {
    out.current.ebs_gp2_per_month = r2(gp2 * A.ebs_gp2_usd_per_gb_month);
    out.levers.push(lever('Convert gp2 volumes to gp3', gp2 * (A.ebs_gp2_usd_per_gb_month - A.ebs_gp3_usd_per_gb_month),
      `${gp2} GB at ${A.ebs_gp2_usd_per_gb_month} → ${A.ebs_gp3_usd_per_gb_month} $/GB-month. Online change, no downtime. Volumes over 1 TB that rely on gp2's higher baseline IOPS need extra gp3 IOPS, which reduces this.`));
  }
  const s3tb = num(s3_standard_tb, 's3_standard_tb');
  if (s3tb > 0) {
    out.current.s3_standard_per_month = r2(s3tb * 1024 * A.s3_standard_usd_per_gb_month);
    const sh = share(s3_rarely_read_share, 's3_rarely_read_share');
    const diff = s3tb * 1024 * (A.s3_standard_usd_per_gb_month - A.s3_standard_ia_usd_per_gb_month);
    out.levers.push(sh != null
      ? lever('Lifecycle rarely read S3 data to Standard-IA', diff * sh, `${Math.round(sh * 100)}% of Standard data is rarely read. Minus retrieval fees (${A.s3_standard_ia_retrieval_usd_per_gb} $/GB read), 30-day minimum and 128 KB minimum object size.`)
      : lever('Lifecycle rarely read S3 data to Standard-IA', diff * 0.1, 'Per 10% of Standard data that is rarely read, before retrieval fees.', 'per_10_percent'));
  }
  const natN = num(nat_gateways, 'nat_gateways');
  const natGb = num(nat_gb_per_month, 'nat_gb_per_month');
  if (natN > 0 || natGb > 0) {
    out.current.nat_gateway_per_month = r2(natN * A.nat_usd_per_hour * HOURS_PER_MONTH + natGb * A.nat_usd_per_gb);
    const s = share(nat_share_to_s3_or_dynamodb, 'nat_share_to_s3_or_dynamodb');
    out.levers.push(s != null
      ? lever('Send S3 and DynamoDB traffic through free gateway endpoints instead of NAT', natGb * s * A.nat_usd_per_gb, `${Math.round(s * 100)}% of NAT traffic goes to S3 or DynamoDB; gateway endpoints carry it with no processing fee.`)
      : lever('Send S3 and DynamoDB traffic through free gateway endpoints instead of NAT', natGb * 0.1 * A.nat_usd_per_gb, 'Per 10% of NAT traffic that is S3 or DynamoDB.', 'per_10_percent'));
  }
  const eg = num(egress_gb_per_month, 'egress_gb_per_month');
  if (eg > 0) out.current.internet_egress_per_month_approx = r2(Math.max(0, eg - A.egress_free_gb_per_month) * A.egress_usd_per_gb_first_tier);
  out.current.total_per_month = r2(Object.values(out.current).reduce((a, x) => a + x, 0));
  out.levers.push({ lever: 'Checks a review adds', saving_per_month: 0, saving_per_year: 0, kind: 'check',
    how: `Savings Plans and reserved capacity coverage (AWS states up to ${A.compute_savings_plans_max_discount_pct}% for Compute Savings Plans), idle and oversized instances, unattached volumes and old snapshots, log retention, cross-AZ traffic.` });
  out.how_to_get_inputs = {
    gp2_total_gb: `aws ec2 describe-volumes --filters Name=volume-type,Values=gp2 --query 'sum(Volumes[].Size)'`,
    nat_gb_last_30_days: `aws ce get-cost-and-usage --time-period Start=$(date -v-30d +%F),End=$(date +%F) --granularity MONTHLY \\
  --metrics UsageQuantity UnblendedCost --filter '{"Dimensions":{"Key":"SERVICE","Values":["EC2 - Other"]}}' \\
  --group-by Type=DIMENSION,Key=USAGE_TYPE`,
    note: 'Read-only AWS CLI calls. Usage types ending in NatGateway-Bytes are GB processed by NAT; describe-volumes runs per region.',
  };
  out.calculator_page = 'https://finops.tihub.space/aws-cost-savings-calculator';
  return finish(out, A.sources);
}

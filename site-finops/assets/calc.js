// TiHub cost calculators (finops.tihub.space, tihub.space). The same engine as the MCP server (engine/*.js), so the
// pages and ChatGPT/Claude give the same numbers. No dependencies, no build step.
// Mount: <div data-calc data-start="snowflake" data-tools="databricks,snowflake,redshift,glue,aws"></div> (+ calc.css).
// The widget draws its own shell. "Send us this estimate" fills #contact textarea[name=message] if the page has one,
// otherwise it opens an email with the estimate.
import { PRICES } from './engine/prices.js';
import { CONTACT } from './engine/company.js';
import { databricksEstimate, snowflakeEstimate, redshiftCompare, glueEstimate, awsQuickWins, SNOWFLAKE_SIZES, DATABRICKS_CLOUDS, GLUE_VERSIONS } from './engine/finops.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const usd = (x) => (x == null ? '–' : '$' + Math.round(x).toLocaleString('en-US'));
const track = (n, d) => { try { if (typeof window.pulse === 'function') window.pulse(n, d || {}); } catch (e) { /* never breaks the page */ } };

// Field kinds: num (plain number), pct (0-100 shown, 0-1 passed), sel (select), chk (checkbox)
const DBX_MAIN = [['jobs', 'Jobs compute'], ['all_purpose', 'All-purpose compute'], ['sql_serverless', 'SQL Serverless'], ['sql_pro', 'SQL Pro'], ['serverless_jobs', 'Serverless jobs'], ['dlt_pro', 'Lakeflow / DLT Pro']];
const DBX_MORE = [['jobs_photon', 'Jobs Photon'], ['all_purpose_photon', 'All-purpose Photon'], ['sql_classic', 'SQL Classic'], ['serverless_all_purpose', 'Serverless notebooks'], ['dlt_core', 'Lakeflow / DLT Core'], ['dlt_advanced', 'Lakeflow / DLT Advanced'], ['dlt_serverless', 'Lakeflow serverless']];

const TOOLS = {
  databricks: {
    title: 'Databricks', fn: databricksEstimate,
    fields: [
      ['cloud', 'sel', 'Cloud', { options: DATABRICKS_CLOUDS }],
      ['tier', 'sel', 'Tier', { options: (v) => Object.keys(PRICES.databricks[v.cloud || 'aws']), def: 'premium' }],
      ...DBX_MAIN.map(([k, l]) => [`dbu.${k}`, 'num', `${l}, DBUs / month`]),
      { more: 'More SKUs', fields: DBX_MORE.map(([k, l]) => [`dbu.${k}`, 'num', `${l}, DBUs / month`]) },
      ['cloud_vm_cost_per_month', 'num', 'Cloud VM bill for classic compute, $ / month'],
      ['all_purpose_share_movable_to_jobs', 'pct', 'All-purpose DBUs that are scheduled work, %'],
      ['all_purpose_idle_share', 'pct', 'All-purpose cluster time that is idle, %'],
      ['vm_share_to_spot', 'pct', 'VM spend that could run on spot, %'],
      ['spot_discount', 'pct', 'Assumed spot discount, %', { placeholder: '50' }],
    ],
    example: { cloud: 'aws', tier: 'premium', 'dbu.jobs': 12000, 'dbu.all_purpose': 6000, 'dbu.sql_serverless': 1500, cloud_vm_cost_per_month: 9000, all_purpose_idle_share: 25 },
    args(v) {
      const dbus = {};
      for (const [k, val] of Object.entries(v)) if (k.startsWith('dbu.') && val != null) dbus[k.slice(4)] = val;
      return { cloud: v.cloud, tier: v.tier, dbus_per_month: dbus, cloud_vm_cost_per_month: v.cloud_vm_cost_per_month ?? 0,
        all_purpose_share_movable_to_jobs: v.all_purpose_share_movable_to_jobs, all_purpose_idle_share: v.all_purpose_idle_share,
        vm_share_to_spot: v.vm_share_to_spot, spot_discount: v.spot_discount ?? 0.5 };
    },
  },
  snowflake: {
    title: 'Snowflake', fn: snowflakeEstimate,
    fields: [
      ['edition', 'sel', 'Edition', { options: Object.keys(PRICES.snowflake.usd_per_credit), def: 'enterprise' }],
      ['usd_per_credit', 'num', 'Your contract price per credit, $ (optional)'],
      ['storage_tb', 'num', 'Storage, TB'],
      { rows: 'warehouses', label: 'Warehouses', add: 'Add a warehouse', cols: [
        ['name', 'text', 'Name'], ['size', 'sel', 'Size', { options: SNOWFLAKE_SIZES }], ['hours_per_day', 'num', 'Running hours / day'],
        ['credits_per_month', 'num', 'or credits / month'], ['idle_share', 'pct', 'Idle, %']] },
    ],
    example: { edition: 'enterprise', storage_tb: 40, warehouses: [{ name: 'ETL', size: 'l', hours_per_day: 10 }, { name: 'BI', size: 'm', hours_per_day: 16, idle_share: 40 }] },
    args: (v) => ({ edition: v.edition, usd_per_credit: v.usd_per_credit, storage_tb: v.storage_tb ?? 0,
      warehouses: (v.warehouses || []).filter((w) => w.credits_per_month != null || w.hours_per_day != null) }),
  },
  redshift: {
    title: 'Redshift', fn: redshiftCompare,
    fields: [
      ['node_type', 'sel', 'Node type', { options: Object.keys(PRICES.redshift.node_usd_per_hour), def: 'ra3.xlplus' }],
      ['nodes', 'num', 'Nodes', { placeholder: '2' }],
      ['busy_hours_per_day', 'num', 'Busy hours per day', { placeholder: '24' }],
      ['storage_tb', 'num', 'Managed storage, TB'],
      ['serverless_base_rpu', 'num', 'Serverless base RPU (optional)'],
      ['serverless_rpu_hours_per_month', 'num', 'Serverless RPU-hours / month, if known'],
    ],
    example: { node_type: 'ra3.4xlarge', nodes: 2, busy_hours_per_day: 9, storage_tb: 12 },
    args: (v) => ({ node_type: v.node_type, nodes: v.nodes ?? 2, busy_hours_per_day: v.busy_hours_per_day ?? 24, storage_tb: v.storage_tb ?? 0,
      serverless_base_rpu: v.serverless_base_rpu, serverless_rpu_hours_per_month: v.serverless_rpu_hours_per_month }),
  },
  glue: {
    title: 'AWS Glue', fn: glueEstimate,
    fields: [
      ['glue_version', 'sel', 'Glue version of the jobs', { options: GLUE_VERSIONS }],
      ['dpu_hours_per_month', 'num', 'DPU-hours / month (or describe jobs below)'],
      { rows: 'jobs', label: 'Jobs', add: 'Add a job', cols: [
        ['name', 'text', 'Name'], ['worker_type', 'sel', 'Worker', { options: Object.keys(PRICES.glue_emr.dpu_per_worker) }], ['workers', 'num', 'Workers'],
        ['minutes_per_run', 'num', 'Minutes / run'], ['runs_per_month', 'num', 'Runs / month']] },
      ['flex_eligible_share', 'pct', 'DPU-hours that are not time-critical, %'],
      ['arm', 'chk', 'Price EMR Serverless on ARM (Graviton)', { def: true }],
    ],
    example: { jobs: [{ name: 'nightly', worker_type: 'G.2X', workers: 10, minutes_per_run: 50, runs_per_month: 30 }, { name: 'hourly', worker_type: 'G.1X', workers: 4, minutes_per_run: 8, runs_per_month: 720 }], flex_eligible_share: 50, arm: true },
    args: (v) => ({ glue_version: v.glue_version, dpu_hours_per_month: v.dpu_hours_per_month, jobs: (v.jobs || []).filter((j) => j.workers != null && j.minutes_per_run != null && j.runs_per_month != null),
      flex_eligible_share: v.flex_eligible_share, arm: v.arm !== false }),
  },
  aws: {
    title: 'AWS quick wins', fn: awsQuickWins,
    fields: [
      ['ebs_gp2_gb', 'num', 'gp2 volumes, GB'],
      ['s3_standard_tb', 'num', 'S3 Standard, TB'],
      ['s3_rarely_read_share', 'pct', 'S3 data that is rarely read, %'],
      ['nat_gateways', 'num', 'NAT Gateways'],
      ['nat_gb_per_month', 'num', 'NAT data processed, GB / month'],
      ['nat_share_to_s3_or_dynamodb', 'pct', 'NAT traffic going to S3 or DynamoDB, %'],
      ['egress_gb_per_month', 'num', 'Internet egress, GB / month'],
    ],
    example: { ebs_gp2_gb: 30000, s3_standard_tb: 120, s3_rarely_read_share: 40, nat_gateways: 3, nat_gb_per_month: 20000, nat_share_to_s3_or_dynamodb: 50 },
    args: (v) => v,
  },
};

// ── Rendering of inputs ──
function fieldHtml([key, kind, label, opt = {}], values, prefix = '') {
  const id = `f-${prefix}${key.replace(/\W/g, '_')}`;
  const val = values[key];
  if (kind === 'sel') {
    const opts = typeof opt.options === 'function' ? opt.options(values) : opt.options;
    const cur = val ?? opt.def ?? opts[0];
    return `<label class="cf"><span>${esc(label)}</span><select id="${id}" data-k="${key}" data-kind="sel">${opts.map((o) => `<option${o === cur ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  }
  if (kind === 'chk') {
    const on = val ?? opt.def ?? false;
    return `<label class="cf chk"><input id="${id}" type="checkbox" data-k="${key}" data-kind="chk"${on ? ' checked' : ''}><span>${esc(label)}</span></label>`;
  }
  if (kind === 'text') return `<label class="cf"><span>${esc(label)}</span><input id="${id}" type="text" data-k="${key}" data-kind="text" value="${esc(val ?? '')}" maxlength="40"></label>`;
  return `<label class="cf"><span>${esc(label)}</span><input id="${id}" type="number" inputmode="decimal" min="0" ${kind === 'pct' ? 'max="100"' : ''} step="any" data-k="${key}" data-kind="${kind}" value="${val ?? ''}" placeholder="${esc(opt.placeholder ?? '')}"></label>`;
}

function rowsHtml(spec, values) {
  const rows = values[spec.rows]?.length ? values[spec.rows] : [{}];
  return `<div class="crows" data-rows="${spec.rows}"><div class="crows-h">${esc(spec.label)}</div>${rows.map((r, i) => `
    <div class="crow" data-i="${i}">${spec.cols.map((c) => fieldHtml(c, r, `${spec.rows}${i}_`)).join('')}
      <button type="button" class="cdel" data-del="${i}" aria-label="Remove">×</button></div>`).join('')}
    <button type="button" class="btn btn-w btn-sm" data-add="${spec.rows}">+ ${esc(spec.add)}</button></div>`;
}

function formHtml(tool, values) {
  return tool.fields.map((f) => {
    if (Array.isArray(f)) return fieldHtml(f, values);
    if (f.more) return `<details class="cmore"><summary>${esc(f.more)}</summary><div class="cgrid">${f.fields.map((x) => fieldHtml(x, values)).join('')}</div></details>`;
    if (f.rows) return rowsHtml(f, values);
    return '';
  }).join('');
}

function readValue(el) {
  const kind = el.dataset.kind;
  if (kind === 'chk') return el.checked;
  if (kind === 'sel' || kind === 'text') return el.value || undefined;
  if (el.value === '') return undefined;
  const n = Number(el.value);
  if (!isFinite(n)) return undefined;
  return kind === 'pct' ? Math.min(Math.max(n, 0), 100) : n; // form values stay in display units (%)
}

// Percent fields are shown 0-100 and passed to the engine as 0-1.
function pctKeys(tool) {
  const top = new Set(); const rows = {};
  for (const f of tool.fields) {
    if (Array.isArray(f)) { if (f[1] === 'pct') top.add(f[0]); }
    else if (f.more) f.fields.forEach((x) => { if (x[1] === 'pct') top.add(x[0]); });
    else if (f.rows) rows[f.rows] = new Set(f.cols.filter((c) => c[1] === 'pct').map((c) => c[0]));
  }
  return { top, rows };
}
function toModel(tool, v) {
  const { top, rows } = pctKeys(tool);
  const m = {};
  for (const [k, x] of Object.entries(v)) {
    if (rows[k]) m[k] = x.map((r) => Object.fromEntries(Object.entries(r).map(([rk, rv]) => [rk, rows[k].has(rk) ? rv / 100 : rv])));
    else m[k] = top.has(k) ? x / 100 : x;
  }
  return m;
}

function readForm(form) {
  const v = {};
  $$(':scope > .cgrid [data-k], :scope > .cgrid details [data-k]', form).forEach((el) => {
    if (el.closest('.crow')) return;
    const x = readValue(el); if (x !== undefined) v[el.dataset.k] = x;
  });
  $$('.crows', form).forEach((box) => {
    v[box.dataset.rows] = $$('.crow', box).map((row) => {
      const r = {}; $$('[data-k]', row).forEach((el) => { const x = readValue(el); if (x !== undefined) r[el.dataset.k] = x; }); return r;
    });
  });
  return v;
}

// Values for the form from an example: pct fields are given as 0-100 in examples.
function exampleValues(tool) { return JSON.parse(JSON.stringify(tool.example)); }

// ── Rendering of results ──
function resultHtml(r) {
  const parts = [];
  if (r.options) {
    parts.push(`<table class="ct"><thead><tr><th>Option</th><th>Per month</th><th>Per year</th></tr></thead><tbody>${r.options.map((o, i) =>
      `<tr${i === 0 ? ' class="best"' : ''}><td>${esc(o.option)}${o.note ? `<small>${esc(o.note)}</small>` : ''}</td><td>${usd(o.total_per_month)}</td><td>${usd(o.total_per_year)}</td></tr>`).join('')}</tbody></table>`);
  } else if (r.current) {
    const total = r.current.total_per_month;
    parts.push(`<div class="cnow"><span>Today, on list prices</span><b>${usd(total)}</b><em>per month · ${usd(total * 12)} per year</em></div>`);
  }
  const levers = (r.levers || []).filter((l) => l.kind !== 'check');
  if (levers.length) {
    parts.push(`<table class="ct"><thead><tr><th>Lever</th><th>Saving / month</th><th>Saving / year</th></tr></thead><tbody>${levers.map((l) =>
      `<tr><td>${esc(l.lever)}<small>${esc(l.how)}</small></td><td>${usd(l.saving_per_month)}${l.kind === 'per_10_percent' ? '<i class="k">per 10%</i>' : l.kind === 'scenario' ? '<i class="k">scenario</i>' : ''}</td><td>${usd(l.saving_per_year)}</td></tr>`).join('')}</tbody></table>`);
  }
  const check = (r.levers || []).find((l) => l.kind === 'check');
  if (check) parts.push(`<p class="ccheck"><b>A review also checks:</b> ${esc(check.how)}</p>`);
  if (r.how_to_get_inputs) {
    const q = Object.entries(r.how_to_get_inputs).filter(([k]) => k !== 'note');
    parts.push(`<details class="csql"><summary>Get your real numbers (read-only)</summary>${q.map(([k, s]) =>
      `<div class="cq"><div class="cqh"><span>${esc(k.replace(/_/g, ' '))}</span><button type="button" class="btn btn-w btn-sm" data-copy>Copy</button></div><pre>${esc(s)}</pre></div>`).join('')}<p class="note">${esc(r.how_to_get_inputs.note || '')}</p></details>`);
  }
  parts.push(`<p class="note">${esc(r.disclaimer)} Prices checked ${esc(r.prices.list_prices_checked)}: ${r.prices.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(' · ')}.</p>`);
  return parts.join('');
}

function summaryText(name, r) {
  const lines = [`${TOOLS[name].title} estimate from finops.tihub.space:`];
  if (r.options) lines.push(...r.options.map((o) => `- ${o.option}: ${usd(o.total_per_month)}/month`));
  else if (r.current) lines.push(`- Today: ${usd(r.current.total_per_month)}/month`);
  for (const l of (r.levers || []).filter((x) => x.kind !== 'check')) lines.push(`- ${l.lever}: ${usd(l.saving_per_month)}/month${l.kind === 'per_10_percent' ? ' per 10%' : ''}`);
  return lines.join('\n');
}

// ── Wiring ──
function shellHtml(names, start) {
  const tabs = names.map((k) => `<button type="button" role="tab" data-tool="${k}" aria-selected="${k === start}">${esc(TOOLS[k].title)}</button>`).join('');
  return `<div class="calc">${names.length > 1 ? `<div class="ctabs" role="tablist" aria-label="Calculators">${tabs}</div>` : ''}
    <div class="cbody">
      <div><div class="cform"></div>
        <div class="cact"><button type="button" class="btn btn-w btn-sm" data-example>Try an example</button><button type="button" class="btn btn-w btn-sm" data-clear>Clear</button></div></div>
      <div><div class="cout is-empty" aria-live="polite"></div>
        <div class="cact"><button type="button" class="btn btn-k btn-sm" data-send>Send us this estimate →</button><a data-track="book_calc" class="btn btn-w btn-sm" href="${CONTACT.book_call}" target="_blank" rel="noopener">Check it on a call</a></div></div>
    </div></div>`;
}

function mount(root) {
  if (root.dataset.mounted) return;
  root.dataset.mounted = '1';
  const names = (root.dataset.tools || Object.keys(TOOLS).join(',')).split(',').map((x) => x.trim()).filter((x) => TOOLS[x]);
  let name = TOOLS[root.dataset.start] ? root.dataset.start : names[0];
  if (!$('.calc', root)) root.insertAdjacentHTML('beforeend', shellHtml(names, name));
  const tabs = $$('[data-tool]', root);
  tabs.forEach((x) => x.setAttribute('aria-selected', String(x.dataset.tool === name)));
  const form = $('.cform', root);
  const out = $('.cout', root);
  let values = {};
  let last = null;

  function draw() {
    const tool = TOOLS[name];
    form.innerHTML = `<div class="cgrid">${formHtml(tool, values)}</div>`;
    compute();
  }
  function compute() {
    values = readForm(form);
    const tool = TOOLS[name];
    try {
      last = tool.fn(tool.args(toModel(tool, values)));
      out.innerHTML = resultHtml(last);
      out.classList.remove('is-empty');
    } catch (e) {
      last = null;
      out.classList.add('is-empty');
      out.innerHTML = `<p class="cempty">${esc(e.message.replace(/_/g, ' '))}</p><p class="note">Fill in what you know, or <button type="button" class="linkbtn" data-example>try an example</button>.</p>`;
    }
  }
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    name = t.dataset.tool; values = {}; draw(); track('calc_tab', { tool: name });
  }));
  form.addEventListener('input', (e) => {
    if (e.target.dataset.k === 'cloud') { values = readForm(form); delete values.tier; draw(); return; }
    compute();
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-example')) { values = exampleValues(TOOLS[name]); draw(); track('calc_example', { tool: name }); }
    if (b.hasAttribute('data-clear')) { values = {}; draw(); }
    if (b.dataset.add) { values = readForm(form); (values[b.dataset.add] = values[b.dataset.add] || []).push({}); draw(); }
    if (b.dataset.del) { values = readForm(form); const box = b.closest('.crows').dataset.rows; values[box].splice(Number(b.dataset.del), 1); draw(); }
    if (b.hasAttribute('data-copy')) { navigator.clipboard?.writeText($('pre', b.closest('.cq')).textContent); b.textContent = 'Copied'; track('calc_copy_sql', { tool: name }); }
    if (b.hasAttribute('data-send')) {
      const msg = $('#contact textarea[name="message"]');
      const text = last ? summaryText(name, last) : `${TOOLS[name].title} costs: we would like a free snapshot.`;
      track('calc_send', { tool: name });
      if (!msg) { location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(TOOLS[name].title + ' cost estimate')}&body=${encodeURIComponent(text + '\n\nSource: ' + location.href)}`; return; }
      msg.value = text;
      const radio = $('#contact input[name="interest"][value="snapshot"]'); if (radio) radio.checked = true;
      $('#contact').scrollIntoView({ behavior: 'smooth' });
    }
  });
  draw();
}

// Pages that render after load (client-side routing) call window.TiHubCalc.mount() again.
window.TiHubCalc = { mount: () => $$('[data-calc]').forEach(mount) };
window.TiHubCalc.mount();

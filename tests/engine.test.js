// Arithmetic of the calculators, checked by hand against the price table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRICES } from '../engine/prices.js';
import { databricksEstimate, snowflakeEstimate, redshiftCompare, glueEstimate, awsQuickWins } from '../engine/finops.js';
import { automationValue } from '../engine/smb.js';

const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.02, `${msg}: ${a} vs ${b}`);

test('every price has a number, and every area has a dated source', () => {
  assert.match(PRICES.checked, /^\d{4}-\d{2}-\d{2}$/);
  for (const area of ['databricks', 'snowflake', 'redshift', 'glue_emr', 'aws_general']) {
    assert.ok(PRICES[area].sources.length > 0, area);
    for (const s of PRICES[area].sources) assert.match(s.url, /^https:\/\//, area + ' source url');
  }
  const walk = (o, path) => {
    for (const [k, v] of Object.entries(o)) {
      if (k === 'sources') continue;
      if (v && typeof v === 'object') walk(v, path + '.' + k);
      else if (typeof v !== 'string' && typeof v !== 'boolean') assert.ok(typeof v === 'number' && isFinite(v) && v >= 0, `${path}.${k} = ${v}`);
    }
  };
  walk(PRICES, 'PRICES');
});

test('databricks: cost by SKU and the jobs-compute lever', () => {
  const R = PRICES.databricks.aws.premium;
  const r = databricksEstimate({ dbus_per_month: { jobs: 1000, all_purpose: 2000 }, all_purpose_share_movable_to_jobs: 0.5 });
  close(r.current.databricks_cost_per_month, 1000 * R.jobs + 2000 * R.all_purpose, 'dbu cost');
  const mv = r.levers.find((l) => l.lever.startsWith('Run scheduled work'));
  close(mv.saving_per_month, 2000 * 0.5 * (R.all_purpose - R.jobs), 'move lever');
  assert.equal(mv.kind, 'computed');
  const idle = r.levers.find((l) => l.lever.startsWith('Stop idle'));
  assert.equal(idle.kind, 'per_10_percent', 'no idle share given → per 10%');
  assert.throws(() => databricksEstimate({ dbus_per_month: {} }), /at least one SKU/);
});

test('snowflake: credits × price, idle lever from the given share', () => {
  const S = PRICES.snowflake;
  const r = snowflakeEstimate({ edition: 'enterprise', warehouses: [{ name: 'A', size: 'm', hours_per_day: 10, days_per_month: 30, idle_share: 0.5 }] });
  const credits = S.credits_per_hour.m * 10 * 30;
  close(r.current.compute_cost_per_month, credits * S.usd_per_credit.enterprise, 'compute');
  const idle = r.levers.find((l) => l.lever.startsWith('Cut idle'));
  close(idle.saving_per_month, credits * S.usd_per_credit.enterprise * 0.5, 'idle');
});

test('redshift: on-demand always-on is nodes × price × 730', () => {
  const R = PRICES.redshift;
  const r = redshiftCompare({ node_type: 'ra3.xlplus', nodes: 2, busy_hours_per_day: 24 });
  const od = r.options.find((o) => o.current);
  close(od.compute_per_month, 2 * R.node_usd_per_hour['ra3.xlplus'] * 730, 'on demand');
});

test('glue: DPU-hours with the 1-minute minimum, Flex lever', () => {
  const G = PRICES.glue_emr;
  const r = glueEstimate({ jobs: [{ worker_type: 'G.1X', workers: 10, minutes_per_run: 30, runs_per_month: 20 }], flex_eligible_share: 1 });
  const rate = G.glue_usd_per_dpu_hour['5.x and earlier'], flexRate = G.glue_flex_usd_per_dpu_hour['5.x and earlier'];
  const dpuh = 10 * G.dpu_per_worker['G.1X'] * 0.5 * 20;
  close(r.current.dpu_hours_per_month, dpuh, 'dpu-h');
  const flex = r.levers.find((l) => l.lever.includes('Flex'));
  close(flex.saving_per_month, dpuh * (rate - flexRate), 'flex');
  const g6 = r.levers.find((l) => l.lever.includes('Glue 6.0'));
  close(g6.saving_per_month, dpuh * (rate - G.glue_usd_per_dpu_hour['6.0+ Graviton']), 'glue 6');
  assert.throws(() => glueEstimate({ dpu_hours_per_month: 10, glue_version: '3' }), /glue_version must be one of/);
});

test('aws: gp2 → gp3 per GB', () => {
  const A = PRICES.aws_general;
  const r = awsQuickWins({ ebs_gp2_gb: 1000 });
  close(r.levers.find((l) => l.lever.includes('gp3')).saving_per_month, 1000 * (A.ebs_gp2_usd_per_gb_month - A.ebs_gp3_usd_per_gb_month), 'gp3');
});

test('smb: automation value adds up', () => {
  const r = automationValue({ tasks: [{ name: 'a', hours_per_week: 10, hourly_cost: 30 }], automation_share: 0.5, weeks_per_month: 4 });
  close(r.total_hours_freed_per_month, 20, 'hours');
  close(r.total_value_freed_per_month, 600, 'value');
});

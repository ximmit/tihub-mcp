#!/usr/bin/env python3
"""Generates engine/prices.js from data/prices-YYYY-MM-DD.json (official sources, one entry per price)."""
import json, sys, os
SRC = sys.argv[1] if len(sys.argv) > 1 else 'data/prices-2026-12-12.json'
d = json.load(open(SRC))
v = {a: {e['key']: e['value'] for e in es} for a, es in d.items()}
checked = max(e['checked'] for es in d.values() for e in es)
TITLES = {
  'databricks-lakehouse': 'Databricks pricing (SQL)', 'lakeflow-pipelines': 'Databricks Lakeflow Pipelines pricing', 'lakeflow-jobs': 'Databricks Lakeflow Jobs pricing',
  'datascience-ml': 'Databricks all-purpose and serverless pricing', 'instance-types': 'Databricks instance types', 'prices.azure.com': 'Azure Retail Prices API (Azure Databricks)',
  'pricing/details/databricks': 'Azure Databricks pricing', 'CreditConsumptionTable': 'Snowflake Service Consumption Table',
  'AmazonRedshift': 'AWS Price List API: Redshift us-east-1', 'redshift/pricing': 'Amazon Redshift pricing', 'serverless-capacity': 'Redshift Serverless capacity',
  'AWSGlue': 'AWS Price List API: Glue us-east-1', 'worker-types': 'AWS Glue worker types', 'ElasticMapReduce': 'AWS Price List API: EMR us-east-1',
  'emr/pricing': 'Amazon EMR pricing', 'glue/pricing': 'AWS Glue pricing', 'add-job': 'AWS Glue job properties',
  'AmazonS3/': 'AWS Price List API: S3 us-east-1', 'AmazonEC2': 'AWS Price List API: EC2 (EBS, NAT) us-east-1', 'ebs/pricing': 'Amazon EBS pricing',
  'savingsplans': 'AWS Savings Plans pricing', 'GlacierDeepArchive': 'AWS Price List API: Glacier Deep Archive', 'AWSDataTransfer': 'AWS Price List API: data transfer',
  'ec2/pricing': 'Amazon EC2 on-demand pricing',
  'working-with-clusters': 'Amazon Redshift node types',
}
def sources(area):
    out, seen = [], set()
    for e in d[area]:
        u = e['source']
        if u in seen: continue
        seen.add(u)
        t = next((t for k, t in TITLES.items() if k in u), u)
        out.append({'title': t, 'url': u.replace(' ', '%20').replace("'", '%27')})
    return out
def dbx(cloud, tier):
    p = f'{cloud}_{tier}_'
    g = lambda k: v['databricks'].get(p + k)
    r = {'jobs': g('jobs_compute'), 'jobs_photon': g('jobs_compute_photon'), 'all_purpose': g('all_purpose_compute'), 'all_purpose_photon': g('all_purpose_compute_photon'),
         'serverless_jobs': g('serverless_jobs'), 'serverless_all_purpose': g('serverless_notebooks'), 'sql_classic': g('sql_classic'), 'sql_pro': g('sql_pro'),
         'sql_serverless': g('sql_serverless'), 'dlt_core': g('lakeflow_pipelines_classic_core'), 'dlt_pro': g('lakeflow_pipelines_classic_pro'),
         'dlt_advanced': g('lakeflow_pipelines_classic_advanced'), 'dlt_serverless': g('lakeflow_pipelines_serverless')}
    assert all(x is not None for x in r.values()), (cloud, tier, r)
    return r
D, Sf, R, G, A = v['databricks'], v['snowflake'], v['redshift'], v['glue_emr'], v['aws_general']
P = {
 'checked': checked,
 'databricks': {
   'aws': {'premium': dbx('aws', 'premium'), 'enterprise': dbx('aws', 'enterprise')},
   'azure': {'premium': dbx('azure', 'premium')},
   'gcp': {'premium': dbx('gcp', 'premium'), 'enterprise': dbx('gcp', 'enterprise')},
   'photon_dbu_multiplier': {'jobs_aws': D['photon_dbu_multiplier_jobs_and_pipelines_classic_aws'], 'jobs_gcp': D['photon_dbu_multiplier_jobs_and_pipelines_classic_gcp'],
                             'jobs_azure': D['photon_dbu_multiplier_jobs_classic_azure'], 'all_purpose': D['photon_dbu_multiplier_all_purpose_classic']},
   'regions': {'aws': 'us-east-1', 'azure': 'East US', 'gcp': 'us-central1'},
   'sources': sources('databricks')},
 'snowflake': {
   'usd_per_credit': {'standard': Sf['standard_credit_price_aws_us_east_1'], 'enterprise': Sf['enterprise_credit_price_aws_us_east_1'],
                      'business_critical': Sf['business_critical_credit_price_aws_us_east_1'], 'vps': Sf['vps_credit_price_aws_us_east_1']},
   'credits_per_hour': {s: Sf[f'wh_{s}_credits_per_hour_gen1'] for s in ['xs', 's', 'm', 'l', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl']},
   'gen2_multiplier': {'aws': Sf['gen2_multiplier_aws'], 'azure': Sf['gen2_multiplier_azure'], 'gcp': Sf['gen2_multiplier_gcp']},
   'gen2_max_size': '4xl',
   'storage_usd_per_tb_month': Sf['storage_on_demand_aws_us_east_1'],
   'min_billed_seconds_per_start': Sf['warehouse_min_billed_seconds_per_start'],
   'region': 'AWS us-east-1 on demand',
   'sources': sources('snowflake')},
 'redshift': {
   'node_usd_per_hour': {'rg.large': R['rg_large_on_demand_hourly'], 'rg.xlarge': R['rg_xlarge_on_demand_hourly'], 'rg.4xlarge': R['rg_4xlarge_on_demand_hourly'],
                         'rg.12xlarge': R['rg_12xlarge_on_demand_hourly'], 'ra3.large': R['ra3_large_on_demand_hourly'], 'ra3.xlplus': R['ra3_xlplus_on_demand_hourly'],
                         'ra3.4xlarge': R['ra3_4xlarge_on_demand_hourly'], 'ra3.16xlarge': R['ra3_16xlarge_on_demand_hourly']},
   'reserved_effective_usd_per_hour': {n: {'1 year, no upfront': R[f'{k}_reserved_1yr_no_upfront_hourly'], '1 year, all upfront': R[f'{k}_reserved_1yr_all_upfront_effective_hourly'],
                                           '3 years, no upfront': R[f'{k}_reserved_3yr_no_upfront_hourly'], '3 years, all upfront': R[f'{k}_reserved_3yr_all_upfront_effective_hourly']}
                                       for n, k in [('ra3.xlplus', 'ra3_xlplus'), ('ra3.4xlarge', 'ra3_4xlarge')]},
   'rms_usd_per_gb_month': R['rms_storage_gb_month'],
   'serverless_usd_per_rpu_hour': R['serverless_rpu_hour'],
   'serverless_min_base_rpu': R['serverless_base_rpu_min'],
   'serverless_default_base_rpu': R['serverless_base_rpu_default'],
   'serverless_max_base_rpu': R['serverless_base_rpu_max'],
   'serverless_memory_gb_per_rpu': R['serverless_memory_gb_per_rpu'],
   'node_memory_gib': {n: R[n.replace('.', '_') + '_memory_gib'] for n in ['rg.large', 'rg.xlarge', 'rg.4xlarge', 'rg.12xlarge', 'ra3.large', 'ra3.xlplus', 'ra3.4xlarge', 'ra3.16xlarge']},
   'node_vcpu': {n: R[n.replace('.', '_') + '_vcpu'] for n in ['rg.large', 'rg.xlarge', 'rg.4xlarge', 'rg.12xlarge', 'ra3.large', 'ra3.xlplus', 'ra3.4xlarge', 'ra3.16xlarge']},
   'region': 'us-east-1',
   'sources': sources('redshift')},
 'glue_emr': {
   'glue_usd_per_dpu_hour': {'5.x and earlier': G['glue_spark_etl_dpu_hour_legacy'], '6.0+': G['glue_spark_etl_dpu_hour_glue6'], '6.0+ Graviton': G['glue_spark_etl_dpu_hour_glue6_graviton']},
   'glue_flex_usd_per_dpu_hour': {'5.x and earlier': G['glue_flex_dpu_hour_legacy'], '6.0+': G['glue_flex_dpu_hour_glue6'], '6.0+ Graviton': G['glue_flex_dpu_hour_glue6']},
   'glue_min_billed_minutes': G['glue_min_billing_seconds'] / 60,
   'dpu_per_worker': {'G.025X': G['glue_worker_g_025x_dpu'], 'G.1X': G['glue_worker_g_1x_dpu'], 'G.2X': G['glue_worker_g_2x_dpu'], 'G.4X': G['glue_worker_g_4x_dpu'],
                      'G.8X': G['glue_worker_g_8x_dpu'], 'G.12X': G['glue_worker_g_12x_dpu'], 'G.16X': G['glue_worker_g_16x_dpu']},
   'emr_serverless_usd_per_vcpu_hour_x86': G['emr_serverless_x86_vcpu_hour'], 'emr_serverless_usd_per_gb_hour_x86': G['emr_serverless_x86_gb_hour'],
   'emr_serverless_usd_per_vcpu_hour_arm': G['emr_serverless_arm_vcpu_hour'], 'emr_serverless_usd_per_gb_hour_arm': G['emr_serverless_arm_gb_hour'],
   'region': 'us-east-1',
   'sources': sources('glue_emr')},
 'aws_general': {
   'ebs_gp2_usd_per_gb_month': A['ebs_gp2_gb_month'], 'ebs_gp3_usd_per_gb_month': A['ebs_gp3_gb_month'],
   'nat_usd_per_hour': A['nat_gateway_hour'], 'nat_usd_per_gb': A['nat_gateway_gb_processed'],
   's3_standard_usd_per_gb_month': A['s3_standard_gb_month_first_50tb'], 's3_standard_ia_usd_per_gb_month': A['s3_standard_ia_gb_month'],
   's3_standard_ia_retrieval_usd_per_gb': A['s3_standard_ia_retrieval_gb'], 's3_glacier_instant_usd_per_gb_month': A['s3_glacier_instant_retrieval_gb_month'],
   'egress_usd_per_gb_first_tier': A['data_transfer_out_internet_first_10tb_gb'], 'egress_free_gb_per_month': A['data_transfer_out_internet_free_gb_month'],
   'compute_savings_plans_max_discount_pct': A['compute_savings_plans_max_discount_pct'], 'ec2_instance_savings_plans_max_discount_pct': A['ec2_instance_savings_plans_max_discount_pct'],
   'region': 'us-east-1',
   'sources': sources('aws_general')},
}
js = ('// GENERATED by scripts/gen_prices.py from ' + SRC + ' — do not edit by hand; re-run the script.\n'
      '// Public list prices, each from an official source (vendor page, vendor data file or the AWS Price List API).\n'
      'export const PRICES = ' + json.dumps(P, indent=1, ensure_ascii=False) + ';\n')
open('engine/prices.js', 'w').write(js)
print('engine/prices.js written,', len(js), 'bytes, checked', checked)

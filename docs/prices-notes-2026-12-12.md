# Price collection notes (checked 2026-12-12)

`prices.json` has 245 entries in five areas: databricks 90, snowflake 37, redshift 63, glue_emr 34, aws_general 21. Every entry has a numeric `value`, an https `source` and `checked` = 2026-12-12. Values that came from a vendor data file or API name it in `note`. Nothing was filled from memory.

## Completeness
- **A, Databricks: complete.** Two things are unpublished: a ratio between the Standard and Performance-optimized serverless modes, and an Azure Photon multiplier for classic pipelines at instance level.
- **B, Snowflake: complete.** The marketing pricing page returned 403, so every price comes from the Service Consumption Table PDF (effective 2026-12-10), cross-checked against docs.snowflake.com.
- **C, Redshift: complete.**
- **D, Glue / EMR Serverless: complete.** The only gap is the EMR Serverless shuffle-optimized disk rate, which isn't in the Price List API or on the page.
- **E, AWS general: complete.**

## Changes that affect a cost calculator (details in the sections below)
- **Databricks:**
  - The Standard tier is gone on all clouds: AWS and GCP since 2025-10-01, Azure since 2026-10-01.
  - DLT is now Lakeflow Pipelines; bill names are unchanged.
  - New Lakehouse RT SKU, with 30% fewer DBUs billed until 2027-01-31.
  - Serverless rates include cloud compute and vary by region. Classic rates exclude the VM cost.
  - Photon keeps the same $/DBU but uses more DBUs: 2.9x on AWS and 2.5x on GCP for Jobs and pipelines, 2.0x for All-Purpose.
- **Snowflake:**
  - Gen2 is now the default for new warehouses: 1.35x credits on AWS and GCP, 1.25x on Azure, no 5XL/6XL.
  - Query Acceleration is on by default for new Gen2 warehouses.
  - Credits are split into Platform Credits and AI Credits.
  - New Interactive warehouses have a 60-minute minimum.
  - $/credit and storage are unchanged.
- **Redshift:**
  - New RG (Graviton) nodes cost 30% less per vCPU than RA3, and AWS recommends them.
  - The Serverless base can go as low as 4 RPU.
  - Serverless Reservations now exist.
- **Glue:**
  - The Glue 6.0+ rate is $0.308/DPU-h (Graviton $0.277, Flex $0.203). Older versions stay at $0.44 (Flex $0.29), so the calculator needs a Glue-version input.
  - G.8X, G.12X, G.16X and R (M-DPU) workers are new.
- **EMR Serverless:** new Flex tier at 60% off, for executors only.
- **EBS:** new gp3a type that bills on consumed GB and has no free baseline; also gp3 Multi-AZ.
- **NAT Gateway:** new provisioned-bandwidth NAT at $1.076/Gbps-h with $0/GB processing, and a new Regional NAT.


# Databricks: notes (checked 2026-12-12)

## How the numbers were read
- The per-product pages on databricks.com show "Loading..." in static HTML. The rate cards are loaded from official data files on the same site:
  - `https://www.databricks.com/en-pricing-assets/data/pricing/cards.json`: the card prices shown on the product pages, keyed by tier, cloud and region.
  - `https://www.databricks.com/en-pricing-assets/data/pricing/{AWS,Azure,GCP}.json`: the pricing calculator's data. Last-Modified is 2026-12-12 00:53 GMT for AWS and Azure, and 11:08 GMT for GCP.
  - Page text (FAQs, disclaimers, feature tables) comes from `https://www.databricks.com/en-pricing-assets/page-data/product/pricing/<page>/page-data.json`.
- Every AWS and GCP rate in `part_databricks.json` was checked by script against the calculator data, and there were 0 mismatches.
- Every Azure Premium rate was checked against Microsoft's Azure Retail Prices API (`prices.azure.com`, serviceName 'Azure Databricks', eastus, Consumption), and there were 0 mismatches.
- The Microsoft Azure Databricks pricing page (`azure.microsoft.com/en-us/pricing/details/databricks/`) was used for tier status and Photon DBU counts.
- Regions used are the ones the task asked for: AWS US East (N. Virginia), Azure US East, and GCP "US (Iowa)" = us-central1. The Azure page's own default region is US West (`data-defaultregion="us-west"`).
- Product pages:
  - /product/pricing/lakeflow-jobs (the old /jobs-compute URL now returns 404)
  - /product/pricing/lakeflow-pipelines
  - /product/pricing/databricks-lakehouse (/databricks-sql redirects here)
  - /product/pricing/datascience-ml

## Confirmed (90 entries)
- **AWS Premium and Enterprise, GCP Premium and Enterprise, Azure Premium.** Each has 14 SKUs:
  - Jobs and Jobs Photon
  - All-Purpose and All-Purpose Photon
  - Serverless Jobs
  - Serverless Notebooks (Interactive Serverless)
  - SQL Classic, Pro and Serverless
  - Lakeflow Pipelines classic Core, Pro and Advanced
  - Serverless pipelines
  - Lakehouse RT
- **Azure Standard:** 4 legacy rows (All-Purpose 0.40, Jobs 0.15, with Photon at the same rates). They are marked RETIRED. Do not offer them in calculators.
- **Photon DBU multipliers, serverless minimum billing, the Lakehouse RT promo, and SQL warehouse DBU/hr by size** (2X-Small 4 through 4X-Large 528, plus 5X-Large 1042 for Pro and Serverless only).

## Tier changes
- **The Standard tier is gone on every cloud.**
  - AWS and GCP Standard workspaces were upgraded to Premium on 2025-10-01.
  - Azure Standard was retired on 2026-10-01, and new Standard workspaces could not be created after 2026-04-01.
  - Microsoft's page states this, and its Tier selector now lists only Premium. Databricks' FAQ says the same.
  - Azure Standard meters still appear in the Azure Retail Prices API.
- **Azure Premium corresponds to Enterprise on AWS and GCP** (Databricks' own wording). Azure has no Enterprise tier. Azure Premium rates are a mix:
  - Equal to AWS Premium: All-Purpose 0.55, SQL Classic 0.22, Pro 0.55, Serverless 0.70.
  - Equal to AWS Enterprise: serverless 0.45 and 0.95, Lakehouse RT 0.70.
  - Higher than either: Jobs 0.30 (AWS Premium 0.15), and classic pipelines at 0.30, 0.38 and 0.54 (AWS 0.20, 0.25 and 0.36).
- **On AWS and GCP, Premium and Enterprise rates are identical** for SQL (all three) and classic pipelines. Only Jobs, All-Purpose and the serverless SKUs differ between the two tiers.

## Renames
- **DLT is now "Lakeflow Pipelines".** Microsoft calls it "Lakeflow Spark Declarative Pipelines". Bill line names are still "DLT Core Compute" (and Pro, Advanced, and the "(Photon)" variants).
- **Jobs is now "Lakeflow Jobs".** The calculator labels "Jobs Compute" as "Lakeflow Jobs Classic".
- **The DBSQL page is now "Databricks Lakehouse".**
- **Bill names for serverless:**
  - Serverless jobs bill as "Jobs Serverless Compute" on AWS and GCP, and as "Automated Serverless Compute" on Azure.
  - Serverless pipelines bill as "Jobs Serverless" or "Automated Serverless".

## New SKU and promotions
- **New SKU, Lakehouse RT** (BETA, a serverless warehouse). List prices:
  - AWS and GCP: Premium 0.55, Enterprise 0.70.
  - Azure: Premium 0.70.
  - Promo until 2027-01-31: you are billed for 30% fewer DBUs while the $/DBU stays the same. Model it as 0.7 × DBUs until that date. It bills as "Lakehouse Serverless Compute".
- **No promo applies to the core SKUs.**
  - The GCP banner "Enterprise at Premium price until June 30, 2026" has expired but is still on the page. Its prices are the pre-promotion list prices, which are what was recorded.
  - Out of scope but noticed: Azure Database Serverless Compute (Lakebase) has a 50% promo until 2027-01-31. The Azure Retail API shows 0.26, while Databricks cards.json shows 0.52 list.

## Modeling implications for a calculator
- **Serverless versus classic cost.**
  - Serverless rates include the cloud compute. Card disclaimers say "Includes underlying compute costs" or "*Includes cloud instance cost". The calculator says "Serverless estimates include compute infrastructure costs. Non-serverless estimates do not include cost for any required AWS services (e.g., EC2 instances)."
  - Classic rates (Jobs, All-Purpose, SQL Classic and Pro, classic pipelines) need the cloud VM cost added on top.
  - Serverless can still incur data transfer and networking charges. On Azure that includes NAT gateway and Private Endpoint hourly charges.
- **Serverless modes.** Standard and Performance Optimized modes share one $/DBU. Standard mode is "up to 70% cheaper for some workloads" through lower DBU consumption, not a lower rate. No fixed ratio is published.
- **Serverless billing rules.** Billing has a one-minute minimum, and VM startup time is not billed.
- **Serverless rates vary by region; classic rates do not** in the calculator data. For example, on AWS Premium:
  - Jobs serverless is 0.35 in us-east-1, 0.37 in us-west-1 and 0.46 in SA (Brazil).
  - SQL Serverless is 0.70 in US regions and up to 1.09 in Zurich and Brazil.
- **Photon multipliers.** Photon has the same $/DBU as non-Photon but a higher DBU/hr:
  - Jobs and classic pipelines: 2.9x on AWS (page text and AWS.json), 2.5x on GCP (GCP.json).
  - All-Purpose: 2.0x on all clouds.
  - Azure is inconsistent. Microsoft's instance tables give Jobs Photon 2.5x on 202 instances and 2.0x on 22, but Microsoft's pipelines feature table says 2.9X.

## Not confirmed / left out
- **No public ratio for Standard versus Performance Optimized serverless DBU consumption.** Only "up to 70% cheaper" is stated.
- **The Azure Photon multiplier for classic pipelines** is stated as 2.9X but has no instance-level data behind it. It is not in the JSON as its own entry; it is only mentioned in the note on `photon_dbu_multiplier_jobs_classic_azure`.
- **AWS and GCP Standard-tier legacy prices** from the FAQs (Jobs 0.10, All-Purpose 0.40, pipelines 0.20/0.25/0.36) were left out of the JSON, because that tier ended on 2025-10-01.
- **Jobs Light Compute** rows exist in the data (AWS Premium 0.10, Enterprise 0.13; Azure Premium 0.22) but were not requested and are left out.


# Snowflake (area B) — notes, checked 2026-12-12

## Sources
- Snowflake Service Consumption Table, **Effective: December 10, 2026** (26 pages): https://www.snowflake.com/legal-files/CreditConsumptionTable.pdf — primary source for every number.
- Docs (cross-check of size table, billing minimum, Gen2 behaviour): https://docs.snowflake.com/en/user-guide/warehouses-overview , https://docs.snowflake.com/en/user-guide/warehouses-gen2 , https://docs.snowflake.com/en/user-guide/warehouses-snowpark-optimized , https://docs.snowflake.com/en/user-guide/cost-understanding-compute
- The marketing pricing page https://www.snowflake.com/en/pricing-options/ returned HTTP 403 (Cloudflare bot challenge) to both WebFetch and curl, so it was **not** used. Every price is from the PDF.
- **Stale copy warning:** https://www.snowflake.com/content/dam/snowflake-site/legal/legal-files/CreditConsumptionTable.pdf (the URL web search returns) is still the **May 13, 2025** version. Cite the `/legal-files/` URL.

## Confirmed (37 entries in part_snowflake.json)
- On-demand $/credit, AWS US East (N. Virginia): Standard $2.00, Enterprise $3.00, Business Critical $4.00, VPS $6.00 (VPS also has an unpublished annual per-deployment fee). These are the same as in the May 2025 PDF, so nothing changed.
- On-demand storage, AWS US East: **$23.00 per TB-month**, billed on the average compressed TB. Capacity tiers by ACV go from $23.00 down to $13.80. Also unchanged from 2025.
- Gen1 standard warehouse credits/hour: XS 1, S 2, M 4, L 8, XL 16, 2XL 32, 3XL 64, 4XL 128, 5XL 256, 6XL 512. The PDF and the docs agree.
- Gen2 multiplier vs Gen1 (Table 1(b), exact at every size XS..4XL): **AWS 1.35x, Azure 1.25x, GCP 1.35x**. Gen2 has no 5XL/6XL.
- Snowpark-optimized (Table 1(c)) ratio vs the same standard size: MEMORY_1X 1.0, MEMORY_1X_x86 1.1, **MEMORY_16X (the default) 1.5**, MEMORY_16X_x86 1.5625, MEMORY_64X 1.875 (preview), MEMORY_64X_x86 2.0 (preview). Minimum sizes: 1X from XS, 16X from M, 64X from L. Only MEMORY_16X goes up to 5XL/6XL.
- Billing minimum: 60 s on each start/resume, then per second rounded up. A resize up bills 60 s of the *added* credits.
- Cloud services: 4.4 credits/h, free up to 10% of daily warehouse credits (UTC day). Serverless and SPCS usage do not count toward that 10% base.

## Not confirmed / left out
- Nothing in the requested scope is missing.
- The per-region selector data on the pricing page could not be read (403). The PDF covers it.

## Surprises and modelling implications
1. **"Platform Credits" plus a separate "AI Credit".** The 2026 PDF renames credits to *Platform Credits* and adds *AI Credits* for Cortex/AI features ($2.00 global or $2.20 regional on demand, with their own ACV tiers). A capacity discount on Platform Credits does **not** apply to AI Credits, so the calculator needs two credit prices if it covers AI.
2. **Gen2 is now the default.** The Gen2 doc says `CREATE WAREHOUSE` without GENERATION defaults to Gen2 wherever Gen2 is available (all regions except AWS Zurich, AWS Cape Town, GCP Dammam and the Azure US Gov regions). The overview page still says Gen2 is "not the default", so the docs contradict each other. The Gen2 page is the specific and newer one. Model new warehouses as Gen2 (1.35x on AWS/GCP, 1.25x on Azure), with Gen1 as an option.
3. **New Gen2 warehouses get Query Acceleration Service turned on by default** (max scale factor 8). QAS is billed as serverless compute at multiplier 1, so it is a hidden extra cost above the warehouse rate. Converting an existing Gen1 warehouse to Gen2 leaves QAS as it was.
4. **New warehouse types with different minimums:**
   - *Interactive Warehouse*: 0.6 credits/h at XS (0.6x Gen1) but a **60-minute** minimum per resume.
   - *Adaptive Warehouse* (preview): no published rate; consumption "scales" based on usage.
   - *SPCS* compute nodes: 5-minute minimum.
   - *Postgres compute*: 1-minute minimum.
5. **Serverless features use multipliers per Compute-Hour** (1 Compute-Hour = one XS-equivalent hour). Examples:
   - Serverless Tasks: 0.9 (Flex 0.5).
   - Clustering Classic, MV maintenance, Search Optimization: 2.
   - Snowpipe: 0.0037 credits per GB. Text files are billed on uncompressed size.
   - New per-unit models: Optima Clustering 0.007 credits per uncompressed GB; Telemetry Data Ingest is replacing Logging.
6. 5XL/6XL are GA on AWS and Azure only (preview in US Gov), and the PDF footnote says they "may not be GA in all Regions". Hide those sizes for GCP.
7. Multi-cluster warehouses: the rate is the size rate × the number of running clusters (PDF footnote 2).


# AWS (Redshift, Glue/EMR Serverless, general), us-east-1

**Method.** All $ values come from the AWS Price List Query API (`aws pricing get-products`, profile `ximmit`, run 2026-12-12). The `source` URL for each is the public regional offer file for that service (`https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/<Service>/current/us-east-1/index.json`). It carries the same data and was published 2026-12-10/11. Most term `effectiveDate` values are 2026-12-01; Redshift on-demand is 2026-11-01. Rules and counts come from aws.amazon.com pricing pages or docs.aws.amazon.com: Serverless base RPU, the concurrency-scaling credit, Glue worker DPUs, the minimum billing durations, the gp3 baseline, the 100 GB free egress and the Savings Plans "up to" figures. Every value was confirmed. Nothing was filled from memory.

**Status: C, D and E are complete.** Every requested item has a value. Gaps and caveats:
- **EMR Serverless shuffle-optimized disk rate:** I found no separate rate in the Price List API or the pricing-page text. The page only says you "pay for the entire storage configured per worker, including the first 20 GB". The $0.000111/GB-hour entry is the standard-disk ephemeral storage rate.
- **Effective hourly for All Upfront reserved prices is derived.** It is the upfront fee / (8,760 or 26,280 h) + $0 recurring. The raw upfront fees are stored as well.
- **gp3 extra throughput:** the API gives $40.96 per GiBps-month for us-east-1. That is $0.04 per MiB/s-month, and that is the value stored. The EBS pricing page examples say $0.06 "in a region that charges" it. That is a generic example, not the us-east-1 rate.
- **Savings Plans:** the main Savings Plans page and docs say only "up to 72%". The Compute Savings Plans pricing page splits it: Compute "up to 66%", EC2 Instance "up to 72%".

**Surprises that change the model:**
1. **Redshift has a new RG node family** (Graviton, GA 2026-05-12). AWS now recommends RG over RA3. RG costs 30% less per vCPU than RA3, and the price list confirms it: rg.large $0.3801 = 0.7 × ra3.large, rg.xlarge $0.7602, rg.4xlarge $3.04267 (16 vCPU), rg.12xlarge $9.128. AWS says the integrated data-lake engine on RG removes the $5/TB Spectrum scan fee. A calculator should offer RG and treat RA3 as previous generation. RA3 is still sold at unchanged prices: ra3.large $0.543, xlplus $1.086, 4xlarge $3.26, 16xlarge $13.04.
2. **Redshift Serverless minimum base is 4 RPU, not 8.** It goes up in steps of 4 → 8 → 16 …, and up to 1024 RPU in us-east-1. 4 RPU is limited to 32 TB of RMS; 8–24 RPU to 128 TB; above 128 TB the base must be at least 32 RPU. The default base is still 128 RPU. Billing is per second with a 60 s minimum.
   - **Serverless Reservations:** 1-yr No Upfront $0.30/RPU-h (−20%), 1-yr All Upfront $2,497 per RPU (≈$0.285/h, −24%), 3-yr No Upfront $0.2063 (−45%), 3-yr All Upfront $4,928 per RPU.
   - The price list also has unexplained "capacity reservations" SKUs at $0.293/RPU-h (1-yr No Upfront) and $2,430 (1-yr All Upfront). I left them out of the JSON.
   - A new Serverless "express configuration" runs on a fixed 64 RPU base.
3. **Glue 6.0+ is about 30% cheaper per DPU-hour, and the rate depends on the Glue version.**
   - Standard: $0.308 (6.0+) vs $0.44 (older).
   - Graviton: $0.277 (6.0+ only).
   - Flex: $0.203 (6.0+) vs $0.29 (older).
   - R workers (M-DPU): $0.364, Graviton $0.328 (6.0+) vs $0.52 (older).
   - Interactive sessions: $0.308 (6.0+) vs $0.44.

   A Glue calculator needs a Glue-version input (and an architecture input). The pricing page prose still says "The price of 1 DPU-hour is $0.44". Its rate table has separate "Glue version 6.0 and above" rows.
4. **More Glue worker types:** G.8X, G.12X and G.16X (Glue 4.0+); R.1X–R.8X memory-optimized workers, billed in M-DPU; and `.GRAVITON` variants of all G/R workers. G.025X (0.25 DPU) is still for streaming jobs only.
5. **EMR Serverless has a new Flex tier at 60% off Standard,** for executors only; the driver is billed at Standard. EMR Serverless now has four rate pairs (x86/ARM × Standard/Flex). Standard x86 is $0.052624 per vCPU-h and $0.0057785 per GB-h. ARM is $0.042094 and $0.004628.
6. **EBS has new volume types:**
   - **gp3a (General Purpose Adaptive):** billed on *consumed* GB at $0.08, then $0.06 above 500 GB per volume. It has no free 3,000 IOPS / 125 MB/s baseline.
   - **io2a**
   - **gp3 Multi-AZ:** $0.16/GB-month, $0.010 per IOPS-month, $0.08 per MB/s-month. It still includes the 3,000 IOPS baseline.

   gp2 ($0.10) and gp3 ($0.08 / $0.005 per IOPS / $0.04 per MiB/s) are unchanged.
7. **NAT Gateway has new variants:**
   - **Regional NAT Gateway** at the same $0.045/h and $0.045/GB.
   - **Provisioned-bandwidth NAT Gateway** at $1.076 per Gbps-hour with $0.00/GB data processing. A NAT-cost model should allow that option for high-volume egress.

   The standard zonal NAT Gateway is unchanged at $0.045/h and $0.045/GB.
8. **S3 rates:** Standard $0.023, Standard-IA $0.0125, Intelligent-Tiering FA/IA/AIA $0.023/$0.0125/$0.004, Glacier Instant Retrieval $0.004, Glacier Flexible Retrieval $0.0036 (the API still calls it "Amazon Glacier"), Deep Archive $0.00099. Deep Archive sits under a separate service code, `AmazonS3GlacierDeepArchive`. The Standard-IA retrieval fee is $0.01/GB.
9. **Data transfer out to the internet** from us-east-1: $0.09/GB for the first 10 TB after the free tier, then $0.085, $0.07 and $0.05. The free tier is 100 GB/month, aggregated across all services and regions.

## Redshift: provisioned vs Serverless capacity (follow-up, checked 2026-12-12)

**Node specs.** These come from the docs node-type table (https://docs.aws.amazon.com/redshift/latest/mgmt/working-with-clusters.html). A script checked them against the Price List API attributes `vcpu` and `memory` for the same SKUs and found they match exactly.

| Node | vCPU | RAM (GiB) | | Node | vCPU | RAM (GiB) |
|---|---|---|---|---|---|---|
| ra3.large | 2 | 16 | | rg.large | 2 | 16 |
| ra3.xlplus | 4 | 32 | | rg.xlarge | 4 | 32 |
| ra3.4xlarge | 12 | 96 | | rg.4xlarge | 16 | 128 |
| ra3.16xlarge | 48 | 384 | | rg.12xlarge | 48 | 384 |

The RG rows in the Price List API carry placeholder-looking `ecu` values (2026.1–2026.4) and the same `io` (0.65) on every row. Their `vcpu` and `memory` match the docs, but don't use their other attributes.

**RPU.** Source: https://docs.aws.amazon.com/redshift/latest/mgmt/serverless-capacity.html.
- "One RPU provides 16 GB of memory." AWS writes GB here but GiB in the node tables, and gives no vCPU per RPU.
- The default base is 128 RPU.
- Allowed base values are 4, then 8 to 512 in steps of 8. Between 512 and 1024 the step is 32, but only in the regions with a 1024 maximum: us-east-1, us-east-2, us-west-2, eu-west-1 and eu-central-1. Elsewhere the maximum is 512.
- A 4-RPU base is limited to 32 TB of managed storage and has "64 GB of memory".
- The express configuration has a fixed 64-RPU base.

**Official node-to-RPU mapping: none for RA3 or RG.**
- The Redshift docs, the pricing page, the Redshift FAQ and the RA3-to-RG migration blog contain no mapping.
- The migration doc (https://docs.aws.amazon.com/redshift/latest/mgmt/serverless-migration.html) says only: "ensure that your provisioned cluster needs are compatible with the amount of RPU you choose in Amazon Redshift Serverless."

**The only published mapping is for DC2.** It is an AWS re:Post article by an AWS employee, not AWS documentation: https://repost.aws/articles/ARqonrT0T6R9-McFa4C10Uog/amazon-redshift-dc2-to-ra3-migration-best-practices (published 2025-06-20, updated 2026-02-27). It says: "use the following size recommendations as a starting point. However, the optimal number of RPUs will depend on your specific workload patterns":
- dc2.large, 1–4 nodes: "Start with 4 RPUs"
- dc2.large, 5–7 nodes: "Start with 8 RPUs"
- dc2.large, 8–32 nodes: "Add 8 RPUs per 8 nodes"
- dc2.8xlarge, 2–32 nodes: "Add 16 RPUs per node (Max 1024 RPUs)"

This mapping is not in prices.json.

**For the calculator.** Any "equivalent capacity" figure for RA3 or RG has to be the calculator's own assumption and should be labelled as one. One option is node memory ÷ 16 GB per RPU, for example ra3.4xlarge 96 GiB ≈ 6 RPU per node. AWS does not endorse that ratio, and it ignores vCPU and the GB/GiB difference, so I kept derived ratios out of prices.json.

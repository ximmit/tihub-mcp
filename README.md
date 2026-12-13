# TiHub MCP server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-ximmit-tihub-mcp-1b8801ee/badge.svg)](https://www.tensorblock.co/mcp/servers/github-ximmit-tihub-mcp-1b8801ee)

Free cloud and data cost calculators for AI assistants: **Databricks, Snowflake, Amazon Redshift, AWS Glue and AWS quick wins**, on public list prices, with the saving each fix brings. Plus Ai automation ideas for small businesses and a way to reach the TiHub engineers.

- **Endpoint:** `https://mcp.tihub.space/mcp` (Streamable HTTP, no sign-in, no API key)
- **Connect page:** https://mcp.tihub.space/
- **Same calculators in the browser:** https://finops.tihub.space and https://tihub.space/cloud-cost-calculator

## Connect

- **Claude** (claude.ai or Desktop): Settings → Connectors → Add custom connector → `https://mcp.tihub.space/mcp`
- **ChatGPT** (developer mode): Settings → Apps & Connectors → Create → `https://mcp.tihub.space/mcp`, no authentication
- **Cursor, VS Code, Claude Code and other clients:**

```json
{ "mcpServers": { "tihub": { "url": "https://mcp.tihub.space/mcp" } } }
```

```bash
claude mcp add --transport http tihub https://mcp.tihub.space/mcp
```

- **Gemini CLI:** `gemini extensions install https://github.com/ximmit/tihub-mcp`

## Tools

| Tool | What it answers |
|---|---|
| `finops_databricks_estimate` | Monthly Databricks cost by product (Jobs, All-Purpose, SQL, serverless, DLT) and tier on AWS, Azure and GCP; savings from moving scheduled work to jobs compute and stopping idle clusters |
| `finops_snowflake_estimate` | Credits by warehouse size and edition, Gen2, storage; savings from right-sizing and auto-suspend |
| `finops_redshift_compare` | Your provisioned cluster vs Serverless at the same memory, RA3 and RG, reserved and paused hours |
| `finops_glue_estimate` | DPU-hours by Glue version; Glue 6.0 on Graviton, Flex, EMR Serverless |
| `finops_aws_quick_wins` | gp2 → gp3, S3 Standard-IA, NAT Gateway traffic, internet egress |
| `ai_business_ideas` | Where Ai could start for a given line of small business |
| `ai_automation_value` | Hours and money a week of repeated tasks could give back, from your own numbers |
| `tihub_services`, `tihub_contact` | What TiHub does, prices, how to reach the team |
| `tihub_request_proposal` | Sends a request to TiHub, only after the user gave name and email and confirmed the read-back |

Every price carries its official source and the date it was checked (`data/prices-*.json`). Savings use only the shares you give; otherwise they are shown per 10% or marked as a scenario. Nothing you type is stored; logs keep the tool name and timing only.

## License

MIT. Prices are public list prices from each vendor; your contract changes them.

## Development

### Layout

| Path | What |
|---|---|
| `engine/` | Plain JS used by both the server and the site: `prices.js` (generated), `finops.js` (Databricks, Snowflake, Redshift, Glue, AWS quick wins), `smb.js` (ai.tihub.space ideas and automation value), `company.js` (services, contacts, next step) |
| `data/prices-YYYY-MM-DD.json` | Every list price with unit, region, official source URL and check date |
| `docs/prices-notes-*.md` | How prices were collected and what was left out |
| `scripts/gen_prices.py` | `data/*.json` → `engine/prices.js`. Re-run after a price refresh |
| `server/` | `tools.js` (10 tools), `app.js` (Web-standard handler: `/mcp`, `/`, `/health`, `/robots.txt`, `/llms.txt`), `lambda.js`, `dev.js` |
| `infra/` | `stack.yml` (Lambda arm64 + HTTP API + custom domain), `deploy.sh` |
| `site-finops/` | `build.py` (reuses the security.tihub.space generator), `assets/calc.js`, `public/`, `deploy.sh`, `tests/site.check.cjs` |

### Commands

```bash
npm test                          # engine arithmetic + end-to-end MCP over the SDK client
npm run dev                       # http://127.0.0.1:8787/mcp
bash infra/deploy.sh              # tests, zip, upload, CloudFormation stack tihub-mcp (needs TIHUB_AWS_ACCOUNT or infra/.account)
node scripts/live-check.js        # official MCP client against https://mcp.tihub.space/mcp
python3 site-finops/build.py      # → site-finops/dist
bash site-finops/deploy.sh        # build + sync to s3://finops.tihub.space with content types
node site-finops/tests/site.check.cjs https://finops.tihub.space/   # browser check, desktop and phone
```

### Rules the tools follow

- Today's cost is list-price arithmetic. A saving uses only shares the user gave; otherwise it is shown "per 10%" or marked as a scenario.
- Every answer ends with the next step: a free 30-minute call and a request option.
- `tihub_request_proposal` sends only after the user gave name and email and said yes to the read-back (`confirmed_by_user: true`). It posts to the Formspree form of ai.tihub.space (env `LEAD_FORM_URL`; `LEAD_DRY_RUN=1` in tests).
- Logs: tool name, arguments and timing. No IP addresses, names or emails.

### DNS (Cloudflare zone tihub.space)

- `mcp` CNAME → API Gateway regional domain (stack output `DomainTarget`), **DNS-only** (TLS by ACM in eu-west-1; the zone is Flexible SSL).
- `finops` CNAME → `finops.tihub.space.s3-website-eu-west-1.amazonaws.com`, proxied.

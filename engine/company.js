// TiHub facts the MCP server and the sites share. Copy comes from the live sites
// (tihub.space /services and /about, ai.tihub.space, security.tihub.space, checked 2026-12-12).
// Rules carried over from the sites: team voice ("we"), no invented clients, logos or figures.

export const CONTACT = {
  book_call: 'https://koalendar.com/e/meet-with-tim-ziabirov',
  email: 'tim@tihub.space',
  whatsapp: 'https://wa.me/34617326473',
  contact_page: 'https://tihub.space/contact',
  sites: {
    main: 'https://tihub.space',
    finops: 'https://finops.tihub.space',
    ai: 'https://ai.tihub.space',
    security: 'https://security.tihub.space',
  },
};

export const COMPANY = {
  name: 'TiHub',
  one_liner:
    'A senior-only data, cloud and AI engineering team. We cut cloud and data platform bills, build data platforms, ' +
    'AI assistants and products, and set up Ai for small businesses. Fixed prices, or paid from the savings.',
  facts: [
    '10+ years of production data engineering, including petabyte-scale ETL.',
    'LLM, RAG and agent systems shipped to production (35,000+ documents in a production RAG system).',
    'Senior engineers only: no juniors on your project and no account managers in between.',
    'NDA before access. Code, infrastructure and documentation live in your accounts from day one.',
    'A senior engineer signs off on every change.',
    'Contract with our European business entity or our US LLC. Remote-first, working worldwide.',
  ],
  not_claimed:
    'We do not publish client logos or invented case studies. References are given on a call.',
};

// One entry per thing a person can buy. `area` groups them for the services tool.
export const SERVICES = [
  {
    id: 'audit_fix', area: 'finops', name: 'Audit + Fix',
    price: 'Fixed price, from €4,900', duration: '1-2 weeks',
    what: 'We find the most expensive problem in your pipelines or cloud bill and fix it. Cost, reliability and architecture review, working code, a written prioritized fix plan. You keep everything.',
    url: 'https://tihub.space/services/data-engineering',
  },
  {
    id: 'platform_optimization', area: 'finops', name: 'Platform optimization (paid from savings)',
    price: 'A % of realised first-year savings. Zero savings means zero fee.', duration: '2-6 weeks',
    what: 'Our optimization agent and a senior engineer remove waste in Snowflake, Databricks, BigQuery or Redshift. Before/after cost report on your own bill.',
    url: 'https://finops.tihub.space',
  },
  {
    id: 'data_engineering', area: 'data', name: 'Data engineering consulting',
    price: 'From €4,900, or % of realised savings', duration: 'weeks, fixed scope',
    what: 'Platforms, pipelines, dbt, data quality and reliability, migrations (for example Redshift or Glue to Databricks or Snowflake), from architecture to handover.',
    url: 'https://tihub.space/services/data-engineering',
  },
  {
    id: 'rag_assistant', area: 'ai', name: 'RAG assistant',
    price: 'Fixed price, from €9,900', duration: '3 weeks',
    what: 'A production assistant that answers from your own documents, deployed in your cloud. Demo in week one, retrieval evals and guardrails, self-hosted LLM option.',
    url: 'https://tihub.space/services/ai-implementation',
  },
  {
    id: 'ai_agents', area: 'ai', name: 'AI implementation: agents and evaluations',
    price: 'Fixed scope, quoted after a call', duration: 'weeks',
    what: 'Agents, evaluations and self-hosted LLMs built into real business processes.',
    url: 'https://tihub.space/services/ai-implementation',
  },
  {
    id: 'ai_for_business', area: 'smb', name: 'Ai setup for small businesses and individuals',
    price: 'Free 30-minute walkthrough. You know the price before any work starts.', duration: 'a small setup works within days',
    what: 'Automations, a second brain, your own private Ai chat, analytics you can ask questions, Ai agents, or a turnkey build. Fully remote, worldwide. No tech skills needed.',
    url: 'https://ai.tihub.space',
  },
  {
    id: 'staff_augmentation', area: 'team', name: 'Staff augmentation',
    price: 'Monthly retainer, month-to-month by default', duration: 'starts in days; 3-12 months typical',
    what: 'A senior data or AI engineer embedded in your team, or a team extension of 2 to 3 engineers with a senior tech lead.',
    url: 'https://tihub.space/services/staff-augmentation',
  },
  {
    id: 'product_development', area: 'product', name: 'Product development',
    price: 'Fixed price for an MVP, or time and materials', duration: 'weeks',
    what: 'Full-stack apps, infrastructure as code and CI/CD. From MVP to production, code you own.',
    url: 'https://tihub.space/services/product-development',
  },
  {
    id: 'pqc_migration', area: 'security', name: 'Post-quantum cryptography migration and security',
    price: 'Quoted after a call', duration: 'staged',
    what: 'Cryptographic inventory, risk assessment, migration plan, hybrid ML-KEM in TLS 1.3, crypto-agility; plus audits and pentests, cloud and Kubernetes security, DevSecOps, monitoring and incident response, ISO 27001 / SOC 2 / NIS2 readiness.',
    url: 'https://security.tihub.space',
  },
];

export const AREAS = ['all', 'finops', 'data', 'ai', 'smb', 'security', 'team', 'product'];

export function servicesFor(area = 'all') {
  const list = area === 'all' ? SERVICES : SERVICES.filter((s) => s.area === area);
  return { company: COMPANY, services: list, contact: CONTACT };
}

// The closing block every calculator returns: the "next step" rule.
export function nextStep(kind = 'finops') {
  const why = {
    finops: 'A senior engineer can check these numbers against your real bill in a free 30-minute call. If we take on the work, you can pay from the realised savings: no savings, no fee.',
    smb: 'In a free 30-minute walkthrough we look at your week and show what Ai can take off your plate. You know the price before any work starts.',
    general: 'A free 30-minute call with the engineers who would do the work. No deck. NDA first if you want one.',
  }[kind] || '';
  return {
    text: why,
    book_call: CONTACT.book_call,
    email: CONTACT.email,
    site: kind === 'smb' ? CONTACT.sites.ai : kind === 'finops' ? CONTACT.sites.finops : CONTACT.sites.main,
    or: 'Or ask the assistant to send TiHub a request (tool tihub_request_proposal) with a short description.',
  };
}

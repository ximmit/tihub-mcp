#!/usr/bin/env python3
"""Builds finops.tihub.space into site-finops/dist/. Run: python3 site-finops/build.py
Look and components come from the security.tihub.space generator (the tihub.space family), imported read-only:
~/PycharmProjects/tihub-security-sketches/tools/build.py and assets/base.css, assets/site.js.
The calculators are the shared engine (../engine/*.js), copied into dist/assets/engine/."""
import importlib.util
import json
import os
import shutil
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
SEC = os.path.expanduser('~/PycharmProjects/tihub-security-sketches')
AI = os.path.expanduser('~/PycharmProjects/tihub-ai-landing')
spec = importlib.util.spec_from_file_location('secbuild', os.path.join(SEC, 'tools', 'build.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)

BOOK, FORM, EMAIL = S.BOOK, S.FORM, S.EMAIL
WA = 'https://wa.me/34617326473?text=' + quote("Hi, we'd like to talk about our cloud and data costs.")
EXT = S.EXT
MCP = 'https://mcp.tihub.space/mcp'
S.IC.update({
    'coin': '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.6-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.9-2.8 2.1 0 2.9 5.8 1.6 5.8 4.3 0 1.2-1.3 2.1-3 2.1-1.3 0-2.4-.6-3-1.5M12 6v1.8M12 16.3V18"/>',
    'db': '<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    'calc': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5"/>',
    'down': '<path d="M4 7l6 6 4-4 6 6M20 10v5h-5"/>',
    'spark': '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
    'plug': '<path d="M9 3v5M15 3v5M7 8h10v3a5 5 0 0 1-10 0zM12 16v5"/>',
})
i = S.i

PAGE = S.merge(S.LIGHT, {
    'acc': '#b45309', 'acc-2': '#d97706', 'acc-soft': '#fdf1e2', 'acc-ink': '#ffffff', 'dot': '#d97706',
    'tagline-bg': '#fdf1e2', 'tagline-fg': '#9a4507',
    'nav-bg': 'rgba(255,255,255,.94)', 'nav-line': '#e6e6ec', 'shadow-1': '0 1px 2px rgba(10,10,20,.04)',
    'hero-a': '#fffdfa', 'hero-b': '#fdf8f1', 'hero-c': '#faf2e7', 'hero-d': '#f5e9d8',
    'art-0': '#f6e5cc', 'art-1': '#f0d4ad', 'art-2': '#e7bd84', 'art-3': '#d99d55', 'art-l': 'rgba(255,255,255,.55)',
    'chat-bg': '#b45309', 'chat-fg': '#ffffff', 'feat-line': '#f0dcc0',
    'feat-bg': 'linear-gradient(180deg,#fbeedd 0%,#fdf6ec 55%,#fffdf9 100%)'})
BAND = S.merge(S.BLACK_BAND, {'acc': '#f5b25c', 'acc-soft': 'rgba(245,178,92,.13)', 'acc-ink': '#2a1603'})
PAPER = S.merge(S.LIGHT, {'acc': '#b45309', 'acc-soft': '#fdf1e2', 'acc-ink': '#ffffff',
                          'cta-a': '#f6e3c8', 'cta-b': '#faefdf', 'cta-c': '#fdf8f1', 'feat-line': '#f0dcc0'})

TITLE = 'TiHub FinOps · Cut your cloud and data bill, pay from the savings'
DESC = ('Senior engineers with AI agents cut Databricks, Snowflake, Redshift, Glue, AWS, Azure and GCP costs. '
        'Free calculators, a fixed-price audit from €4,900, or a share of what you save: no savings, no fee.')

CSS = '''
.mcpbox { display: grid; grid-template-columns: 1.2fr 1fr; gap: 24px; align-items: center; }
.mcpbox code { display: block; background: var(--surface); color: var(--ink); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; font-size: 15px; overflow: auto; }
.mcpbox ul { margin: 12px 0 0; padding-left: 18px; color: var(--mute); }
.clinks { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 18px; }
.clink { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); border-radius: 99px; padding: 8px 14px; font-size: 14px; color: var(--ink); background: var(--card-bg); text-decoration: none; }
.clink:hover { border-color: var(--acc); color: var(--acc); }
.crumbs { font-size: 13.5px; color: var(--mute-2); margin-bottom: 14px; }
.crumbs a { color: var(--mute-2); }
.prose { max-width: 820px; margin: 0 auto; }
.prose h2 { font: 600 28px/1.2 "Inter Tight", Inter, sans-serif; letter-spacing: -.01em; margin: 0 0 12px; }
.prose p, .prose li { color: var(--mute); font-size: 16px; line-height: 1.6; }
.ptable { width: 100%; border-collapse: collapse; font-size: 14.5px; margin: 10px 0 8px; background: var(--card-bg); }
.ptable th { text-align: left; font-weight: 500; color: var(--mute-2); font-size: 13px; border-bottom: 1px solid var(--line); padding: 8px 8px 8px 0; }
.ptable td { border-bottom: 1px solid var(--hair); padding: 9px 8px 9px 0; }
.ptable td:not(:first-child), .ptable th:not(:first-child) { text-align: right; white-space: nowrap; }
.pwrap { overflow-x: auto; }
.src { font-size: 13px; color: var(--soft); overflow-wrap: anywhere; }
.prose, .prose > * { min-width: 0; }
.src a { color: var(--soft); }
.stack { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 18px; }
.offers { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.offer.hl { border: 1px solid var(--acc); }
.offer { display: flex; flex-direction: column; }
.offer ul { flex: 1; }
.offer .price { font: 600 26px/1.15 "Inter Tight", Inter, sans-serif; margin: 10px 0 2px; letter-spacing: -.01em; }
.offer .per { color: var(--mute-2); font-size: 14px; }
.offer ul { margin: 12px 0 16px; padding-left: 18px; color: var(--mute); font-size: 14.5px; }
.faq details { border-bottom: 1px solid var(--line); padding: 14px 0; }
.faq summary { cursor: pointer; font: 500 17px/1.35 Inter, sans-serif; }
.faq p { color: var(--mute); margin: 8px 0 0; }
@media (max-width: 980px) { .mcpbox, .offers { grid-template-columns: 1fr; } }
'''


def head(title=TITLE, desc=DESC, url='https://finops.tihub.space/', ld=None):
    theme = '\n'.join([S.css_vars(':root', PAGE), S.css_vars('.band', BAND), S.css_vars('.paper', PAPER), ':root { color-scheme: light; }'])
    if ld is None:
        ld = [{"@context": "https://schema.org", "@type": "ProfessionalService", "name": "TiHub FinOps", "url": "https://finops.tihub.space/",
               "description": "Cloud and data platform cost optimization: Databricks, Snowflake, Redshift, Glue, AWS, Azure, GCP. Fixed-price audit or paid from savings.",
               "areaServed": "Worldwide", "parentOrganization": {"@type": "Organization", "name": "TiHub", "url": "https://tihub.space"},
               "makesOffer": [{"@type": "Offer", "name": "Audit + Fix", "price": "4900", "priceCurrency": "EUR"},
                              {"@type": "Offer", "name": "Platform optimization, paid from realised savings"}]}]
    lds = ''.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="TiHub FinOps">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta name="twitter:card" content="summary">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/base.css">
<link rel="stylesheet" href="/assets/calc.css">
<style>
{theme}
{CSS}
</style>
{lds}
</head>
<body>
'''


def nav(base=''):
    links = [(base + '#calc', 'Calculators', True), (base + '#offers', 'Pricing', False), (base + '#how', 'How it works', False), (base + '#ai', 'In ChatGPT', False), ('#faq', 'FAQ', False), ('#contact', 'Contact', False)]
    menu = ''.join(f'<a href="{h}">{t}{"<span class=new>Free</span>" if n else ""}</a>' for h, t, n in links)
    mm = ''.join(f'<a class="mm" href="{h}">{t}</a>' for h, t, _ in links)
    return f'''<header class="site-head">
  <nav class="nav" aria-label="Primary">
    <a class="logo" href="{base or '#top'}" aria-label="TiHub FinOps home">TiHub<span class="tagline">FinOps</span></a>
    <div class="menu">{menu}</div>
    <div class="nav-right">
      <button type="button" class="btn btn-w hide-md" data-chat>Talk to an engineer</button>
      <a data-track="book_nav" class="btn btn-k" href="{BOOK}" {EXT}>Book a call</a>
      <button type="button" id="burger" class="burger" aria-expanded="false" aria-controls="mobile-menu" aria-label="Menu">{i('menu')}</button>
    </div>
  </nav>
  <div id="mobile-menu" class="mobile-menu">{mm}<a class="btn btn-k" href="{BOOK}" {EXT}>Book a 30-min call</a></div>
</header>
'''


SNAPSHOT = [
    ('Run our read-only queries', 'Five minutes on your system tables or billing export. No access for us, nothing leaves your account.'),
    ('Send us the result', 'Paste it into the form or the chat. NDA first if you want one.'),
    ('Get the savings, ranked', 'Each lever with its monthly saving, the effort and the risk, checked by a senior engineer.'),
    ('We fix it, you pay from savings', 'Or take the list and do it yourselves. Either way, it is yours to keep.'),
]


def hero():
    rows = ''.join(f'<div class="prow"><span class="n">0{k + 1}</span><b>{t}</b><span class="d">{d}</span></div>' for k, (t, d) in enumerate(SNAPSHOT))
    return f'''<section class="hero hero-card" id="top">
  {S.art()}
  <div class="wrap hero-in center">
    <span class="pill"><span class="dot"></span>No savings, no fee</span>
    <h1>Your cloud and data bill, cut.<br>Pay from the savings.</h1>
    <p class="hero-sub">Senior engineers with AI agents go through your Databricks, Snowflake, Redshift, Glue and cloud bill, fix the waste and prove the saving on your own invoice. Fast, fixed-price, or paid from what you save.</p>
    <div class="ctas">
      <a data-track="book_top" class="btn btn-k btn-lg" href="{BOOK}" {EXT}>Book a 30-min call</a>
      <a class="btn btn-w btn-lg" href="#calc">{i('calc')} Estimate your savings</a>
    </div>
    {S.badges(['Senior engineers only', 'Read-only first, NDA before access', 'Code stays in your accounts'])}
    <div class="panel">
      <div class="panel-head">{i('coin')} Free cost snapshot · how it works</div>
      {rows}
    </div>
  </div>
</section>
'''


CALC_PAGES = [('databricks', 'databricks-cost-calculator', 'Databricks'), ('snowflake', 'snowflake-cost-calculator', 'Snowflake'),
              ('redshift', 'redshift-cost-calculator', 'Redshift'), ('glue', 'aws-glue-cost-calculator', 'AWS Glue'),
              ('aws', 'aws-cost-savings-calculator', 'AWS quick wins')]


def calc():
    cards = ''.join(f'<a class="clink" href="/{slug}">{i("calc")} {t} cost calculator</a>' for _, slug, t in CALC_PAGES)
    return f'''<section class="sec wrap" id="calc" aria-labelledby="calc-h">
  <div class="sec-head center"><span class="pill">Free calculators</span><h2 class="h2" id="calc-h">What should your bill be?</h2>
  <p class="lede">Today's cost on public list prices, and what each lever saves. Every number you do not know stays a "per 10%" figure: we do not guess for you. Each calculator gives the read-only SQL to get your real inputs.</p></div>
  <div data-calc data-start="databricks"></div>
  <nav class="clinks" aria-label="Calculator pages">{cards}</nav>
</section>
'''


OFFERS = [
    ('Free cost snapshot', 'Free', 'read-only, no access needed', ['Our queries on your system tables or billing export', 'Savings ranked by money, effort and risk', 'Checked by a senior engineer'], 'Get a snapshot', '#contact'),
    ('Audit + Fix', 'from €4,900', 'fixed price · 1-2 weeks', ['Cost, reliability and architecture review', 'Quick wins shipped in week one, working code', 'Written, prioritized fix plan; you keep everything'], 'Book the audit', BOOK),
    ('Platform optimization', '% of savings', 'paid from realised first-year savings · 2-6 weeks', ['Our optimization agent and a senior engineer remove waste', 'Snowflake, Databricks, BigQuery, Redshift, Glue, cloud', 'Before/after report on your own bill. Zero savings, zero fee'], 'Cut our costs', BOOK),
]


def offers():
    cards = ''
    for n, (t, p, per, items, btn, href) in enumerate(OFFERS):
        ext = EXT if href.startswith('http') else ''
        cards += f'''<article class="card offer{" hl paper" if n == 2 else ""}"><span class="kl">{i('coin' if n else 'calc')} {t}</span>
      <div class="price">{p}</div><div class="per">{per}</div><ul>{''.join(f"<li>{x}</li>" for x in items)}</ul>
      <a data-track="offer_{n}" class="btn {"btn-k" if n else "btn-w"}" href="{href}" {ext}>{btn} {i('arrow')}</a></article>'''
    stack = ''.join(f'<span class="tag">{x}</span>' for x in ['Databricks', 'Snowflake', 'BigQuery', 'Redshift', 'AWS Glue', 'EMR', 'Airflow', 'dbt', 'Spark', 'AWS', 'Azure', 'GCP', 'Kubernetes', 'Terraform'])
    return f'''<section class="sec wrap" id="offers" aria-labelledby="offers-h">
  <div class="sec-head center"><span class="pill">Pricing</span><h2 class="h2" id="offers-h">Fixed prices. Or pay from savings.</h2>
  <p class="lede">Start free, then pick a fixed-price audit or let us take a share of what you actually save, measured on your own bill. Migrations and new platforms are quoted the same way: fixed scope, fixed timeline.</p></div>
  <div class="offers">{cards}</div>
  <p class="lede center" style="margin-top:26px">The tools we work in. Not a client list.</p>
  <div class="stack">{stack}</div>
</section>
'''


HOW = [
    ('Step 1', '30-minute call', 'Tell us what the bill looks like and what worries you. We tell you where we would look first.'),
    ('Step 2', 'Read-only and NDA', 'Read-only access or exports first, your NDA or ours. Nothing changes without your sign-off.'),
    ('Step 3', 'Fixes by impact', 'Biggest saving first: cluster and warehouse settings, schedules, storage, queries, commitments. In your repos and accounts.'),
    ('Step 4', 'Proof on your bill', 'Before and after on your own invoice. That number, not ours, decides the fee on the savings plan.'),
]


def how():
    steps = ''.join(f'<article class="card"><span class="kl">{a}</span><h3>{b}</h3><p>{c}</p></article>' for a, b, c in HOW)
    return f'''<section class="sec wrap" id="how" aria-labelledby="how-h">
  <div class="sec-head center"><span class="pill">How it works</span><h2 class="h2" id="how-h">Fast, and nothing breaks</h2>
  <p class="lede">AI agents read the usage data and draft the fixes. Senior engineers decide, apply and sign off every change.</p></div>
  <div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">{steps}</div>
</section>
'''


def ai_section():
    return f'''<section class="sec wrap" id="ai" aria-labelledby="ai-h">
  <div class="card mcpbox">
    <div><span class="kl">{i('plug')} New · MCP server</span><h2 class="h2" id="ai-h" style="font-size:32px">These calculators work inside ChatGPT, Claude and Cursor</h2>
      <p class="lede" style="margin:10px 0 0">Ask your assistant "what would our Snowflake bill be with auto-suspend at 60 seconds?" and get the same numbers as here, with sources. Free, no sign-up, no access to your systems.</p>
      <ul><li>Databricks, Snowflake, Redshift, Glue and AWS calculators</li><li>Read-only SQL to get your real inputs</li><li>A direct line to our engineers when you want help</li></ul></div>
    <div><code>{MCP}</code><p class="note" style="margin:10px 0 14px">Add it as a custom connector (ChatGPT, Claude) or an MCP server (Cursor, Claude Code).</p>
      <a data-track="mcp_page" class="btn btn-k" href="https://mcp.tihub.space/" {EXT}>How to connect {i('arrow')}</a></div>
  </div>
</section>
'''


FAQ = [
    ('Do you need access to our systems?', 'Not to start. The free snapshot runs on read-only queries you run yourself. For the audit or the optimization work we use read-only or least-privilege access after an NDA, and every change is applied in your accounts with your sign-off.'),
    ('How do you measure the savings?', 'On your own bill: the same workload before and after, normalised for growth. That number decides the fee on the savings plan. Zero savings means zero fee.'),
    ('What does it cost?', 'The snapshot is free. Audit + Fix is a fixed price from €4,900 for 1-2 weeks. Platform optimization is a share of realised first-year savings, agreed before we start.'),
    ('Which platforms and clouds?', 'Databricks, Snowflake, BigQuery, Redshift, AWS Glue and EMR, Airflow and dbt, on AWS, Azure and GCP.'),
    ('Can you also migrate or build the platform?', 'Yes. Redshift or Glue to Databricks or Snowflake, Unity Catalog migrations, new platforms from scratch. Fixed scope and timeline, senior engineers only.'),
    ('Where are you based?', 'Remote-first, working worldwide. Contract with our European business entity or our US LLC.'),
]


def faq():
    items = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in FAQ)
    return f'''<section class="sec wrap faq" id="faq" aria-labelledby="faq-h">
  <div class="sec-head center"><span class="pill">FAQ</span><h2 class="h2" id="faq-h">Questions teams ask first</h2></div>
  <div style="max-width:820px;margin:0 auto">{items}</div>
</section>
'''


def contact():
    radios = [('snapshot', 'Free cost snapshot'), ('audit', 'Audit + Fix'), ('optimization', 'Pay from savings'), ('migration', 'Migration or new platform')]
    r = ''.join(f'<label><input type="radio" name="interest" value="{v}"{" checked" if n == 0 else ""}><span>{t}</span></label>' for n, (v, t) in enumerate(radios))
    return f'''<section class="contact paper" id="contact" aria-labelledby="contact-h">
  {S.art()}
  <div class="wrap contact-in">
    <div>
      <span class="pill">Contact</span>
      <h2 id="contact-h" style="margin-top:16px">Talk to an engineer</h2>
      <p class="lede">Book a call, message us on WhatsApp or chat right here. The engineers who would do the work reply.</p>
      <div class="reach">
        <a data-track="book_contact" class="btn btn-k btn-lg" href="{BOOK}" {EXT}>{i('cal')} Book a 30-min call</a>
        <a data-track="wa_contact" class="btn btn-wa btn-lg" href="{WA}" {EXT}>{S.WA_SVG} Message us on WhatsApp</a>
        <button data-track="chat_contact" type="button" class="btn btn-w btn-lg" data-chat>{i('chat')} Chat online</button>
        <p class="mail">Prefer email? <a data-track="email_contact" href="mailto:{EMAIL}">Email us</a></p>
      </div>
    </div>
    <form class="lead" data-lead-form action="{FORM}" method="POST" novalidate>
      <h3>Or leave a note. An engineer gets back to you.</h3>
      <p class="fsub">Numbers from the calculator help. A sentence is enough.</p>
      <input type="hidden" name="_subject" value="FinOps: request">
      <input type="hidden" name="source" value="finops.tihub.space">
      <input type="text" name="_gotcha" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="field"><span>Your name</span><input type="text" name="name" required maxlength="120" autocomplete="name"></label>
      <label class="field"><span>Work email or phone</span><input type="text" name="contact" required maxlength="120" autocomplete="email" placeholder="Where should we reply?"></label>
      <fieldset class="field"><legend>What do you need?</legend><div class="radios">{r}</div></fieldset>
      <label class="field"><span>What does the bill look like? <i>(optional)</i></span><textarea name="message" rows="4" maxlength="3000"></textarea></label>
      <button class="btn btn-k btn-lg" type="submit">Send</button>
      <p class="form-msg" role="status" aria-live="polite"></p>
    </form>
  </div>
</section>
'''


def footer():
    return f'''<footer class="foot">
  <div class="wrap foot-in">
    <div><a class="logo" href="/">TiHub<span class="tagline">FinOps</span></a>
      <p>Cloud and data cost optimization by senior engineers with AI agents. Part of <a href="https://tihub.space">TiHub</a>.</p></div>
    <div><h4>Calculators</h4>{"".join(f'<a class="fl" href="/{slug}">{t}</a>' for _, slug, t in CALC_PAGES)}</div>
    <div><h4>TiHub</h4><a class="fl" href="https://tihub.space" {EXT}>tihub.space</a><a class="fl" href="https://ai.tihub.space" {EXT}>Ai for business</a><a class="fl" href="https://security.tihub.space" {EXT}>Security</a><a class="fl" href="https://mcp.tihub.space/" {EXT}>MCP server</a></div>
    <div><h4>Contact</h4><a data-track="book_footer" class="fl" href="{BOOK}" {EXT}>Book a call</a><a data-track="wa_footer" class="fl" href="{WA}" {EXT}>WhatsApp</a><a data-track="email_footer" class="fl" href="mailto:{EMAIL}">Email us</a><a data-track="chat_footer" class="fl" href="#contact" data-chat>Chat online</a></div>
    <div class="fbar"><span>&copy; 2026 TiHub · EU business entity · US LLC · working worldwide</span><a href="https://tihub.space/privacy" {EXT}>Privacy</a></div>
  </div>
</footer>
<div class="chat-fab" aria-label="Live chat">
  <div class="hint"><b>Questions?</b>Chat with an engineer</div>
  <button data-track="chat_fab" type="button" data-chat aria-label="Open chat">{i('chat')}</button>
</div>
<script src="/assets/pulse.js" defer></script>
<script src="/assets/site.js" defer></script>
<script type="module" src="/assets/calc.js"></script>
</body>
</html>
'''



# ───────────────────────── Calculator pages (one URL per platform) ─────────────────────────
def load_prices():
    src = open(os.path.join(REPO, 'engine', 'prices.js')).read()
    body = src[src.index('export const PRICES = ') + len('export const PRICES = '):].rstrip().rstrip(';')
    return json.loads(body)


P = load_prices()
CHECKED = P['checked']


def money(x, d=None):
    if d is None:
        d = 4 if x < 0.1 else (3 if x < 1 else 2)
    t = f'{x:,.{d}f}'.rstrip('0').rstrip('.') if d > 2 else f'{x:,.2f}'
    return '$' + t


def table(head, rows):
    th = ''.join(f'<th>{h}</th>' for h in head)
    tr = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return f'<div class="pwrap"><table class="ptable"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'


def sources(area):
    links = ' · '.join(f'<a href="{x["url"]}" {EXT}>{x["title"]}</a>' for x in P[area]['sources'])
    return f'<p class="src">List prices, checked {CHECKED}. Sources: {links}.</p>'


def dbx_tables():
    D = P['databricks']
    names = [('jobs', 'Jobs compute'), ('jobs_photon', 'Jobs compute, Photon'), ('all_purpose', 'All-purpose compute'), ('serverless_jobs', 'Serverless jobs'),
             ('serverless_all_purpose', 'Serverless notebooks'), ('sql_classic', 'SQL Classic'), ('sql_pro', 'SQL Pro'), ('sql_serverless', 'SQL Serverless'),
             ('dlt_core', 'Lakeflow Pipelines Core'), ('dlt_pro', 'Lakeflow Pipelines Pro'), ('dlt_advanced', 'Lakeflow Pipelines Advanced'), ('dlt_serverless', 'Lakeflow Pipelines serverless')]
    rows = [[n, money(D['aws']['premium'][k]), money(D['aws']['enterprise'][k]), money(D['azure']['premium'][k]), money(D['gcp']['premium'][k])] for k, n in names]
    return table(['$ per DBU', 'AWS Premium', 'AWS Enterprise', 'Azure Premium', 'GCP Premium'], rows) + sources('databricks')


def snow_tables():
    S_ = P['snowflake']
    ed = table(['Edition', '$ per credit'], [[k.replace('_', ' ').title().replace('Vps', 'VPS'), money(v)] for k, v in S_['usd_per_credit'].items()])
    sizes = table(['Warehouse size', 'Credits per hour (Gen1)', 'Enterprise, $ per hour'],
                  [[k.upper(), f'{v:g}', money(v * S_['usd_per_credit']['enterprise'])] for k, v in S_['credits_per_hour'].items()])
    return ed + sizes + sources('snowflake')


def rs_tables():
    R = P['redshift']
    nodes = table(['Node', 'vCPU', 'Memory, GiB', 'On demand, $ per hour', 'Per month, always on'],
                  [[n, f'{R["node_vcpu"][n]:g}', f'{R["node_memory_gib"][n]:g}', money(v), money(v * 730, 0)] for n, v in R['node_usd_per_hour'].items()])
    res = table(['Reserved, effective $ per hour'] + list(next(iter(R['reserved_effective_usd_per_hour'].values())).keys()),
                [[n] + [money(x) for x in t.values()] for n, t in R['reserved_effective_usd_per_hour'].items()])
    return nodes + res + sources('redshift')


def glue_tables():
    G = P['glue_emr']
    ver = table(['Glue version', 'Standard, $ per DPU-hour', 'Flex, $ per DPU-hour'],
                [[k, money(v), money(G['glue_flex_usd_per_dpu_hour'][k])] for k, v in G['glue_usd_per_dpu_hour'].items()])
    workers = table(['Worker type', 'DPU per worker'], [[k, f'{v:g}'] for k, v in G['dpu_per_worker'].items()])
    return ver + workers + sources('glue_emr')


def aws_tables():
    A = P['aws_general']
    rows = [['EBS gp2, per GB-month', money(A['ebs_gp2_usd_per_gb_month'])], ['EBS gp3, per GB-month', money(A['ebs_gp3_usd_per_gb_month'])],
            ['S3 Standard, per GB-month', money(A['s3_standard_usd_per_gb_month'])], ['S3 Standard-IA, per GB-month', money(A['s3_standard_ia_usd_per_gb_month'])],
            ['S3 Standard-IA retrieval, per GB', money(A['s3_standard_ia_retrieval_usd_per_gb'])], ['S3 Glacier Instant Retrieval, per GB-month', money(A['s3_glacier_instant_usd_per_gb_month'])],
            ['NAT Gateway, per hour', money(A['nat_usd_per_hour'])], ['NAT Gateway, per GB processed', money(A['nat_usd_per_gb'])],
            ['Data transfer out to the internet, per GB (first tier)', money(A['egress_usd_per_gb_first_tier'])],
            ['Compute Savings Plans, maximum discount', f'{A["compute_savings_plans_max_discount_pct"]:g}%']]
    return table(['Item (us-east-1)', 'List price'], rows) + sources('aws_general')


D_, S_, R_, G_, A_ = P['databricks'], P['snowflake'], P['redshift'], P['glue_emr'], P['aws_general']
TOOL_PAGES = {
    'databricks': dict(
        slug='databricks-cost-calculator',
        title='Databricks Cost Calculator: DBU prices for 2026 · TiHub FinOps',
        h1='Databricks cost calculator',
        desc=f'Estimate your monthly Databricks bill from DBUs on {CHECKED} list prices for AWS, Azure and GCP, and see what moving jobs off all-purpose clusters, auto-termination and spot instances save. Free, with read-only SQL for your real numbers.',
        lede='Put in your monthly DBUs by product, or run our read-only query on system.billing.usage and paste the totals. You get today\'s cost on list prices and the levers that cut it, each with its own number.',
        tables=dbx_tables,
        levers=['<b>Scheduled work on all-purpose clusters.</b> The same notebook run as a job costs ' + money(D_['aws']['premium']['jobs']) + ' instead of ' + money(D_['aws']['premium']['all_purpose']) + ' per DBU on AWS Premium.',
                '<b>Idle interactive clusters.</b> Auto-termination and cluster policies stop paying for clusters nobody uses, both the DBUs and the VMs.',
                '<b>Spot workers</b> for fault-tolerant jobs, with on-demand drivers.',
                f'<b>Photon only where it pays back.</b> Same price per DBU, but {D_["photon_dbu_multiplier"]["all_purpose"]:g}x DBUs per hour on all-purpose and up to {D_["photon_dbu_multiplier"]["jobs_aws"]:g}x on AWS jobs compute.',
                '<b>Serverless where idle time dominates.</b> Serverless rates include the VMs, so short and bursty work often costs less there.'],
        faq=[('How is Databricks priced?', f'You pay Databricks for DBUs (Databricks Units) at a rate set by the product and tier, and for classic compute you also pay your cloud provider for the VMs. On AWS Premium (us-east-1) Jobs compute is {money(D_["aws"]["premium"]["jobs"])} per DBU, All-purpose {money(D_["aws"]["premium"]["all_purpose"])} and SQL Serverless {money(D_["aws"]["premium"]["sql_serverless"])}. Serverless rates already include the compute.'),
             ('Is the Standard tier still available?', 'No. Databricks has retired the Standard tier; new workspaces are Premium or Enterprise, and Azure Databricks offers Premium only. The calculator covers the tiers you can buy today.'),
             ('Does Photon cost more?', f'The price per DBU is the same, but a Photon cluster consumes more DBUs per hour: {D_["photon_dbu_multiplier"]["all_purpose"]:g}x on all-purpose compute and up to {D_["photon_dbu_multiplier"]["jobs_aws"]:g}x on AWS jobs compute. It saves money only when the work finishes at least that much faster.'),
             ('Where do I get my real DBU numbers?', 'From the system table system.billing.usage joined to system.billing.list_prices. The calculator shows the read-only query; it runs in your workspace and nothing leaves it.')]),
    'snowflake': dict(
        slug='snowflake-cost-calculator',
        title='Snowflake Cost Calculator: credits, warehouses and storage · TiHub FinOps',
        h1='Snowflake cost calculator',
        desc=f'Estimate your Snowflake bill from warehouse sizes and hours on {CHECKED} list prices (credit price by edition, Gen1 and Gen2 warehouses, storage), and see what auto-suspend and right-sizing save. Free, with read-only SQL.',
        lede='List your warehouses with size and hours a day, or run our read-only query on WAREHOUSE_METERING_HISTORY. You get credits, dollars and the levers that cut them.',
        tables=snow_tables,
        levers=['<b>Idle time.</b> A warehouse bills every second it runs, with a 60-second minimum each time it resumes. Auto-suspend and fewer always-on warehouses cut credits that do no work.',
                '<b>Right size.</b> Each size up doubles the credits per hour. A size down often meets the same deadlines.',
                f'<b>Gen2 only where it pays.</b> Gen2 warehouses use {S_["gen2_multiplier"]["aws"]:g}x credits per hour on AWS ({S_["gen2_multiplier"]["azure"]:g}x on Azure) and go up to {S_["gen2_max_size"].upper()}.',
                '<b>Expensive queries.</b> Clustering, search optimization and result reuse for the queries that run all day.',
                '<b>Guardrails.</b> Resource monitors and budgets per team, and a capacity contract once usage is stable.'],
        faq=[('How much does a Snowflake credit cost?', f'On demand in AWS us-east-1: Standard {money(S_["usd_per_credit"]["standard"])}, Enterprise {money(S_["usd_per_credit"]["enterprise"])}, Business Critical {money(S_["usd_per_credit"]["business_critical"])} and VPS {money(S_["usd_per_credit"]["vps"])} per credit. Capacity contracts are usually cheaper; enter your own price in the calculator.'),
             ('How many credits does a warehouse use per hour?', f'X-Small uses {S_["credits_per_hour"]["xs"]:g} credit per hour and each size doubles it, up to {S_["credits_per_hour"]["6xl"]:g} for 6X-Large (Gen1). Billing is per second, with a 60-second minimum each time a warehouse starts.'),
             ('What does storage cost?', f'{money(S_["storage_usd_per_tb_month"])} per TB per month on demand in AWS us-east-1, measured after compression.'),
             ('Where do I get my real numbers?', 'From SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY for credits and QUERY_ATTRIBUTION_HISTORY for the idle share. The calculator shows both read-only queries.')]),
    'redshift': dict(
        slug='redshift-cost-calculator',
        title='Redshift Cost Calculator: Serverless vs Provisioned (RA3, RG) · TiHub FinOps',
        h1='Redshift cost calculator: Serverless vs provisioned',
        desc=f'Compare the monthly cost of the same Amazon Redshift workload on provisioned RA3 or RG nodes, reserved nodes, paused clusters and Serverless, on {CHECKED} list prices. Free, with the query to get your real usage.',
        lede='Enter your node type, node count and busy hours. The calculator prices the same workload six ways and marks the cheapest. Our Serverless sizing assumption is stated in the result.',
        tables=rs_tables,
        levers=['<b>Pay for busy hours only.</b> A provisioned cluster bills every hour it is up. Pausing it outside busy hours, or moving to Serverless, removes the idle hours.',
                f'<b>Reserved nodes</b> for clusters that run all the time: a 3-year all-upfront ra3.xlplus costs {money(R_["reserved_effective_usd_per_hour"]["ra3.xlplus"]["3 years, all upfront"])} per hour instead of {money(R_["node_usd_per_hour"]["ra3.xlplus"])} on demand.',
                f'<b>RG nodes.</b> The Graviton-based RG family costs less than RA3: rg.xlarge is {money(R_["node_usd_per_hour"]["rg.xlarge"])} per hour against {money(R_["node_usd_per_hour"]["ra3.xlplus"])} for ra3.xlplus with the same vCPU and memory.',
                '<b>Workload management and sort keys</b> so fewer nodes, or fewer RPUs, do the same work.'],
        faq=[('How is Redshift Serverless priced?', f'{money(R_["serverless_usd_per_rpu_hour"])} per RPU-hour in us-east-1, charged while the workgroup runs queries. Base capacity starts at {R_["serverless_min_base_rpu"]:g} RPU (the default is {R_["serverless_default_base_rpu"]:g}), and one RPU provides {R_["serverless_memory_gb_per_rpu"]:g} GB of memory. Managed storage is {money(R_["rms_usd_per_gb_month"])} per GB-month.'),
             ('How many RPUs match my cluster?', 'AWS publishes no official mapping from nodes to RPUs. The calculator assumes the same memory (1 RPU = 16 GB) rounded to an allowed base capacity, and says so in the result. Test on your own workload before switching.'),
             ('Is Serverless always cheaper?', 'No. It wins when the warehouse is idle much of the day. A cluster that is busy around the clock is usually cheaper on reserved nodes.'),
             ('Where do I get my real usage?', 'From SYS_QUERY_HISTORY: busy hours per day and the queries that drive them. The calculator shows the read-only query.')]),
    'glue': dict(
        slug='aws-glue-cost-calculator',
        title='AWS Glue Cost Calculator: DPU-hours, Flex and Glue 6.0 · TiHub FinOps',
        h1='AWS Glue cost calculator',
        desc=f'Estimate your AWS Glue Spark bill from DPU-hours or a list of jobs on {CHECKED} list prices, and see what Glue 6.0, Flex and EMR Serverless would save. Free, with the Cost Explorer command for your real numbers.',
        lede='Give your monthly DPU-hours, or list your jobs with worker type, workers, minutes and runs. The calculator applies the 1-minute minimum and prices the same capacity on Glue Flex and EMR Serverless.',
        tables=glue_tables,
        levers=[f'<b>Move to Glue 6.0 on Graviton.</b> {money(G_["glue_usd_per_dpu_hour"]["6.0+ Graviton"])} per DPU-hour instead of {money(G_["glue_usd_per_dpu_hour"]["5.x and earlier"])} for Glue 5.x and earlier. Each job needs a test run on the newer Spark.',
                '<b>Glue Flex</b> for jobs that are not time-critical: the same jobs at a lower DPU-hour price, started when spare capacity is available.',
                '<b>Right number and size of workers</b>, auto scaling and job bookmarks, so jobs do not reprocess old data.',
                '<b>EMR Serverless</b> for large, steady Spark jobs, where the lower price pays back the extra setup.'],
        faq=[('How is AWS Glue priced?', f'Per DPU-hour, billed per second with a 1-minute minimum. One DPU is 4 vCPU and 16 GB of memory; a G.1X worker is 1 DPU and a G.2X worker is 2. In us-east-1 a DPU-hour costs {money(G_["glue_usd_per_dpu_hour"]["5.x and earlier"])} on Glue 5.x and earlier and {money(G_["glue_usd_per_dpu_hour"]["6.0+"])} on Glue 6.0 and later.'),
             ('What is Glue Flex?', f'An execution class for non-urgent jobs at {money(G_["glue_flex_usd_per_dpu_hour"]["6.0+"])} per DPU-hour on Glue 6.0+ ({money(G_["glue_flex_usd_per_dpu_hour"]["5.x and earlier"])} on older versions). Jobs may start later and can be interrupted, so it suits nightly batches with slack.'),
             ('Is EMR Serverless cheaper than Glue?', 'Often for big, steady jobs: the same vCPU and memory cost less per hour. Small jobs rarely pay back the extra setup (images, permissions, job submission). The calculator shows both numbers.'),
             ('Where do I get my real DPU-hours?', 'From Cost Explorer, grouped by usage type for the AWS Glue service. The calculator gives the read-only CLI command.')]),
    'aws': dict(
        slug='aws-cost-savings-calculator',
        title='AWS Cost Savings Calculator: gp3, S3, NAT Gateway, Savings Plans · TiHub FinOps',
        h1='AWS cost savings calculator',
        desc=f'Estimate the monthly savings from the common AWS quick wins on {CHECKED} list prices: gp2 to gp3, S3 Standard-IA for rarely read data, VPC endpoints instead of NAT Gateway traffic, and Savings Plans. Free.',
        lede='Enter what you have: GB of gp2 volumes, TB in S3, NAT gateways and their traffic, steady compute spend. Each quick win gets its own monthly number, and anything you do not know shows as a per-10% figure.',
        tables=aws_tables,
        levers=[f'<b>gp2 to gp3.</b> {money(A_["ebs_gp3_usd_per_gb_month"])} instead of {money(A_["ebs_gp2_usd_per_gb_month"])} per GB-month, with a 3,000 IOPS and 125 MB/s baseline included. Volumes convert online.',
                '<b>S3 lifecycle rules</b> move rarely read data to Standard-IA or Glacier Instant Retrieval. Watch the retrieval fee for data that is read often.',
                '<b>VPC gateway endpoints</b> for S3 and DynamoDB. They carry that traffic without the NAT Gateway per-GB charge.',
                f'<b>Savings Plans</b> for steady compute, up to {A_["compute_savings_plans_max_discount_pct"]:g}% off with Compute Savings Plans.'],
        faq=[('Is converting gp2 to gp3 safe?', 'Yes. EBS changes the volume type online, without detaching it. Check volumes that need more than the gp3 baseline of 3,000 IOPS or 125 MB/s and set those values on the gp3 volume.'),
             ('How do VPC endpoints cut NAT Gateway costs?', f'A NAT Gateway charges {money(A_["nat_usd_per_hour"])} per hour and {money(A_["nat_usd_per_gb"])} per GB it processes. Traffic to S3 and DynamoDB through a gateway endpoint skips the NAT Gateway, and gateway endpoints have no extra charge.'),
             ('When is S3 Standard-IA worth it?', f'For data read rarely. It costs {money(A_["s3_standard_ia_usd_per_gb_month"])} per GB-month instead of {money(A_["s3_standard_usd_per_gb_month"])}, plus {money(A_["s3_standard_ia_retrieval_usd_per_gb"])} per GB read, with a 30-day minimum and a 128 KB minimum object size.'),
             ('Where do I get my real numbers?', 'From Cost Explorer and a few read-only AWS CLI calls (describe-volumes, Cost Explorer by usage type). The calculator lists them.')]),
}


def tool_page(key):
    T = TOOL_PAGES[key]
    url = f'https://finops.tihub.space/{T["slug"]}'
    title_short = next(t for k, _, t in CALC_PAGES if k == key)
    ld = [{"@context": "https://schema.org", "@type": "WebApplication", "name": T['h1'].replace('cost calculator', 'Cost Calculator'), "url": url,
           "applicationCategory": "BusinessApplication", "operatingSystem": "Any", "description": T['desc'],
           "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
           "provider": {"@type": "Organization", "name": "TiHub", "url": "https://tihub.space"}},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
              {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in T['faq']]},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": "TiHub FinOps", "item": "https://finops.tihub.space/"},
              {"@type": "ListItem", "position": 2, "name": T['h1'], "item": url}]}]
    others = ''.join(f'<a class="clink" href="/{slug}">{i("calc")} {t}</a>' for k, slug, t in CALC_PAGES if k != key)
    levers = ''.join(f'<li>{x}</li>' for x in T['levers'])
    faqs = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in T['faq'])
    body = f'''<section class="hero hero-card" id="top">
  {S.art()}
  <div class="wrap hero-in center">
    <p class="crumbs"><a href="/">TiHub FinOps</a> · <a href="/#calc">Calculators</a> · {title_short}</p>
    <span class="pill"><span class="dot"></span>Free · list prices checked {CHECKED}</span>
    <h1>{T['h1']}</h1>
    <p class="hero-sub">{T['lede']}</p>
    <div class="ctas">
      <a class="btn btn-k btn-lg" href="#calc">{i('calc')} Start the estimate</a>
      <a data-track="book_top" class="btn btn-w btn-lg" href="{BOOK}" {EXT}>Book a 30-min call</a>
    </div>
  </div>
</section>
<section class="sec wrap" id="calc" aria-label="{title_short} calculator">
  <div data-calc data-start="{key}" data-tools="{key}"></div>
  <nav class="clinks" aria-label="Other calculators">{others}</nav>
</section>
<section class="sec wrap prose" id="levers">
  <h2>Where the {title_short.replace(' quick wins', '')} money usually goes</h2>
  <ul>{levers}</ul>
  <p>Our engineers find these in your own usage data, apply the fixes in your accounts and prove the saving on your next bill. <a href="/#offers">Fixed price, or paid from the savings.</a></p>
</section>
<section class="sec wrap prose" id="prices">
  <h2>Prices the calculator uses</h2>
  {T['tables']()}
</section>
<section class="sec wrap faq" id="faq" aria-labelledby="faq-h">
  <div class="sec-head center"><h2 class="h2" id="faq-h">{title_short} costs: questions</h2></div>
  <div style="max-width:820px;margin:0 auto">{faqs}</div>
</section>'''
    return ''.join([head(T['title'], T['desc'], url, ld), nav('/'), '<main id="main">', body, '<div class="band">', offers(), '</div>', ai_section(), contact(), '</main>', footer()])


def page():
    return ''.join([head(), nav(), '<main id="main">', hero(), calc(), '<div class="band">', offers(), how(), '</div>', ai_section(), faq(), contact(), '</main>', footer()])


def build():
    dist = os.path.join(HERE, 'dist')
    shutil.rmtree(dist, ignore_errors=True)
    os.makedirs(os.path.join(dist, 'assets', 'engine'))
    with open(os.path.join(dist, 'index.html'), 'w') as f:
        f.write(page())
    for key, T in TOOL_PAGES.items():
        with open(os.path.join(dist, T['slug'] + '.html'), 'w') as f:
            f.write(tool_page(key))
    shutil.copy(os.path.join(SEC, 'assets', 'base.css'), os.path.join(dist, 'assets'))
    shutil.copy(os.path.join(SEC, 'assets', 'site.js'), os.path.join(dist, 'assets'))
    shutil.copy(os.path.join(AI, 'site', 'assets', 'pulse.js'), os.path.join(dist, 'assets'))
    shutil.copy(os.path.join(AI, 'site', 'favicon.svg'), dist)
    shutil.copy(os.path.join(HERE, 'assets', 'calc.js'), os.path.join(dist, 'assets'))
    shutil.copy(os.path.join(HERE, 'assets', 'calc.css'), os.path.join(dist, 'assets'))
    for n in ('finops.js', 'prices.js', 'company.js'):
        shutil.copy(os.path.join(REPO, 'engine', n), os.path.join(dist, 'assets', 'engine'))
    for n in os.listdir(os.path.join(HERE, 'public')):
        shutil.copy(os.path.join(HERE, 'public', n), dist)
    with open(os.path.join(dist, '404.html'), 'w') as f:
        f.write('<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Not found · TiHub FinOps</title>'
                '<meta http-equiv="refresh" content="0; url=/"><a href="/">TiHub FinOps</a>\n')
    print('built', dist)


if __name__ == '__main__':
    build()

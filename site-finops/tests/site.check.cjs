// Browser check of finops.tihub.space: node site-finops/tests/site.check.cjs [base] [shotsDir]
// Uses playwright-core from the ai.tihub.space project (no new dependency).
const { chromium } = require(require('path').join(process.env.HOME, 'PycharmProjects/tihub-ai-landing/node_modules/playwright-core'));
const BASE = process.argv[2] || 'http://127.0.0.1:4181/';
const SHOTS = process.argv[3] || '';
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  for (const [w, h, label] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/tawk|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
    await page.route(/tawk\.to|cloudfront\.net\/p|formspree/, (r) => r.fulfill({ status: 204, body: '' }));
    await page.goto(BASE, { waitUntil: 'networkidle' });
    ok((await page.title()).includes('TiHub FinOps'), `${label}: title`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(overflow <= 1, `${label}: no sideways scroll (${overflow}px)`);
    // Each calculator: example → a result with $ figures and sources
    for (const tool of ['databricks', 'snowflake', 'redshift', 'glue', 'aws']) {
      await page.click(`[data-tool="${tool}"]`);
      await page.click('#calc [data-example]');
      await page.waitForTimeout(150);
      const txt = await page.$eval('#calc .cout', (e) => e.innerText);
      const empty = await page.$eval('#calc .cout', (e) => e.classList.contains('is-empty'));
      ok(!empty && /\$\d/.test(txt) && /Prices checked 2026-12-12/.test(txt), `${label}: ${tool} example gives a result`);
    }
    // Typing changes the number (Databricks)
    await page.click('[data-tool="databricks"]');
    await page.click('#calc [data-clear]');
    await page.fill('[data-k="dbu.jobs"]', '1000');
    await page.waitForTimeout(100);
    const t1 = await page.$eval('#calc .cnow b', (e) => e.textContent);
    ok(t1 === '$150', `${label}: 1000 jobs DBUs on AWS premium = $150 (got ${t1})`);
    await page.fill('[data-k="all_purpose_idle_share"]', '30');
    // Percent survives a redraw (add row on snowflake keeps 40%)
    await page.click('[data-tool="snowflake"]'); await page.click('#calc [data-example]');
    await page.click('[data-add="warehouses"]');
    const idle = await page.$$eval('.crow [data-k="idle_share"]', (els) => els.map((e) => e.value));
    ok(idle.includes('40'), `${label}: percent shown as % after redraw (${idle.join(',')})`);
    // Send estimate fills the contact form
    await page.click('#calc [data-send]');
    await page.waitForTimeout(300);
    const msg = await page.$eval('#contact textarea[name="message"]', (e) => e.value);
    ok(/Snowflake estimate from finops\.tihub\.space/.test(msg), `${label}: estimate copied into the form`);
    ok(errors.length === 0, `${label}: no console errors ${errors.join(' | ')}`);
    // JSON-LD parses
    const lds = await page.$$eval('script[type="application/ld+json"]', (xs) => xs.map((x) => x.textContent));
    ok(lds.every((t) => { try { JSON.parse(t); return true; } catch { return false; } }), `${label}: JSON-LD parses (${lds.length})`);
    if (SHOTS) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `${SHOTS}/finops-${label}-top.png` });
      await page.click('[data-tool="databricks"]'); await page.click('#calc [data-example]');
      await (await page.$('#calc')).screenshot({ path: `${SHOTS}/finops-${label}-calc.png` });
      await page.screenshot({ path: `${SHOTS}/finops-${label}-full.png`, fullPage: true });
    }
    await page.close();
  }
  // One page per calculator
  const PAGES = { databricks: 'databricks-cost-calculator', snowflake: 'snowflake-cost-calculator', redshift: 'redshift-cost-calculator', glue: 'aws-glue-cost-calculator', aws: 'aws-cost-savings-calculator' };
  for (const [tool, slug] of Object.entries(PAGES)) {
    for (const [w, h, label] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/tawk|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
      await page.route(/tawk\.to|cloudfront\.net\/p|formspree/, (r) => r.fulfill({ status: 204, body: '' }));
      const res = await page.goto(BASE + slug + (BASE.startsWith('http://127.0.0.1') ? '.html' : ''), { waitUntil: 'networkidle' });
      ok(res.status() === 200, `${slug} ${label}: 200`);
      const tabs = await page.$$('[data-calc] [data-tool]');
      await page.click('#calc [data-example]'); await page.waitForTimeout(150);
      const txt = await page.$eval('#calc .cout', (e) => e.innerText);
      ok(tabs.length === 0 && /\$\d/.test(txt), `${slug} ${label}: single calculator, example gives a result`);
      const h1 = await page.$eval('h1', (e) => e.textContent);
      ok(/calculator/i.test(h1), `${slug} ${label}: h1 "${h1}"`);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      ok(ov <= 1, `${slug} ${label}: no sideways scroll (${ov}px)`);
      const lds = await page.$$eval('script[type="application/ld+json"]', (xs) => xs.map((x) => JSON.parse(x.textContent)['@type']));
      ok(lds.includes('FAQPage') && lds.includes('WebApplication'), `${slug} ${label}: JSON-LD ${lds.join(',')}`);
      await page.click('#calc [data-send]'); await page.waitForTimeout(250);
      const msg = await page.$eval('#contact textarea[name="message"]', (e) => e.value);
      ok(msg.length > 20, `${slug} ${label}: estimate copied into the form`);
      ok(errors.length === 0, `${slug} ${label}: no console errors ${errors.join(' | ')}`);
      if (SHOTS && tool === 'redshift') await page.screenshot({ path: `${SHOTS}/finops-${slug}-${label}.png`, fullPage: label === 'desktop' });
      await page.close();
    }
  }
  await browser.close();
  console.log(fails ? `${fails} FAILED` : 'all ok');
  process.exit(fails ? 1 : 0);
})();

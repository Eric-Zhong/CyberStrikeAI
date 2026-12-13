// populate_vulns_fixed2.js
// Adds a small set of demo vulnerabilities, ensuring the Add Vulnerability button is located after login.

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Login
  await page.goto('http://cyberstrikeai.dragonai.vip/#/vulnerabilities', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  // Wait for the vulnerabilities page to load and the Add button to appear
  await page.waitForSelector('button', { timeout: 30000 });
  await page.waitForTimeout(800);

  const vulns = [
    {
      title: '/api/login SQL injection',
      severity: 'Critical',
      status: 'Open',
      target: 'https://cyberstrikeai.dragonai.vip/api/login?user=1',
      type: 'SQL Injection',
      project: 'DragonAI',
      description: "Parameter `user` is concatenated into SQL query without sanitization, allowing injection of arbitrary statements.",
      preconditions: 'Authenticated as a normal user; no special privileges required.',
      reproduction_steps: "1. Send GET request to /api/login?user=1\\n2. Observe response.\\n3. Replace `1` with `1' OR '1'='1` and observe successful login bypass.",
      evidence: "GET /api/login?user=1' OR '1'='1 HTTP/1.1\\nHost: cyberstrikeai.dragonai.vip\\n...",
      impact: 'Unauthenticated attackers can obtain admin session, read/write any data.',
      recommendation: 'Use prepared statements or parameterized queries for all database access.',
      retest_notes: 'Attempt same payload; response should return error or sanitized input.'
    },
    {
      title: 'Reflected XSS on search page',
      severity: 'High',
      status: 'Open',
      target: 'https://bizapp1.biztalkgroup.vip/search?q=<script>alert(1)</script>',
      type: 'Cross‑Site Scripting (XSS)',
      project: 'BizTalkGroup',
      description: 'User supplied query parameter `q` is reflected without HTML encoding.',
      preconditions: 'None – any visitor can trigger.',
      reproduction_steps: "1. Open https://bizapp1.biztalkgroup.vip/search?q=%3Cscript%3Ealert(1)%3C/script%3E\\n2. Observe alert dialog in browser.",
      evidence: '<script>alert(1)</script> appears in page source.',
      impact: 'Attacker can execute arbitrary JS in victim browsers, steal cookies.',
      recommendation: 'Encode output using context‑appropriate HTML entity encoding.',
      retest_notes: 'Payload should be displayed as plain text, not executed.'
    }
  ];

  const selectCombo = async (selector, option) => {
    await page.locator(selector).click();
    await page.waitForTimeout(200);
    await page.getByRole('option', { name: option }).click();
    await page.waitForTimeout(200);
  };

  for (const v of vulns) {
    // Open Add Vulnerability dialog
    await page.getByRole('button', { name: 'Add vulnerability' }).click();
    await page.waitForTimeout(500);

    // Fill fields
    await page.locator('#title').fill(v.title);
    await selectCombo('#severity', v.severity);
    await selectCombo('#status', v.status);
    await page.locator('#target').fill(v.target);
    await page.locator('#type').fill(v.type);
    if (v.project) {
      await selectCombo('#project_id', v.project);
    }
    await page.locator('#description').fill(v.description);
    await page.locator('#preconditions').fill(v.preconditions);
    await page.locator('#reproduction_steps').fill(v.reproduction_steps);
    await page.locator('#evidence').fill(v.evidence);
    await page.locator('#impact').fill(v.impact);
    await page.locator('#recommendation').fill(v.recommendation);
    await page.locator('#retest_notes').fill(v.retest_notes);

    // Remove potential overlay that blocks pointer events
    await page.evaluate(() => {
      const overlay = document.querySelector('.semi-portal');
      if (overlay) overlay.style.pointerEvents = 'none';
    });
    // Click Save via JS to avoid UI blocking
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === 'Save');
      if (btn) btn.click();
    });
    await page.waitForTimeout(1500);
  }

  console.log('✅ Added', vulns.length, 'demo vulnerabilities.');
  await browser.close();
})();

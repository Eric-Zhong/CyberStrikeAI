// populate_vulns.js
// Generate and submit a batch of demo vulnerability records via the Add Vulnerability dialog.
// Uses force clicks and temporary removal of pointer‑event overlay to avoid UI interception.

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // ---------- 登录 ----------
  await page.goto('http://cyberstrikeai.dragonai.vip/#/vulnerabilities', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);

  // ---------- 漏洞列表（示例） ----------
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
      reproduction_steps: "1. Send GET request to /api/login?user=1\n2. Observe response.\n3. Replace `1` with `1' OR '1'='1` and observe successful login bypass.",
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
    },
    {
      title: 'CSRF on password change endpoint',
      severity: 'Medium',
      status: 'Open',
      target: 'https://lobechat.dragonai.vip/api/changePassword',
      type: 'Cross‑Site Request Forgery (CSRF)',
      project: 'DragonAI',
      description: 'POST /api/changePassword lacks anti‑CSRF token, allowing state‑changing actions via forged requests.',
      preconditions: 'Victim must be logged in to Lobechat.',
      reproduction_steps: "1. Host malicious page with <form action='https://lobechat.dragonai.vip/api/changePassword' method='POST'>\\n   <input name='newPwd' value='hacked'>\\n</form>\\n2. Auto‑submit form when victim visits page.",
      evidence: 'Server accepted password change without token.',
      impact: 'Attacker can force password resets, hijack accounts.',
      recommendation: 'Implement SameSite cookies and require CSRF tokens for all state‑changing endpoints.',
      retest_notes: 'Requests without valid token should be rejected with 403.'
    },
    {
      title: 'SSRF via image fetch',
      severity: 'High',
      status: 'Open',
      target: 'https://mail.biztalkgroup.vip/api/fetchImage?url=http://169.254.169.254/latest/meta-data/iam/security-credentials/',
      type: 'Server‑Side Request Forgery (SSRF)',
      project: 'BizTalkGroup',
      description: 'The `fetchImage` endpoint retrieves external URLs without validation, allowing access to internal services.',
      preconditions: 'Attacker can supply arbitrary URL parameter.',
      reproduction_steps: "1. Send GET request with above URL.\\n2. Observe JSON response containing IAM role credentials.",
      evidence: '{"AccessKeyId":"...","SecretAccessKey":"..."}',
      impact: 'Exposure of cloud metadata, leading to credential theft.',
      recommendation: 'Whitelist allowed domains and enforce URL schema validation.',
      retest_notes: 'External URLs should be blocked; internal IPs return error.'
    },
    {
      title: 'Open redirect on login callback',
      severity: 'Low',
      status: 'Open',
      target: 'https://lobehub.dragonai.vip/auth/callback?redirect=https://evil.com',
      type: 'Open Redirect',
      project: 'DragonAI',
      description: 'The `redirect` parameter is not validated, allowing arbitrary redirection after login.',
      preconditions: 'User logs in via OAuth flow.',
      reproduction_steps: "1. Initiate login and set redirect to https://evil.com\\n2. After authentication, user is sent to malicious site.",
      evidence: 'Browser URL changes to evil.com post‑login.',
      impact: 'Phishing attacks leveraging trusted domain.',
      recommendation: 'Validate `redirect` against an allowlist of known URLs.',
      retest_notes: 'Unapproved domains should result in error or default safe redirect.'
    },
    {
      title: 'Directory traversal in file download',
      severity: 'Critical',
      status: 'Open',
      target: 'https://vpn.biztalkgroup.vip/download?file=../../etc/passwd',
      type: 'Path Traversal',
      project: 'BizTalkGroup',
      description: '`file` parameter is concatenated to filesystem path without sanitization.',
      preconditions: 'Authenticated user can request downloads.',
      reproduction_steps: "1. GET /download?file=../../etc/passwd\\n2. Observe contents of /etc/passwd returned.",
      evidence: 'Root:x:0:0:root:/root:/bin/bash appears in response.',
      impact: 'Exposure of sensitive system files, potential privilege escalation.',
      recommendation: 'Normalize and validate file paths; restrict to allowed directory.',
      retest_notes: 'Attempted traversal should be blocked with 400/403.'
    },
    {
      title: 'Remote code execution via deserialization',
      severity: 'Critical',
      status: 'Open',
      target: 'https://api3.biztalkgroup.vip/deserialize',
      type: 'Insecure Deserialization',
      project: 'BizTalkGroup',
      description: 'The endpoint accepts base64‑encoded objects and unserializes them using unsafe library.',
      preconditions: 'None – public API.',
      reproduction_steps: "1. Send crafted payload that triggers Runtime.getRuntime().exec('calc') (Java example).\\n2. Observe execution on server.",
      evidence: 'Server logs show command execution.',
      impact: 'Full system compromise.',
      recommendation: 'Replace Java serialization with safe formats like JSON; validate input.',
      retest_notes: 'Payload should be rejected without execution.'
    },
    {
      title: 'Sensitive data exposure in logs',
      severity: 'Medium',
      status: 'Open',
      target: 'https://s3.dragonai.vip/api/upload',
      type: 'Information Disclosure',
      project: 'DragonAI',
      description: "Uploaded files' filenames and user IDs are logged in plain text, accessible via log viewer.",
      preconditions: 'Any authenticated upload.',
      reproduction_steps: "1. Upload file named secret.txt\\n2. Access logs endpoint and locate entry revealing filename and user ID.",
      evidence: 'Log line: "User 42 uploaded secret.txt"',
      impact: 'Attackers can discover sensitive filenames and correlate activities.',
      recommendation: 'Sanitize logs, avoid logging raw filenames or PII.',
      retest_notes: 'Logs should not contain user‑provided identifiers.'
    },
    {
      title: 'Broken authentication – password brute force',
      severity: 'High',
      status: 'Open',
      target: 'https://mail.dragonai.vip/login',
      type: 'Authentication Bypass',
      project: 'DragonAI',
      description: 'Login endpoint does not implement rate limiting or account lockout.',
      preconditions: 'Public login page.',
      reproduction_steps: "1. Automate credential stuffing against /login with common passwords.\\n2. Successful logins observed after many attempts.",
      evidence: 'Multiple successful sessions from same IP within short time.',
      impact: 'Compromise of user accounts.',
      recommendation: 'Add exponential backoff, CAPTCHA, and monitor failed login attempts.',
      retest_notes: 'After 5 failed attempts, further attempts should be blocked.'
    }
  ];

  // Helper to select a combobox option by visible text
  const selectCombo = async (comboSelector, optionText) => {
    await page.locator(comboSelector).click();
    await page.waitForTimeout(200);
    await page.getByRole('option', { name: optionText }).click();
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

    // Remove overlay that blocks pointer events
    await page.evaluate(() => { const o = document.querySelector('.semi-portal'); if (o) o.style.pointerEvents='none'; });
    await page.getByRole('button', { name: 'Save' }).first().click();
    await page.evaluate(() => { const o = document.querySelector('.semi-portal'); if (o) o.style.pointerEvents=''; });
    await page.waitForTimeout(1500);
  }

  console.log('✅ Demo vulnerabilities have been added (', vulns.length, ' entries).');
  await browser.close();
})();
// populate_vulns_bulk2.js
// Add a large set of demo vulnerabilities, ensuring at least 10 examples per vulnerability type.
// Uses Playwright to automate the UI, removing overlay blockers before clicking Save.

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // ---------- 登录 ----------
  await page.goto('http://cyberstrikeai.dragonai.vip/#/vulnerabilities', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  // 等待页面加载完成并出现 Add Vulnerability 按钮
  await page.waitForSelector('button', { timeout: 30000 });
  await page.waitForTimeout(800);

  // ---------- 漏洞类型与示例生成 ----------
  const hosts = [
    'cyberstrikeai.dragonai.vip',
    'bizapp1.biztalkgroup.vip',
    'lobehub.dragonai.vip',
    'mail.biztalkgroup.vip',
    'vpn.biztalkgroup.vip'
  ];

  const types = [
    {
      type: 'SQL Injection',
      severity: 'Critical',
      status: 'Open',
      project: 'DragonAI',
      generateTarget: (host, i) => `https://${host}/api/item?id=${i}' OR '1'='1`,
      description: (i) => `Classic SQL injection via parameter id in request #${i}.`
    },
    {
      type: 'Cross‑Site Scripting (XSS)',
      severity: 'High',
      status: 'Open',
      project: 'BizTalkGroup',
      generateTarget: (host, i) => `https://${host}/search?q=<script>alert(${i})</script>`,
      description: (i) => `Reflected XSS payload that triggers alert ${i}.`
    },
    {
      type: 'Cross‑Site Request Forgery (CSRF)',
      severity: 'Medium',
      status: 'Open',
      project: 'DragonAI',
      generateTarget: (host, i) => `https://${host}/api/changePassword`,
      description: (i) => `CSRF attack on password change endpoint, example ${i}.`
    },
    {
      type: 'Server‑Side Request Forgery (SSRF)',
      severity: 'High',
      status: 'Open',
      project: 'BizTalkGroup',
      generateTarget: (host, i) => `https://${host}/api/fetchImage?url=http://169.254.169.254/latest/meta-data/iam/security-credentials/${i}`,
      description: (i) => `SSRF to cloud metadata service, variant ${i}.`
    },
    {
      type: 'Open Redirect',
      severity: 'Low',
      status: 'Open',
      project: 'DragonAI',
      generateTarget: (host, i) => `https://${host}/auth/callback?redirect=https://evil${i}.com`,
      description: (i) => `Open redirect to malicious domain evil${i}.com.`
    },
    {
      type: 'Path Traversal',
      severity: 'Critical',
      status: 'Open',
      project: 'BizTalkGroup',
      generateTarget: (host, i) => `https://${host}/download?file=../../etc/passwd${i}`,
      description: (i) => `Directory traversal attempting to read /etc/passwd with suffix ${i}.`
    },
    {
      type: 'Remote Code Execution (RCE)',
      severity: 'Critical',
      status: 'Open',
      project: 'BizTalkGroup',
      generateTarget: (host, i) => `https://${host}/rce?cmd=calc${i}`,
      description: (i) => `RCE via unsanitized command parameter, payload ${i}.`
    },
    {
      type: 'Insecure Deserialization',
      severity: 'Critical',
      status: 'Open',
      project: 'BizTalkGroup',
      generateTarget: (host, i) => `https://${host}/deserialize`,
      description: (i) => `Deserialization exploit using crafted payload ${i}.`
    },
    {
      type: 'Information Disclosure',
      severity: 'Medium',
      status: 'Open',
      project: 'DragonAI',
      generateTarget: (host, i) => `https://${host}/api/upload`,
      description: (i) => `Logs reveal uploaded filename secret${i}.txt and user ID.`
    },
    {
      type: 'Brute Force Authentication',
      severity: 'High',
      status: 'Open',
      project: 'DragonAI',
      generateTarget: (host, i) => `https://${host}/login`,
      description: (i) => `No rate limiting on login endpoint, attempt ${i}.`
    }
  ];

  // Helper to select a combobox option by visible text
  const selectCombo = async (selector, optionText) => {
    await page.locator(selector).click();
    await page.waitForTimeout(200);
    await page.getByRole('option', { name: optionText }).click();
    await page.waitForTimeout(200);
  };

  let addedCount = 0;

  for (const t of types) {
    // 为每种类型生成 10 条示例漏洞
    for (let i = 1; i <= 10; i++) {
      const host = hosts[i % hosts.length];
      const vuln = {
        title: `${t.type} demo #${i}`,
        severity: t.severity,
        status: t.status,
        target: t.generateTarget(host, i),
        type: t.type,
        project: t.project,
        description: t.description(i),
        preconditions: 'None (demo)',
        reproduction_steps: `1. Send request to ${t.generateTarget(host, i)}\n2. Observe vulnerable behavior.`,
        evidence: 'Demo evidence placeholder',
        impact: 'Potential impact depends on type; demo entry.',
        recommendation: 'Apply proper input validation and sanitization.',
        retest_notes: 'Verify that the issue is mitigated after fix.'
      };

      // 打开添加漏洞对话框
      await page.getByRole('button', { name: 'Add vulnerability' }).click();
      await page.waitForTimeout(500);

      // 填充字段
      await page.locator('#title').fill(vuln.title);
      await selectCombo('#severity', vuln.severity);
      await selectCombo('#status', vuln.status);
      await page.locator('#target').fill(vuln.target);
      await page.locator('#type').fill(vuln.type);
      if (vuln.project) {
        await selectCombo('#project_id', vuln.project);
      }
      await page.locator('#description').fill(vuln.description);
      await page.locator('#preconditions').fill(vuln.preconditions);
      await page.locator('#reproduction_steps').fill(vuln.reproduction_steps);
      await page.locator('#evidence').fill(vuln.evidence);
      await page.locator('#impact').fill(vuln.impact);
      await page.locator('#recommendation').fill(vuln.recommendation);
      await page.locator('#retest_notes').fill(vuln.retest_notes);

      // 移除可能拦截点击的 overlay
      await page.evaluate(() => {
        const overlay = document.querySelector('.semi-portal');
        if (overlay) overlay.style.pointerEvents = 'none';
      });
      // 通过脚本直接触发 Save 按钮
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === 'Save');
        if (btn) btn.click();
      });

      await page.waitForTimeout(1500); // 等待保存完成并关闭对话框
      addedCount++;
    }
  }

  console.log('✅ 已添加', addedCount, '条示例漏洞（每种类型10条）。');
  await browser.close();
})();

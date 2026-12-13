// populate_tasks.js
// Automate creation of demo tasks on the Tasks page, covering combinations of Project and Schedule mode.
// Uses actual field IDs from the New Task dialog (#project_id for Project, #1t966sb for Schedule).
// Removes UI overlay before interacting to avoid blocked clicks.

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // ---------- 登录 ----------
  await page.goto('http://cyberstrikeai.dragonai.vip/#/tasks', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);

  // Helper to select an option from a semi-select combobox.
  const selectCombo = async (comboSelector, optionText) => {
    await page.locator(comboSelector).click();
    await page.waitForTimeout(200);
    await page.getByRole('option', { name: optionText }).click();
    await page.waitForTimeout(200);
  };

  const projects = ['BizTalkGroup', 'DragonAI']; // values as shown in the Project dropdown.
  const schedules = [{ mode: '手工执行', cron: '' }]; // only manual execution needed.

  let created = 0;

  for (const project of projects) {
    for (const sched of schedules) {
      // Remove any overlay that might block the New Task button
      await page.evaluate(() => { const o=document.querySelector('.semi-portal'); if(o) o.style.pointerEvents='none'; });
      // Open New Task dialog
      await page.getByRole('button', { name: /New task/i }).click();
      await page.waitForTimeout(500);

      // Wait for essential dialog elements to appear
      await page.waitForSelector('#project_id', { timeout: 30000 });
      await page.waitForSelector('input[placeholder*="Enter queue title"]', { timeout: 30000 });

      // Queue title – fill with a distinctive name
      const queueTitle = `Demo-${project}-${sched.mode}`;
      const titleInput = await page.locator('input[placeholder*="Enter queue title"]').first();
      await titleInput.fill(queueTitle);

      // Project selection (combobox id is #project_id)
      await selectCombo('#project_id', project);

      // Task list textarea – first textarea in the dialog
      const taskTextarea = await page.locator('textarea.semi-input-textarea').first();
      const taskLines = [
        `Scan open ports of 10.0.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}`,
        `Check https://${project.toLowerCase()}.example.com for SQL injection`,
        `Enumerate subdomains of ${project.toLowerCase()}.com`,
        `Run WHOIS lookup on ${project.toLowerCase()}.org`
      ];
      await taskTextarea.fill(taskLines.join('\n'));

      // Concurrency – set to 2 (first number input)
      const concInput = await page.locator('input[type="number"]').first();
      if (await concInput.count() > 0) {
        await concInput.fill('2');
      }

      // Schedule mode – combobox id is #1t966sb
      await selectCombo('#1t966sb', sched.mode);

      // Remove overlay again before clicking Save/Create queue
      await page.evaluate(() => { const o=document.querySelector('.semi-portal'); if(o) o.style.pointerEvents='none'; });

      // Click Create queue button via JS (exact text "Create queue")
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === 'Create queue');
        if (btn) btn.click();
      });

      // Wait for dialog to close / task creation
      await page.waitForTimeout(1500);
      created++;
    }
  }

  console.log('✅ Demo tasks created:', created);
  await browser.close();
})();
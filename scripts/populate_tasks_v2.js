// populate_tasks_v2.js
// Create demo tasks on the Tasks page, covering combinations of Project and Schedule mode.
// Uses actual element IDs from the New Task dialog as provided by the user (IDs may start with digits, so we use attribute selectors).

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

  const projects = ['BizTalkGroup', 'DragonAI']; // values as they appear in the Project dropdown.
  const scheduleModes = [{mode:'手工执行', cron:''}]; // only manual execution currently.

  let createdCount = 0;

  for (const project of projects) {
    for (const sched of scheduleModes) {
      // Open New Task dialog – button may contain Chinese or English label.
      await page.getByRole('button', { name: /新建任务|New task/i }).click();
      await page.waitForTimeout(500);

      // Wait for key elements in the dialog. IDs start with digits, so use attribute selector.
      await page.waitForSelector('[id="4dmuwyx"]', { timeout: 30000 }); // Project combobox
      await page.waitForSelector('input[placeholder*="请输入任务标题"]', { timeout: 30000 });

      // Fill Queue title (optional but helpful)
      const queueTitle = `Demo-${project}-${sched.mode}`;
      const titleInput = await page.locator('input[placeholder*="请输入任务标题"]').first();
      await titleInput.fill(queueTitle);

      // Project selection using the actual combobox ID.
      await selectCombo('[id="4dmuwyx"]', project);

      // Task list textarea – first textarea in the dialog.
      const taskTextarea = await page.locator('textarea.semi-input-textarea').first();
      const tasks = [
        `扫描 ${project.toLowerCase()}.example.com 开放端口`,
        `检查 https://${project.toLowerCase()}.example.com 是否存在 SQL 注入`,
        `枚举 ${project.toLowerCase()}.com 子域名`,
        `执行 WHOIS 查询 ${project.toLowerCase()}.org`
      ];
      await taskTextarea.fill(tasks.join('\n'));

      // Concurrency – set to 2 (first number input).
      const concInput = await page.locator('input[type="number"]').first();
      if (await concInput.count() > 0) {
        await concInput.fill('2');
      }

      // Schedule mode selection (id qrdl8wl).
      await selectCombo('#qrdl8wl', sched.mode);

      // Remove overlay that may block the Create button.
      await page.evaluate(() => { const o = document.querySelector('.semi-portal'); if (o) o.style.pointerEvents='none'; });

      // Click "创建队列" button via JS (exact text).
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === '创建队列');
        if (btn) btn.click();
      });

      // Wait for creation to finish.
      await page.waitForTimeout(1500);
      createdCount++;
    }
  }

  console.log('✅ Demo tasks created:', createdCount);
  await browser.close();
})();
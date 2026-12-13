// inspect_new_task_dialog.js
// Open the Tasks page, login, click "New Task" and output the dialog HTML.
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/tasks', { waitUntil: 'networkidle', timeout: 30000 });
  // login
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);

  // Click New Task button (may be labeled "New Task" or similar)
  const newBtn = page.getByRole('button', { name: /New Task|新建任务/ });
  if (await newBtn.count() === 0) {
    console.log('New Task button not found');
    await browser.close();
    return;
  }
  await newBtn.first().click();
  await page.waitForTimeout(500);

  const dialog = page.getByRole('dialog').first();
  console.log('DIALOG_HTML=' + await dialog.innerHTML());
  await browser.close();
})();

// list_task_buttons.js
// Login to Tasks page and output all button texts (role=button) for debugging.
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/tasks', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);

  // Get all button elements and their visible text
  const buttons = await page.locator('button').all();
  for (const btn of buttons) {
    const txt = await btn.innerText();
    console.log('BUTTON:', txt.trim());
  }

  await browser.close();
})();

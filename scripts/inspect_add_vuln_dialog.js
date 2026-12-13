// inspect_add_vuln_dialog.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/vulnerabilities', { waitUntil: 'networkidle', timeout: 30000 });
  // login
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);
  // click Add vulnerability button
  await page.getByRole('button', { name: 'Add vulnerability' }).click();
  await page.waitForTimeout(500);
  const dialog = page.getByRole('dialog').first();
  console.log('DIALOG_HTML=' + await dialog.innerHTML());
  await browser.close();
})();
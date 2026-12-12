// inspect_edit_dialog.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);
  const asset = 'bizapp1.biztalkgroup.vip';
  const row = page.locator('tr', { hasText: asset }).first();
  const editBtn = row.getByRole('button', { name: 'Edit' });
  if (await editBtn.count() > 0) {
    await editBtn.first().click();
    await page.waitForTimeout(500);
    const dialog = page.getByRole('dialog').first();
    console.log('DIALOG_HTML=' + await dialog.innerHTML());
  } else {
    console.log('Edit button not found for asset ' + asset);
  }
  await browser.close();
})();

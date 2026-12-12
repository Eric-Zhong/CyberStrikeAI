// inspect_bulk_options.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);

  // Select all assets (assuming button with text like "Select all 9")
  const selectAllBtn = page.locator('button', { name: /Select all \d+/ });
  if (await selectAllBtn.count() > 0) {
    await selectAllBtn.first().click();
  }

  // Click Bulk edit button
  const bulkEditBtn = page.getByRole('button', { name: 'Bulk edit' });
  await bulkEditBtn.click();
  await page.waitForTimeout(500);

  const getOptionTexts = async (comboId) => {
    const combo = page.locator(`#${comboId}`);
    await combo.click();
    await page.waitForTimeout(200);
    const opts = await page.locator('[role=option]').allTextContents();
    // close dropdown by clicking body
    await page.locator('body').click();
    return opts;
  };

  console.log('ENV_OPTS=' + JSON.stringify(await getOptionTexts('environment')));
  console.log('CRIT_OPTS=' + JSON.stringify(await getOptionTexts('criticality')));

  await browser.close();
})();

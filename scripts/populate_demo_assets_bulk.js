// populate_demo_assets_bulk.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);

  // Select all assets via the "Select all" button (if exists) or checkboxes
  const selectAllBtn = await page.locator('button', { name: /Select all \d+/ }).first();
  if (await selectAllBtn.count() > 0) {
    await selectAllBtn.click();
  } else {
    // fallback: click each checkbox in the table body
    const checkboxes = await page.locator('tbody tr input[type=checkbox]').all();
    for (const cb of checkboxes) {
      await cb.check();
    }
  }

  // Click Bulk edit button
  await page.getByRole('button', { name: 'Bulk edit' }).click();
  await page.waitForTimeout(500);

  // Fill generic demo data (same for all selected assets)
  // IP – set to placeholder 10.0.0.x (will be ignored per asset but required field?)
  await page.locator('#ip').fill('10.0.0.1');
  // Domain – leave as is
  // Port – generic 443
  await page.locator('#port').fill('443');
  // Protocol – https
  await page.locator('#protocol').fill('https');
  // Title – Demo Asset
  await page.locator('#title').fill('Demo Asset');
  // Service / product – Generic Service
  await page.locator('#server').fill('Demo Service');
  // Environment – set Production (if option exists)
  const envCombo = page.locator('#environment');
  await envCombo.click();
  await page.getByRole('option', { name: 'Production' }).click();
  // Criticality – Medium
  const critCombo = page.locator('#criticality');
  await critCombo.click();
  await page.getByRole('option', { name: 'Medium' }).click();
  // Country / Province / City
  await page.locator('#country').fill('China');
  await page.locator('#province').fill('Beijing');
  await page.locator('#city').fill('Beijing');
  // Owner / Department
  await page.locator('#responsible_person').fill('Alice Zhang');
  await page.locator('#department').fill('IT Operations');
  // Business system
  await page.locator('#business_system').fill('BizTalkGroup Suite');
  // Tags – add demo tag
  const tagsInput = page.locator('.semi-tagInput-wrapper-input input');
  await tagsInput.fill('demo');
  await tagsInput.press('Enter');

  // Save bulk edit
  await page.getByRole('button', { name: 'Save' }).first().click();
  await page.waitForTimeout(1500);
  console.log('Bulk demo data applied to BizTalkGroup assets');
  await browser.close();
})();

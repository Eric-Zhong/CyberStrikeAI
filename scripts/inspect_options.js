// inspect_options.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);

  // Click the first Edit button on the page (assuming list is present)
  const editButtons = await page.locator('button', { hasText: 'Edit' }).all();
  if (editButtons.length === 0) {
    console.log('No Edit buttons found');
    await browser.close();
    return;
  }
  await editButtons[0].click();
  await page.waitForTimeout(500);

  // Helper to get option texts for a combobox by its id
  const getOptionTexts = async (comboId) => {
    const combo = page.locator(`#${comboId}`);
    await combo.click(); // open dropdown
    await page.waitForTimeout(200);
    const options = await page.locator('[role=option]').allTextContents();
    // close dropdown by clicking outside (e.g., body)
    await page.locator('body').click({ clickCount: 1 });
    return options;
  };

  const envOpts = await getOptionTexts('environment');
  console.log('ENV_OPTS=' + JSON.stringify(envOpts));
  const critOpts = await getOptionTexts('criticality');
  console.log('CRIT_OPTS=' + JSON.stringify(critOpts));

  await browser.close();
})();

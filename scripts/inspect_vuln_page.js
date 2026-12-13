// inspect_vuln_page.js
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
  const title = await page.title();
  const bodyText = await page.locator('body').innerText();
  console.log('PAGE_TITLE=' + title);
  console.log('BODY_SNIPPET=' + bodyText.slice(0,1500).replace(/\n/g,' | '));
  await browser.close();
})();
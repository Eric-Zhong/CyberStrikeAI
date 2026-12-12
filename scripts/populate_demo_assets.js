// populate_demo_assets.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);

  const assets = [
    'bizapp1.biztalkgroup.vip',
    'bizdb2.biztalkgroup.vip',
    'api3.biztalkgroup.vip',
    'mail.biztalkgroup.vip',
    'vpn.biztalkgroup.vip'
  ];

  // helper to fill common fields
  const fillFields = async (asset) => {
    // IP: generate fake IP based on index
    const ipMap = {
      'bizapp1.biztalkgroup.vip': '10.0.1.11',
      'bizdb2.biztalkgroup.vip': '10.0.2.22',
      'api3.biztalkgroup.vip': '10.0.3.33',
      'mail.biztalkgroup.vip': '10.0.4.44',
      'vpn.biztalkgroup.vip': '10.0.5.55'
    };
    const protocolMap = {
      'bizapp1.biztalkgroup.vip': 'https',
      'bizdb2.biztalkgroup.vip': 'postgresql',
      'api3.biztalkgroup.vip': 'http',
      'mail.biztalkgroup.vip': 'smtp',
      'vpn.biztalkgroup.vip': 'openvpn'
    };
    const titleMap = {
      'bizapp1.biztalkgroup.vip': 'BizApp Frontend',
      'bizdb2.biztalkgroup.vip': 'BizDB PostgreSQL',
      'api3.biztalkgroup.vip': 'Public API Service',
      'mail.biztalkgroup.vip': 'Mail Server (SMTP)',
      'vpn.biztalkgroup.vip': 'Corporate VPN Gateway'
    };
    const serviceMap = {
      'bizapp1.biztalkgroup.vip': 'React SPA',
      'bizdb2.biztalkgroup.vip': 'PostgreSQL 15',
      'api3.biztalkgroup.vip': 'Node.js Express',
      'mail.biztalkgroup.vip': 'Exim',
      'vpn.biztalkgroup.vip': 'OpenVPN 2.6'
    };

    // Fill IP
    await page.locator('#ip').fill(ipMap[asset] || '');
    // Domain (same as asset address without subdomain?) using placeholder domain field
    await page.locator('#domain').fill(asset);
    // Port based on protocol defaults
    const portDefaults = { https: '443', http: '80', smtp: '25', openvpn: '1194', postgresql: '5432' };
    await page.locator('#port').fill(portDefaults[protocolMap[asset]] || '0');
    // Protocol
    await page.locator('#protocol').fill(protocolMap[asset] || '');
    // Title
    await page.locator('#title').fill(titleMap[asset] || '');
    // Service / product
    await page.locator('#server').fill(serviceMap[asset] || '');
    // Status – keep default "活跃"
    // Environment – set to Production for all
    const envCombo = page.locator('#environment');
    await envCombo.click();
    await page.getByRole('option', { name: 'Production' }).click();
    // Criticality – High for critical services, Medium otherwise
    const critCombo = page.locator('#criticality');
    await critCombo.click();
    const critValue = ['bizapp1.biztalkgroup.vip','api3.biztalkgroup.vip','vpn.biztalkgroup.vip'].includes(asset) ? 'High' : 'Medium';
    await page.getByRole('option', { name: critValue }).click();
    // Country – set China
    await page.locator('#country').fill('China');
    // Province – example Beijing for first two, Shanghai for others
    const prov = asset.includes('bizapp1') || asset.includes('bizdb2') ? 'Beijing' : 'Shanghai';
    await page.locator('#province').fill(prov);
    // City – same as province
    await page.locator('#city').fill(prov);
    // Owner – generic name
    await page.locator('#responsible_person').fill('Alice Zhang');
    // Department – IT Operations
    await page.locator('#department').fill('IT Operations');
    // Business system – BizTalkGroup Suite
    await page.locator('#business_system').fill('BizTalkGroup Suite');
    // Tags – add demo tag
    const tagsInput = page.locator('.semi-tagInput-wrapper-input input');
    await tagsInput.fill('demo');
    await tagsInput.press('Enter');
  };

  for (const asset of assets) {
    // locate row containing the asset text and click its Edit button
    const row = page.locator(`tr:has-text("${asset}")`).first();
    const editBtn = row.getByRole('button', { name: 'Edit' });
    await editBtn.first().click();
    await page.waitForTimeout(500);
    await fillFields(asset);
    // click Save
    await page.getByRole('button', { name: 'Save' }).first().click();
    await page.waitForTimeout(800); // wait for save to complete and dialog to close
  }

  console.log('Demo data populated for BizTalkGroup assets');
  await browser.close();
})();

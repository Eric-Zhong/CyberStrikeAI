// populate_all_assets_demo_v3.js
// 为所有资产（BizTalkGroup 与 DragonAI）填写示例属性。
// 使用 page.evaluate 直接触发保存，规避 UI overlay 拦截。

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // 登录页面
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  // 等待表格出现
  await page.waitForSelector('table tbody tr', { timeout: 30000 });
  await page.waitForTimeout(800);

  const assets = [
    // BizTalkGroup 示例资产
    'bizapp1.biztalkgroup.vip',
    'bizdb2.biztalkgroup.vip',
    'api3.biztalkgroup.vip',
    'mail.biztalkgroup.vip',
    'vpn.biztalkgroup.vip',
    // DragonAI 已创建的 9 条资产
    'cyberstrikeai.dragonai.vip',
    'dragonai.vip',
    'lobehub.dragonai.vip',
    'lobechat.dragonai.vip',
    'mail.dragonai.vip',
    'mysql.dragonai.vip',
    'postgresql.dragonai.vip',
    'prometheus.dragonai.vip',
    's3.dragonai.vip'
  ];

  const fillFields = async (asset) => {
    const ipMap = {
      'bizapp1.biztalkgroup.vip': '10.0.1.11',
      'bizdb2.biztalkgroup.vip' : '10.0.2.22',
      'api3.biztalkgroup.vip'   : '10.0.3.33',
      'mail.biztalkgroup.vip'   : '10.0.4.44',
      'vpn.biztalkgroup.vip'    : '10.0.5.55',
      // DragonAI 示例 IP
      'cyberstrikeai.dragonai.vip': '172.16.1.11',
      'dragonai.vip'               : '172.16.1.12',
      'lobehub.dragonai.vip'       : '172.16.1.13',
      'lobechat.dragonai.vip'      : '172.16.1.14',
      'mail.dragonai.vip'          : '172.16.1.15',
      'mysql.dragonai.vip'         : '172.16.1.16',
      'postgresql.dragonai.vip'    : '172.16.1.17',
      'prometheus.dragonai.vip'    : '172.16.1.18',
      's3.dragonai.vip'            : '172.16.1.19'
    };
    const protocolMap = {
      // BizTalkGroup
      'bizapp1.biztalkgroup.vip': 'https',
      'bizdb2.biztalkgroup.vip' : 'postgresql',
      'api3.biztalkgroup.vip'   : 'http',
      'mail.biztalkgroup.vip'   : 'smtp',
      'vpn.biztalkgroup.vip'    : 'openvpn',
      // DragonAI 示例协议
      'cyberstrikeai.dragonai.vip': 'https',
      'dragonai.vip'               : 'https',
      'lobehub.dragonai.vip'       : 'http',
      'lobechat.dragonai.vip'      : 'http',
      'mail.dragonai.vip'          : 'smtp',
      'mysql.dragonai.vip'         : 'mysql',
      'postgresql.dragonai.vip'    : 'postgresql',
      'prometheus.dragonai.vip'    : 'http',
      's3.dragonai.vip'            : 'https'
    };
    const titleMap = {
      // BizTalkGroup
      'bizapp1.biztalkgroup.vip': 'BizApp Frontend',
      'bizdb2.biztalkgroup.vip' : 'BizDB PostgreSQL',
      'api3.biztalkgroup.vip'   : 'Public API Service',
      'mail.biztalkgroup.vip'   : 'Mail Server (SMTP)',
      'vpn.biztalkgroup.vip'    : 'Corporate VPN Gateway',
      // DragonAI
      'cyberstrikeai.dragonai.vip': 'CyberStrike AI Frontend',
      'dragonai.vip'               : 'DragonAI 主站点',
      'lobehub.dragonai.vip'       : 'LobeHub 控制台',
      'lobechat.dragonai.vip'      : 'LobeChat 服务',
      'mail.dragonai.vip'          : 'Mail Service',
      'mysql.dragonai.vip'         : 'MySQL 数据库',
      'postgresql.dragonai.vip'    : 'PostgreSQL DB',
      'prometheus.dragonai.vip'    : 'Prometheus 监控',
      's3.dragonai.vip'            : '对象存储 S3'
    };
    const serviceMap = {
      // BizTalkGroup
      'bizapp1.biztalkgroup.vip': 'React SPA',
      'bizdb2.biztalkgroup.vip' : 'PostgreSQL 15',
      'api3.biztalkgroup.vip'   : 'Node.js Express',
      'mail.biztalkgroup.vip'   : 'Exim',
      'vpn.biztalkgroup.vip'    : 'OpenVPN 2.6',
      // DragonAI
      'cyberstrikeai.dragonai.vip': 'Vue Frontend',
      'dragonai.vip'               : 'Django Backend',
      'lobehub.dragonai.vip'       : 'Next.js App',
      'lobechat.dragonai.vip'      : 'FastAPI Service',
      'mail.dragonai.vip'          : 'Postfix',
      'mysql.dragonai.vip'         : 'MySQL 8.0',
      'postgresql.dragonai.vip'    : 'PostgreSQL 15',
      'prometheus.dragonai.vip'    : 'Prometheus 2.x',
      's3.dragonai.vip'            : 'MinIO'
    };
    const portDefaults = { https: '443', http: '80', smtp: '25', openvpn: '1194', postgresql: '5432', mysql: '3306' };

    // 基础字段填充（均为文本输入）
    await page.locator('#ip').fill(ipMap[asset] || '');
    await page.locator('#domain').fill(asset);
    const proto = protocolMap[asset] || '';
    await page.locator('#protocol').fill(proto);
    await page.locator('#port').fill(portDefaults[proto] || '0');
    await page.locator('#title').fill(titleMap[asset] || asset);
    await page.locator('#server').fill(serviceMap[asset] || 'Demo Service');

    // 位置信息统一示例
    await page.locator('#country').fill('China');
    const prov = asset.includes('bizapp1') || asset.includes('bizdb2') ? 'Beijing' : 'Shanghai';
    await page.locator('#province').fill(prov);
    await page.locator('#city').fill(prov);
    await page.locator('#responsible_person').fill('Alice Zhang');
    await page.locator('#department').fill('IT Operations');
    await page.locator('#business_system').fill(asset.includes('biztalkgroup') ? 'BizTalkGroup Suite' : 'DragonAI Suite');

    // 添加标签 demo（使用 tag 输入框）
    const tagsInput = page.locator('.semi-tagInput-wrapper-input input');
    await tagsInput.fill('demo');
    await tagsInput.press('Enter');
  };

  for (const asset of assets) {
    // 定位资产所在行并打开编辑对话框（强制点击）
    const row = page.locator(`tr:has-text("${asset}")`).first();
    const editBtn = row.getByRole('button', { name: 'Edit' });
    await editBtn.first().click({ force: true });
    await page.waitForTimeout(500);

    // 填充字段
    await fillFields(asset);

    // 通过 evaluate 移除可能的 pointer‑events 拦截并点击 Save 按钮
    await page.evaluate(() => {
      const overlay = document.querySelector('.semi-portal');
      if (overlay) overlay.style.pointerEvents = 'none';
    });
    await page.evaluate(() => {
      const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === 'Save');
      if (saveBtn) saveBtn.click();
    });
    // 恢复 overlay（可选）
    await page.evaluate(() => { const overlay = document.querySelector('.semi-portal'); if (overlay) overlay.style.pointerEvents = '' });

    await page.waitForTimeout(1200); // 等待保存完成并关闭对话框
  }

  console.log('✅ 所有资产已写入 DEMO 信息');
  await browser.close();
})();

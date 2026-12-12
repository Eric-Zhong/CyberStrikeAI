// populate_all_assets_demo_v2.js
// 为所有已创建的资产（DragonAI 与 BizTalkGroup）逐一填写 DEMO 信息并保存。
// 简化填充：只写入文本/数字字段，避免需要打开下拉框导致超时。

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // ---------- 登录 ----------
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  // 等待资产表格出现
  await page.waitForSelector('table tbody tr', { timeout: 30000 });
  await page.waitForTimeout(800);

  const assets = [
    // BizTalkGroup 示例资产
    'bizapp1.biztalkgroup.vip',
    'bizdb2.biztalkgroup.vip',
    'api3.biztalkgroup.vip',
    'mail.biztalkgroup.vip',
    'vpn.biztalkgroup.vip',
    // DragonAI 示例资产（之前批量创建的 9 条）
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

  // ---------- 填充字段函数 ----------
  const fillFields = async (asset) => {
    const ipMap = {
      'bizapp1.biztalkgroup.vip': '10.0.1.11',
      'bizdb2.biztalkgroup.vip' : '10.0.2.22',
      'api3.biztalkgroup.vip'   : '10.0.3.33',
      'mail.biztalkgroup.vip'   : '10.0.4.44',
      'vpn.biztalkgroup.vip'    : '10.0.5.55',
      // DragonAI 示例 IP（随意）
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
      'bizapp1.biztalkgroup.vip': 'BizApp Frontend',
      'bizdb2.biztalkgroup.vip' : 'BizDB PostgreSQL',
      'api3.biztalkgroup.vip'   : 'Public API Service',
      'mail.biztalkgroup.vip'   : 'Mail Server (SMTP)',
      'vpn.biztalkgroup.vip'    : 'Corporate VPN Gateway',
      // DragonAI 示例标题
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
      'bizapp1.biztalkgroup.vip': 'React SPA',
      'bizdb2.biztalkgroup.vip' : 'PostgreSQL 15',
      'api3.biztalkgroup.vip'   : 'Node.js Express',
      'mail.biztalkgroup.vip'   : 'Exim',
      'vpn.biztalkgroup.vip'    : 'OpenVPN 2.6',
      // DragonAI 示例服务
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

    // 基础字段填充
    await page.locator('#ip').fill(ipMap[asset] || '');
    await page.locator('#domain').fill(asset);
    const proto = protocolMap[asset] || '';
    await page.locator('#protocol').fill(proto);
    await page.locator('#port').fill(portDefaults[proto] || '0');
    await page.locator('#title').fill(titleMap[asset] || asset);
    await page.locator('#server').fill(serviceMap[asset] || 'Demo Service');

    // 位置/组织信息（统一示例）
    await page.locator('#country').fill('China');
    const prov = asset.includes('bizapp1') || asset.includes('bizdb2') ? 'Beijing' : 'Shanghai';
    await page.locator('#province').fill(prov);
    await page.locator('#city').fill(prov);
    await page.locator('#responsible_person').fill('Alice Zhang');
    await page.locator('#department').fill('IT Operations');
    await page.locator('#business_system').fill(asset.includes('biztalkgroup') ? 'BizTalkGroup Suite' : 'DragonAI Suite');

    // Tag（添加 demo）
    const tagsInput = page.locator('.semi-tagInput-wrapper-input input');
    await tagsInput.fill('demo');
    await tagsInput.press('Enter');
  };

  for (const asset of assets) {
    // 定位对应行并打开编辑对话框（强制点击）
    const row = page.locator(`tr:has-text("${asset}")`).first();
    const editBtn = row.getByRole('button', { name: 'Edit' });
    await editBtn.first().click({ force: true });
    await page.waitForTimeout(500);

    await fillFields(asset);

    // 保存并等待对话框关闭
    await page.getByRole('button', { name: 'Save' }).first().click();
    await page.waitForTimeout(1000);
  }

  console.log('✅ 所有资产 DEMO 信息已写入');
  await browser.close();
})();

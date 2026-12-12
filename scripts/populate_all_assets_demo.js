// populate_all_assets_demo.js
// 为资产库中所有资产（包括 DragonAI 与 BizTalkGroup 项目）逐一填写 DEMO 信息并保存。
// 使用 force click 绕过 UI 初始 disabled 状态，确保编辑成功。

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // ---------- 登录 ----------
  await page.goto('http://cyberstrikeai.dragonai.vip/#/asset-library', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);

  // ---------- 获取所有资产名称 ----------
  const rows = await page.locator('table tbody tr').all();
  const assets = [];
  for (const row of rows) {
    const text = await row.innerText();
    // 第一个字段即为 asset address（在表格结构中位于第一列）
    const firstLine = text.split('\n')[0].trim();
    if (firstLine) assets.push(firstLine);
  }

  console.log('发现资产数量:', assets.length, assets);

  // ---------- 填充字段的帮助函数 ----------
  const fillFields = async (asset) => {
    const ipMap = {
      'bizapp1.biztalkgroup.vip': '10.0.1.11',
      'bizdb2.biztalkgroup.vip' : '10.0.2.22',
      'api3.biztalkgroup.vip'   : '10.0.3.33',
      'mail.biztalkgroup.vip'   : '10.0.4.44',
      'vpn.biztalkgroup.vip'    : '10.0.5.55',
      // 为 DragonAI 项目提供示例 IP（可自行决定）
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
      // DragonAI（示例使用 https/http）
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
      'mail.dragonapi.vip': 'Postfix', // placeholder (won't match any asset)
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

    // 位置 / 组织信息（统一示例）
    await page.locator('#country').fill('China');
    const prov = asset.includes('bizapp1') || asset.includes('bizdb2') ? 'Beijing' : 'Shanghai';
    await page.locator('#province').fill(prov);
    await page.locator('#city').fill(prov);
    await page.locator('#responsible_person').fill('Alice Zhang');
    await page.locator('#department').fill('IT Operations');
    await page.locator('#business_system').fill(asset.includes('biztalkgroup') ? 'BizTalkGroup Suite' : 'DragonAI Suite');

    // 环境（统一设为 Production）
    const envCombo = page.locator('#environment');
    await envCombo.click();
    await page.getByRole('option', { name: 'Production' }).click();

    // 关键性（根据协议决定）
    const critCombo = page.locator('#criticality');
    await critCombo.click();
    const highProtocols = ['https', 'http', 'openvpn'];
    const critValue = highProtocols.includes(proto) ? 'High' : 'Medium';
    await page.getByRole('option', { name: critValue }).click();

    // Tag（添加 demo）
    const tagsInput = page.locator('.semi-tagInput-wrapper-input input');
    await tagsInput.fill('demo');
    await tagsInput.press('Enter');
  };

  // ---------- 循环编辑每条资产 ----------
  for (const asset of assets) {
    // 定位对应行并打开编辑对话框
    const row = page.locator(`tr:has-text("${asset}")`).first();
    const editBtn = row.getByRole('button', { name: 'Edit' });
    await editBtn.first().click({ force: true }); // 强制点击，即使 disabled
    await page.waitForTimeout(500);

    await fillFields(asset);

    // 保存并等待关闭对话框
    await page.getByRole('button', { name: 'Save' }).first().click();
    await page.waitForTimeout(1000);
  }

  console.log('✅ 已为所有资产填充 DEMO 信息');
  await browser.close();
})();

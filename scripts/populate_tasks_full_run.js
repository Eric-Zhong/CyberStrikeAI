// populate_tasks_full_run.js
// Create demo tasks covering all combinations of role, project, agent mode, tool approval, and schedule.
// Added early overlay removal before waiting for dialog elements to avoid timeout.

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // ---- 登录 ----
  await page.goto('http://cyberstrikeai.dragonai.vip/#/tasks', { waitUntil: 'networkidle', timeout: 30000 });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);

  // ---- 数据 ----
  const roles = [
    '默认','API安全测试','Web应用扫描','Web框架测试','二进制分析','后渗透测试',
    '容器安全','CTF','云安全审计','信息收集','数字取证','渗透测试','综合漏洞扫描'
  ]; // id: z74lpkm
  const projects = ['BizTalkGroup','DragonAI']; // id: 4dmuwyx
  const agentModes = ['单代理（Pi SDK）','Deep（DeepAgent）','Plan-Execute','Supervisor（专家路由）']; // id: i2rv0l4
  const toolApprovals = ['沿用全局设置','关闭审批','人工审批','Agent 审批','Agent 审查编辑']; // id: gyt8c06 (popover)
  const scheduleModes = ['手工执行']; // id: qrdl8wl

  // ---- 辅助函数 ----
  const selectCombo = async (selector, option) => {
    await page.locator(selector).click();
    await page.waitForTimeout(200);
    await page.getByRole('option', { name: option }).click();
    await page.waitForTimeout(200);
  };

  const openToolApproval = async () => {
    await page.locator('#gyt8c06').click(); // opens popover
    await page.waitForTimeout(200);
  };

  const removeOverlay = async () => {
    await page.evaluate(() => { const o=document.querySelector('.semi-portal'); if (o) o.style.pointerEvents='none'; });
  };

  let created = 0;

  for (const role of roles) {
    for (const project of projects) {
      for (const agent of agentModes) {
        for (const tool of toolApprovals) {
          for (const sched of scheduleModes) {
            // 打开新建任务对话框
            await page.getByRole('button', { name: /新建任务|New task/i }).click();
            await page.waitForTimeout(500);
            // 先移除可能的遮挡层
            await removeOverlay();

            // 等待关键元素出现（使用属性选择器防止数字开头 id）
            await page.waitForSelector('[id="z74lpkm"]', { timeout: 30000 }); // role
            await page.waitForSelector('#4dmuwyx', { timeout: 30000 });   // project
            await page.waitForSelector('#i2rv0l4', { timeout: 30000 });   // agent mode
            await page.waitForSelector('#gyt8c06', { timeout: 30000 });   // tool approval button
            await page.waitForSelector('#qrdl8wl', { timeout: 30000 });   // schedule mode
            await page.waitForSelector('input[placeholder*="请输入任务标题"]', { timeout: 30000 });

            // 填写表单
            const queueTitle = `Demo-${role}-${project}-${agent}-${tool}`;
            const titleInput = await page.locator('input[placeholder*="请输入任务标题"]').first();
            await titleInput.fill(queueTitle);

            // 角色
            await selectCombo('[id="z74lpkm"]', role);
            // 项目
            await selectCombo('#4dmuwyx', project);
            // 代理模式
            await selectCombo('#i2rv0l4', agent);
            // 工具审批（先打开弹窗再选）
            await openToolApproval();
            await selectCombo('#gyt8c06', tool);
            // 调度方式（手工执行）
            await selectCombo('#qrdl8wl', sched);

            // 任务列表 textarea
            const taskTextarea = await page.locator('textarea.semi-input-textarea').first();
            const tasks = [
              `扫描 ${project.toLowerCase()}.example.com 开放端口`,
              `检查 https://${project.toLowerCase()}.example.com 是否存在 SQL 注入`,
              `枚举 ${project.toLowerCase()}.com 子域名`,
              `执行 WHOIS 查询 ${project.toLowerCase()}.org`
            ];
            await taskTextarea.fill(tasks.join('\n'));

            // 并发数设为 2（第一个 number 输入框）
            const concInput = await page.locator('input[type="number"]').first();
            if (await concInput.count()) await concInput.fill('2');

            // 再次确保没有遮挡层，然后点击 创建队列 按钮（中文文本）
            await removeOverlay();
            await page.evaluate(() => {
              const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === '创建队列');
              if (btn) btn.click();
            });

            // 等待对话框关闭 / 任务创建完成
            await page.waitForTimeout(1500);
            created++;
          }
        }
      }
    }
  }

  console.log('✅ Demo tasks created:', created);
  await browser.close();
})();

// populate_tasks_full.js
// 为 “新建任务” 创建示例任务，遍历角色、项目、代理模式、工具审批以及调度方式的所有选项。
// 采用 Playwright（headless），在点击前先把可能拦截点击的 .semi-portal overlay 设置为 pointerEvents='none'。

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page    = await browser.newPage();

  // ---------- 登录 ----------
  await page.goto('http://cyberstrikeai.dragonai.vip/#/tasks', {
    waitUntil: 'networkidle',
    timeout:   30000
  });
  await page.locator('input[placeholder=admin]').fill('admin');
  await page.locator('input[type=password]').fill('dragonai@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);               // 等待页面渲染完成

  // ---------- 下拉框选项 ----------
  const roles = [
    '默认','API安全测试','Web应用扫描','Web框架测试','二进制分析','后渗透测试',
    '容器安全','CTF','云安全审计','信息收集','数字取证','渗透测试','综合漏洞扫描'
  ];                                            // id: z74lpkm

  const projects = ['BizTalkGroup', 'DragonAI']; // id: 4dmuwyx

  const agentModes = [
    '单代理（Pi SDK）',
    'Deep（DeepAgent）',
    'Plan-Execute',
    'Supervisor（专家路由）'
  ];                                            // id: i2rv0l4

  const toolApprovals = [
    '沿用全局设置',
    '关闭审批',
    '人工审批',
    'Agent 审批',
    'Agent 审查编辑'
  ];                                            // id: gyt8c06 (popover)

  const scheduleModes = ['手工执行'];           // id: qrdl8wl（目前只有手工）

  // ---------- 辅助函数 ----------
  const selectCombo = async (selector, optionText) => {
    await page.locator(selector).click();        // 打开下拉框
    await page.waitForTimeout(200);
    await page.getByRole('option', { name: optionText }).click();
    await page.waitForTimeout(200);
  };

  const openToolApproval = async () => {
    // “工具审批” 是弹出层，需要先点击对应的 combobox
    await page.locator('#gyt8c06').click();     // 打开下拉框（弹窗出现）
    await page.waitForTimeout(200);
  };

  let created = 0;

  // ---------- 循环创建 ----------
  for (const role of roles) {
    for (const project of projects) {
      for (const agent of agentModes) {
        for (const tool of toolApprovals) {
          for (const sched of scheduleModes) {

            // 打开 “新建任务” 对话框
            await page.getByRole('button', { name: /新建任务|New task/i }).click();
            await page.waitForTimeout(500);

            // 等待对话框关键元素渲染（id 可能以数字开头，使用属性选择器）
            await page.waitForSelector('#z74lpkm',   { timeout: 30000 }); // 角色
            await page.waitForSelector('#4dmuwyx',   { timeout: 30000 }); // 项目
            await page.waitForSelector('#i2rv0l4',   { timeout: 30000 }); // 代理模式
            await page.waitForSelector('#gyt8c06',   { timeout: 30000 }); // 工具审批（按钮）
            await page.waitForSelector('#qrdl8wl',   { timeout: 30000 }); // 调度方式
            await page.waitForSelector('input[placeholder*="请输入任务标题"]', { timeout: 30000 });

            // ---------- 填写表单 ----------
            const queueTitle = `Demo-${role}-${project}-${agent}-${tool}`;
            const titleInput = await page.locator('input[placeholder*="请输入任务标题"]').first();
            await titleInput.fill(queueTitle);

            // 角色
            await selectCombo('#z74lpkm', role);

            // 项目
            await selectCombo('#4dmuwyx', project);

            // 代理模式
            await selectCombo('#i2rv0l4', agent);

            // 工具审批（先打开再选）
            await openToolApproval();
            await selectCombo('#gyt8c06', tool);

            // 调度方式（目前只有手工执行）
            await selectCombo('#qrdl8wl', sched);

            // 任务列表（4 条示例指令，使用当前项目名做占位符）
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

            // ---------- 移除遮挡层 & 提交 ----------
            await page.evaluate(() => {
              const overlay = document.querySelector('.semi-portal');
              if (overlay) overlay.style.pointerEvents = 'none';
            });

            // “创建队列” 按钮的文字是中文
            await page.evaluate(() => {
              const btn = Array.from(document.querySelectorAll('button'))
                .find(b => b.innerText.trim() === '创建队列');
              if (btn) btn.click();
            });

            // 等待对话框关闭（约 1.5 s）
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

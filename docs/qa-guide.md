# 测试工程师 (QA) 操作指南

## 职责范围

1. 编写测试用例
2. 执行功能测试
3. 提交 Bug 报告
4. 验证修复结果

---

## 工作流程

### 第一步：获取需求

```bash
# 1. 切换到 develop 分支
git checkout develop
git pull origin develop

# 2. 阅读需求文档
cat docs/requirements/feature-xxx.md
```

### 第二步：编写测试用例

```bash
# 创建测试用例分支
git checkout -b test/login-001 develop

# 创建测试用例文档
mkdir -p docs/test-cases
touch docs/test-cases/feature-login-001.md
```

**测试用例模板：**

```markdown
# 测试用例：用户登录功能

## 测试信息
- 功能：用户登录
- 版本：v1.0.0
- 测试人：
- 测试日期：

## 测试用例列表

### TC-001: 正常登录
| 项目 | 内容 |
|------|------|
| 前置条件 | 用户已注册，账号状态正常 |
| 测试步骤 | 1. 打开登录页面<br>2. 输入正确的用户名<br>3. 输入正确的密码<br>4. 点击登录按钮 |
| 预期结果 | 登录成功，跳转到首页 |
| 实际结果 | （测试时填写） |
| 测试状态 | ⬜ 通过 ⬜ 失败 ⬜ 阻塞 |

### TC-002: 密码错误
| 项目 | 内容 |
|------|------|
| 前置条件 | 用户已注册 |
| 测试步骤 | 1. 打开登录页面<br>2. 输入正确的用户名<br>3. 输入错误的密码<br>4. 点击登录按钮 |
| 预期结果 | 显示"密码错误"提示，停留在登录页 |
| 实际结果 | （测试时填写） |
| 测试状态 | ⬜ 通过 ⬜ 失败 ⬜ 阻塞 |

### TC-003: 空值验证
| 项目 | 内容 |
|------|------|
| 前置条件 | - |
| 测试步骤 | 1. 打开登录页面<br>2. 不输入任何内容<br>3. 点击登录按钮 |
| 预期结果 | 显示"请输入用户名和密码"提示 |
| 实际结果 | （测试时填写） |
| 测试状态 | ⬜ 通过 ⬜ 失败 ⬜ 阻塞 |

## 自动化测试脚本

```javascript
// tests/e2e/login.test.js
describe('登录功能测试', () => {
  test('TC-001: 正常登录', async () => {
    // 测试代码
  });
  
  test('TC-002: 密码错误', async () => {
    // 测试代码
  });
});
```
```

提交测试用例：

```bash
git add docs/test-cases/feature-login-001.md
git commit -m "test(用例): 添加登录功能测试用例

- 正常登录场景
- 异常登录场景
- 边界值测试"

git push origin test/login-001
```

### 第三步：执行测试

```bash
# 1. 检出开发分支的最新代码
git checkout develop
git pull origin develop

# 2. 创建测试执行分支
git checkout -b test/exec-login-001

# 3. 部署测试环境
npm install
npm run build
npm start

# 4. 执行测试
# - 按照测试用例逐一执行
# - 记录实际结果
# - 标记测试状态
```

### 第四步：提交 Bug

发现 Bug 时，在 GitHub/GitLab 创建 Issue：

**Bug 报告模板：**

```markdown
## Bug 描述
登录时输入正确的用户名密码，点击登录按钮无响应。

## 复现步骤
1. 打开登录页面 /login
2. 输入用户名：testuser
3. 输入密码：123456
4. 点击登录按钮

## 预期结果
登录成功，跳转到首页。

## 实际结果
点击登录按钮后页面无反应，控制台报错。

## 环境信息
- 浏览器：Chrome 120
- 系统：Windows 11
- 分支：develop
- 提交：abc1234

## 截图
![错误截图](url)

## 控制台日志
```
TypeError: Cannot read property 'token' of undefined
    at login (auth.js:45)
```

## 优先级
- [ ] P0 - 阻塞性
- [x] P1 - 严重
- [ ] P2 - 一般
- [ ] P3 - 轻微
```

### 第五步：编写自动化测试

```bash
# 创建自动化测试文件
touch tests/e2e/login.test.js
```

**E2E 测试示例：**

```javascript
const { test, expect } = require('@playwright/test');

test.describe('登录功能', () => {
  test('正常登录流程', async ({ page }) => {
    // 打开登录页
    await page.goto('http://localhost:3000/login');
    
    // 输入用户名密码
    await page.fill('[name="username"]', 'testuser');
    await page.fill('[name="password"]', '123456');
    
    // 点击登录
    await page.click('button[type="submit"]');
    
    // 验证跳转
    await expect(page).toHaveURL('http://localhost:3000/');
    
    // 验证登录状态
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBeTruthy();
  });
  
  test('密码错误提示', async ({ page }) => {
    await page.goto('http://localhost:3000/login');
    await page.fill('[name="username"]', 'testuser');
    await page.fill('[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    
    // 验证错误提示
    const error = await page.locator('.error-message');
    await expect(error).toContainText('密码错误');
    
    // 验证未跳转
    await expect(page).toHaveURL('http://localhost:3000/login');
  });
});
```

提交自动化测试：

```bash
git add tests/e2e/login.test.js
git commit -m "test(e2e): 添加登录功能 E2E 测试

- 正常登录流程测试
- 错误密码处理测试
- 空值验证测试"

git push origin test/exec-login-001
```

### 第六步：验证修复

开发修复 Bug 后，QA 需要验证：

```bash
# 1. 切换到修复分支
git checkout fix/login-error-001
git pull origin fix/login-error-001

# 2. 部署并验证
git checkout test/verify-login-001
git merge fix/login-error-001

# 3. 执行验证测试
npm test

# 4. 在 PR 下评论验证结果
# "验证通过，Bug 已修复"
# 或
# "问题仍存在，复现步骤：xxx"
```

### 第七步：生成测试报告

```bash
# 创建测试报告
touch docs/test-reports/sprint-001.md
```

**测试报告模板：**

```markdown
# 测试报告 - Sprint 001

## 概览
- 测试周期：2024-01-01 至 2024-01-14
- 测试范围：用户管理模块
- 测试人员：QA 工程师

## 统计数据
| 项目 | 数量 |
|------|------|
| 测试用例总数 | 50 |
| 通过 | 45 |
| 失败 | 3 |
| 阻塞 | 2 |
| 通过率 | 90% |

## Bug 统计
| 优先级 | 发现 | 已修复 | 待修复 |
|--------|------|--------|--------|
| P0 | 1 | 1 | 0 |
| P1 | 3 | 2 | 1 |
| P2 | 5 | 4 | 1 |

## 风险评估
- 遗留 P1 Bug 1 个，建议修复后再发布

## 测试结论
- [ ] 通过，可以发布
- [x] 有条件通过，需修复 P1 Bug
- [ ] 不通过，存在严重问题
```

---

## 常用命令

```bash
# 查看提交历史
git log --oneline --graph

# 对比分支差异
git diff develop..feature/xxx

# 检出特定提交
git checkout abc1234

# 创建标签
git tag -a v1.0.0-test -m "测试版本 1.0.0"

# 运行测试
npm run test:unit      # 单元测试
npm run test:e2e       # E2E 测试
npm run test:coverage  # 覆盖率测试
```

---

## 测试 checklist

功能测试前确认：

- [ ] 已阅读需求文档
- [ ] 已编写测试用例
- [ ] 测试环境已部署
- [ ] 测试数据已准备

Bug 报告确认：

- [ ] 标题清晰描述问题
- [ ] 复现步骤详细准确
- [ ] 包含环境信息
- [ ] 包含截图或日志
- [ ] 已标记优先级

验收确认：

- [ ] 所有 P0/P1 用例通过
- [ ] 严重 Bug 已修复
- [ ] 自动化测试通过
- [ ] 性能指标达标

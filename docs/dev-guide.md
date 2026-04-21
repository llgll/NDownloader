# 开发工程师 (DEV) 操作指南

## 职责范围

1. 根据需求开发功能
2. 编写单元测试
3. 代码自测
4. 提交 PR 申请合并

---

## 工作流程

### 第一步：获取需求

```bash
# 1. 确保本地 develop 是最新的
git checkout develop
git pull origin develop

# 2. 查看最新的需求文档
# 在 docs/requirements/ 目录下阅读需求
```

### 第二步：创建功能分支

```bash
# 从 develop 创建功能分支
git checkout -b feature/login-001 develop

# 分支命名规范：
# - feature/功能名-编号
# - fix/bug描述
# - refactor/重构描述
```

### 第三步：开发功能

**开发规范：**

1. **小步提交**：每完成一个逻辑点就提交
2. **规范注释**：关键逻辑加注释
3. **自测通过**：提交前确保功能可用

```bash
# 开发过程中频繁提交示例：

# 1. 初始化组件
git add src/components/LoginForm.vue
git commit -m "feat(login): 创建登录表单组件

- 添加基础表单结构
- 添加表单验证规则"

# 2. 实现登录逻辑
git add src/api/auth.js src/stores/auth.js
git commit -m "feat(login): 实现登录接口调用

- 添加登录 API 封装
- 添加登录状态管理
- 处理登录成功/失败逻辑"

# 3. 添加样式
git add src/styles/login.css
git commit -m "style(login): 添加登录页面样式

- 居中布局
- 响应式设计
- 错误状态样式"
```

### 第四步：编写测试

```bash
# 1. 创建测试文件
touch tests/unit/login.test.js

# 2. 编写测试代码后提交
git add tests/unit/login.test.js
git commit -m "test(login): 添加登录功能单元测试

- 测试表单验证
- 测试登录成功流程
- 测试登录失败处理"
```

**测试要求：**
- 核心功能必须有单元测试
- 关键路径要有测试覆盖
- 测试用例要独立、可重复

### 第五步：本地验证

```bash
# 1. 运行单元测试
npm run test:unit

# 2. 运行代码检查
npm run lint

# 3. 本地启动测试
npm run dev

# 4. 按照需求文档验收标准自测
```

### 第六步：推送到远程

```bash
# 1. 确保本地提交都已推送
git push origin feature/login-001

# 2. 如果远程有更新，先 rebase
git checkout develop
git pull origin develop
git checkout feature/login-001
git rebase develop

# 解决冲突后强制推送
git push origin feature/login-001 --force-with-lease
```

### 第七步：创建 PR

1. 打开 GitHub/GitLab
2. 点击 "New Pull Request"
3. 选择 `feature/login-001` → `develop`
4. 填写 PR 信息：

```markdown
## 变更类型
- [x] 新功能

## 变更描述
实现用户登录功能，包括：
- 登录表单组件
- 登录状态管理
- 表单验证
- 登录接口集成

## 测试情况
- [x] 本地测试通过
- [x] 单元测试通过
- [x] 按照需求文档验收标准自测通过

## 关联 Issue
Fixes #123

## 截图
![登录页面](./screenshots/login.png)
```

5. 添加审查人（至少 1 人）
6. 提交 PR

### 第八步：处理审查意见

```bash
# 1. 根据审查意见修改代码
# 修改完成后提交
git add .
git commit -m "refactor(login): 优化登录逻辑

- 根据 PR 审查意见调整
- 优化错误处理逻辑"

# 2. 推送到远程（自动更新 PR）
git push origin feature/login-001
```

### 第九步：合并后清理

```bash
# PR 合并后，清理本地分支
git checkout develop
git pull origin develop
git branch -d feature/login-001

# 删除远程分支（可选，GitHub 可设置自动删除）
git push origin --delete feature/login-001
```

---

## 代码规范

### 1. 文件命名
- 全部小写
- 短横线连接
- 示例：`user-controller.js`, `login-form.vue`

### 2. 代码注释
```javascript
/**
 * 用户登录
 * @param {string} username - 用户名
 * @param {string} password - 密码
 * @returns {Promise<Object>} 登录结果
 */
async function login(username, password) {
  // 参数验证
  if (!username || !password) {
    throw new Error('用户名和密码不能为空');
  }
  
  // 调用登录接口
  const result = await api.login({ username, password });
  
  // 保存登录状态
  store.setToken(result.token);
  
  return result;
}
```

### 3. 提交规范
```bash
# 格式：<type>(<scope>): <subject>

git commit -m "feat(download): 添加多线程下载"
git commit -m "fix(proxy): 修复代理配置问题"
git commit -m "test(api): 添加接口测试"
git commit -m "docs(readme): 更新部署说明"
git commit -m "refactor(core): 重构下载管理器"
```

---

## 常用命令

```bash
# 查看修改
git status
git diff

# 查看提交历史
git log --oneline -10

# 撤销修改
git checkout -- 文件名      # 撤销文件修改
git reset HEAD 文件名       # 撤销暂存

# 分支操作
git branch                  # 查看分支
git checkout -b 新分支      # 创建并切换分支
git branch -d 分支名        # 删除分支

# 暂存
git stash                   # 暂存当前修改
git stash list             # 查看暂存列表
git stash pop              # 恢复最近暂存

# 同步
git fetch origin           # 获取远程分支信息
git pull origin develop    # 拉取 develop 更新
git rebase develop         # 将当前分支变基到 develop
```

---

## 开发 checklist

提交 PR 前确认：

- [ ] 代码符合项目规范
- [ ] 关键逻辑有注释
- [ ] 单元测试通过
- [ ] 代码检查无错误
- [ ] 本地功能测试通过
- [ ] 按照需求文档验收标准自测通过
- [ ] 没有 console.log 等调试代码
- [ ] 没有敏感信息泄露

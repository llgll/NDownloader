# 团队协作 Git 工作流规范

## 1. 分支模型

```
master (生产分支)
  │
  ├── develop (开发主分支)
  │     │
  │     ├── feature/login (功能分支)
  │     ├── feature/download (功能分支)
  │     └── ...
  │
  ├── release/v1.0.0 (发布分支)
  │
  └── hotfix/bug-001 (热修复分支)
```

## 2. 分支说明

| 分支 | 用途 | 创建来源 | 合并目标 |
|------|------|----------|----------|
| `master` | 生产环境代码 | - | - |
| `develop` | 开发集成 | master | master |
| `feature/*` | 新功能开发 | develop | develop |
| `release/*` | 版本发布准备 | develop | master + develop |
| `hotfix/*` | 生产环境紧急修复 | master | master + develop |
| `test/*` | 测试验证 | feature/* | feature/* |

## 3. 角色职责

### 3.1 产品经理 (PM)

**职责：**
- 编写需求文档
- 设计页面原型
- 创建功能分支规范
- 验收功能

**Git 操作：**
```bash
# 创建功能需求分支（仅文档）
git checkout -b docs/feature-xxx develop

# 提交需求文档
git add docs/requirements/feature-xxx.md
git commit -m "docs: 添加 xxx 功能需求文档"

# 推送到远程
git push origin docs/feature-xxx
```

### 3.2 开发工程师 (DEV)

**职责：**
- 根据需求开发功能
- 编写单元测试
- 代码自测
- 提交 PR 申请合并

**Git 操作：**
```bash
# 1. 从 develop 创建功能分支
git checkout develop
git pull origin develop
git checkout -b feature/login-001

# 2. 开发过程中频繁提交
git add .
git commit -m "feat: 实现用户登录功能

- 添加登录表单验证
- 集成后端登录接口
- 添加登录状态管理"

# 3. 开发完成，推送到远程
git push origin feature/login-001

# 4. 创建 PR 合并到 develop
# 在 GitHub/GitLab 上操作
```

### 3.3 测试工程师 (QA)

**职责：**
- 编写测试用例
- 执行功能测试
- 提交 Bug 报告
- 验证修复结果

**Git 操作：**
```bash
# 1. 检出开发分支进行测试
git checkout develop
git pull origin develop

# 2. 创建测试分支
git checkout -b test/feature-login-001

# 3. 编写自动化测试脚本
git add tests/e2e/login.test.js
git commit -m "test: 添加登录功能 E2E 测试"

# 4. 提交测试报告（可选）
git add docs/test-reports/feature-login-001.md
git commit -m "docs: 添加登录功能测试报告"
```

## 4. 提交规范

### 4.1 Commit Message 格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

### 4.2 Type 类型

| 类型 | 说明 | 使用场景 |
|------|------|----------|
| `feat` | 新功能 | 新增功能模块 |
| `fix` | 修复 | 修复 Bug |
| `docs` | 文档 | 修改文档 |
| `style` | 格式 | 代码格式调整 |
| `refactor` | 重构 | 代码重构 |
| `test` | 测试 | 添加测试代码 |
| `chore` | 构建 | 构建流程、依赖更新 |

### 4.3 示例

```bash
# 功能提交
git commit -m "feat(download): 添加多线程下载功能

- 实现分片下载逻辑
- 添加下载进度计算
- 支持断点续传

Closes #123"

# 修复提交
git commit -m "fix(proxy): 修复代理配置不生效问题

- 修复配置读取逻辑
- 添加配置验证

Fixes #456"

# 测试提交
git commit -m "test(api): 添加任务管理接口测试

- 添加创建任务测试用例
- 添加删除任务测试用例"
```

## 5. 工作流程

### 5.1 新功能开发流程

```
1. PM 创建需求文档分支
   docs/feature-xxx ─────────────────────────────────────┐
                                                         │
2. PM 提交 PR 合并到 develop                             │
   (仅文档，不改动代码)                                   │
                                                         ▼
3. DEV 基于 develop 创建 feature 分支              develop
   feature/xxx ◀─────────────────────────────────────────┘
   │
   │ 开发中...
   │
4. DEV 提交 PR 到 develop
   feature/xxx ───────────────────────────────────────▶ develop
   │
5. QA 检出 develop 进行测试
   develop ───────────────────────────────────────────▶ test/xxx
   │
6. 测试通过，QA 在 PR 上评论 "LGTM"
   │
7. 合并到 develop，删除 feature 分支
```

### 5.2 Bug 修复流程

```
1. QA 在 GitHub/GitLab 创建 Issue

2. DEV 基于 develop 创建 fix 分支
   git checkout -b fix/issue-123 develop

3. 修复完成后提交 PR

4. QA 验证修复

5. 合并到 develop
```

### 5.3 发布流程

```
1. 从 develop 创建 release 分支
   git checkout -b release/v1.0.0 develop

2. 在 release 分支上修复小问题、更新版本号

3. QA 进行回归测试

4. 测试通过后：
   - 合并到 master
   - 合并到 develop
   - 打标签：git tag -a v1.0.0 -m "版本 1.0.0"

5. 删除 release 分支
```

## 6. 代码审查规范

### 6.1 PR 模板

创建 `.github/pull_request_template.md`：

```markdown
## 变更类型
- [ ] 新功能
- [ ] Bug 修复
- [ ] 文档更新
- [ ] 代码重构
- [ ] 性能优化

## 变更描述
<!-- 描述这次 PR 做了什么 -->

## 测试情况
- [ ] 本地测试通过
- [ ] 单元测试通过
- [ ] 集成测试通过

## 关联 Issue
Fixes #(issue 编号)

## 截图（如有 UI 变更）
```

### 6.2 审查 checklist

- [ ] 代码符合项目规范
- [ ] 有必要的注释
- [ ] 包含单元测试
- [ ] 没有引入新的警告
- [ ] 性能影响评估

## 7. 常用命令速查

```bash
# 查看分支
git branch -a

# 创建并切换到新分支
git checkout -b feature/xxx develop

# 推送本地分支到远程
git push -u origin feature/xxx

# 拉取远程分支更新
git pull origin develop

# 合并分支
git checkout develop
git merge feature/xxx

# 删除本地分支
git branch -d feature/xxx

# 删除远程分支
git push origin --delete feature/xxx

# 查看提交历史
git log --oneline --graph

# 暂存当前修改
git stash

# 恢复暂存
git stash pop
```

## 8. 注意事项

1. **禁止直接向 master 推送代码**
2. **每个功能必须创建独立分支**
3. **提交前必须先 pull 更新**
4. **PR 必须经过至少 1 人审查**
5. **合并后及时删除功能分支**
6. **定期同步 develop 分支到本地**

# 产品经理 (PM) 操作指南

## 职责范围

1. 编写需求文档
2. 设计页面原型
3. 创建功能分支规范
4. 验收功能

---

## 工作流程

### 第一步：创建需求文档分支

```bash
# 1. 确保本地 develop 是最新的
git checkout develop
git pull origin develop

# 2. 创建需求文档分支
git checkout -b docs/feature-登录功能 develop
```

### 第二步：编写需求文档

在 `docs/requirements/` 目录下创建需求文档：

```bash
# 创建目录
mkdir -p docs/requirements

# 创建需求文档
touch docs/requirements/feature-登录功能.md
```

**需求文档模板：**

```markdown
# 功能需求文档：用户登录功能

## 1. 功能概述

### 1.1 背景
用户需要登录系统才能使用下载功能。

### 1.2 目标
实现安全、便捷的用户登录功能。

## 2. 需求详情

### 2.1 功能列表

| 编号 | 功能点 | 优先级 | 说明 |
|------|--------|--------|------|
| F-001 | 账号密码登录 | P0 | 支持用户名+密码登录 |
| F-002 | 记住密码 | P1 | 可选记住登录状态 |
| F-003 | 登录验证 | P0 | 表单验证和错误提示 |

### 2.2 页面原型

#### 登录页面
- 页面路径：`/login`
- 布局：居中卡片式
- 元素：
  - 用户名输入框
  - 密码输入框
  - 记住密码复选框
  - 登录按钮
  - 错误提示区域

### 2.3 交互逻辑

1. 用户访问任意页面，未登录则跳转登录页
2. 输入用户名和密码
3. 点击登录按钮
4. 验证成功：跳转首页
5. 验证失败：显示错误信息

### 2.4 接口需求

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 登录 | POST | /api/auth/login | 用户登录验证 |
| 登出 | POST | /api/auth/logout | 用户退出登录 |

## 3. 验收标准

- [ ] 输入正确的用户名密码能成功登录
- [ ] 输入错误的密码显示错误提示
- [ ] 未输入内容点击登录显示验证错误
- [ ] 记住密码功能正常
- [ ] 登录状态保持正常

## 4. 关联资源

- 原型图：./prototypes/login.png
- 设计稿：./designs/login.fig
```

### 第三步：提交需求文档

```bash
# 1. 添加文件
git add docs/requirements/feature-登录功能.md

# 2. 提交（使用规范格式）
git commit -m "docs(需求): 添加用户登录功能需求文档

- 功能概述和背景
- 详细需求列表
- 页面原型描述
- 验收标准

Related to #123"

# 3. 推送到远程
git push origin docs/feature-登录功能
```

### 第四步：创建 PR

1. 打开 GitHub/GitLab
2. 点击 "New Pull Request"
3. 选择 `docs/feature-登录功能` → `develop`
4. 填写 PR 标题：`docs: 添加用户登录功能需求文档`
5. 添加审查人（开发负责人）
6. 提交 PR

### 第五步：功能验收

开发完成后，PM 需要：

```bash
# 1. 切换到 develop 分支
git checkout develop
git pull origin develop

# 2. 本地验证功能
# 启动项目，按照验收标准逐一验证

# 3. 在 PR 下评论验收结果
# "验收通过，符合需求文档要求"
# 或
# "发现以下问题：1. xxx 2. xxx"
```

---

## 常用命令

```bash
# 查看当前分支
git branch

# 查看修改状态
git status

# 查看文档修改内容
git diff

# 拉取最新代码
git pull origin develop

# 切换分支
git checkout 分支名
```

---

## 文档规范

### 文件命名
- 使用小写字母
- 单词用短横线连接
- 示例：`feature-user-login.md`

### 目录结构
```
docs/
├── requirements/       # 需求文档
│   ├── feature-xxx.md
│   └── feature-yyy.md
├── prototypes/         # 原型图
│   ├── login.png
│   └── download.png
├── designs/            # 设计稿
│   └── xxx.fig
└── test-reports/       # 测试报告（QA 使用）
    └── xxx.md
```

---

## 协作要点

1. **需求变更**：如需修改需求，在原文档上更新并重新提交 PR
2. **及时沟通**：复杂需求先和开发沟通技术可行性
3. **明确验收**：验收标准要具体、可测试
4. **关联 Issue**：在文档中引用相关的 Issue 编号

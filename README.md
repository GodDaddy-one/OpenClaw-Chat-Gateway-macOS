<p align="center">
  <img width="1014" height="620" alt="OpenClaw Chat Gateway" src="https://github.com/user-attachments/assets/efdb14cb-c2cf-4e2d-9df7-5b5e30db9161" />
</p>

<h1 align="center">OpenClaw Chat Gateway</h1>

<p align="center">
  现代化、移动端友好、支持多智能体管理的 OpenClaw Web 客户端<br/>
  A modern, mobile-friendly OpenClaw web client with multi-agent management.
</p>

<p align="center">
  <a href="#简体中文">简体中文</a> ·
  <a href="#english">English</a>
</p>

---

# 简体中文

## 项目简介

**OpenClaw Chat Gateway** 是一个面向 OpenClaw 用户的 Web 控制台 / 聊天入口，目标是把原本分散在命令行、配置文件、技能目录、Agent 文件中的操作，尽可能收拢到一个可视化界面中。

它适合这些场景：

- 想要一个更顺手的 **OpenClaw Web UI**
- 需要在手机、平板、局域网设备上访问 OpenClaw
- 需要管理多智能体、多会话、多角色
- 希望减少手动改 JSON / Markdown / 配置文件的频率
- 想把 OpenClaw 变成更接近“产品化”的日常使用体验

---

## 功能特性

### 🤖 多智能体可视化管理
- 多智能体切换与管理
- 会话、角色、文件、工具配置集中管理
- 减少手工编辑配置的频率

### 💬 类聊天应用的交互体验
- Web 端直接发送消息给 OpenClaw
- 支持会话历史查看
- 支持流式响应展示
- 支持局域网设备访问

### 📱 移动端体验优化
- 响应式布局
- 适合手机端查看和操作
- 侧边栏、聊天区、设置页均做了移动端适配

### 🧩 更适合日常使用的控制台
- 集中查看配置
- 会话与角色管理
- 模型与工具配置入口
- 更适合作为“长期使用界面”而不是一次性脚本

### 🗂️ Agent / Workspace 理念友好
- 面向 OpenClaw 的多角色、多配置工作流
- 更适合把 OpenClaw 当作“个人工作台”长期维护

---

## 截图预览

<p align="center">
  <img src="docs/screenshots/agent_config.png" width="45%" />
</p>

### 移动端预览

<p align="center">
  <img src="docs/screenshots/mobile_sidebar.jpg" width="45%" />
  <img src="docs/screenshots/mobile_chat.jpg" width="45%" />
</p>

---

## 支持平台

### 官方原始设计
原项目最初主要面向：

- **Linux 主机**
- **原生安装的 OpenClaw**
- **非 Docker 路线**

### 当前仓库额外支持
本仓库已补充 **macOS 兼容运行方式**，可在 macOS 上通过脚本启动：

- 支持本地运行
- 支持局域网访问
- 支持通过兼容层对接当前版本的 OpenClaw

> 注意：macOS 支持属于兼容增强能力，不等同于上游项目原生提供。

---

## 目录结构

```bash
OpenClaw-Chat-Gateway/
├── backend/                  # 后端服务
├── frontend/                 # 前端界面
├── docs/                     # 截图与文档资源
├── deploy-release.sh         # 部署脚本（已补充 macOS 兼容）
├── clawui-macos-run.sh       # macOS 启动脚本
├── clawui-macos-stop.sh      # macOS 停止脚本
├── install-macos.sh          # macOS 一键安装脚本
├── package-macos.sh          # macOS 打包脚本
└── README.md
```

---

## Linux 安装（原项目方式）

> [!IMPORTANT]
> 适用于 **Linux 主机 + 原生 OpenClaw 安装**。

### 一键安装

**默认端口 3115**
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/install.sh | bash
```

**自定义端口（例如 8080）**
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/install.sh | bash -s 8080
```

### 无损升级
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/update.sh | bash
```

### 卸载
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/uninstall.sh | bash
```

---

## macOS 安装（本仓库兼容版）

### 适用条件

- macOS
- 已安装 Node.js / npm
- 已安装并可运行 OpenClaw
- 希望在本机或局域网内访问 Web UI

### 1）克隆项目
```bash
git clone https://github.com/GodDaddy-one/OpenClaw-Chat-Gateway-macOS.git
cd OpenClaw-Chat-Gateway-macOS
```

### 2）一键安装并启动
```bash
./install-macos.sh
```

默认会启动：

- 前端：`http://localhost:3115`
- 后端：`http://localhost:3110`

### 3）局域网访问
如果你的本机 IP 是例如：

```text
192.168.0.105
```

那么同一局域网设备可访问：

```text
http://192.168.0.105:3115
```

### 4）停止服务
```bash
./clawui-macos-stop.sh
```

---

## 与 OpenClaw 的连接方式

本项目需要连接你本机或局域网中的 OpenClaw。

### 获取 Dashboard Token
在终端执行：

```bash
openclaw dashboard --no-open
```

你会看到类似：

```text
Dashboard URL: http://127.0.0.1:18789/#token=xxxxxx
```

其中：

- Gateway URL 一般是：
  ```text
  ws://127.0.0.1:18789
  ```
- Token 则是 URL 里的：
  ```text
  xxxxxx
  ```

### 在页面中填写
- **Gateway URL**：`ws://127.0.0.1:18789`
- **Token**：你的 dashboard token
- **Password**：如未设置可留空

---

## 当前兼容方案说明

为了兼容当前版本的 OpenClaw，本仓库中的 macOS 适配版做了以下调整：

- 修复前端代理与白屏问题
- 补充 macOS 启动/停止脚本
- 补充部署脚本对 macOS 的支持
- 后端连接层做了兼容适配，使其在当前 OpenClaw 版本下可正常工作

这意味着：

- 页面可正常打开
- 可在局域网访问
- 可与当前 OpenClaw 实际连通
- 更适合普通用户直接上手

---

## 测试版新增功能

> 当前版本为测试版，重点验证智能体编辑流程、Telegram Bot 入口配置和前后端一致性。

### 智能体编辑体验增强
- 新建/编辑智能体弹窗恢复为更完整的宽布局
- 移动端弹窗滚动与底部操作区可用性增强
- 支持在一个界面内集中编辑 SOUL / USER / AGENTS / TOOLS / HEARTBEAT / IDENTITY

### 人格属性一键生成
- 新增四个人格输入字段：
  - 核心角色定位
  - 性格与价值观
  - 沟通表达风格
  - 核心能力范围
- 提供“人格属性一键生成”能力
- 支持预设模板：投资顾问、技术专家、生活助理、内容创作、学习导师
- 可自动生成基础的 SOUL / IDENTITY / USER 内容

### Telegram Bot 入口配置
- 智能体编辑页新增 Telegram Bot 配置区块
- 支持字段：
  - Bot 名称
  - Bot Token
  - Allow From
  - Webhook URL
  - Webhook Path
- 支持测试 Bot 连接
- 支持测试状态展示：未检测 / 测试中 / 成功 / 失败
- 支持 Telegram 入口解绑

### main / Bot / Session 一致性优化
- 只保留一个 main 主体
- main 不可删除
- Telegram Bot 按“入口附件”处理，而不是独立角色
- 删除非 main 智能体时，同步清理关联 Telegram 配置与会话残留
- 解绑 Telegram 入口时，同步清理前端详情、表单与后端配置残留

### 前后端同步与缓存清理
- 编辑页 Telegram 配置支持保存与回显
- 删除无效会话时，自动清理前端本地缓存
- 删除当前会话时，同步清理 active session 与详情状态
- 列表接口补充 Telegram 摘要状态，便于前端一致展示

### 关于页与项目信息
- 关于页版本号更新为 `1.10.0-macos`
- 检查更新指向当前仓库发布页
- GitHub 链接更新为当前仓库
- 作者与改编信息已更新为当前项目版本

---

## 打包发布

### 生成 macOS 发布包
```bash
./package-macos.sh
```

生成结果类似：

```bash
OpenClaw-Chat-Gateway-xxxxxxx.tar.gz
```

这个包适合：

- 备份
- 上传 GitHub Release
- 发给其他 macOS 用户测试

---

## 隐私与本地数据

运行过程中，本项目会在自己的运行目录中生成本地数据，例如：

- 配置
- 日志
- 会话缓存
- 本地数据库
- 运行时 PID 文件

这些运行时目录已经与源码分离，方便你：

- 清空本地配置
- 删除敏感信息
- 打包时不携带个人数据

> 发布前建议再次确认没有保留你自己的 token、密码、私有地址或个人工作目录。

---

## 文档预览增强（可选）

如果你需要预览 Word / PPT / Excel / PDF 等文档，可以安装 LibreOffice：

### Linux
```bash
sudo apt update && sudo apt install libreoffice -y
```

### macOS
可通过 Homebrew：
```bash
brew install --cask libreoffice
```

---

## 常见问题

### 1. 页面能打开，但测试连接失败
请检查：

- OpenClaw 是否已正常运行
- `openclaw dashboard --no-open` 是否能拿到 token
- 页面填写的 `Gateway URL` 与 `Token` 是否正确

### 2. macOS 打开是白屏
请尝试：

- 强制刷新：`Cmd + Shift + R`
- 无痕窗口打开
- 检查前后端端口是否正常启动

### 3. 局域网设备打不开
请检查：

- 本机防火墙
- 当前 IP 是否变化
- 前端是否已监听 `0.0.0.0`

### 4. 与最新版 OpenClaw 不兼容怎么办
这类项目可能会因为 OpenClaw 接口调整而需要兼容更新。建议：

- 保持本项目与 OpenClaw 一起测试
- 记录可工作的版本组合
- 发布前做一次完整联调

---

## 适合谁使用

这个项目特别适合：

- 有 OpenClaw 使用经验的用户
- 想给 OpenClaw 提供一个更产品化 UI 的用户
- 想在手机、平板、局域网内使用 OpenClaw 的用户
- 需要多角色、多会话、多智能体管理的用户

---


---

# English

## Overview

**OpenClaw Chat Gateway** is a web client for OpenClaw designed to make daily use easier, especially for users who want a more product-like experience instead of working only through CLI commands and raw config files.

It is useful if you want:

- a better **web UI** for OpenClaw
- mobile / tablet / LAN access
- multi-agent and multi-session management
- less manual JSON / Markdown editing
- a more polished control panel for day-to-day workflows

---

## Highlights

- **Multi-agent UI management**
- **Chat-style interaction experience**
- **Mobile-friendly responsive layout**
- **Session / role / config management in one place**
- **Better fit for long-term OpenClaw usage**

---

## Platform Support

### Original upstream target
The original project primarily targets:

- **Linux hosts**
- **Native OpenClaw installations**
- **Non-Docker deployments**

### Extra support in this repository
This repository additionally includes a **macOS-compatible runtime path**, making it possible to:

- run locally on macOS
- access from LAN devices
- connect to the current OpenClaw version through a compatibility layer

> macOS support here is a compatibility enhancement, not necessarily the original upstream deployment target.

---

## Linux Installation

### One-click install
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/install.sh | bash
```

### Custom port
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/install.sh | bash -s 8080
```

### Update
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/update.sh | bash
```

### Uninstall
```bash
curl -fsSL https://raw.githubusercontent.com/liandu2024/OpenClaw-Chat-Gateway/main/uninstall.sh | bash
```

---

## macOS Installation

### Requirements
- macOS
- Node.js / npm installed
- OpenClaw installed and working

### Install and start
```bash
git clone https://github.com/GodDaddy-one/OpenClaw-Chat-Gateway-macOS.git
cd OpenClaw-Chat-Gateway-macOS
./install-macos.sh
```

Default endpoints:
- Frontend: `http://localhost:3115`
- Backend: `http://localhost:3110`

### Stop service
```bash
./clawui-macos-stop.sh
```

---

## Connecting to OpenClaw

Run:

```bash
openclaw dashboard --no-open
```

You will get a URL like:

```text
http://127.0.0.1:18789/#token=xxxxxx
```

Use:
- **Gateway URL**: `ws://127.0.0.1:18789`
- **Token**: the token from that URL
- **Password**: leave empty unless you configured one

---

## Packaging

Create a distributable macOS package:

```bash
./package-macos.sh
```

This produces a tarball you can upload to GitHub Releases or share with testers.

---

## What is added in this test build

> This build focuses on validating the agent editor flow, Telegram Bot entry configuration, and frontend/backend consistency.

- Restored a fuller agent editor modal layout with better mobile behavior
- Added persona fields and one-click generation for SOUL / IDENTITY / USER content
- Added Telegram Bot entry configuration fields:
  - Bot name
  - Bot token
  - Allow From
  - Webhook URL
  - Webhook Path
- Added bot connection test states (idle / testing / success / error)
- Treated Telegram Bot as an entry attachment instead of a separate agent role
- Improved cleanup of stale sessions, Telegram bindings, and frontend cache remnants
- Updated About page branding, version label, and repository update target

---

## Privacy Notes

Before publishing, make sure you do **not** include:

- personal tokens
- local passwords
- private paths
- personal runtime databases
- machine-specific logs

This repository separates source code from runtime data to make publishing safer.

---

## FAQ

### The page opens, but connection test fails
Check:
- OpenClaw is running
- `openclaw dashboard --no-open` returns a token
- the gateway URL and token are correct

### It opens as a blank page on macOS
Try:
- hard refresh (`Cmd + Shift + R`)
- opening in an incognito window
- verifying that frontend and backend are both running

### LAN devices cannot access it
Check:
- firewall settings
- your current LAN IP
- whether frontend is listening on `0.0.0.0`

---

## Community



简体中文 | [English](./README_EN.md)

# 技能中心 · `agy-skill-hub`

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Antigravity MCP App](https://img.shields.io/badge/Antigravity-MCP%20App-6366f1)](https://github.com/my199511/agy-skill-hub)
[![Release v1.2.0](https://img.shields.io/github/v/release/my199511/agy-skill-hub?label=Release)](https://github.com/my199511/agy-skill-hub/releases/latest)
[![Mentioned in Awesome Antigravity Plugins](https://img.shields.io/badge/Awesome-Antigravity%20Plugins-6366f1?logo=google&logoColor=white)](https://github.com/biTQ-m/awesome-antigravity-plugins)

**Google Antigravity 桌面客户端的原生可视化 Skill 与 `/` 斜杠菜单全景管理面板。**

无需魔改客户端、**零 Electron ASAR 注入**，通过官方原生 **MCP App** 规范同时接入：
- **左侧主导航栏常驻入口**（「技能中心」，全屏双栏大师视图）
- **右侧辅助分栏面板**（「技能中心」，紧凑单列 + 抽屉视图）
- **`/skill-hub` 伴生斜杠指令**（在任意对话中随时唤起并带筛选参数打开）

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/preview-dark.png" />
    <img src="./assets/preview-light.png" alt="AGY Skill Hub Preview" width="100%" />
  </picture>
</p>

---

## 为什么做这个工具？

在 Antigravity 中使用一段时间后，你通常会同时拥有几十个甚至上百个 Skill（来自内置系统 Skill、已安装插件自带的 Skill、全局 `~/.gemini/config/skills/`、项目级 `.agents/skills/`，以及 `/plan` `/grill-me` `/compact` 等原生 `/` 指令）。自带的弹出菜单和插件页存在几个常见痛点：

1. **看不清「安装了多少 vs 当前真能用多少」**：已关闭插件里的 Skill、被同名高优先级覆盖的 Skill（例如多个内置 `swarm`）、以及声明了 `disable-slash-command: true` 仅后台自动触发的 Skill 混在一起，很难核对。
2. **绝大部分生态 Skill 都是大段英文介绍**：在 `/` 菜单中扫一眼很难快速回忆「这个 Skill 到底是干嘛的、什么时候该用」。
3. **缺少全屏浏览、正文预览与 Token 透视**：想看某个插件里 `SKILL.md` 的完整规则或附属脚本，还要手动翻深层插件目录。

**`agy-skill-hub` 就是为了把你本机所有的 Skill 变成一眼看清、即搜即用的可视化技能中心。**

---

## 核心特性

- **零注入原生双入口，100% 零冲突**
  基于 Antigravity 官方 `ui://` MCP App 协议（`global` + `aux_pane`），完全独立于客户端渲染进程，与 `AGY Beautify`、`Agy Powertools`、`Sidecar Studio` 等扩展完美共存。
- **四维全景统计卡（点击即筛选）**
  - **已安装总数**：自动汇总 Skill 总数 + 系统原生 `/` 指令数
  - **当前生效可用**：实时过滤并按 Antigravity 优先级规则去重
  - **`/` 菜单可唤出**：精准对齐按 `/` 能弹出的唯一指令数，并单独标出「仅 AI 后台自动触发」的 Skill
  - **未启用 / 被覆盖**：一眼排查「所属插件已关闭」或「被同名高优先级覆盖」的条目及覆盖来源路径
- **中英双语导读 + 自定义中文备注 + 彻底双语界面**
  - 为官方及主流社区生态（Antigravity 内置、Firebase、Gemini API、InVideo、Chrome DevTools、Superpowers、Matt Pocock Skills、Context/Usage 等）内置 **110+ 条一句话中文导读与分类标签**
  - 保留原始 `/` 菜单英文描述、完整 `SKILL.md` Markdown 渲染（支持代码块一键复制）及**附属文件（`scripts/`、`references/`、`docs/`）在线预览**
  - 支持在面板内随时编辑并持久化保存你自己的中文备注与星标置顶（`★`），中/英文界面完整切换无混排
- **Token 开销排序、插件总览 & 全作用域扫描**
  - 区分中/英文字符精准估算「常驻索引 Token」与「按需激活正文 Token」，支持按 Token 降序排序快速排查上下文大户
  - 顶部可点击展开「插件状态总览」按插件筛选，点击分类标签可一键按分类过滤，并实时显示 LS/桥接在线状态
  - 完整对齐 Antigravity 官方发现规则：支持项目 `.agents/skills`、`~/.gemini/config/skills`、`~/.gemini/skills`、`~/.agents/skills` 及声明式 `skills.json` / `plugins.json`（含 `entries`/`inherits`/`include_only`/`exclude`）
- **与对话无缝联动**
  - 随时一键复制 `/指令`
  - **在右侧分栏中**：支持「📎 挂载到当前对话（上下文胶囊）」、`🚀 发送到当前对话`、`📄 在侧栏打开 SKILL.md 源文件`
  - **在左侧全屏栏中**：支持「💬 以此 Skill 新建对话」（自动调用本地 ConversationService 创建新会话并填入指令）

---

## 快速安装

本仓库已预构建自包含的单文件前端包（`ui/app.html`，零外部 CDN 依赖），**安装后无需执行 `npm install`**，仅依赖本机已有的 Node.js（v18+，Antigravity 环境已自带）。

### 方式一：免克隆一行命令极速安装（推荐）

**macOS / Linux：**

```bash
curl -fsSL https://raw.githubusercontent.com/my199511/agy-skill-hub/main/install.sh | bash
```

**Windows (PowerShell)：**

```powershell
irm https://raw.githubusercontent.com/my199511/agy-skill-hub/main/install.ps1 | iex
```

### 方式二：Git 克隆安装

```bash
git clone https://github.com/my199511/agy-skill-hub.git
cd agy-skill-hub
./install.sh        # Windows 请运行 .\install.ps1
```

> **提示**：首次安装后，如左侧导航栏尚未立即刷新出「**技能中心**」图标，可刷新客户端界面或重启一次 Antigravity 桌面端即可生效；在对话中直接输入 `/skill-hub` 也可立即打开。

---

## 如何使用

1. **左侧栏全屏浏览**：点击 Antigravity 左侧导航栏的 **「技能中心」**，进入双栏工作台（左侧分组列表 + 右侧常驻 `SKILL.md` 详情检查器）。
2. **右侧分栏随时查阅**：点击对话右侧辅助面板顶部的 `+` 菜单选择 **「技能中心」**，或在对话中输入 `/skill-hub`（支持直接说 `/skill-hub 搜索 firebase`）。
3. **快捷键与筛选**：
   - 按 `/` 键快速聚焦搜索框，按 `↑` / `↓` 键切换上下一个 Skill，按 `Esc` 键关闭弹层或清空搜索
   - 切换顶部「项目工作区下拉框」可检查不同项目的 `.agents/skills` 与 `skills.json`
   - 点击顶部四个统计卡、插件状态总览、分类标签或排序器（常驻 Token ↓ / 总计 Token ↓）快速定位目标技能

---

## 安全与隐私透明说明

- **100% 本地运行、零遥测**：插件运行在本地 stdio MCP 进程与纯本地回环 Sidecar（`sidecars/ls_bridge/`，仅监听 `127.0.0.1` 随机端口并使用随机 Bearer Token 鉴权）中，不发起任何外部网络请求、不包含任何统计上报或远端服务器。
- **凭证绝不落盘**：`ls_bridge` 仅在 `${PLUGIN_DATA}/ls-bridge.json`（权限 `0600`）中写入自身端口与随机回环 Token，绝不将 Antigravity CSRF Token 写入磁盘或暴露给前端 iframe。
- **只读盘点、绝不改写系统配置**：仅从 `~/.gemini/config/plugins/`、`~/.gemini/config/skills/`、`~/.gemini/config/projects/*.json`、`~/.gemini/antigravity/builtin/`、`<workspace>/.agents/skills/` 以及本地回环 `LanguageServerService/GetAllPlugins` 只读读取元数据，绝不修改任何原 `SKILL.md` 或 `~/.gemini/config/config.json`。仅在你主动点击「以此 Skill 新建对话」时，才通过本地 `ConversationService/CreateConversation` 创建新会话。
- **隔离持久化**：你的星标收藏、自定义中文备注与工作区偏好仅保存在插件专属数据目录 `${PLUGIN_DATA}/state.json` 中。

---

## 目录结构

```text
agy-skill-hub/
├── plugin.json             # Antigravity 插件清单
├── mcp_config.json         # MCP stdio 服务配置
├── assets/                 # 插件图标与深浅色预览图
├── skills/skill-hub/
│   └── SKILL.md            # /skill-hub 伴生斜杠技能
├── mcp/
│   ├── server.mjs          # 零依赖 Node.js MCP Server & 状态持久化
│   ├── scanner.mjs         # 多作用域 Skill / 插件 / 项目工作区扫描与优先级计算
│   └── catalog_zh.mjs      # 80+ 生态 Skill 中文导读词典与启发式分类器
├── sidecars/
│   └── ls_bridge/          # 零依赖本地回环桥接（为左侧全局视图提供实时插件状态与新建对话能力）
├── src/                    # 前端源码（@modelcontextprotocol/ext-apps）
├── ui/app.html             # 预构建单文件自包含 MCP App HTML
├── scripts/build.mjs       # esbuild 单文件打包脚本
├── test/plugin.test.mjs    # node:test 自动化测试套件
├── install.sh              # macOS / Linux 本地及远程一键安装脚本
└── install.ps1             # Windows PowerShell 本地及远程一键安装脚本
```

---

## 二次开发与测试

本插件运行时零第三方依赖；仅在重新修改 `src/` 并打包 `ui/app.html` 时需要 `esbuild` 与 `@modelcontextprotocol/ext-apps`：

```bash
# 安装构建与测试开发依赖（运行时本身零依赖）
npm install

# 重新打包前端单文件 ui/app.html
npm run build

# 运行扫描器、Sidecar 桥接与 MCP JSON-RPC 自动化测试
npm test

# 同步到本地插件目录
./install.sh
```

---

## License

[MIT](./LICENSE)

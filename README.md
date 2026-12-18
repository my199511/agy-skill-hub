简体中文 | [English](./README_EN.md)

# 技能中心 · `agy-skill-hub`

**Google Antigravity 桌面客户端的原生可视化 Skill 与 `/` 斜杠菜单全景管理面板。**

无需魔改客户端、**零 Electron ASAR 注入**，通过官方原生 **MCP App** 规范同时接入：
- **左侧主导航栏常驻入口**（「技能中心」，全屏双栏大师视图）
- **右侧辅助分栏面板**（「技能中心」，紧凑单列 + 抽屉视图）
- **`/skill-hub` 伴生斜杠指令**（在任意对话中随时唤起并带筛选参数打开）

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
- **中英双语导读 + 自定义中文备注**
  - 为常见官方及社区生态（Antigravity 内置、Firebase、Gemini API、InVideo、Matt Pocock Skills、Context/Usage 等）内置 **80+ 条一句话中文导读与分类标签**
  - 保留原始 `/` 菜单英文描述与完整 `SKILL.md` Markdown 渲染正文
  - 支持在面板内随时编辑并持久化保存你自己的中文备注与星标置顶（`★`）
- **Token 开销透视 & 项目工作区切换**
  - 直观对比每个 Skill 的「常驻索引 Token」与「按需激活正文 Token」
  - 自动发现 `~/.gemini/config/projects/*.json` 中注册的本地项目，也支持手动添加任意项目目录，一键核对 `.agents/skills` 的项目级 Skill 与覆盖关系
- **与对话无缝联动**
  - 随时一键复制 `/指令`
  - **在右侧分栏中**：支持「📎 挂载到当前对话（上下文胶囊）」、`🚀 发送到当前对话`、`📄 在侧栏打开 SKILL.md 源文件`
  - **在左侧全屏栏中**：支持「💬 以此 Skill 新建对话」（自动调用本地 ConversationService 创建新会话并填入指令）

---

## 快速安装

本仓库已预构建自包含的单文件前端包（`ui/app.html`，零外部 CDN 依赖），**安装后无需执行 `npm install`**，仅依赖本机已有的 Node.js（v18+，Antigravity 环境已自带）。

### 方式一：一键脚本安装（推荐）

**macOS / Linux：**

```bash
git clone https://github.com/my199511/agy-skill-hub.git
cd agy-skill-hub
./install.sh
```

**Windows (PowerShell)：**

```powershell
git clone https://github.com/my199511/agy-skill-hub.git
cd agy-skill-hub
.\install.ps1
```

### 方式二：直接克隆到插件目录

```bash
git clone https://github.com/my199511/agy-skill-hub.git ~/.gemini/config/plugins/agy-skill-hub
```

> **提示**：首次安装后，如左侧导航栏尚未立即刷新出「**技能中心**」图标，可刷新客户端界面或重启一次 Antigravity 桌面端即可生效；在对话中直接输入 `/skill-hub` 也可立即打开。

---

## 如何使用

1. **左侧栏全屏浏览**：点击 Antigravity 左侧导航栏的 **「技能中心」**，进入双栏工作台（左侧分组列表 + 右侧常驻 `SKILL.md` 详情检查器）。
2. **右侧分栏随时查阅**：点击对话右侧辅助面板顶部的 `+` 菜单选择 **「技能中心」**，或在对话中输入 `/skill-hub`（支持直接说 `/skill-hub 搜索 firebase`）。
3. **快捷键与筛选**：
   - 按 `/` 键快速聚焦搜索框
   - 切换顶部「项目工作区下拉框」可检查不同项目的 `.agents/skills`
   - 点击顶部四个统计卡或标签胶囊（`/ 菜单可唤出`、`星标收藏`、`插件技能`、`仅后台自动调用`、`未启用/被覆盖`）快速定位目标技能

---

## 目录结构

```text
agy-skill-hub/
├── plugin.json             # Antigravity 插件清单
├── mcp_config.json         # MCP stdio 服务配置
├── assets/logo.svg         # 插件图标
├── skills/skill-hub/
│   └── SKILL.md            # /skill-hub 伴生斜杠技能
├── mcp/
│   ├── server.mjs          # 零依赖 Node.js MCP Server & 状态持久化
│   ├── scanner.mjs         # 多作用域 Skill / 插件 / 项目工作区扫描与优先级计算
│   └── catalog_zh.mjs      # 80+ 生态 Skill 中文导读词典与启发式分类器
├── src/                    # 前端源码（@modelcontextprotocol/ext-apps）
├── ui/app.html             # 预构建单文件自包含 MCP App HTML
├── scripts/build.mjs       # esbuild 单文件打包脚本
├── test/plugin.test.mjs    # node:test 自动化测试套件
├── install.sh              # macOS / Linux 一键安装脚本
└── install.ps1             # Windows PowerShell 一键安装脚本
```

---

## 二次开发与测试

本插件运行时零第三方依赖；仅在重新修改 `src/` 并打包 `ui/app.html` 时需要 `esbuild` 与 `@modelcontextprotocol/ext-apps`：

```bash
# 运行后端扫描器与 MCP JSON-RPC 自动化测试
node --test test/plugin.test.mjs

# 如需重新打包前端单文件（先在临时目录安装构建依赖）
mkdir -p /tmp/agy-skill-hub-build
npm install --prefix /tmp/agy-skill-hub-build --no-save @modelcontextprotocol/ext-apps esbuild
node scripts/build.mjs

# 同步到本地插件目录
./install.sh
```

---

## 常见问题

**Q：会修改或覆盖我原有的 `SKILL.md` 或 `config.json` 吗？**  
A：**不会。** 所有技能文件均为只读扫描；你添加的中文备注、星标收藏与工作区列表保存在插件专属数据目录 `${PLUGIN_DATA}/state.json` 中，绝不修改原技能文件或 Antigravity 的 `config.json`。

**Q：为什么左侧栏「以此 Skill 新建对话」有时会提示已复制指令？**  
A：如果当前处于非连接 Language Server 的环境或受限沙箱，`ConversationService` 不可达时会自动优雅降级为复制 `/指令 + 提示词` 到剪贴板，你可以直接新建对话粘贴使用。

---

## License

[MIT](./LICENSE)

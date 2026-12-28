[简体中文](./README.md) | English

# `agy-skill-hub` — Visual Skill Hub for Google Antigravity

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Antigravity MCP App](https://img.shields.io/badge/Antigravity-MCP%20App-6366f1)](https://github.com/my199511/agy-skill-hub)
[![Release v1.2.0](https://img.shields.io/github/v/release/my199511/agy-skill-hub?label=Release)](https://github.com/my199511/agy-skill-hub/releases/latest)
[![Mentioned in Awesome Antigravity Plugins](https://img.shields.io/badge/Awesome-Antigravity%20Plugins-6366f1?logo=google&logoColor=white)](https://github.com/biTQ-m/awesome-antigravity-plugins)

**A native, zero-injection visual Skill & `/` Slash Command hub for the Google Antigravity desktop client.**

Built strictly on the official **MCP App** (`ui://`) specification with **zero Electron ASAR patching**, `agy-skill-hub` adds:
- **A permanent left-sidebar entry** (`技能中心` / Skill Hub — adaptive master-detail layout)
- **A right-hand auxiliary side pane view** (`aux_pane` — compact single-column list with slide-over detail drawer)
- **A companion `/skill-hub` slash command** (launchable from any chat with optional search/filter arguments)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/preview-dark.png" />
    <img src="./assets/preview-light.png" alt="AGY Skill Hub Preview" width="100%" />
  </picture>
</p>

---

## Why `agy-skill-hub`?

Once you install several Antigravity plugins, your environment quickly accumulates 50–100+ skills across built-in skills, installed plugins, global `~/.gemini/config/skills/`, project `.agents/skills/`, and native `/` slash commands (`/plan`, `/grill-me`, `/compact`, etc.). Relying solely on the `/` popup menu makes it hard to answer basic questions:

1. **Installed vs. Actually Active**: Which skills come from disabled plugins, which ones are shadowed by a higher-precedence duplicate (like multiple `swarm` definitions), and which skills have `disable-slash-command: true` (background model-only)?
2. **Dense English Descriptions & Long `SKILL.md` Files**: Browsing full instructions, bundled `scripts/` / `references/`, and bilingual Chinese/English quick guides without opening deep `~/.gemini/` folders manually.
3. **Token Visibility & Project Overrides**: Seeing always-on index token cost vs. on-demand body tokens, and inspecting project-specific `.agents/skills` overrides from one place.

---

## Key Features

- **100% Native MCP App Dual-Entrypoint (Zero Injection)**
  Declares both `global` (left sidebar) and `aux_pane` (side pane) entrypoints via `com.google.antigravity/ui`. Zero conflicts with `AGY Beautify`, `Agy Powertools`, or `Sidecar Studio`.
- **4 Clickable Overview Metrics**
  - **Total Installed**: All discovered `SKILL.md` skills + built-in native `/` commands
  - **Active Now**: Currently enabled & winning precedence
  - **`/` Menu Visible**: Exact count of unique `/` commands you can invoke manually (plus separate count for background auto-only skills)
  - **Disabled / Shadowed**: Highlights skills inside disabled plugins and lower-precedence duplicates (with the overriding source path)
- **Bilingual Chinese/English Guides + Bundled Subfile Preview**
  - Ships curated 1-sentence Chinese summaries & category tags for **110+** Antigravity, Firebase, Gemini API, InVideo, Chrome DevTools, Superpowers, and community skills alongside the full original `/` description and rendered `SKILL.md` (with code-block copy buttons)
  - Click any bundled subfile (`scripts/`, `references/`, `docs/`, etc.) to preview its text content inline or open it in the side pane
  - Full ZH / EN UI localization (categories, scopes, groups, and controls), custom personal notes, and starred pins (`★`) persisted atomically in `${PLUGIN_DATA}/state.json`
- **Token Sorting, Plugin Overview & Full Discovery Parity**
  - CJK-aware token estimation for always-on index tokens vs. on-demand body tokens, with one-click sorting by Index Tokens ↓ or Total Tokens ↓
  - Clickable plugin overview drawer (per-plugin skill count & token footprint), clickable category badges, live LS/bridge status indicator, and `↑`/`↓`/`/`/`Esc` keyboard navigation
  - Discovers `.agents/skills`, `~/.gemini/config/skills`, `~/.gemini/skills`, `~/.agents/skills`, and declarative `skills.json` / `plugins.json` (`entries`, `inherits`, `include_only`, `exclude`)
- **Context-Aware Chat Actions**
  - Always available: Copy `/command`, Star/Pin, Edit custom note
  - In **Side Pane (`aux_pane`)**: Attach to current chat (`updateModelContext`), Send prompt directly (`sendMessage`), or Open `SKILL.md` in an auxiliary file tab (`toggle-aux-pane`)
  - In **Left Sidebar (`global`)**: Start a new conversation prefilled with `/<skill>` via `ConversationService/CreateConversation` (with clipboard fallback)

---

## Installation

`agy-skill-hub` ships a pre-built, self-contained single-file UI bundle (`ui/app.html` with zero external CDN requests). **No `npm install` is required**—only Node.js (v18+).

### Option 1: One-Line Remote Install (No Git Clone Required)

**macOS / Linux:**

```bash
curl -fsSL https://raw.githubusercontent.com/my199511/agy-skill-hub/main/install.sh | bash
```

**Windows (PowerShell):**

```powershell
irm https://raw.githubusercontent.com/my199511/agy-skill-hub/main/install.ps1 | iex
```

### Option 2: Git Clone Install

```bash
git clone https://github.com/my199511/agy-skill-hub.git
cd agy-skill-hub
./install.sh        # On Windows, run .\install.ps1
```

> **Note**: If the new left-sidebar entry does not appear immediately after first install, refresh the Antigravity UI or restart the desktop app once. You can also invoke `/skill-hub` in chat immediately.

---

## Security & Data Transparency

- **100% Local & Zero Telemetry**: Runs strictly as a local stdio MCP server plus a loopback-only sidecar (`sidecars/ls_bridge/`, bound to `127.0.0.1` on an ephemeral port with a random Bearer token). Zero external network calls, analytics, or remote endpoints.
- **No Credential Persistence**: `ls_bridge` writes only its loopback port and random bridge token to `${PLUGIN_DATA}/ls-bridge.json` (mode `0600`) and never stores or returns the Antigravity CSRF token.
- **Read-Only Discovery**: Reads `SKILL.md` and `plugin.json` manifests from `~/.gemini/config/plugins/`, `~/.gemini/config/skills/`, `~/.gemini/config/projects/*.json`, `~/.gemini/antigravity/builtin/`, `<workspace>/.agents/skills/`, and local loopback `LanguageServerService/GetAllPlugins`. Never modifies any `SKILL.md` or `~/.gemini/config/config.json`. Calls `ConversationService/CreateConversation` only when you explicitly click "New Chat with Skill".
- **Isolated State Storage**: User favorites, custom notes, and workspace selections are persisted solely in `${PLUGIN_DATA}/state.json`.

---

## Project Layout

```text
agy-skill-hub/
├── plugin.json             # Antigravity plugin manifest
├── mcp_config.json         # Stdio MCP server configuration
├── assets/                 # Plugin icon and light/dark preview screenshots
├── skills/skill-hub/
│   └── SKILL.md            # /skill-hub companion skill
├── mcp/
│   ├── server.mjs          # Zero-dependency Node.js MCP server + state persistence
│   ├── scanner.mjs         # Multi-scope skill, plugin, and project scanner
│   └── catalog_zh.mjs      # Curated bilingual guides & category classifier
├── sidecars/
│   └── ls_bridge/          # Zero-dependency loopback bridge for live plugin status & New Chat in global view
├── src/                    # Frontend source (@modelcontextprotocol/ext-apps)
├── ui/app.html             # Pre-built self-contained MCP App HTML
├── scripts/build.mjs       # Single-file esbuild bundler
├── test/plugin.test.mjs    # Automated node:test suite
├── install.sh              # macOS / Linux local & remote one-line installer
└── install.ps1             # Windows PowerShell local & remote one-line installer
```

---

## Development & Testing

```bash
# Install devDependencies (runtime itself has zero dependencies)
npm install

# Rebuild single-file UI bundle ui/app.html
npm run build

# Run scanner, sidecar bridge, and MCP JSON-RPC tests
npm test

# Sync changes to local Antigravity plugins folder
./install.sh
```

---

## License

[MIT](./LICENSE)

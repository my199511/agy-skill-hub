[简体中文](./README.md) | English

# `agy-skill-hub` — Visual Skill Hub for Google Antigravity

**A native, zero-injection visual Skill & `/` Slash Command hub for the Google Antigravity desktop client.**

Built strictly on the official **MCP App** (`ui://`) specification with **zero Electron ASAR patching**, `agy-skill-hub` adds:
- **A permanent left-sidebar entry** (`技能中心` / Skill Hub — adaptive master-detail layout)
- **A right-hand auxiliary side pane view** (`aux_pane` — compact single-column list with slide-over detail drawer)
- **A companion `/skill-hub` slash command** (launchable from any chat with optional search/filter arguments)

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
- **Bilingual Chinese/English Guides + Personal Notes**
  - Ships curated 1-sentence Chinese summaries & category tags for 80+ Antigravity, Firebase, Gemini API, InVideo, and community skills alongside the full original `/` description and rendered `SKILL.md`
  - Add custom notes and star favorites (`★`), persisted in `${PLUGIN_DATA}/state.json`
- **Token Breakdown & Workspace Switcher**
  - Displays estimated always-on index tokens vs. on-demand body tokens per skill
  - Auto-discovers registered Antigravity projects (`~/.gemini/config/projects/*.json`) and lets you add any local repo path to inspect project `.agents/skills` overrides
- **Context-Aware Chat Actions**
  - Always available: Copy `/command`, Star/Pin, Edit custom note
  - In **Side Pane (`aux_pane`)**: Attach to current chat (`updateModelContext`), Send prompt directly (`sendMessage`), or Open `SKILL.md` in an auxiliary file tab (`toggle-aux-pane`)
  - In **Left Sidebar (`global`)**: Start a new conversation prefilled with `/<skill>` via `ConversationService/CreateConversation` (with clipboard fallback)

---

## Installation

`agy-skill-hub` ships a pre-built, self-contained single-file UI bundle (`ui/app.html` with zero external CDN requests). **No `npm install` is required**—only Node.js (v18+).

### Option 1: Install Script (Recommended)

**macOS / Linux:**

```bash
git clone https://github.com/my199511/agy-skill-hub.git
cd agy-skill-hub
./install.sh
```

**Windows (PowerShell):**

```powershell
git clone https://github.com/my199511/agy-skill-hub.git
cd agy-skill-hub
.\install.ps1
```

### Option 2: Clone Directly Into Antigravity Plugins

```bash
git clone https://github.com/my199511/agy-skill-hub.git ~/.gemini/config/plugins/agy-skill-hub
```

> **Note**: If the new left-sidebar entry does not appear immediately after first install, refresh the Antigravity UI or restart the desktop app once. You can also invoke `/skill-hub` in chat immediately.

---

## Project Layout

```text
agy-skill-hub/
├── plugin.json             # Antigravity plugin manifest
├── mcp_config.json         # Stdio MCP server configuration
├── assets/logo.svg         # Plugin icon
├── skills/skill-hub/
│   └── SKILL.md            # /skill-hub companion skill
├── mcp/
│   ├── server.mjs          # Zero-dependency Node.js MCP server + state persistence
│   ├── scanner.mjs         # Multi-scope skill, plugin, and project scanner
│   └── catalog_zh.mjs      # Curated bilingual guides & category classifier
├── src/                    # Frontend source (@modelcontextprotocol/ext-apps)
├── ui/app.html             # Pre-built self-contained MCP App HTML
├── scripts/build.mjs       # Single-file esbuild bundler
├── test/plugin.test.mjs    # Automated node:test suite
├── install.sh              # macOS / Linux installer
└── install.ps1             # Windows PowerShell installer
```

---

## Development & Testing

```bash
# Run scanner & MCP JSON-RPC tests
node --test test/plugin.test.mjs

# Rebuild single-file UI bundle (only needed if editing src/)
mkdir -p /tmp/agy-skill-hub-build
npm install --prefix /tmp/agy-skill-hub-build --no-save @modelcontextprotocol/ext-apps esbuild
node scripts/build.mjs

# Sync changes to local Antigravity plugins folder
./install.sh
```

---

## License

[MIT](./LICENSE)

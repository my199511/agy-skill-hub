import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import {
  expandTilde,
  readSkillDetail,
  readSkillSubfile,
  scanSkillsInventory,
  startConversationWithSkill,
} from './scanner.mjs';

if (typeof process !== 'undefined') {
  try {
    process.noAsar = true;
  } catch {
    // ignore
  }
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(__dirname, '..');
const APP_HTML_PATH = join(PLUGIN_ROOT, 'ui', 'app.html');
const APP_URI = 'ui://skill-hub/app.html';

const SERVER_INFO = {
  name: 'skill-hub',
  version: '1.2.0',
};

function parseDataDirArg() {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--data-dir=')) {
      return arg.slice('--data-dir='.length).trim();
    }
  }
  return join(homedir(), '.gemini', 'antigravity', 'plugin_data', 'agy-skill-hub');
}

const DATA_DIR = parseDataDirArg();
const STATE_PATH = join(DATA_DIR, 'state.json');

const DEFAULT_STATE = {
  favorites: [],
  customNotes: {},
  savedWorkspaces: [],
  selectedWorkspace: '',
  uiLang: 'zh',
};

function readState() {
  try {
    if (!existsSync(STATE_PATH)) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(readFileSync(STATE_PATH, 'utf-8'));
    return {
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      customNotes: parsed.customNotes && typeof parsed.customNotes === 'object' ? parsed.customNotes : {},
      savedWorkspaces: Array.isArray(parsed.savedWorkspaces) ? parsed.savedWorkspaces : [],
      selectedWorkspace: typeof parsed.selectedWorkspace === 'string' ? parsed.selectedWorkspace : '',
      uiLang: parsed.uiLang === 'en' ? 'en' : 'zh',
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeState(nextState) {
  mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = join(DATA_DIR, `.state.${process.pid}.${randomBytes(6).toString('hex')}.tmp`);
  writeFileSync(tmpPath, JSON.stringify(nextState, null, 2), { encoding: 'utf-8', mode: 0o600 });
  try {
    chmodSync(tmpPath, 0o600);
  } catch {
    // ignore on filesystems that don't support chmod
  }
  renameSync(tmpPath, STATE_PATH);
}

const TOOLS = [
  {
    name: 'open_skill_hub',
    title: '技能中心',
    description:
      'Open the interactive Skill Hub (技能中心) dashboard to inspect all installed vs. active skills, `/` slash commands, bilingual Chinese/English guides, token size estimates, and source files.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Optional initial search query to filter skills by name or description.',
        },
        filter: {
          type: 'string',
          enum: ['all', 'active', 'slash', 'favorites', 'plugin', 'global', 'workspace', 'builtin', 'auto', 'inactive'],
          description: 'Optional initial filter tab.',
        },
        workspace: {
          type: 'string',
          description: 'Optional absolute path to a project directory to inspect project-scoped .agents/skills.',
        },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: {
        resourceUri: APP_URI,
        visibility: ['model', 'app'],
      },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'global', title: '技能中心' },
          { type: 'aux_pane', title: '技能中心' },
        ],
      },
    },
  },
  {
    name: 'skill_hub_refresh',
    title: 'Refresh Skill Hub inventory',
    description: 'App-only tool to rescan installed and active skills on disk and Language Server.',
    inputSchema: {
      type: 'object',
      properties: {
        workspace: { type: 'string' },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'skill_hub_get_detail',
    title: 'Get full SKILL.md detail',
    description: 'App-only tool to read the full SKILL.md markdown body and sibling files for a single skill.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        workspace: { type: 'string' },
      },
      required: ['id'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'skill_hub_read_subfile',
    title: 'Read a bundled skill subfile',
    description: 'App-only tool to safely read a text subfile (scripts/, references/, docs/, etc.) inside a skill directory.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        relPath: { type: 'string' },
        workspace: { type: 'string' },
      },
      required: ['id', 'relPath'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'skill_hub_update_state',
    title: 'Persist Skill Hub user preferences',
    description: 'App-only tool to save favorites, custom Chinese notes, workspaces, and UI language.',
    inputSchema: {
      type: 'object',
      properties: {
        toggleFavoriteId: { type: 'string' },
        noteKey: { type: 'string' },
        noteValue: { type: 'string' },
        addWorkspace: { type: 'string' },
        removeWorkspace: { type: 'string' },
        selectedWorkspace: { type: 'string' },
        uiLang: { type: 'string', enum: ['zh', 'en'] },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'skill_hub_start_conversation',
    title: 'Start new conversation with a skill',
    description: 'App-only tool to create a new Antigravity conversation prefilled with a slash skill.',
    inputSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        userPrompt: { type: 'string' },
        workspace: { type: 'string' },
        isAutoOnly: { type: 'boolean' },
      },
      required: ['command'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
];

function stripPathsForPayload(inventory, state) {
  return {
    scannedAt: inventory.scannedAt,
    lsConnected: inventory.lsConnected,
    bridgeConnected: Boolean(inventory.bridgeConnected),
    selectedWorkspace: inventory.selectedWorkspace,
    workspaces: inventory.workspaces,
    stats: inventory.stats,
    plugins: inventory.plugins,
    items: inventory.items.map(({ skillDir, ...rest }) => rest),
    state,
  };
}

function formatSummaryMarkdown(inventory) {
  const s = inventory.stats;
  const wsLine = inventory.selectedWorkspace
    ? `- 当前项目工作区: \`${inventory.selectedWorkspace}\`\n`
    : '- 当前视图: 全局默认（未绑定特定项目目录，可在面板顶部切换项目）\n';
  return (
    `已打开 **技能中心 (Skill Hub)**：\n\n` +
    `- **已安装总数**: ${s.totalInstalled} 项（Skill ${s.skillsInstalledCount} 个 + 原生 \`/\` 指令 ${s.builtinSlashCount} 个）\n` +
    `- **当前生效可用**: ${s.activeCount} 项\n` +
    `- **\`/\` 菜单可唤出**: ${s.slashCount} 个唯一指令（另有 ${s.autoOnlyCount} 个 Skill 为仅后台按需触发）\n` +
    `- **未启用 / 被覆盖**: ${s.inactiveCount} 项（已禁用插件 ${s.disabledPluginCount} 项，同名覆盖 ${s.overriddenCount} 项）\n` +
    wsLine
  );
}

async function handleToolCall(name, args = {}) {
  const state = readState();

  if (name === 'open_skill_hub') {
    const workspace = typeof args.workspace === 'string' ? args.workspace : state.selectedWorkspace;
    const inventory = await scanSkillsInventory({
      workspace,
      customNotes: state.customNotes,
      favorites: state.favorites,
      savedWorkspaces: state.savedWorkspaces,
      dataDir: DATA_DIR,
      forceRefresh: true,
    });
    const structuredContent = {
      ...stripPathsForPayload(inventory, state),
      initialQuery: typeof args.query === 'string' ? args.query : '',
      initialFilter: typeof args.filter === 'string' ? args.filter : 'all',
    };
    return {
      content: [{ type: 'text', text: formatSummaryMarkdown(inventory) }],
      structuredContent,
    };
  }

  if (name === 'skill_hub_refresh') {
    const workspace = typeof args.workspace === 'string' ? args.workspace : state.selectedWorkspace;
    const inventory = await scanSkillsInventory({
      workspace,
      customNotes: state.customNotes,
      favorites: state.favorites,
      savedWorkspaces: state.savedWorkspaces,
      dataDir: DATA_DIR,
      forceRefresh: true,
    });
    return {
      content: [{ type: 'text', text: 'Refreshed.' }],
      structuredContent: stripPathsForPayload(inventory, state),
    };
  }

  if (name === 'skill_hub_get_detail') {
    const workspace = typeof args.workspace === 'string' ? args.workspace : state.selectedWorkspace;
    const detail = await readSkillDetail(args.id, {
      workspace,
      customNotes: state.customNotes,
      favorites: state.favorites,
      savedWorkspaces: state.savedWorkspaces,
      dataDir: DATA_DIR,
    });
    if (!detail) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Skill not found: ${args.id}` }],
      };
    }
    return {
      content: [{ type: 'text', text: `Loaded detail for ${detail.name}` }],
      structuredContent: detail,
    };
  }

  if (name === 'skill_hub_read_subfile') {
    const workspace = typeof args.workspace === 'string' ? args.workspace : state.selectedWorkspace;
    const sub = await readSkillSubfile(args.id, args.relPath, {
      workspace,
      customNotes: state.customNotes,
      favorites: state.favorites,
      savedWorkspaces: state.savedWorkspaces,
      dataDir: DATA_DIR,
    });
    if (sub?.error) {
      return {
        isError: true,
        content: [{ type: 'text', text: sub.error }],
        structuredContent: sub,
      };
    }
    return {
      content: [{ type: 'text', text: `Loaded subfile ${sub.relPath}` }],
      structuredContent: sub,
    };
  }

  if (name === 'skill_hub_update_state') {
    const next = {
      favorites: [...state.favorites],
      customNotes: { ...state.customNotes },
      savedWorkspaces: [...state.savedWorkspaces],
      selectedWorkspace: state.selectedWorkspace,
      uiLang: state.uiLang,
    };

    if (typeof args.toggleFavoriteId === 'string' && args.toggleFavoriteId) {
      const idx = next.favorites.indexOf(args.toggleFavoriteId);
      if (idx >= 0) next.favorites.splice(idx, 1);
      else next.favorites.push(args.toggleFavoriteId);
    }

    if (typeof args.noteKey === 'string' && args.noteKey) {
      const val = typeof args.noteValue === 'string' ? args.noteValue.trim() : '';
      if (val) next.customNotes[args.noteKey] = val;
      else delete next.customNotes[args.noteKey];
    }

    let workspaceError = null;
    let workspaceErrorPath = null;
    if (typeof args.addWorkspace === 'string' && args.addWorkspace.trim()) {
      const resolved = resolve(expandTilde(args.addWorkspace));
      if (existsSync(resolved) && statSync(resolved).isDirectory()) {
        if (!next.savedWorkspaces.includes(resolved)) {
          next.savedWorkspaces.push(resolved);
        }
        next.selectedWorkspace = resolved;
      } else {
        workspaceErrorPath = resolved;
        workspaceError = `目录不存在或不可访问: ${resolved}`;
      }
    }

    if (typeof args.removeWorkspace === 'string' && args.removeWorkspace) {
      next.savedWorkspaces = next.savedWorkspaces.filter((w) => w !== args.removeWorkspace);
      if (next.selectedWorkspace === args.removeWorkspace) {
        next.selectedWorkspace = '';
      }
    }

    if (typeof args.selectedWorkspace === 'string') {
      next.selectedWorkspace = args.selectedWorkspace.trim() ? resolve(expandTilde(args.selectedWorkspace)) : '';
    }

    if (args.uiLang === 'zh' || args.uiLang === 'en') {
      next.uiLang = args.uiLang;
    }

    writeState(next);
    const inventory = await scanSkillsInventory({
      workspace: next.selectedWorkspace,
      customNotes: next.customNotes,
      favorites: next.favorites,
      savedWorkspaces: next.savedWorkspaces,
      dataDir: DATA_DIR,
      forceRefresh: true,
    });
    const payload = {
      ...stripPathsForPayload(inventory, next),
      workspaceError,
      workspaceErrorPath,
    };
    return {
      content: [{ type: 'text', text: workspaceError || 'State updated.' }],
      structuredContent: payload,
      isError: Boolean(workspaceError),
    };
  }

  if (name === 'skill_hub_start_conversation') {
    const res = await startConversationWithSkill({
      command: args.command,
      userPrompt: args.userPrompt,
      workspace: args.workspace || state.selectedWorkspace,
      isAutoOnly: Boolean(args.isAutoOnly),
      dataDir: DATA_DIR,
    });
    return {
      content: [{ type: 'text', text: res.created ? `Created ${res.conversationId}` : res.reason }],
      structuredContent: res,
    };
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }],
  };
}

function readAppHtml() {
  if (!existsSync(APP_HTML_PATH)) {
    return '<!doctype html><html><body><p>Skill Hub UI bundle missing. Run npm/node scripts/build.mjs.</p></body></html>';
  }
  return readFileSync(APP_HTML_PATH, 'utf-8');
}

async function handleRpc(msg) {
  const { id, method, params } = msg;

  // Notifications have no id and expect no response
  if (id === undefined || id === null) {
    return null;
  }

  try {
    switch (method) {
      case 'initialize': {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: params?.protocolVersion || '2025-03-26',
            capabilities: {
              tools: {},
              resources: {},
            },
            serverInfo: SERVER_INFO,
          },
        };
      }
      case 'ping':
        return { jsonrpc: '2.0', id, result: {} };

      case 'tools/list':
        return {
          jsonrpc: '2.0',
          id,
          result: { tools: TOOLS },
        };

      case 'tools/call': {
        const toolName = params?.name;
        const toolArgs = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};
        const result = await handleToolCall(toolName, toolArgs);
        return { jsonrpc: '2.0', id, result };
      }

      case 'resources/list':
        return {
          jsonrpc: '2.0',
          id,
          result: {
            resources: [
              {
                uri: APP_URI,
                name: 'Skill Hub App',
                description: 'Interactive Skill Hub UI for Antigravity',
                mimeType: 'text/html;profile=mcp-app',
                _meta: {
                  ui: {
                    prefersBorder: false,
                    permissions: {
                      clipboardWrite: {},
                    },
                  },
                },
              },
            ],
          },
        };

      case 'resources/read': {
        const uri = params?.uri;
        if (uri !== APP_URI) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32002, message: `Resource not found: ${uri}` },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          result: {
            contents: [
              {
                uri: APP_URI,
                mimeType: 'text/html;profile=mcp-app',
                text: readAppHtml(),
                _meta: {
                  ui: {
                    prefersBorder: false,
                    permissions: {
                      clipboardWrite: {},
                    },
                  },
                },
              },
            ],
          },
        };
      }

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        };
    }
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: err?.message || 'Internal server error' },
    };
  }
}

export function startServer() {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let inFlight = 0;
  let stdinClosed = false;

  const maybeExit = () => {
    if (stdinClosed && inFlight === 0) process.exit(0);
  };

  const writeMsg = (obj) => {
    if (!obj) return;
    process.stdout.write(JSON.stringify(obj) + '\n');
  };

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      writeMsg({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }

    inFlight++;
    void handleRpc(parsed)
      .then(writeMsg)
      .catch((err) => {
        if (parsed?.id !== undefined && parsed?.id !== null) {
          writeMsg({ jsonrpc: '2.0', id: parsed.id, error: { code: -32603, message: err?.message || 'Internal error' } });
        }
      })
      .finally(() => {
        inFlight--;
        maybeExit();
      });
  });

  rl.on('close', () => {
    stdinClosed = true;
    maybeExit();
  });

  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => process.exit(0));
  }
}

const isEntry = (() => {
  try {
    return Boolean(process.argv[1]) && process.argv[1].replace(/\\/g, '/').endsWith('/mcp/server.mjs');
  } catch {
    return false;
  }
})();

if (isEntry) {
  startServer();
}

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import http from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  clearInventoryCache,
  estTextTokens,
  expandTilde,
  parseYamlFrontmatter,
  readSkillDetail,
  readSkillSubfile,
  scanSkillsInventory,
} from '../mcp/scanner.mjs';
import { startBridgeServer } from '../sidecars/ls_bridge/bridge.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function writeSkillFixture(dir, name, content, extraFiles = {}) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), content, 'utf-8');
  for (const [rel, body] of Object.entries(extraFiles)) {
    const full = join(dir, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, body, 'utf-8');
  }
}

function createScannerFixture() {
  const root = mkdtempSync(join(tmpdir(), 'skill-hub-fixture-'));
  const home = join(root, 'home');
  const geminiDir = join(home, '.gemini');
  const configDir = join(geminiDir, 'config');
  const appDataDir = join(geminiDir, 'antigravity');
  const workspace = join(root, 'workspace');
  const declaredDir = join(root, 'declared-skills');
  const inheritedDir = join(root, 'inherited-skills');

  mkdirSync(join(configDir, 'skills'), { recursive: true });
  mkdirSync(join(configDir, 'plugins'), { recursive: true });
  mkdirSync(join(geminiDir, 'skills'), { recursive: true });
  mkdirSync(join(home, '.agents', 'skills'), { recursive: true });
  mkdirSync(join(appDataDir, 'builtin', 'skills'), { recursive: true });
  mkdirSync(join(workspace, '.agents', 'skills'), { recursive: true });

  // 1. Builtin auto-only skill + builtin swarm
  writeSkillFixture(
    join(appDataDir, 'builtin', 'skills', 'conversations'),
    'conversations',
    `---
name: conversations
description: Manage local conversations programmatically.
disable-slash-command: true
---
# Conversations`
  );
  writeSkillFixture(
    join(appDataDir, 'builtin', 'skills', 'swarm'),
    'swarm',
    `---
name: swarm
description: Builtin swarm skill.
disable-model-invocation: true
---
# Builtin Swarm`
  );

  // 2. Global plugin (enabled) with overriding swarm + bundled subfiles
  const enabledPluginDir = join(configDir, 'plugins', 'demo-plugin');
  mkdirSync(enabledPluginDir, { recursive: true });
  writeFileSync(
    join(enabledPluginDir, 'plugin.json'),
    JSON.stringify({ name: 'demo-plugin', displayName: 'Demo Plugin' }),
    'utf-8'
  );
  writeSkillFixture(
    join(enabledPluginDir, 'skills', 'swarm'),
    'swarm',
    `\uFEFF---
name: swarm
description: Plugin swarm override.
disable-model-invocation: true
tags: [multi-agent, orchestration]
---
# Plugin Swarm`,
    {
      'references/guide.md': '# Guide\nReference text for swarm.',
      'scripts/run.sh': '#!/usr/bin/env bash\necho ok\n',
    }
  );

  // 3. Disabled global plugin
  const disabledPluginDir = join(configDir, 'plugins', 'off-plugin');
  mkdirSync(disabledPluginDir, { recursive: true });
  writeFileSync(
    join(disabledPluginDir, 'plugin.json'),
    JSON.stringify({ name: 'off-plugin', displayName: 'Off Plugin', disabled: true }),
    'utf-8'
  );
  writeSkillFixture(
    join(disabledPluginDir, 'skills', 'hidden-skill'),
    'hidden-skill',
    `---
name: hidden-skill
description: Should stay disabled.
---
# Hidden`
  );

  // 4. ~/.agents/skills/agent-reach symlinked from ~/.gemini/skills/agent-reach (must dedupe to 1 active)
  const agentReachReal = join(home, '.agents', 'skills', 'agent-reach');
  writeSkillFixture(
    agentReachReal,
    'agent-reach',
    `---
name: agent-reach
description: 只读读取多平台公开内容与字幕。
---
# Agent Reach`
  );
  symlinkSync(agentReachReal, join(geminiDir, 'skills', 'agent-reach'));

  // 5. Declarative skills.json (workspace + inherits + include_only + exclude)
  writeSkillFixture(
    join(declaredDir, 'keep-me'),
    'keep-me',
    `---
name: keep-me
description: Declared workspace skill.
---
# Keep Me`
  );
  writeSkillFixture(
    join(declaredDir, 'skip-me'),
    'skip-me',
    `---
name: skip-me
description: Excluded workspace skill.
---
# Skip Me`
  );
  writeSkillFixture(
    join(inheritedDir, 'inh-ok'),
    'inh-ok',
    `---
name: inh-ok
description: Inherited skill included.
---
# Inherited OK`
  );
  writeSkillFixture(
    join(inheritedDir, 'inh-drop'),
    'inh-drop',
    `---
name: inh-drop
description: Inherited skill excluded by include_only.
---
# Inherited Drop`
  );
  const sharedManifestPath = join(root, 'shared-skills.json');
  writeFileSync(
    sharedManifestPath,
    JSON.stringify({
      entries: [{ path: inheritedDir }],
    }),
    'utf-8'
  );
  writeFileSync(
    join(workspace, '.agents', 'skills.json'),
    JSON.stringify({
      inherits: [{ path: sharedManifestPath, include_only: ['inh-ok'] }],
      entries: [{ path: declaredDir, exclude: ['skip-me'] }],
    }),
    'utf-8'
  );

  return {
    root,
    workspace,
    paths: { home, geminiDir, configDir, appDataDir, scratchDir: join(appDataDir, 'scratch') },
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

function spawnMcpClient(dataDir, extraEnv = {}) {
  const child = spawn('node', [join(ROOT, 'mcp', 'server.mjs'), `--data-dir=${dataDir}`], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: {
      ...process.env,
      ANTIGRAVITY_LS_ADDRESS: '',
      ANTIGRAVITY_CSRF_TOKEN: '',
      ANTIGRAVITY_PROJECT_ID: '',
      NODE_USE_ENV_PROXY: '0',
      ...extraEnv,
    },
  });

  const responses = new Map();
  let buffer = '';
  child.stdout.on('data', (chunk) => {
    buffer += chunk.toString('utf-8');
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const parsed = JSON.parse(line);
      if (parsed.id !== undefined && parsed.id !== null) {
        responses.set(parsed.id, parsed);
      }
    }
  });

  const rpc = (id, method, params = {}) =>
    new Promise((resolveWait, rejectWait) => {
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      const deadline = Date.now() + 6000;
      const timer = setInterval(() => {
        if (responses.has(id)) {
          clearInterval(timer);
          resolveWait(responses.get(id));
        } else if (Date.now() > deadline) {
          clearInterval(timer);
          rejectWait(new Error(`Timeout waiting for RPC ${method}`));
        }
      }, 15);
    });

  const close = async () => {
    child.stdin.end();
    await new Promise((res) => child.on('exit', res));
  };

  return { child, rpc, close };
}

function httpRequestJson(url, { method = 'GET', headers = {}, body = null } = {}) {
  const u = new URL(url);
  const payload = body !== null ? JSON.stringify(body) : '';
  return new Promise((resolvePromise, rejectPromise) => {
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname,
        method,
        headers: {
          ...headers,
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8');
          resolvePromise({ status: res.statusCode, json: text ? JSON.parse(text) : null });
        });
      }
    );
    req.on('error', rejectPromise);
    if (payload) req.write(payload);
    req.end();
  });
}

test('parseYamlFrontmatter handles BOM, block scalars, lists, comments, and flags', () => {
  const sample = `\uFEFF---
# leading comment
name: demo-skill
description: >-
  Line one of description
  and line two.
disable-slash-command: true
tags: [alpha, "beta"]
items:
  - one
  - two
metadata:
  icon: star
---

# Heading
Body content`;
  const { meta, body } = parseYamlFrontmatter(sample);
  assert.equal(meta.name, 'demo-skill');
  assert.equal(meta.description, 'Line one of description and line two.');
  assert.equal(meta['disable-slash-command'], 'true');
  assert.deepEqual(meta.tags, ['alpha', 'beta']);
  assert.deepEqual(meta.items, ['one', 'two']);
  assert.equal(meta.metadata.icon, 'star');
  assert.ok(body.startsWith('# Heading'));
});

test('estTextTokens weights CJK text higher per character than ASCII', () => {
  const en = estTextTokens('a'.repeat(100));
  const zh = estTextTokens('测'.repeat(100));
  assert.ok(zh > en * 2, `Expected CJK token estimate (${zh}) > 2x ASCII (${en})`);
});

test('expandTilde expands leading tilde paths', () => {
  assert.equal(expandTilde('~'), homedir());
  assert.equal(expandTilde('~/projects/demo'), join(homedir(), 'projects/demo'));
  assert.equal(expandTilde('/tmp/demo'), '/tmp/demo');
  assert.equal(expandTilde(''), '');
});

test('scanner discovers global/symlinked skills, skills.json manifests, overrides, and subfiles hermetically', async () => {
  clearInventoryCache();
  const fx = createScannerFixture();
  try {
    const inv = await scanSkillsInventory({
      paths: fx.paths,
      workspace: fx.workspace,
      skipLs: true,
      forceRefresh: true,
    });

    assert.equal(inv.stats.builtinSlashCount, 9);

    // Symlinked ~/.gemini/skills/agent-reach -> ~/.agents/skills/agent-reach deduplicates to 1 active entry
    const reachItems = inv.items.filter((i) => i.name === 'agent-reach');
    assert.equal(reachItems.length, 1);
    assert.equal(reachItems[0].status, 'active');
    assert.equal(reachItems[0].categoryKey, 'automation');

    // Declarative skills.json entries + inherits + include_only + exclude
    assert.ok(inv.items.some((i) => i.name === 'keep-me' && i.status === 'active'));
    assert.equal(inv.items.some((i) => i.name === 'skip-me'), false);
    assert.ok(inv.items.some((i) => i.name === 'inh-ok' && i.status === 'active'));
    assert.equal(inv.items.some((i) => i.name === 'inh-drop'), false);

    // Auto-only builtin skill
    const conv = inv.items.find((i) => i.kind === 'skill' && i.name === 'conversations');
    assert.ok(conv);
    assert.equal(conv.disableSlashCommand, true);
    assert.equal(conv.slashVisible, false);
    assert.equal(conv.autoModelVisible, true);

    // Plugin override + BOM frontmatter + disabled plugin
    const swarmItems = inv.items.filter((i) => i.kind === 'skill' && i.name === 'swarm');
    assert.equal(swarmItems.length, 2);
    assert.equal(swarmItems.filter((i) => i.status === 'active').length, 1);
    assert.equal(swarmItems.filter((i) => i.status === 'overridden').length, 1);
    assert.equal(swarmItems[0].disableModelInvocation, true);
    assert.equal(swarmItems[0].slashVisible, true);

    const disabledItem = inv.items.find((i) => i.name === 'hidden-skill');
    assert.equal(disabledItem?.status, 'disabled_plugin');

    // Plugin stats enrichment
    const demoPlugin = inv.plugins.find((p) => p.dir === 'demo-plugin');
    assert.equal(demoPlugin?.skillCount, 1);
    assert.equal(demoPlugin?.activeSkillCount, 1);
    assert.ok((demoPlugin?.indexTokens || 0) > 0);

    // Detail + subfile preview + path traversal protection
    const activeSwarm = swarmItems.find((i) => i.status === 'active');
    const detail = await readSkillDetail(activeSwarm.id, {
      paths: fx.paths,
      workspace: fx.workspace,
      skipLs: true,
    });
    assert.ok(detail);
    assert.deepEqual(detail.subfiles, ['references/guide.md', 'scripts/run.sh']);

    const subOk = await readSkillSubfile(activeSwarm.id, 'references/guide.md', {
      paths: fx.paths,
      workspace: fx.workspace,
      skipLs: true,
    });
    assert.equal(subOk.error, undefined);
    assert.equal(subOk.isBinary, false);
    assert.ok(subOk.content.includes('Reference text for swarm.'));

    const subTraversal = await readSkillSubfile(activeSwarm.id, '../plugin.json', {
      paths: fx.paths,
      workspace: fx.workspace,
      skipLs: true,
    });
    assert.ok(subTraversal.error, 'Must reject parent directory traversal');

    const slashDetail = await readSkillDetail('slash:plan', {
      paths: fx.paths,
      skipLs: true,
    });
    assert.ok(slashDetail?.markdownBody.includes('/plan'));
  } finally {
    fx.cleanup();
    clearInventoryCache();
  }
});

test('ui/app.html is self-contained under 10 MiB without external script/link tags', () => {
  const html = readFileSync(join(ROOT, 'ui', 'app.html'), 'utf-8');
  const bytes = Buffer.byteLength(html, 'utf-8');
  assert.ok(bytes > 10 * 1024, 'Bundle should be >10 KB');
  assert.ok(bytes < 10 * 1024 * 1024, 'Bundle must be <10 MiB');
  assert.equal(/<script[^>]+src=/i.test(html), false);
  assert.equal(/<link[^>]+rel=["']stylesheet["']/i.test(html), false);
  assert.ok(html.includes('com.google.antigravity/message'), 'Should include target:new message routing');
  assert.ok(html.includes('skill_hub_read_subfile'), 'Should include subfile preview tool integration');
});

test('ls_bridge authenticates, projects plugins, creates conversations, and cleans up', async () => {
  const tempData = mkdtempSync(join(tmpdir(), 'skill-hub-bridge-test-'));
  const fakeCsrf = 'mock-csrf-secret-never-persist';
  const capturedCreateBodies = [];

  const mockLs = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      assert.equal(req.headers['x-codeium-csrf-token'], fakeCsrf);
      const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf-8')) : {};
      if (req.url === '/exa.language_server_pb.LanguageServerService/GetAllPlugins') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            plugins: [
              {
                name: 'mock-plugin',
                path: 'file:///tmp/mock-plugin',
                disabled: false,
                isGlobal: true,
                skills: [{ name: 'huge', description: 'SHOULD_BE_STRIPPED' }],
              },
            ],
          })
        );
        return;
      }
      if (req.url === '/product.v1.ConversationService/CreateConversation') {
        capturedCreateBodies.push(body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            conversation: { id: 'conv-test-12345' },
          })
        );
        return;
      }
      res.writeHead(404);
      res.end('{}');
    });
  });

  await new Promise((res) => mockLs.listen(0, '127.0.0.1', res));
  const lsPort = mockLs.address().port;
  const bridge = await startBridgeServer({
    dataDir: tempData,
    lsAddress: `127.0.0.1:${lsPort}`,
    csrfToken: fakeCsrf,
    defaultProjectId: 'outside-of-project',
  });

  try {
    // 1. Bridge file exists with 0600 permissions and never contains CSRF token
    const rawFile = readFileSync(bridge.bridgeFilePath, 'utf-8');
    assert.equal(rawFile.includes(fakeCsrf), false, 'CSRF token must NEVER be written to disk');
    const mode = statSync(bridge.bridgeFilePath).mode & 0o777;
    assert.equal(mode, 0o600, `Expected 0600 mode, got ${mode.toString(8)}`);

    // 2. Unauthorized request is rejected with 401
    const unauth = await httpRequestJson(`http://127.0.0.1:${bridge.port}/health`);
    assert.equal(unauth.status, 401);

    // 3. Authorized health check passes
    const health = await httpRequestJson(`http://127.0.0.1:${bridge.port}/health`, {
      headers: { Authorization: `Bearer ${bridge.token}` },
    });
    assert.equal(health.status, 200);
    assert.deepEqual(health.json, { ok: true, lsConfigured: true });

    // 4. Plugins projection strips skills payloads
    const pluginsRes = await httpRequestJson(`http://127.0.0.1:${bridge.port}/plugins`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bridge.token}` },
      body: {},
    });
    assert.equal(pluginsRes.status, 200);
    assert.equal(pluginsRes.json.plugins.length, 1);
    assert.equal(pluginsRes.json.plugins[0].skills, undefined);
    assert.equal(pluginsRes.json.plugins[0].name, 'mock-plugin');

    // 5. MCP server uses ls-bridge.json cleanly without LS env vars
    const mcp = spawnMcpClient(tempData);
    try {
      await mcp.rpc(1, 'initialize', {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'bridge-test', version: '1.2.0' },
      });
      mcp.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

      const openCall = await mcp.rpc(2, 'tools/call', { name: 'open_skill_hub', arguments: {} });
      assert.equal(openCall.result.structuredContent.lsConnected, true);
      assert.equal(openCall.result.structuredContent.bridgeConnected, true);

      const startSlash = await mcp.rpc(3, 'tools/call', {
        name: 'skill_hub_start_conversation',
        arguments: { command: 'plan', userPrompt: 'refactor auth' },
      });
      assert.equal(startSlash.result.structuredContent.created, true);
      assert.equal(startSlash.result.structuredContent.conversationId, 'conv-test-12345');
      assert.equal(capturedCreateBodies[0].prompt[0].text, '/plan refactor auth');
      assert.equal(capturedCreateBodies[0].projectId, undefined);
      assert.deepEqual(capturedCreateBodies[0].tags, ['skill-hub']);

      const startAuto = await mcp.rpc(4, 'tools/call', {
        name: 'skill_hub_start_conversation',
        arguments: { command: 'conversations', userPrompt: '列出最近会话', isAutoOnly: true },
      });
      assert.equal(startAuto.result.structuredContent.created, true);
      assert.equal(capturedCreateBodies[1].prompt[0].text, '请使用 conversations 技能：列出最近会话');
    } finally {
      await mcp.close();
    }
  } finally {
    await bridge.stop();
    await new Promise((res) => mockLs.close(res));
    assert.equal(existsSync(bridge.bridgeFilePath), false, 'ls-bridge.json must be cleaned up on stop');
    rmSync(tempData, { recursive: true, force: true });
  }
});

test('MCP stdio server responds cleanly across all 6 tools and declares clipboardWrite', async () => {
  const tempData = mkdtempSync(join(tmpdir(), 'skill-hub-test-'));
  const tempWs = mkdtempSync(join(tmpdir(), 'skill-hub-ws-'));
  const wsSkillDir = join(tempWs, '.agents', 'skills', 'demo-ws-skill');
  writeSkillFixture(
    wsSkillDir,
    'demo-ws-skill',
    `---
name: demo-ws-skill
description: Demo workspace skill for MCP test.
---
# Demo WS Skill`,
    { 'docs/usage.md': 'Usage instructions here.' }
  );

  const mcp = spawnMcpClient(tempData);
  try {
    const init = await mcp.rpc(1, 'initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'test-harness', version: '1.2.0' },
    });
    assert.equal(init.result.serverInfo.version, '1.2.0');
    assert.ok(init.result.capabilities.tools);
    assert.ok(init.result.capabilities.resources);

    mcp.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

    const toolsList = await mcp.rpc(2, 'tools/list');
    assert.equal(toolsList.result.tools.length, 6);
    const openTool = toolsList.result.tools.find((t) => t.name === 'open_skill_hub');
    assert.ok(openTool);
    assert.ok(openTool.inputSchema.properties.filter.enum.includes('active'));
    assert.equal(openTool._meta.ui.resourceUri, 'ui://skill-hub/app.html');
    const entryTypes = openTool._meta['com.google.antigravity/ui'].entrypoints.map((e) => e.type);
    assert.deepEqual(entryTypes.sort(), ['aux_pane', 'global']);

    const subfileTool = toolsList.result.tools.find((t) => t.name === 'skill_hub_read_subfile');
    assert.ok(subfileTool);

    const startTool = toolsList.result.tools.find((t) => t.name === 'skill_hub_start_conversation');
    assert.ok(startTool.inputSchema.properties.isAutoOnly);

    const resList = await mcp.rpc(3, 'resources/list');
    assert.deepEqual(resList.result.resources[0]._meta.ui.permissions, { clipboardWrite: {} });

    const resRead = await mcp.rpc(4, 'resources/read', { uri: 'ui://skill-hub/app.html' });
    assert.equal(resRead.result.contents[0].mimeType, 'text/html;profile=mcp-app');
    assert.deepEqual(resRead.result.contents[0]._meta.ui.permissions, { clipboardWrite: {} });
    assert.ok(resRead.result.contents[0].text.length > 10000);

    const openCall = await mcp.rpc(5, 'tools/call', {
      name: 'open_skill_hub',
      arguments: { workspace: tempWs },
    });
    assert.equal(openCall.result.isError, undefined);
    assert.ok(JSON.stringify(openCall.result).length < 500000);
    assert.ok(openCall.result.structuredContent.stats.builtinSlashCount === 9);
    const wsSkill = openCall.result.structuredContent.items.find((i) => i.name === 'demo-ws-skill');
    assert.ok(wsSkill, 'Should discover workspace demo-ws-skill');

    const detailCall = await mcp.rpc(6, 'tools/call', {
      name: 'skill_hub_get_detail',
      arguments: { id: wsSkill.id, workspace: tempWs },
    });
    assert.equal(detailCall.result.isError, undefined);
    assert.deepEqual(detailCall.result.structuredContent.subfiles, ['docs/usage.md']);

    const subfileCall = await mcp.rpc(7, 'tools/call', {
      name: 'skill_hub_read_subfile',
      arguments: { id: wsSkill.id, relPath: 'docs/usage.md', workspace: tempWs },
    });
    assert.equal(subfileCall.result.isError, undefined);
    assert.equal(subfileCall.result.structuredContent.content, 'Usage instructions here.');

    const subfileBadCall = await mcp.rpc(8, 'tools/call', {
      name: 'skill_hub_read_subfile',
      arguments: { id: wsSkill.id, relPath: '../../etc/passwd', workspace: tempWs },
    });
    assert.equal(subfileBadCall.result.isError, true);

    const favCall = await mcp.rpc(9, 'tools/call', {
      name: 'skill_hub_update_state',
      arguments: {
        toggleFavoriteId: 'slash:plan',
        noteKey: 'plan',
        noteValue: '我的规划笔记',
        addWorkspace: tempWs,
        uiLang: 'en',
      },
    });
    assert.ok(favCall.result.structuredContent.state.favorites.includes('slash:plan'));
    assert.equal(favCall.result.structuredContent.state.customNotes.plan, '我的规划笔记');
    assert.ok(favCall.result.structuredContent.state.savedWorkspaces.includes(resolve(tempWs)));
    assert.equal(favCall.result.structuredContent.state.uiLang, 'en');

    const rmWsCall = await mcp.rpc(10, 'tools/call', {
      name: 'skill_hub_update_state',
      arguments: { removeWorkspace: resolve(tempWs), noteKey: 'plan', noteValue: '' },
    });
    assert.equal(rmWsCall.result.structuredContent.state.savedWorkspaces.length, 0);
    assert.equal(rmWsCall.result.structuredContent.state.customNotes.plan, undefined);

    const fallbackStart = await mcp.rpc(11, 'tools/call', {
      name: 'skill_hub_start_conversation',
      arguments: { command: 'plan', userPrompt: 'test fallback' },
    });
    assert.equal(fallbackStart.result.structuredContent.created, false);
    assert.equal(fallbackStart.result.structuredContent.fallbackCopy, true);
    assert.equal(fallbackStart.result.structuredContent.bridgeAvailable, false);
    assert.equal(fallbackStart.result.structuredContent.promptText, '/plan test fallback');
  } finally {
    await mcp.close();
    rmSync(tempData, { recursive: true, force: true });
    rmSync(tempWs, { recursive: true, force: true });
  }
});

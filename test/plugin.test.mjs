import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  expandTilde,
  parseYamlFrontmatter,
  readSkillDetail,
  scanSkillsInventory,
} from '../mcp/scanner.mjs';
import { startBridgeServer } from '../sidecars/ls_bridge/bridge.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function spawnMcpClient(dataDir, extraEnv = {}) {
  const child = spawn('node', [join(ROOT, 'mcp', 'server.mjs'), `--data-dir=${dataDir}`], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: {
      ...process.env,
      ANTIGRAVITY_LS_ADDRESS: '',
      ANTIGRAVITY_CSRF_TOKEN: '',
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

test('parseYamlFrontmatter handles block scalars and flags', () => {
  const sample = `---
name: demo-skill
description: >-
  Line one of description
  and line two.
disable-slash-command: true
metadata:
  icon: star
---

# Heading
Body content`;
  const { meta, body } = parseYamlFrontmatter(sample);
  assert.equal(meta.name, 'demo-skill');
  assert.equal(meta.description, 'Line one of description and line two.');
  assert.equal(meta['disable-slash-command'], 'true');
  assert.equal(meta.metadata.icon, 'star');
  assert.ok(body.startsWith('# Heading'));
});

test('expandTilde expands leading tilde paths', () => {
  assert.equal(expandTilde('~'), homedir());
  assert.equal(expandTilde('~/projects/demo'), join(homedir(), 'projects/demo'));
  assert.equal(expandTilde('/tmp/demo'), '/tmp/demo');
  assert.equal(expandTilde(''), '');
});

test('scanner discovers installed skills and native slash commands accurately', async () => {
  const inv = await scanSkillsInventory({ skipLs: true });
  assert.ok(inv.stats.totalInstalled > 50, `Expected >50 totalInstalled, got ${inv.stats.totalInstalled}`);
  assert.ok(inv.stats.activeCount > 40, `Expected >40 activeCount, got ${inv.stats.activeCount}`);
  assert.ok(inv.stats.slashCount > 40, `Expected >40 slashCount, got ${inv.stats.slashCount}`);
  assert.equal(inv.stats.builtinSlashCount, 9);

  const conv = inv.items.find((i) => i.kind === 'skill' && i.name === 'conversations');
  assert.ok(conv, 'Should find builtin conversations skill');
  assert.equal(conv.disableSlashCommand, true);
  assert.equal(conv.slashVisible, false);
  assert.equal(conv.autoModelVisible, true);

  const swarmItems = inv.items.filter((i) => i.kind === 'skill' && i.name === 'swarm');
  assert.ok(swarmItems.length >= 2, 'Should detect multiple swarm SKILL.md entries');
  assert.equal(swarmItems.filter((i) => i.status === 'active').length, 1);
  assert.ok(swarmItems.some((i) => i.status === 'overridden'));
  assert.equal(swarmItems[0].disableModelInvocation, true);
  assert.equal(swarmItems[0].slashVisible, true);

  const detail = await readSkillDetail('slash:plan', { skipLs: true });
  assert.ok(detail);
  assert.ok(detail.markdownBody.includes('/plan'));
});

test('ui/app.html is self-contained under 10 MiB without external script/link tags', () => {
  const html = readFileSync(join(ROOT, 'ui', 'app.html'), 'utf-8');
  const bytes = Buffer.byteLength(html, 'utf-8');
  assert.ok(bytes > 10 * 1024, 'Bundle should be >10 KB');
  assert.ok(bytes < 10 * 1024 * 1024, 'Bundle must be <10 MiB');
  assert.equal(/<script[^>]+src=/i.test(html), false);
  assert.equal(/<link[^>]+rel=["']stylesheet["']/i.test(html), false);
  assert.ok(html.includes('com.google.antigravity/message'), 'Should include target:new message routing');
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
        clientInfo: { name: 'bridge-test', version: '1.1.0' },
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

test('MCP stdio server responds cleanly across all 5 tools and declares clipboardWrite', async () => {
  const tempData = mkdtempSync(join(tmpdir(), 'skill-hub-test-'));
  const tempWs = mkdtempSync(join(tmpdir(), 'skill-hub-ws-'));
  mkdirSync(join(tempWs, '.agents', 'skills', 'demo-ws-skill'), { recursive: true });
  const mcp = spawnMcpClient(tempData);
  try {
    const init = await mcp.rpc(1, 'initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'test-harness', version: '1.1.0' },
    });
    assert.equal(init.result.serverInfo.version, '1.1.0');
    assert.ok(init.result.capabilities.tools);
    assert.ok(init.result.capabilities.resources);

    mcp.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

    const toolsList = await mcp.rpc(2, 'tools/list');
    const openTool = toolsList.result.tools.find((t) => t.name === 'open_skill_hub');
    assert.ok(openTool);
    assert.ok(openTool.inputSchema.properties.filter.enum.includes('active'));
    assert.equal(openTool._meta.ui.resourceUri, 'ui://skill-hub/app.html');
    const entryTypes = openTool._meta['com.google.antigravity/ui'].entrypoints.map((e) => e.type);
    assert.deepEqual(entryTypes.sort(), ['aux_pane', 'global']);

    const startTool = toolsList.result.tools.find((t) => t.name === 'skill_hub_start_conversation');
    assert.ok(startTool.inputSchema.properties.isAutoOnly);

    const resList = await mcp.rpc(3, 'resources/list');
    assert.deepEqual(resList.result.resources[0]._meta.ui.permissions, { clipboardWrite: {} });

    const resRead = await mcp.rpc(4, 'resources/read', { uri: 'ui://skill-hub/app.html' });
    assert.equal(resRead.result.contents[0].mimeType, 'text/html;profile=mcp-app');
    assert.deepEqual(resRead.result.contents[0]._meta.ui.permissions, { clipboardWrite: {} });
    assert.ok(resRead.result.contents[0].text.length > 10000);

    const openCall = await mcp.rpc(5, 'tools/call', { name: 'open_skill_hub', arguments: {} });
    assert.equal(openCall.result.isError, undefined);
    assert.ok(JSON.stringify(openCall.result).length < 500000);
    assert.ok(openCall.result.structuredContent.stats.totalInstalled > 50);

    const detailCall = await mcp.rpc(6, 'tools/call', {
      name: 'skill_hub_get_detail',
      arguments: { id: 'slash:plan' },
    });
    assert.equal(detailCall.result.isError, undefined);
    assert.equal(detailCall.result.structuredContent.name, 'plan');

    const favCall = await mcp.rpc(7, 'tools/call', {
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

    const rmWsCall = await mcp.rpc(8, 'tools/call', {
      name: 'skill_hub_update_state',
      arguments: { removeWorkspace: resolve(tempWs), noteKey: 'plan', noteValue: '' },
    });
    assert.equal(rmWsCall.result.structuredContent.state.savedWorkspaces.length, 0);
    assert.equal(rmWsCall.result.structuredContent.state.customNotes.plan, undefined);

    const fallbackStart = await mcp.rpc(9, 'tools/call', {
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

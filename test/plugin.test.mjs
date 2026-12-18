import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseYamlFrontmatter, readSkillDetail, scanSkillsInventory } from '../mcp/scanner.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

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
});

test('MCP stdio server responds cleanly to initialize, tools/list, resources/read, tools/call', async () => {
  const tempData = mkdtempSync(join(tmpdir(), 'skill-hub-test-'));
  try {
    const child = spawn('node', [join(ROOT, 'mcp', 'server.mjs'), `--data-dir=${tempData}`], {
      stdio: ['pipe', 'pipe', 'pipe'],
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
        const deadline = Date.now() + 5000;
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

    const init = await rpc(1, 'initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'test-harness', version: '1.0.0' },
    });
    assert.ok(init.result.capabilities.tools);
    assert.ok(init.result.capabilities.resources);

    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

    const toolsList = await rpc(2, 'tools/list');
    const openTool = toolsList.result.tools.find((t) => t.name === 'open_skill_hub');
    assert.ok(openTool);
    assert.equal(openTool._meta.ui.resourceUri, 'ui://skill-hub/app.html');
    const entryTypes = openTool._meta['com.google.antigravity/ui'].entrypoints.map((e) => e.type);
    assert.deepEqual(entryTypes.sort(), ['aux_pane', 'global']);

    const resRead = await rpc(3, 'resources/read', { uri: 'ui://skill-hub/app.html' });
    assert.equal(resRead.result.contents[0].mimeType, 'text/html;profile=mcp-app');
    assert.ok(resRead.result.contents[0].text.length > 10000);

    const openCall = await rpc(4, 'tools/call', { name: 'open_skill_hub', arguments: {} });
    assert.equal(openCall.result.isError, undefined);
    assert.ok(JSON.stringify(openCall.result).length < 500000);
    assert.ok(openCall.result.structuredContent.stats.totalInstalled > 50);

    const favCall = await rpc(5, 'tools/call', {
      name: 'skill_hub_update_state',
      arguments: { toggleFavoriteId: 'slash:plan', uiLang: 'en' },
    });
    assert.ok(favCall.result.structuredContent.state.favorites.includes('slash:plan'));
    assert.equal(favCall.result.structuredContent.state.uiLang, 'en');

    child.stdin.end();
    await new Promise((res) => child.on('exit', res));
  } finally {
    rmSync(tempData, { recursive: true, force: true });
  }
});

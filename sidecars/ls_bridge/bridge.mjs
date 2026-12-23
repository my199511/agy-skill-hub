import { randomBytes, timingSafeEqual } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (typeof process !== 'undefined') {
  try {
    process.noAsar = true;
  } catch {
    // ignore
  }
}

function defaultDataDir() {
  const envPluginData = process.env.PLUGIN_DATA;
  if (envPluginData && !envPluginData.includes('${')) {
    return envPluginData;
  }
  const appDataDir =
    process.env.ANTIGRAVITY_APP_DATA_DIR ||
    process.env.ANTIGRAVITY_APPDATA_DIR ||
    join(homedir(), '.gemini', 'antigravity');
  return join(appDataDir, 'plugin_data', 'agy-skill-hub');
}

function safeTokenEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  const a = Buffer.from(provided, 'utf-8');
  const b = Buffer.from(expected, 'utf-8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function sendJson(res, statusCode, obj) {
  const payload = JSON.stringify(obj);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolvePromise, rejectPromise) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        rejectPromise(new Error('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total === 0) {
        resolvePromise({});
        return;
      }
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
      } catch {
        rejectPromise(new Error('Invalid JSON body'));
      }
    });
    req.on('error', rejectPromise);
  });
}

function lsPostJson(lsAddress, csrfToken, path, bodyObj, timeoutMs = 3500) {
  if (!lsAddress || !csrfToken) {
    return Promise.resolve({ ok: false, status: 0, error: 'Language Server not configured' });
  }
  const cleanAddr = lsAddress.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const [host, portStr] = cleanAddr.split(':');
  const port = Number(portStr) || 5387;
  const payload = JSON.stringify(bodyObj || {});

  return new Promise((resolvePromise) => {
    let settled = false;
    const done = (val) => {
      if (!settled) {
        settled = true;
        resolvePromise(val);
      }
    };

    const req = http.request(
      {
        hostname: host || '127.0.0.1',
        port,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          'Connect-Protocol-Version': '1',
          'x-codeium-csrf-token': csrfToken,
          'x-antigravity-csrf-token': csrfToken,
        },
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8');
          if (res.statusCode < 200 || res.statusCode >= 300) {
            done({
              ok: false,
              status: res.statusCode || 500,
              error: text.slice(0, 300) || `HTTP ${res.statusCode}`,
            });
            return;
          }
          try {
            done({ ok: true, status: res.statusCode, data: JSON.parse(text) });
          } catch {
            done({ ok: false, status: res.statusCode, error: 'Invalid JSON response from Language Server' });
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      done({ ok: false, status: 504, error: 'Language Server request timed out' });
    });
    req.on('error', (err) => {
      done({ ok: false, status: 502, error: err?.message || 'Language Server connection error' });
    });
    req.write(payload);
    req.end();
  });
}

function writeBridgeFile(dataDir, meta) {
  mkdirSync(dataDir, { recursive: true });
  const targetPath = join(dataDir, 'ls-bridge.json');
  const tmpPath = join(dataDir, `.ls-bridge.${process.pid}.${randomBytes(6).toString('hex')}.tmp`);
  writeFileSync(tmpPath, JSON.stringify(meta, null, 2), { encoding: 'utf-8', mode: 0o600 });
  try {
    chmodSync(tmpPath, 0o600);
  } catch {
    // ignore on filesystems that don't support chmod
  }
  renameSync(tmpPath, targetPath);
  return targetPath;
}

function cleanupBridgeFile(targetPath, expectedPid, expectedToken) {
  try {
    if (!existsSync(targetPath)) return;
    const raw = JSON.parse(readFileSync(targetPath, 'utf-8'));
    if (raw?.pid === expectedPid && (!expectedToken || raw?.token === expectedToken)) {
      unlinkSync(targetPath);
    }
  } catch {
    // ignore cleanup failures
  }
}

export async function startBridgeServer(options = {}) {
  const dataDir = options.dataDir || defaultDataDir();
  const lsAddress = options.lsAddress ?? process.env.ANTIGRAVITY_LS_ADDRESS ?? '';
  const csrfToken = options.csrfToken ?? process.env.ANTIGRAVITY_CSRF_TOKEN ?? '';
  const defaultProjectId = options.defaultProjectId ?? process.env.ANTIGRAVITY_PROJECT_ID ?? '';
  const lsConfigured = Boolean(lsAddress && csrfToken);
  const token = randomBytes(32).toString('hex');
  const startedAt = new Date().toISOString();
  let bridgeFilePath = '';

  const server = http.createServer(async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!safeTokenEqual(bearer, token)) {
      sendJson(res, 401, { error: 'Unauthorized' });
      return;
    }

    const url = new URL(req.url || '/', 'http://127.0.0.1');

    if (req.method === 'GET' && url.pathname === '/health') {
      sendJson(res, 200, { ok: true, lsConfigured });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/plugins') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, 400, { error: err?.message || 'Bad request' });
        return;
      }
      if (!lsConfigured) {
        sendJson(res, 503, { error: 'Language Server not configured', plugins: null });
        return;
      }
      const reqPayload =
        Array.isArray(body?.workspaceUris) && body.workspaceUris.length
          ? { workspaceUris: body.workspaceUris.filter((u) => typeof u === 'string' && u) }
          : {};
      const result = await lsPostJson(
        lsAddress,
        csrfToken,
        '/exa.language_server_pb.LanguageServerService/GetAllPlugins',
        reqPayload,
        2000
      );
      if (!result.ok) {
        sendJson(res, result.status || 502, { error: result.error, plugins: null });
        return;
      }
      const rawPlugins = Array.isArray(result.data?.plugins) ? result.data.plugins : [];
      const plugins = rawPlugins.map((p) => ({
        name: p?.name,
        path: p?.path,
        disabled: Boolean(p?.disabled),
        isBuiltin: Boolean(p?.isBuiltin),
        isGlobal: Boolean(p?.isGlobal),
      }));
      sendJson(res, 200, { plugins });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/create-conversation') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, 400, { created: false, status: 400, reason: err?.message || 'Bad request' });
        return;
      }
      const promptText = typeof body?.promptText === 'string' ? body.promptText.trim() : '';
      if (!promptText) {
        sendJson(res, 400, { created: false, status: 400, reason: 'promptText is required' });
        return;
      }
      if (!lsConfigured) {
        sendJson(res, 503, { created: false, status: 503, reason: 'Language Server not configured' });
        return;
      }

      const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : '';
      const rawProjectId =
        typeof body?.projectId === 'string' && body.projectId.trim()
          ? body.projectId.trim()
          : defaultProjectId;
      const payload = {
        prompt: [{ text: promptText }],
        tags: ['skill-hub'],
        ...(title ? { title } : {}),
        ...(rawProjectId && rawProjectId !== 'outside-of-project' ? { projectId: rawProjectId } : {}),
      };

      const result = await lsPostJson(
        lsAddress,
        csrfToken,
        '/product.v1.ConversationService/CreateConversation',
        payload,
        4500
      );
      if (!result.ok) {
        sendJson(res, 200, {
          created: false,
          status: result.status || 502,
          reason: result.error || 'CreateConversation failed',
        });
        return;
      }
      const conversationId = result.data?.id || result.data?.conversation?.id || '';
      if (!conversationId) {
        sendJson(res, 200, {
          created: false,
          status: 502,
          reason: 'ConversationService returned no conversation ID',
        });
        return;
      }
      sendJson(res, 200, {
        created: true,
        conversationId,
        title: title || undefined,
      });
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', rejectListen);
      resolveListen();
    });
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  bridgeFilePath = writeBridgeFile(dataDir, {
    pid: process.pid,
    port,
    token,
    lsConfigured,
    startedAt,
  });

  const onExit = () => cleanupBridgeFile(bridgeFilePath, process.pid, token);
  process.once('exit', onExit);

  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    process.removeListener('exit', onExit);
    cleanupBridgeFile(bridgeFilePath, process.pid, token);
    await new Promise((resolveClose) => server.close(() => resolveClose()));
  };

  return { server, port, token, bridgeFilePath, lsConfigured, stop };
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  startBridgeServer()
    .then(({ stop }) => {
      const handleSignal = () => {
        void stop().finally(() => process.exit(0));
      };
      process.once('SIGINT', handleSignal);
      process.once('SIGTERM', handleSignal);
    })
    .catch((err) => {
      console.error('[skill-hub ls_bridge] failed to start:', err?.message || err);
      process.exit(1);
    });
}

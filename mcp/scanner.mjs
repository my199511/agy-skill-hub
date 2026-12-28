import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import http from 'node:http';
import { homedir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_SLASH_COMMANDS, getCategoryKey, resolveZhMetadata } from './catalog_zh.mjs';

if (typeof process !== 'undefined') {
  try {
    process.noAsar = true;
  } catch {
    // ignore
  }
}

export function expandTilde(p) {
  if (!p || typeof p !== 'string') return '';
  const trimmed = p.trim();
  if (trimmed === '~') return homedir();
  if (trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return join(homedir(), trimmed.slice(2));
  }
  return trimmed;
}

export function getPaths(overrides = {}) {
  const home = overrides.home || homedir();
  const geminiDir =
    overrides.geminiDir ||
    (!overrides.home && process.env.ANTIGRAVITY_GEMINI_DIR) ||
    join(home, '.gemini');
  const configRelDir = !overrides.home && !overrides.configDir ? process.env.ANTIGRAVITY_CONFIG_REL_DIR : '';
  const configDir = overrides.configDir || join(geminiDir, configRelDir || 'config');
  const appDataDir =
    overrides.appDataDir ||
    (!overrides.home && (process.env.ANTIGRAVITY_APP_DATA_DIR || process.env.ANTIGRAVITY_APPDATA_DIR)) ||
    join(geminiDir, 'antigravity');
  const scratchDir = overrides.scratchDir || join(appDataDir, 'scratch');
  return { home, geminiDir, configDir, appDataDir, scratchDir };
}

function safeReaddirWithTypes(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function safeReadText(filePath, maxBytes = 512 * 1024) {
  try {
    const st = statSync(filePath);
    if (!st.isFile() || st.size > maxBytes) return null;
    return { text: readFileSync(filePath, 'utf-8'), bytes: st.size, mtime: st.mtimeMs };
  } catch {
    return null;
  }
}

function safeReadJson(filePath) {
  const res = safeReadText(filePath, 2 * 1024 * 1024);
  if (!res) return null;
  try {
    return JSON.parse(res.text);
  } catch {
    return null;
  }
}

function safeRealpath(p) {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
}

export function uriToPath(uri) {
  if (!uri || typeof uri !== 'string') return null;
  if (uri.startsWith('file://')) {
    try {
      return fileURLToPath(uri);
    } catch {
      return decodeURIComponent(uri.slice(7));
    }
  }
  if (isAbsolute(uri)) return uri;
  return null;
}

export function pathToUri(p) {
  if (!p) return '';
  const norm = resolve(p).replace(/\\/g, '/');
  return norm.startsWith('/') ? `file://${encodeURI(norm)}` : `file:///${encodeURI(norm)}`;
}

export function estTextTokens(text) {
  if (!text || typeof text !== 'string') return 0;
  const len = text.length;
  if (len === 0) return 0;
  const sampleLen = Math.min(len, 4000);
  let cjk = 0;
  let punct = 0;
  for (let i = 0; i < sampleLen; i++) {
    const c = text.charCodeAt(i);
    if (
      (c >= 0x2e80 && c <= 0x9fff) ||
      (c >= 0xf900 && c <= 0xfaff) ||
      (c >= 0xff00 && c <= 0xffef)
    ) {
      cjk++;
    } else if (c === 123 || c === 125 || c === 91 || c === 93 || c === 58 || c === 34 || c === 60 || c === 62 || c === 92) {
      punct++;
    }
  }
  const scale = len / sampleLen;
  const estCjk = cjk * scale;
  const estOther = (sampleLen - cjk) * scale;
  const otherSample = sampleLen - cjk;
  const punctDensity = otherSample > 0 ? punct / otherSample : 0;
  const otherCharsPerToken = punctDensity > 0.08 ? 3.45 : 3.85;
  return Math.max(1, Math.ceil(estCjk / 1.45 + estOther / otherCharsPerToken));
}

function unquoteYamlScalar(raw) {
  const val = raw.trim();
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    return val.slice(1, -1);
  }
  return val;
}

export function parseYamlFrontmatter(text) {
  if (!text || typeof text !== 'string') return { meta: {}, body: '' };
  const stripped = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  if (!stripped.startsWith('---')) return { meta: {}, body: stripped };
  const normalized = stripped.replace(/\r\n/g, '\n');
  const endIdx = normalized.indexOf('\n---', 3);
  if (endIdx < 0) return { meta: {}, body: normalized };
  const rawMeta = normalized.slice(3, endIdx).trim();
  const body = normalized.slice(endIdx + 4).trimStart();
  const meta = {};
  const lines = rawMeta.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const topMatch = /^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (!topMatch) continue;
    const key = topMatch[1];
    let val = topMatch[2].trim();

    if (val === '>-' || val === '>' || val === '|-' || val === '|') {
      const parts = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1].trim() === '')) {
        i++;
        if (lines[i].trim() !== '') parts.push(lines[i].trim());
      }
      val = val.startsWith('|') ? parts.join('\n') : parts.join(' ');
      meta[key] = val;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      meta[key] = inner
        ? inner
            .split(',')
            .map((item) => unquoteYamlScalar(item))
            .filter(Boolean)
        : [];
    } else if (val === '') {
      // Nested object (like metadata:), block list (- item), or multiline scalar
      const nested = {};
      const listItems = [];
      const scalarParts = [];
      let isNestedMap = false;
      let isList = false;
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || /^\s*-\s+/.test(lines[i + 1]))) {
        const nextLine = lines[i + 1];
        if (!/^\s/.test(nextLine) && !/^-\s+/.test(nextLine)) break;
        i++;
        if (!nextLine.trim() || /^\s*#/.test(nextLine)) continue;
        const listMatch = /^\s*-\s+(.+)$/.exec(nextLine);
        if (listMatch && !isNestedMap) {
          isList = true;
          listItems.push(unquoteYamlScalar(listMatch[1]));
          continue;
        }
        const subMatch = /^\s+([a-zA-Z0-9_-]+)\s*:\s*(.*)$/.exec(nextLine);
        if (subMatch) {
          isNestedMap = true;
          nested[subMatch[1]] = unquoteYamlScalar(subMatch[2]);
        } else if (nextLine.trim()) {
          scalarParts.push(nextLine.trim());
        }
      }
      meta[key] = isList ? listItems : isNestedMap ? nested : scalarParts.join(' ');
    } else {
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      } else {
        // Check continuation lines for unquoted multiline description
        const parts = [val];
        while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1]) && !/^\s+[a-zA-Z0-9_-]+\s*:/.test(lines[i + 1])) {
          i++;
          parts.push(lines[i].trim());
        }
        val = parts.join(' ');
      }
      meta[key] = val;
    }
  }
  return { meta, body };
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.trim().toLowerCase() === 'true';
  return false;
}

function lsPostJson(path, bodyObj, timeoutMs = 1300) {
  const addr = process.env.ANTIGRAVITY_LS_ADDRESS;
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN;
  if (!addr || !csrf) return Promise.resolve(null);

  const [host, portStr] = addr.split(':');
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
          'x-codeium-csrf-token': csrf,
          'x-antigravity-csrf-token': csrf,
        },
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            done(null);
            return;
          }
          try {
            done(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
          } catch {
            done(null);
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      done(null);
    });
    req.on('error', () => done(null));
    req.write(payload);
    req.end();
  });
}

function isProcessAlive(pid) {
  const num = Number(pid);
  if (!Number.isInteger(num) || num <= 0) return false;
  try {
    process.kill(num, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

export function readBridgeConfig(dataDir) {
  if (!dataDir || typeof dataDir !== 'string') return null;
  const bridgeFile = join(dataDir, 'ls-bridge.json');
  const cfg = safeReadJson(bridgeFile);
  if (!cfg || !Number.isInteger(cfg.port) || cfg.port <= 0 || typeof cfg.token !== 'string' || !cfg.token) {
    return null;
  }
  if (!isProcessAlive(cfg.pid)) {
    return null;
  }
  return {
    port: cfg.port,
    token: cfg.token,
    lsConfigured: Boolean(cfg.lsConfigured),
  };
}

function bridgeRequest(dataDir, path, method = 'POST', bodyObj = null, timeoutMs = 2000) {
  const bridge = readBridgeConfig(dataDir);
  if (!bridge) return Promise.resolve(null);
  const payload = bodyObj !== null && method !== 'GET' ? JSON.stringify(bodyObj) : '';

  return new Promise((resolvePromise) => {
    let settled = false;
    const done = (val) => {
      if (!settled) {
        settled = true;
        resolvePromise(val);
      }
    };

    const headers = {
      Authorization: `Bearer ${bridge.token}`,
    };
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: bridge.port,
        path,
        method,
        headers,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            done(null);
            return;
          }
          try {
            done(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
          } catch {
            done(null);
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      done(null);
    });
    req.on('error', () => done(null));
    if (payload) req.write(payload);
    req.end();
  });
}

export async function fetchLsPlugins(workspaceUris = [], options = {}) {
  if (process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN) {
    const data = await lsPostJson(
      '/exa.language_server_pb.LanguageServerService/GetAllPlugins',
      workspaceUris.length ? { workspaceUris } : {},
      1500
    );
    if (Array.isArray(data?.plugins)) return data.plugins;
  }
  const bridgeData = await bridgeRequest(
    options.dataDir,
    '/plugins',
    'POST',
    workspaceUris.length ? { workspaceUris } : {},
    1800
  );
  return Array.isArray(bridgeData?.plugins) ? bridgeData.plugins : null;
}

function readConfigEnabledMap(configDir) {
  const cfg = safeReadJson(join(configDir, 'config.json'));
  const map = new Map();
  if (cfg?.plugins && typeof cfg.plugins === 'object') {
    for (const [dir, entry] of Object.entries(cfg.plugins)) {
      if (entry && typeof entry.enabled === 'boolean') {
        map.set(dir, entry.enabled);
      }
    }
  }
  return map;
}

function resolveManifestPath(rawPath, manifestParentDir, rootDir) {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed) return null;
  if (trimmed === '~' || trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return resolve(expandTilde(trimmed));
  }
  if (isAbsolute(trimmed)) return resolve(trimmed);
  const byParent = resolve(manifestParentDir, trimmed);
  if (existsSync(byParent)) return byParent;
  if (rootDir) {
    const byRoot = resolve(rootDir, trimmed);
    if (existsSync(byRoot)) return byRoot;
  }
  return byParent;
}

function normalizeFilterList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim());
}

function matchPathFilter(itemName, fullDirPath, entryDir, patterns, isInherit = false) {
  const normFull = fullDirPath.replace(/\\/g, '/');
  const normRel = relative(entryDir, fullDirPath).replace(/\\/g, '/');
  for (const raw of patterns) {
    const pat = raw.replace(/\\/g, '/');
    if (!pat.includes('/')) {
      if (itemName === pat) return true;
      continue;
    }
    if (isInherit) {
      if (normFull.endsWith(pat)) return true;
    } else {
      if (pat.startsWith('/') || pat.includes('..')) continue;
      if (normRel === pat) return true;
    }
  }
  return false;
}

function matchExcludeFilter(itemName, fullDirPath, patterns) {
  const normFull = fullDirPath.replace(/\\/g, '/');
  for (const raw of patterns) {
    const pat = raw.replace(/\\/g, '/');
    if (!pat.includes('/')) {
      if (itemName === pat) return true;
    } else if (normFull.endsWith(pat)) {
      return true;
    }
  }
  return false;
}

function loadDeclaredManifest(manifestPath, baseDir, rootDir, visited = new Set()) {
  if (!manifestPath || !existsSync(manifestPath)) return [];
  const realManifest = safeRealpath(manifestPath);
  if (visited.has(realManifest)) return [];
  visited.add(realManifest);

  const json = safeReadJson(realManifest);
  if (!json || typeof json !== 'object') return [];

  const results = [];
  const inherits = Array.isArray(json.inherits) ? json.inherits : [];
  for (const inh of inherits) {
    if (!inh || typeof inh.path !== 'string') continue;
    const childManifest = resolveManifestPath(inh.path, baseDir, rootDir);
    if (!childManifest) continue;
    const childBase = dirname(childManifest);
    const childEntries = loadDeclaredManifest(childManifest, childBase, rootDir, visited);
    const inhInclude = normalizeFilterList(inh.include_only);
    const inhExclude = normalizeFilterList(inh.exclude);
    for (const ce of childEntries) {
      results.push({
        ...ce,
        inheritFilters: [
          ...ce.inheritFilters,
          ...(inhInclude.length || inhExclude.length
            ? [{ includeOnly: inhInclude, exclude: inhExclude }]
            : []),
        ],
      });
    }
  }

  const entries = Array.isArray(json.entries) ? json.entries : [];
  for (const entry of entries) {
    if (!entry || typeof entry.path !== 'string') continue;
    const dir = resolveManifestPath(entry.path, baseDir, rootDir);
    if (!dir || !existsSync(dir)) continue;
    results.push({
      dir,
      includeOnly: normalizeFilterList(entry.include_only),
      exclude: normalizeFilterList(entry.exclude),
      inheritFilters: [],
      manifestPath: realManifest,
    });
  }
  return results;
}

function passesDeclaredFilters(itemName, fullDirPath, declared) {
  if (!declared) return true;
  if (declared.includeOnly?.length) {
    if (!matchPathFilter(itemName, fullDirPath, declared.dir, declared.includeOnly, false)) {
      return false;
    }
  }
  if (declared.exclude?.length) {
    if (matchExcludeFilter(itemName, fullDirPath, declared.exclude)) {
      return false;
    }
  }
  for (const f of declared.inheritFilters || []) {
    if (f.includeOnly?.length && !matchPathFilter(itemName, fullDirPath, declared.dir, f.includeOnly, true)) {
      return false;
    }
    if (f.exclude?.length && matchExcludeFilter(itemName, fullDirPath, f.exclude)) {
      return false;
    }
  }
  return true;
}

function discoverPlugins(paths, workspaceDirs, lsPlugins) {
  const lsByPath = new Map();
  const lsByDir = new Map();
  if (Array.isArray(lsPlugins)) {
    for (const p of lsPlugins) {
      if (!p) continue;
      const pPath = uriToPath(p.path);
      const norm = pPath ? safeRealpath(pPath) : '';
      const dir = pPath ? basename(pPath) : '';
      if (norm) lsByPath.set(norm, p);
      if (dir && !lsByDir.has(dir)) lsByDir.set(dir, p);
    }
  }

  const enabledOverride = lsPlugins ? new Map() : readConfigEnabledMap(paths.configDir);

  const declaredWsPlugins = workspaceDirs.flatMap((w) =>
    ['.agents', '.agent', '_agents', '_agent'].flatMap((dot) =>
      loadDeclaredManifest(join(w, dot, 'plugins.json'), w, w).map((d) => ({
        dir: d.dir,
        scopeType: 'workspace_plugin',
        isBuiltin: false,
        declared: d,
      }))
    )
  );

  const declaredGlobalPlugins = loadDeclaredManifest(
    join(paths.configDir, 'plugins.json'),
    paths.configDir,
    paths.configDir
  ).map((d) => ({
    dir: d.dir,
    scopeType: 'global_plugin',
    isBuiltin: false,
    declared: d,
  }));

  const roots = [
    ...workspaceDirs.flatMap((w) => [
      { dir: join(w, '.agents', 'plugins'), scopeType: 'workspace_plugin', isBuiltin: false },
      { dir: join(w, '.agent', 'plugins'), scopeType: 'workspace_plugin', isBuiltin: false },
    ]),
    ...declaredWsPlugins,
    { dir: join(paths.configDir, 'plugins'), scopeType: 'global_plugin', isBuiltin: false },
    { dir: join(paths.appDataDir, 'builtin', 'plugins'), scopeType: 'builtin_plugin', isBuiltin: true },
    ...declaredGlobalPlugins,
  ];

  const plugins = [];
  const seenPaths = new Set();

  for (const root of roots) {
    for (const entry of safeReaddirWithTypes(root.dir)) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      const pPath = join(root.dir, entry.name);
      if (root.declared && !passesDeclaredFilters(entry.name, pPath, root.declared)) continue;
      const real = safeRealpath(pPath);
      if (seenPaths.has(real)) continue;

      const manifest =
        safeReadJson(join(pPath, 'plugin.json')) ||
        safeReadJson(join(pPath, '.antigravity-plugin', 'plugin.json')) ||
        safeReadJson(join(pPath, '.gemini-plugin', 'plugin.json'));

      const lsMatch = lsByPath.get(real) || lsByDir.get(entry.name);
      if (!manifest && !lsMatch) continue;

      seenPaths.add(real);
      const dirKey = entry.name;
      const name = manifest?.name || lsMatch?.name || dirKey;
      const displayName = manifest?.displayName || name;

      let enabled;
      if (lsMatch) {
        enabled = !lsMatch.disabled;
      } else {
        const override = enabledOverride.get(dirKey);
        enabled = override !== undefined ? override : !manifest?.disabled;
      }

      plugins.push({
        name,
        displayName,
        dir: dirKey,
        path: pPath,
        realPath: real,
        scopeType: root.scopeType,
        isBuiltin: root.isBuiltin || Boolean(lsMatch?.isBuiltin),
        enabled,
        description: manifest?.description || '',
      });
    }
  }

  return plugins;
}

export function discoverCandidateWorkspaces(paths, savedWorkspaces = []) {
  const candidates = new Map();
  const addPath = (p, source, extra = {}) => {
    if (!p || typeof p !== 'string') return;
    const resolved = resolve(p);
    if (!existsSync(resolved)) return;
    try {
      if (!statSync(resolved).isDirectory()) return;
    } catch {
      return;
    }
    const existing = candidates.get(resolved);
    if (!existing) {
      candidates.set(resolved, {
        path: resolved,
        name: extra.name || basename(resolved) || resolved,
        projectId: extra.projectId || null,
        source,
      });
    } else if (!existing.projectId && extra.projectId) {
      existing.projectId = extra.projectId;
      if (extra.name) existing.name = extra.name;
    }
  };

  for (const w of savedWorkspaces) {
    addPath(w, 'saved');
  }

  // Auto-discover registered Antigravity projects (~/.gemini/config/projects/*.json)
  const projectsDir = join(paths.configDir, 'projects');
  if (existsSync(projectsDir)) {
    for (const entry of safeReaddirWithTypes(projectsDir)) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const proj = safeReadJson(join(projectsDir, entry.name));
      const resources = proj?.projectResources?.resources;
      if (!Array.isArray(resources)) continue;
      for (const r of resources) {
        const folderPath = uriToPath(r?.folderUri);
        if (folderPath) {
          addPath(folderPath, 'project', {
            name: proj?.name || basename(folderPath),
            projectId: proj?.id || null,
          });
        }
      }
    }
  }

  if (existsSync(paths.scratchDir)) {
    for (const entry of safeReaddirWithTypes(paths.scratchDir)) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const full = join(paths.scratchDir, entry.name);
      const hasAgents =
        existsSync(join(full, '.agents')) ||
        existsSync(join(full, '.git')) ||
        existsSync(join(full, 'plugin.json'));
      if (hasAgents) {
        addPath(full, 'scratch');
      }
    }
  }

  return [...candidates.values()];
}

function listSubfiles(skillDir) {
  const subdirs = ['scripts', 'references', 'examples', 'resources', 'assets', 'docs'];
  const files = [];
  for (const sub of subdirs) {
    const dir = join(skillDir, sub);
    if (!existsSync(dir)) continue;
    const stack = [dir];
    while (stack.length && files.length < 40) {
      const cur = stack.pop();
      for (const entry of safeReaddirWithTypes(cur)) {
        const full = join(cur, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.isFile()) {
          files.push(relative(skillDir, full).replace(/\\/g, '/'));
        }
      }
    }
  }
  return files.sort();
}

const INVENTORY_CACHE_TTL_MS = 10_000;
const inventoryCache = new Map();

export function clearInventoryCache() {
  inventoryCache.clear();
}

function makeInventoryCacheKey(options, paths, selectedWorkspace) {
  return JSON.stringify({
    home: paths.home,
    geminiDir: paths.geminiDir,
    configDir: paths.configDir,
    appDataDir: paths.appDataDir,
    ws: selectedWorkspace,
    dataDir: options.dataDir || '',
    skipLs: Boolean(options.skipLs),
    favs: Array.isArray(options.favorites) ? [...options.favorites].sort() : [],
    notes: options.customNotes || {},
    savedWs: Array.isArray(options.savedWorkspaces) ? options.savedWorkspaces : [],
  });
}

export async function scanSkillsInventory(options = {}) {
  const paths = getPaths(options.paths);
  const expandedWorkspace =
    typeof options.workspace === 'string' && options.workspace.trim() ? expandTilde(options.workspace) : '';
  const selectedWorkspace = expandedWorkspace && existsSync(expandedWorkspace) ? resolve(expandedWorkspace) : '';
  const cacheKey = makeInventoryCacheKey(options, paths, selectedWorkspace);
  if (!options.forceRefresh) {
    const cached = inventoryCache.get(cacheKey);
    if (cached && Date.now() - cached.at < INVENTORY_CACHE_TTL_MS) {
      return cached.value;
    }
  }

  const workspaceDirs = selectedWorkspace ? [selectedWorkspace] : [];
  const workspaceUris = workspaceDirs.map(pathToUri);
  const customNotes = options.customNotes || {};
  const favorites = new Set(Array.isArray(options.favorites) ? options.favorites : []);

  const lsPlugins = options.skipLs ? null : await fetchLsPlugins(workspaceUris, { dataDir: options.dataDir });
  const plugins = discoverPlugins(paths, workspaceDirs, lsPlugins);

  // Build ordered scan sources matching Antigravity precedence (highest -> lowest)
  const sources = [];

  for (const w of workspaceDirs) {
    const wsName = basename(w);
    for (const folder of ['.agents', '.agent', '_agents', '_agent']) {
      sources.push({
        dir: join(w, folder, 'skills'),
        scopeType: 'workspace',
        scopeKind: 'workspace',
        scopeDetail: wsName,
        scopeLabel: '项目工作区',
        groupId: `workspace:${w}`,
        groupLabel: `项目：${wsName}`,
        pluginDir: null,
        pluginEnabled: true,
        isBuiltin: false,
      });
    }
    for (const folder of ['.agents', '.agent', '_agents', '_agent']) {
      for (const decl of loadDeclaredManifest(join(w, folder, 'skills.json'), w, w)) {
        sources.push({
          dir: decl.dir,
          declared: decl,
          scopeType: 'workspace',
          scopeKind: 'workspace_declared',
          scopeDetail: wsName,
          scopeLabel: `项目声明 · ${wsName}`,
          groupId: `workspace:${w}`,
          groupLabel: `项目：${wsName}`,
          pluginDir: null,
          pluginEnabled: true,
          isBuiltin: false,
        });
      }
    }
  }

  for (const p of plugins.filter((x) => x.scopeType === 'workspace_plugin')) {
    sources.push({
      dir: join(p.path, 'skills'),
      directSkillDir: existsSync(join(p.path, 'SKILL.md')) ? p.path : null,
      scopeType: 'plugin',
      scopeKind: 'workspace_plugin',
      scopeDetail: p.displayName,
      scopeLabel: `项目插件 · ${p.displayName}`,
      groupId: `plugin:${p.dir}`,
      groupLabel: p.displayName,
      pluginDir: p.dir,
      pluginName: p.name,
      pluginEnabled: p.enabled,
      isBuiltin: false,
    });
  }

  sources.push({
    dir: join(paths.configDir, 'skills'),
    scopeType: 'global',
    scopeKind: 'global',
    scopeDetail: '~/.gemini/config/skills',
    scopeLabel: '全局自定义',
    groupId: 'global',
    groupLabel: '全局技能 (~/.gemini/config/skills)',
    pluginDir: null,
    pluginEnabled: true,
    isBuiltin: false,
  });

  sources.push({
    dir: join(paths.geminiDir, 'skills'),
    scopeType: 'global',
    scopeKind: 'global_gemini',
    scopeDetail: '~/.gemini/skills',
    scopeLabel: '全局技能 (~/.gemini/skills)',
    groupId: 'global',
    groupLabel: '全局技能 (~/.gemini/config/skills)',
    pluginDir: null,
    pluginEnabled: true,
    isBuiltin: false,
  });

  sources.push({
    dir: join(paths.home, '.agents', 'skills'),
    scopeType: 'global',
    scopeKind: 'global_agents',
    scopeDetail: '~/.agents/skills',
    scopeLabel: '全局技能 (~/.agents/skills)',
    groupId: 'global',
    groupLabel: '全局技能 (~/.gemini/config/skills)',
    pluginDir: null,
    pluginEnabled: true,
    isBuiltin: false,
  });

  for (const p of plugins.filter((x) => x.scopeType === 'global_plugin')) {
    sources.push({
      dir: join(p.path, 'skills'),
      directSkillDir: existsSync(join(p.path, 'SKILL.md')) ? p.path : null,
      scopeType: 'plugin',
      scopeKind: 'global_plugin',
      scopeDetail: p.displayName,
      scopeLabel: `插件 · ${p.displayName}`,
      groupId: `plugin:${p.dir}`,
      groupLabel: p.displayName,
      pluginDir: p.dir,
      pluginName: p.name,
      pluginEnabled: p.enabled,
      isBuiltin: false,
    });
  }

  for (const p of plugins.filter((x) => x.scopeType === 'builtin_plugin')) {
    sources.push({
      dir: join(p.path, 'skills'),
      directSkillDir: existsSync(join(p.path, 'SKILL.md')) ? p.path : null,
      scopeType: 'builtin',
      scopeKind: 'builtin_plugin',
      scopeDetail: p.displayName,
      scopeLabel: `内置插件 · ${p.displayName}`,
      groupId: `plugin:${p.dir}`,
      groupLabel: `内置插件 · ${p.displayName}`,
      pluginDir: p.dir,
      pluginName: p.name,
      pluginEnabled: p.enabled,
      isBuiltin: true,
    });
  }

  sources.push({
    dir: join(paths.appDataDir, 'builtin', 'skills'),
    scopeType: 'builtin',
    scopeKind: 'builtin_skills',
    scopeDetail: '',
    scopeLabel: '系统内置 Skill',
    groupId: 'builtin_skills',
    groupLabel: '系统内置 Skill',
    pluginDir: null,
    pluginEnabled: true,
    isBuiltin: true,
  });

  // Global declared skills.json (lowest precedence)
  for (const decl of loadDeclaredManifest(join(paths.configDir, 'skills.json'), paths.configDir, paths.configDir)) {
    sources.push({
      dir: decl.dir,
      declared: decl,
      scopeType: 'global',
      scopeKind: 'global_declared',
      scopeDetail: basename(decl.dir),
      scopeLabel: `全局声明 · ${basename(decl.dir)}`,
      groupId: 'global',
      groupLabel: '全局技能 (~/.gemini/config/skills)',
      pluginDir: null,
      pluginEnabled: true,
      isBuiltin: false,
    });
  }

  const activeByName = new Map(); // skill name -> active item
  const seenSkillFiles = new Set();
  const items = [];

  const processSkillDir = (skillDir, src) => {
    const skillFile = join(skillDir, 'SKILL.md');
    if (!existsSync(skillFile)) return;
    const real = safeRealpath(skillFile);
    if (seenSkillFiles.has(real)) return;
    const fileData = safeReadText(real);
    if (!fileData) return;
    seenSkillFiles.add(real);

    const { meta, body } = parseYamlFrontmatter(fileData.text);
    const name = (typeof meta.name === 'string' && meta.name.trim()) || basename(skillDir);
    const description = typeof meta.description === 'string' ? meta.description.trim() : '';
    const disableSlashCommand = parseBool(meta['disable-slash-command']);
    const disableModelInvocation = parseBool(meta['disable-model-invocation']);

    let status = 'active';
    let overriddenBy = null;
    if (!src.pluginEnabled) {
      status = 'disabled_plugin';
    } else if (activeByName.has(name)) {
      status = 'overridden';
      const winner = activeByName.get(name);
      overriddenBy = {
        name: winner.name,
        scopeLabel: winner.scopeLabel,
        scopeKind: winner.scopeKind,
        scopeDetail: winner.scopeDetail,
        path: winner.path,
      };
    }

    const slashVisible = status === 'active' && !disableSlashCommand;
    const autoModelVisible = status === 'active' && !disableModelInvocation;
    const indexTokens = estTextTokens(`- ${name} (${skillFile}): ${description}`);
    const bodyTokens = estTextTokens(body);

    const zh = resolveZhMetadata(name, description, src.scopeLabel, customNotes);
    const id = `skill:${Buffer.from(real).toString('base64url')}`;

    const item = {
      id,
      kind: 'skill',
      name,
      command: `/${name}`,
      description,
      zhSummary: zh.zhSummary,
      defaultZhSummary: zh.defaultZhSummary,
      hasCustomNote: zh.hasCustomNote,
      category: zh.category,
      categoryKey: zh.categoryKey,
      isNativeZh: zh.isNativeZh,
      scopeType: src.scopeType,
      scopeKind: src.scopeKind,
      scopeDetail: src.scopeDetail || '',
      scopeLabel: src.scopeLabel,
      groupId: src.groupId,
      groupLabel: src.groupLabel,
      pluginDir: src.pluginDir,
      pluginName: src.pluginName || null,
      pluginEnabled: src.pluginEnabled,
      isBuiltin: src.isBuiltin,
      status,
      overriddenBy,
      disableSlashCommand,
      disableModelInvocation,
      slashVisible,
      autoModelVisible,
      indexTokens,
      bodyTokens,
      totalTokens: indexTokens + bodyTokens,
      bytes: fileData.bytes,
      path: real,
      fileUri: pathToUri(real),
      skillDir,
      isFavorite: favorites.has(id) || favorites.has(name),
      icon: meta?.metadata?.icon || null,
    };

    if (status === 'active') {
      activeByName.set(name, item);
    }
    items.push(item);
  };

  for (const src of sources) {
    if (src.directSkillDir) {
      processSkillDir(src.directSkillDir, src);
    }
    for (const entry of safeReaddirWithTypes(src.dir)) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      const skillDir = join(src.dir, entry.name);
      if (src.declared && !passesDeclaredFilters(entry.name, skillDir, src.declared)) continue;
      processSkillDir(skillDir, src);
    }
  }

  // Add built-in native '/' slash commands
  for (const cmd of BUILTIN_SLASH_COMMANDS) {
    const id = `slash:${cmd.name}`;
    const customNote = typeof customNotes?.[cmd.name] === 'string' ? customNotes[cmd.name].trim() : '';
    const sharedSkill = activeByName.get(cmd.name);
    items.push({
      id,
      kind: 'slash_command',
      name: cmd.name,
      command: `/${cmd.name}`,
      description: cmd.description,
      zhSummary: customNote || cmd.zhSummary,
      defaultZhSummary: cmd.zhSummary,
      hasCustomNote: Boolean(customNote),
      category: cmd.category,
      categoryKey: getCategoryKey(cmd.category),
      isNativeZh: false,
      scopeType: 'slash_builtin',
      scopeKind: 'slash_builtin',
      scopeDetail: '',
      scopeLabel: '系统原生 / 指令',
      groupId: 'builtin_slash',
      groupLabel: '系统原生 / 指令',
      pluginDir: null,
      pluginName: null,
      pluginEnabled: true,
      isBuiltin: true,
      status: 'active',
      overriddenBy: null,
      sharedSlashWithSkill: sharedSkill ? sharedSkill.scopeLabel : null,
      sharedSlashWithScopeKind: sharedSkill ? sharedSkill.scopeKind : null,
      sharedSlashWithScopeDetail: sharedSkill ? sharedSkill.scopeDetail : null,
      disableSlashCommand: false,
      disableModelInvocation: false,
      slashVisible: true,
      autoModelVisible: false,
      indexTokens: estTextTokens(`- /${cmd.name}: ${cmd.description}`),
      bodyTokens: 0,
      totalTokens: estTextTokens(`- /${cmd.name}: ${cmd.description}`),
      bytes: 0,
      path: null,
      fileUri: null,
      skillDir: null,
      isFavorite: favorites.has(id) || favorites.has(cmd.name),
      icon: 'terminal',
    });
  }

  const activeItems = items.filter((i) => i.status === 'active');
  const slashItems = activeItems.filter((i) => i.slashVisible);
  const uniqueSlashCommands = new Set(slashItems.map((i) => i.name));
  const inactiveItems = items.filter((i) => i.status !== 'active');

  const stats = {
    totalInstalled: items.length,
    skillsInstalledCount: items.filter((i) => i.kind === 'skill').length,
    builtinSlashCount: items.filter((i) => i.kind === 'slash_command').length,
    activeCount: activeItems.length,
    slashCount: uniqueSlashCommands.size,
    slashEntriesCount: slashItems.length,
    hiddenSlashActiveCount: activeItems.filter((i) => !i.slashVisible).length,
    autoOnlyCount: activeItems.filter((i) => i.kind === 'skill' && !i.slashVisible && i.autoModelVisible).length,
    inactiveCount: inactiveItems.length,
    disabledPluginCount: items.filter((i) => i.status === 'disabled_plugin').length,
    overriddenCount: items.filter((i) => i.status === 'overridden').length,
    totalIndexTokens: activeItems.reduce((acc, i) => acc + i.indexTokens, 0),
    totalBodyTokens: activeItems.reduce((acc, i) => acc + i.bodyTokens, 0),
    pluginsTotal: plugins.length,
    pluginsEnabled: plugins.filter((p) => p.enabled).length,
  };

  const pluginStatsByDir = new Map();
  for (const item of items) {
    if (!item.pluginDir) continue;
    let bucket = pluginStatsByDir.get(item.pluginDir);
    if (!bucket) {
      bucket = { skillCount: 0, activeSkillCount: 0, indexTokens: 0 };
      pluginStatsByDir.set(item.pluginDir, bucket);
    }
    bucket.skillCount++;
    if (item.status === 'active') {
      bucket.activeSkillCount++;
      bucket.indexTokens += item.indexTokens;
    }
  }

  const workspaces = discoverCandidateWorkspaces(paths, options.savedWorkspaces || []);

  const inventory = {
    scannedAt: new Date().toISOString(),
    lsConnected: Array.isArray(lsPlugins),
    bridgeConnected: Boolean(options.dataDir && readBridgeConfig(options.dataDir)?.lsConfigured),
    selectedWorkspace,
    workspaces,
    stats,
    plugins: plugins.map((p) => {
      const ps = pluginStatsByDir.get(p.dir) || { skillCount: 0, activeSkillCount: 0, indexTokens: 0 };
      return {
        name: p.name,
        displayName: p.displayName,
        dir: p.dir,
        enabled: p.enabled,
        isBuiltin: p.isBuiltin,
        scopeType: p.scopeType,
        skillCount: ps.skillCount,
        activeSkillCount: ps.activeSkillCount,
        indexTokens: ps.indexTokens,
      };
    }),
    items,
  };

  inventoryCache.set(cacheKey, { at: Date.now(), value: inventory });
  if (inventoryCache.size > 16) {
    const oldestKey = inventoryCache.keys().next().value;
    if (oldestKey) inventoryCache.delete(oldestKey);
  }

  return inventory;
}

export async function readSkillDetail(id, options = {}) {
  const inventory = await scanSkillsInventory(options);
  const item = inventory.items.find((x) => x.id === id || x.name === id);
  if (!item) return null;

  if (item.kind === 'slash_command') {
    return {
      ...item,
      markdownBody:
        `# /${item.name}\n\n` +
        `> **系统原生斜杠指令**（由 Antigravity 客户端内建提供，无需本地 \`SKILL.md\` 文件）。\n\n` +
        `## 中文导读\n\n${item.zhSummary}\n\n` +
        `## 原始说明\n\n${item.description}\n\n` +
        (item.sharedSlashWithSkill
          ? `> ℹ️ 注意：你安装的 **${item.sharedSlashWithSkill}** 中也存在同名技能 \`/${item.name}\`。\n`
          : ''),
      frontmatter: { name: item.name, description: item.description, kind: 'builtin-slash-command' },
      subfiles: [],
    };
  }

  const fileData = item.path ? safeReadText(item.path, 1024 * 1024) : null;
  const { meta, body } = fileData ? parseYamlFrontmatter(fileData.text) : { meta: {}, body: '' };
  const subfiles = item.skillDir ? listSubfiles(item.skillDir) : [];

  return {
    ...item,
    markdownBody: body,
    frontmatter: meta,
    subfiles,
    customizationUri: item.pluginDir ? `customization://${item.pluginDir}` : null,
  };
}

const MAX_SUBFILE_BYTES = 256 * 1024;

export async function readSkillSubfile(id, relPath, options = {}) {
  if (typeof relPath !== 'string' || !relPath.trim()) {
    return { error: 'Invalid subfile path' };
  }
  const cleanRel = relPath.trim().replace(/\\/g, '/');
  if (cleanRel.startsWith('/') || cleanRel.includes('\0') || cleanRel.split('/').includes('..')) {
    return { error: 'Subfile path traversal is not allowed' };
  }

  const inventory = await scanSkillsInventory(options);
  const item = inventory.items.find((x) => x.id === id || x.name === id);
  if (!item || !item.skillDir) {
    return { error: `Skill not found or has no local directory: ${id}` };
  }

  const realRoot = safeRealpath(item.skillDir);
  const candidate = resolve(realRoot, cleanRel);
  if (!existsSync(candidate)) {
    return { error: `Subfile not found: ${cleanRel}` };
  }
  const realTarget = safeRealpath(candidate);
  const relCheck = relative(realRoot, realTarget).replace(/\\/g, '/');
  if (!relCheck || relCheck.startsWith('..') || isAbsolute(relCheck)) {
    return { error: 'Subfile escapes skill directory' };
  }

  let st;
  try {
    st = statSync(realTarget);
  } catch {
    return { error: `Unable to stat subfile: ${cleanRel}` };
  }
  if (!st.isFile()) {
    return { error: `Subfile is not a regular file: ${cleanRel}` };
  }

  let buf;
  try {
    buf = readFileSync(realTarget);
  } catch {
    return { error: `Unable to read subfile: ${cleanRel}` };
  }

  const sampleLen = Math.min(buf.length, 4096);
  let isBinary = false;
  for (let i = 0; i < sampleLen; i++) {
    if (buf[i] === 0) {
      isBinary = true;
      break;
    }
  }

  const ext = extname(realTarget).toLowerCase().replace(/^\./, '');
  if (isBinary) {
    return {
      id: item.id,
      skillName: item.name,
      relPath: relCheck,
      fullPath: realTarget,
      fileUri: pathToUri(realTarget),
      ext,
      bytes: st.size,
      lines: 0,
      truncated: false,
      isBinary: true,
      content: '',
    };
  }

  const truncated = buf.length > MAX_SUBFILE_BYTES;
  const content = (truncated ? buf.subarray(0, MAX_SUBFILE_BYTES) : buf).toString('utf-8');
  const lines = content ? content.split('\n').length : 0;
  return {
    id: item.id,
    skillName: item.name,
    relPath: relCheck,
    fullPath: realTarget,
    fileUri: pathToUri(realTarget),
    ext,
    bytes: st.size,
    lines,
    truncated,
    isBinary: false,
    content,
  };
}

export async function startConversationWithSkill({ command, userPrompt, workspace, isAutoOnly = false, dataDir }) {
  const cleanCmd = String(command || '').replace(/^\/+/, '').trim();
  const trimmedPrompt = typeof userPrompt === 'string' ? userPrompt.trim() : '';
  const promptText = isAutoOnly
    ? trimmedPrompt
      ? `请使用 ${cleanCmd} 技能：${trimmedPrompt}`
      : `请使用 ${cleanCmd} 技能协助我完成任务`
    : trimmedPrompt
      ? `/${cleanCmd} ${trimmedPrompt}`
      : `/${cleanCmd}`;
  const label = isAutoOnly ? cleanCmd : `/${cleanCmd}`;
  const title = trimmedPrompt ? `${label} · ${trimmedPrompt.slice(0, 36)}` : `${label} · Skill Hub`;

  let matchedProjectId = null;
  if (workspace && typeof workspace === 'string' && workspace.trim()) {
    const resolvedWs = resolve(expandTilde(workspace));
    const candidates = discoverCandidateWorkspaces(getPaths(), []);
    const match = candidates.find((c) => c.path === resolvedWs && c.projectId);
    if (match && match.projectId !== 'outside-of-project') matchedProjectId = match.projectId;
  }

  const projectId =
    matchedProjectId ||
    (process.env.ANTIGRAVITY_PROJECT_ID && process.env.ANTIGRAVITY_PROJECT_ID !== 'outside-of-project'
      ? process.env.ANTIGRAVITY_PROJECT_ID
      : undefined);

  if (process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN) {
    const body = {
      prompt: [{ text: promptText }],
      tags: ['skill-hub'],
      title,
      ...(projectId ? { projectId } : {}),
    };
    const res = await lsPostJson('/product.v1.ConversationService/CreateConversation', body, 3500);
    const convId = res?.id || res?.conversation?.id;
    if (convId) {
      return {
        created: true,
        conversationId: convId,
        promptText,
        title,
      };
    }
  }

  const bridgeCfg = dataDir ? readBridgeConfig(dataDir) : null;
  if (bridgeCfg) {
    const bridgeRes = await bridgeRequest(
      dataDir,
      '/create-conversation',
      'POST',
      { promptText, title, projectId },
      4500
    );
    if (bridgeRes?.created && bridgeRes?.conversationId) {
      return {
        created: true,
        conversationId: bridgeRes.conversationId,
        promptText,
        title: bridgeRes.title || title,
      };
    }
    if (bridgeRes && bridgeRes.reason) {
      return {
        created: false,
        fallbackCopy: true,
        bridgeAvailable: true,
        promptText,
        title,
        reason: bridgeRes.reason,
      };
    }
  }

  return {
    created: false,
    fallbackCopy: true,
    bridgeAvailable: Boolean(bridgeCfg),
    promptText,
    title,
    reason: 'Language Server bridge unavailable in current environment',
  };
}

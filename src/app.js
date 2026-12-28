import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';

const ToggleAuxPaneResultSchema = z
  .object({
    isError: z.boolean().optional(),
  })
  .passthrough();

const CATEGORY_I18N = {
  planning: { zh: '规划与协作', en: 'Planning & Collab' },
  coding: { zh: '代码与架构', en: 'Code & Architecture' },
  ui_context: { zh: '界面与上下文', en: 'UI & Context' },
  system: { zh: '系统与定制', en: 'System & Customization' },
  automation: { zh: '办公与自动化', en: 'Automation & Productivity' },
  devtools: { zh: '浏览器与调试', en: 'Browser & DevTools' },
  firebase: { zh: 'Firebase 云开发', en: 'Firebase Cloud' },
  gemini: { zh: 'Gemini 与多模态', en: 'Gemini & Multimodal' },
  invideo: { zh: 'InVideo 视频工作流', en: 'InVideo Video' },
  custom: { zh: '自定义扩展', en: 'Custom Extensions' },
};

const I18N = {
  zh: {
    title: '技能中心',
    subtitle: '已安装 Skill 与 / 斜杠菜单全景面板',
    pluginsEnabled: (en, tot) => `${en}/${tot} 插件启用`,
    pluginsPanelTitle: '插件状态总览（点击插件可按插件筛选 Skill）',
    pluginsClearFilter: '显示全部插件',
    pluginOn: '已启用',
    pluginOff: '已禁用',
    pluginSkillCount: (act, tot) => `${act}/${tot} Skill`,
    connLiveBridge: '实时 · 桥接在线',
    connLiveLs: '实时 · LS 在线',
    connOffline: '离线磁盘扫描',
    connLiveBridgeTip: '已连接本地 Language Server 与 ls_bridge，插件启停实时同步且支持一键新建对话',
    connLiveLsTip: '已直连本地 Language Server，插件启停状态实时同步',
    connOfflineTip: '当前为本地磁盘只读扫描模式（重启 Antigravity 可激活后台桥接）',
    globalView: '🌐 全局默认视图',
    wsSelectTitle: '切换项目工作区以扫描 .agents/skills',
    wsNotFound: (p) => `目录不存在或不可访问: ${p}`,
    addWorkspace: '+ 添加项目目录',
    removeWorkspace: '移除已保存的项目目录',
    wsPlaceholder: '输入本地项目绝对路径（支持 ~，含 .agents/skills）...',
    confirm: '确认',
    cancel: '取消',
    refresh: '刷新',
    clearSearch: '清空',
    dismiss: '关闭',
    statTotal: '已安装总数',
    statTotalSub: (skills, native) => `Skill ${skills} + 原生 / ${native}`,
    statActive: '当前生效可用',
    statActiveSub: (tok) => `索引常驻 ~${tok} tok`,
    statSlash: '/ 菜单可唤出',
    statSlashSub: (auto) => `另有 ${auto} 项仅后台触发`,
    statInactive: '未启用 / 被覆盖',
    statInactiveSub: (disabled, overridden) => `未启插件 ${disabled} · 覆盖 ${overridden}`,
    searchPlaceholder: '搜索 /指令、中文导读、英文描述、分类或插件名... (按 / 聚焦，↑↓ 切换)',
    sortDefault: '默认排序',
    sortIndexDesc: '常驻 Token ↓',
    sortTotalDesc: '总计 Token ↓',
    sortNameAsc: '名称 A-Z',
    activeCatChip: (label) => `分类: ${label}`,
    activePluginChip: (label) => `插件: ${label}`,
    filterCatTitle: '点击按此分类筛选',
    groupMode: '按来源分组',
    flatMode: '平铺列表',
    filterAll: '全部',
    filterActive: '当前生效',
    filterSlash: '/ 菜单可唤出',
    filterFav: '星标收藏',
    filterPlugin: '插件技能',
    filterGlobal: '全局技能',
    filterWorkspace: '项目技能',
    filterBuiltin: '系统内置',
    filterAuto: '仅后台自动调用',
    filterInactive: '未启用/被覆盖',
    backToList: '← 返回列表',
    copyShort: '复制',
    copyCode: '复制代码',
    copyCmd: '复制 /指令',
    copyPrompt: '复制指令',
    copied: '已复制',
    copyFailed: '复制失败，请手动选中复制',
    star: '收藏置顶',
    unstar: '取消收藏',
    editNote: '自定义中文备注',
    saveNote: '保存备注',
    resetNote: '恢复默认',
    attachChat: '挂载到当前对话',
    sendToChat: '发送到当前对话',
    newChat: '以此 Skill 新建对话',
    openSource: '侧栏打开源文件',
    copySourcePath: '复制源文件路径',
    zhGuideLabel: '中文用途导读',
    origDescLabel: '原始 / 菜单说明',
    subfilesLabel: '附属目录文件（点击预览）',
    subfileLoading: '正在读取附属文件...',
    subfileBinary: '该文件为二进制内容，暂不支持文本预览。',
    subfileTruncated: '文件较大，仅展示前 256 KB 内容。',
    subfileLines: (n, kb) => `${n} 行 · ${kb}`,
    subfileCopy: '复制内容',
    subfileOpen: '侧栏打开',
    subfileLoadFailed: (msg) => `读取附属文件失败: ${msg}`,
    markdownLabel: '完整 SKILL.md 正文',
    tokIndex: '常驻索引 Token',
    tokBody: '按需正文 Token',
    tokTotal: '激活总计 Token',
    autoOnlyBadge: '仅后台触发',
    autoModelBadge: 'AI 自动发现',
    customNoteBadge: '自定义备注',
    slashBadge: '/ 可唤出',
    disabledBadge: '所属插件未启用',
    overriddenBadge: '已被高优先级覆盖',
    activeBadge: '已生效',
    disabledBanner: (pluginName) =>
      `此 Skill 属于插件 <code>${pluginName}</code>，目前处于关闭状态，因此不会出现在 <code>/</code> 菜单中。可在客户端左侧 <strong>Plugins → Installed</strong> 中开启后生效。`,
    overriddenBanner: (scopeLabel, path) =>
      `存在同名的高优先级生效 Skill（来源：<strong>${scopeLabel}</strong>，路径：<code>${path}</code>），当前条目已被屏蔽。`,
    sharedSlashTitle: '同名斜杠指令',
    sharedSlashBanner: (scopeLabel, cmd) =>
      `当前环境同时安装了 <strong>${scopeLabel}</strong> 中的 <code>${cmd}</code>。`,
    inactiveComposerWarn: '注意：此 Skill 当前未启用或已被覆盖，新对话可能不会按预期加载它。',
    autoOnlyComposerHint: '此 Skill 未注册 / 斜杠菜单，将自动改用自然语言提示词唤起。',
    empty: '没有匹配当前筛选条件的 Skill',
    selectPrompt: '请在左侧选择一个 Skill 查看详情',
    promptPlaceholder: '输入你想配合此 Skill 执行的任务说明（可留空）...',
    sendNow: '立即发送',
    sending: '发送中...',
    createNow: '新建并发送',
    creating: '创建中...',
    noBody: '暂无 Markdown 正文。',
    loadingDetail: '正在读取完整 SKILL.md...',
    refreshedToast: '已刷新最新 Skill 清单',
    refreshFailed: (msg) => `刷新失败: ${msg}`,
    saveFailed: (msg) => `保存失败: ${msg}`,
    detailLoadFailed: (msg) => `加载详情失败: ${msg}`,
    attachedToast: (cmd) => `已挂载 ${cmd} 到下一条消息上下文`,
    attachFailed: (msg) => `挂载失败: ${msg}`,
    sentToast: (cmd) => `已发送 ${cmd} 到当前对话`,
    newChatSuccessTitle: '已创建新对话',
    newChatSuccessBody: '新对话已加入左侧对话列表，可直接切换查看执行进度。',
    newChatIdLabel: '会话 ID',
    newChatFallbackTitle: '未能自动创建新对话',
    newChatFallbackBody:
      '当前视图暂时无法直连本地对话服务（升级插件后请重启一次 Antigravity 以启动后台桥接服务，或改用右侧分栏打开技能中心）。请点击下方按钮复制指令后粘贴到新对话：',
    fallbackPathTitle: '当前视图不支持分栏打开文件',
    fallbackPathBody: '可点击下方按钮复制源文件路径：',
  },
  en: {
    title: 'Skill Hub',
    subtitle: 'Installed & Active Skills + Slash Commands',
    pluginsEnabled: (en, tot) => `${en}/${tot} plugins on`,
    pluginsPanelTitle: 'Installed Plugins (click a plugin to filter its skills)',
    pluginsClearFilter: 'Show All Plugins',
    pluginOn: 'Enabled',
    pluginOff: 'Disabled',
    pluginSkillCount: (act, tot) => `${act}/${tot} skills`,
    connLiveBridge: 'Live · LS + Bridge',
    connLiveLs: 'Live · LS',
    connOffline: 'Disk Scan',
    connLiveBridgeTip: 'Connected to local Language Server & ls_bridge for live plugin status and new-chat launch',
    connLiveLsTip: 'Connected directly to local Language Server for live plugin status',
    connOfflineTip: 'Read-only local disk scan mode (restart Antigravity to activate the background bridge)',
    globalView: '🌐 Global Default',
    wsSelectTitle: 'Switch project workspace to scan .agents/skills',
    wsNotFound: (p) => `Directory not found or inaccessible: ${p}`,
    addWorkspace: '+ Add Project',
    removeWorkspace: 'Remove saved project directory',
    wsPlaceholder: 'Absolute path to project (~ supported, with .agents/skills)...',
    confirm: 'Add',
    cancel: 'Cancel',
    refresh: 'Refresh',
    clearSearch: 'Clear',
    dismiss: 'Close',
    statTotal: 'Total Installed',
    statTotalSub: (skills, native) => `${skills} skills + ${native} built-in /`,
    statActive: 'Active Now',
    statActiveSub: (tok) => `Index ~${tok} tok`,
    statSlash: '/ Menu Visible',
    statSlashSub: (auto) => `${auto} auto-only in background`,
    statInactive: 'Disabled / Shadowed',
    statInactiveSub: (disabled, overridden) => `${disabled} disabled · ${overridden} shadowed`,
    searchPlaceholder: 'Search /command, guide, description, category, or plugin... (/ to focus, ↑↓ to navigate)',
    sortDefault: 'Default Sort',
    sortIndexDesc: 'Index Tokens ↓',
    sortTotalDesc: 'Total Tokens ↓',
    sortNameAsc: 'Name A-Z',
    activeCatChip: (label) => `Category: ${label}`,
    activePluginChip: (label) => `Plugin: ${label}`,
    filterCatTitle: 'Filter by this category',
    groupMode: 'Grouped',
    flatMode: 'Flat List',
    filterAll: 'All',
    filterActive: 'Active',
    filterSlash: '/ Menu',
    filterFav: 'Starred',
    filterPlugin: 'Plugins',
    filterGlobal: 'Global',
    filterWorkspace: 'Project',
    filterBuiltin: 'Built-in',
    filterAuto: 'Auto-only',
    filterInactive: 'Inactive',
    backToList: '← Back to list',
    copyShort: 'Copy',
    copyCode: 'Copy',
    copyCmd: 'Copy /cmd',
    copyPrompt: 'Copy Prompt',
    copied: 'Copied',
    copyFailed: 'Copy failed — please select and copy manually',
    star: 'Star',
    unstar: 'Unstar',
    editNote: 'Edit Note',
    saveNote: 'Save Note',
    resetNote: 'Reset',
    attachChat: 'Attach to Chat',
    sendToChat: 'Send to Chat',
    newChat: 'New Chat with Skill',
    openSource: 'Open Source File',
    copySourcePath: 'Copy Source Path',
    zhGuideLabel: 'Chinese Guide / Summary',
    origDescLabel: 'Original / Menu Description',
    subfilesLabel: 'Bundled Files (click to preview)',
    subfileLoading: 'Loading bundled file...',
    subfileBinary: 'Binary file — inline text preview is not available.',
    subfileTruncated: 'Large file — showing first 256 KB only.',
    subfileLines: (n, kb) => `${n} lines · ${kb}`,
    subfileCopy: 'Copy Content',
    subfileOpen: 'Open in Side Pane',
    subfileLoadFailed: (msg) => `Failed to load subfile: ${msg}`,
    markdownLabel: 'Full SKILL.md Content',
    tokIndex: 'Index Tokens',
    tokBody: 'Body Tokens',
    tokTotal: 'Total Active',
    autoOnlyBadge: 'Auto-only',
    autoModelBadge: 'Auto-discover',
    customNoteBadge: 'Custom Note',
    slashBadge: '/ Menu',
    disabledBadge: 'Plugin Disabled',
    overriddenBadge: 'Overridden',
    activeBadge: 'Active',
    disabledBanner: (pluginName) =>
      `This skill belongs to plugin <code>${pluginName}</code>, which is currently disabled and hidden from the <code>/</code> menu. Enable it under <strong>Plugins → Installed</strong>.`,
    overriddenBanner: (scopeLabel, path) =>
      `Shadowed by a higher-precedence active skill (source: <strong>${scopeLabel}</strong>, path: <code>${path}</code>).`,
    sharedSlashTitle: 'Shared slash command',
    sharedSlashBanner: (scopeLabel, cmd) =>
      `Your environment also defines <code>${cmd}</code> in <strong>${scopeLabel}</strong>.`,
    inactiveComposerWarn: 'Note: This skill is currently disabled or overridden, so a new chat may not load it.',
    autoOnlyComposerHint: 'This skill has no / slash entry; a natural-language prompt will be used instead.',
    empty: 'No skills match your current search or filter.',
    selectPrompt: 'Select a skill on the left to inspect details',
    promptPlaceholder: 'Optional task prompt to send with this skill...',
    sendNow: 'Send',
    sending: 'Sending...',
    createNow: 'Start Chat',
    creating: 'Creating...',
    noBody: 'No markdown body.',
    loadingDetail: 'Loading full SKILL.md...',
    refreshedToast: 'Inventory refreshed',
    refreshFailed: (msg) => `Refresh failed: ${msg}`,
    saveFailed: (msg) => `Save failed: ${msg}`,
    detailLoadFailed: (msg) => `Failed to load detail: ${msg}`,
    attachedToast: (cmd) => `Attached ${cmd} to next message context`,
    attachFailed: (msg) => `Attach failed: ${msg}`,
    sentToast: (cmd) => `Sent ${cmd} to current chat`,
    newChatSuccessTitle: 'New chat created',
    newChatSuccessBody: 'The conversation has been added to your sidebar list.',
    newChatIdLabel: 'Conversation ID',
    newChatFallbackTitle: 'Could not auto-create conversation',
    newChatFallbackBody:
      'Unable to reach the local conversation service from this view (restart Antigravity once after upgrading to launch the background bridge, or open Skill Hub in the right side pane). Copy the prompt below into a new chat:',
    fallbackPathTitle: 'Side pane preview unavailable here',
    fallbackPathBody: 'Click below to copy the source file path:',
  },
};

const state = {
  payload: null,
  query: '',
  filter: 'all',
  categoryFilter: '',
  pluginFilter: '',
  sortBy: 'default', // default | index_desc | total_desc | name_asc
  viewMode: 'grouped', // grouped | flat
  collapsedGroups: new Set(),
  selectedId: null,
  mobileDetailOpen: false,
  detailCache: new Map(),
  detailReqSeq: 0,
  loadingDetail: false,
  subfileCache: new Map(),
  activeSubfile: null, // { skillId, relPath, loading, data, error }
  showWsAdder: false,
  showPluginsPanel: false,
  showNoteEditor: false,
  showChatComposer: null, // 'send' | 'new_chat' | null
  composerSubmitting: false,
  chatBanner: null, // { type: 'success' | 'fallback' | 'fallback_path', promptText?, conversationId?, reason? }
  toastTimer: null,
  toastText: '',
  lang: 'zh',
  caps: {},
};

const app = new App({ name: 'Skill Hub', version: '1.2.0' }, {});

function t(key, ...args) {
  const entry = (I18N[state.lang] || I18N.zh)[key];
  if (typeof entry === 'function') return entry(...args);
  return entry ?? key;
}

function getCategoryLabel(itemOrKey) {
  const key = typeof itemOrKey === 'string' ? itemOrKey : itemOrKey?.categoryKey;
  if (key && CATEGORY_I18N[key]) {
    return CATEGORY_I18N[key][state.lang] || CATEGORY_I18N[key].zh;
  }
  return typeof itemOrKey === 'object' && itemOrKey?.category ? itemOrKey.category : String(itemOrKey || '');
}

function formatScopeLabel(kind, detail, fallback) {
  if (state.lang !== 'en') return fallback || detail || '';
  switch (kind) {
    case 'workspace':
      return detail ? `Project · ${detail}` : 'Project Workspace';
    case 'workspace_declared':
      return detail ? `Project Declared · ${detail}` : 'Project Declared';
    case 'workspace_plugin':
      return detail ? `Project Plugin · ${detail}` : 'Project Plugin';
    case 'global':
      return 'Global Custom (~/.gemini/config/skills)';
    case 'global_gemini':
      return 'Global (~/.gemini/skills)';
    case 'global_agents':
      return 'Global (~/.agents/skills)';
    case 'global_declared':
      return detail ? `Global Declared · ${detail}` : 'Global Declared';
    case 'global_plugin':
      return detail ? `Plugin · ${detail}` : 'Plugin';
    case 'builtin_plugin':
      return detail ? `Built-in Plugin · ${detail}` : 'Built-in Plugin';
    case 'builtin_skills':
      return 'Built-in Skill';
    case 'slash_builtin':
      return 'Built-in / Command';
    default:
      return fallback || '';
  }
}

function formatGroupLabel(groupId, sampleItem) {
  if (state.lang !== 'en') return sampleItem.groupLabel;
  if (groupId === 'global') return 'Global Skills (~/.gemini/config/skills & ~/.gemini/skills)';
  if (groupId === 'builtin_skills') return 'Built-in System Skills';
  if (groupId === 'builtin_slash') return 'Built-in / Slash Commands';
  if (groupId.startsWith('workspace:')) return `Project: ${sampleItem.scopeDetail || groupId.slice(10)}`;
  if (sampleItem.scopeKind === 'builtin_plugin') return `Built-in Plugin · ${sampleItem.scopeDetail || sampleItem.pluginName || ''}`;
  return sampleItem.scopeDetail || sampleItem.pluginName || sampleItem.groupLabel;
}

function formatBytes(n) {
  if (!n || n < 0) return '0 B';
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTokens(n) {
  if (!n || n < 0) return '0';
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function buildSkillPrompt(item, promptVal) {
  const trimmed = String(promptVal || '').trim();
  if (!item.slashVisible) {
    if (state.lang === 'en') {
      return trimmed
        ? `Please use the ${item.name} skill: ${trimmed}`
        : `Please use the ${item.name} skill to help me with a task.`;
    }
    return trimmed ? `请使用 ${item.name} 技能：${trimmed}` : `请使用 ${item.name} 技能协助我完成任务`;
  }
  return trimmed ? `${item.command} ${trimmed}` : item.command;
}

function showToast(text) {
  state.toastText = text;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  renderToastOnly();
  state.toastTimer = setTimeout(() => {
    state.toastText = '';
    renderToastOnly();
  }, 2400);
}

function renderToastOnly() {
  let el = document.getElementById('sh-toast');
  if (!state.toastText) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'sh-toast';
    el.className = 'sh-toast';
    document.body.appendChild(el);
  }
  el.textContent = state.toastText;
}

async function copyText(text, label) {
  const display = label || text;
  let ok = false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ok = Boolean(document.execCommand && document.execCommand('copy'));
      ta.remove();
    } catch {
      ok = false;
    }
  }
  if (ok) {
    showToast(`${t('copied')}: ${display}`);
  } else {
    showToast(t('copyFailed'));
  }
  return ok;
}

function renderInlineMd(raw) {
  const codeSpans = [];
  let s = String(raw ?? '').replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeSpans.push(`<code>${escapeHtml(code)}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });
  s = escapeHtml(s);
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const clean = href.replace(/&amp;/g, '&');
    if (/^https?:\/\//i.test(clean)) {
      return `<a href="${escapeHtml(clean)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
    return `<code>${label}</code>`;
  });
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)] || '');
  return s;
}

function renderCodeBlock(codeText, lang) {
  const langLabel = lang ? escapeHtml(lang) : '';
  return `<div class="sh-pre-wrap"><div class="sh-pre-bar"><span class="sh-pre-lang">${langLabel}</span><button type="button" class="sh-pre-copy" data-copy-code="1">${escapeHtml(t('copyCode'))}</button></div><pre><code>${escapeHtml(codeText)}</code></pre></div>`;
}

function renderSafeMarkdown(md) {
  if (!md || !md.trim()) return `<p class="sh-empty">${escapeHtml(t('noBody'))}</p>`;
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false;
  let codeLang = '';
  let codeLines = [];
  let listType = null;
  let inTable = false;
  let quoteLines = [];

  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };
  const closeTable = () => {
    if (inTable) {
      out.push('</tbody></table>');
      inTable = false;
    }
  };
  const closeQuote = () => {
    if (quoteLines.length) {
      out.push(`<blockquote>${quoteLines.map(renderInlineMd).join('<br />')}</blockquote>`);
      quoteLines = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      closeList();
      closeTable();
      closeQuote();
      if (!inCode) {
        inCode = true;
        codeLang = line.trim().slice(3).trim();
        codeLines = [];
      } else {
        inCode = false;
        out.push(renderCodeBlock(codeLines.join('\n'), codeLang));
        codeLang = '';
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      closeTable();
      closeQuote();
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      closeList();
      closeTable();
      closeQuote();
      out.push('<hr />');
      continue;
    }

    // Table row
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeList();
      closeQuote();
      const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
      if (!inTable && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
        out.push('<table><thead><tr>');
        for (const c of cells) out.push(`<th>${renderInlineMd(c)}</th>`);
        out.push('</tr></thead><tbody>');
        inTable = true;
        i++; // skip separator
        continue;
      }
      if (inTable) {
        out.push('<tr>');
        for (const c of cells) out.push(`<td>${renderInlineMd(c)}</td>`);
        out.push('</tr>');
        continue;
      }
    } else {
      closeTable();
    }

    const hMatch = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      closeList();
      closeQuote();
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${renderInlineMd(hMatch[2])}</h${lvl}>`);
      continue;
    }

    if (trimmed.startsWith('>')) {
      closeList();
      quoteLines.push(trimmed.replace(/^>\s?/, ''));
      continue;
    } else {
      closeQuote();
    }

    const ulMatch = /^[-*+]\s+(.+)$/.exec(trimmed);
    if (ulMatch) {
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        out.push('<ul>');
      }
      out.push(`<li>${renderInlineMd(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (olMatch) {
      if (listType !== 'ol') {
        closeList();
        listType = 'ol';
        out.push('<ol>');
      }
      out.push(`<li>${renderInlineMd(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${renderInlineMd(trimmed)}</p>`);
  }

  if (inCode) {
    out.push(renderCodeBlock(codeLines.join('\n'), codeLang));
  }
  closeQuote();
  closeList();
  closeTable();
  return out.join('\n');
}

function getFilteredItems() {
  const items = state.payload?.items || [];
  const q = state.query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    switch (state.filter) {
      case 'active':
        if (item.status !== 'active') return false;
        break;
      case 'slash':
        if (!item.slashVisible) return false;
        break;
      case 'favorites':
        if (!item.isFavorite) return false;
        break;
      case 'plugin':
        if (item.scopeType !== 'plugin') return false;
        break;
      case 'global':
        if (item.scopeType !== 'global') return false;
        break;
      case 'workspace':
        if (item.scopeType !== 'workspace') return false;
        break;
      case 'builtin':
        if (item.scopeType !== 'builtin' && item.scopeType !== 'slash_builtin') return false;
        break;
      case 'auto':
        if (!(item.status === 'active' && !item.slashVisible && item.autoModelVisible)) return false;
        break;
      case 'inactive':
        if (item.status === 'active') return false;
        break;
      default:
        break;
    }

    if (state.categoryFilter && item.categoryKey !== state.categoryFilter) {
      return false;
    }

    if (state.pluginFilter && item.pluginDir !== state.pluginFilter) {
      return false;
    }

    if (!q) return true;
    const catEn = item.categoryKey && CATEGORY_I18N[item.categoryKey] ? CATEGORY_I18N[item.categoryKey].en : '';
    const scopeEn = formatScopeLabel(item.scopeKind, item.scopeDetail, item.scopeLabel);
    const hay = `${item.name} ${item.command} ${item.zhSummary} ${item.description} ${item.category} ${catEn} ${item.scopeLabel} ${scopeEn} ${item.pluginName || ''}`.toLowerCase();
    return hay.includes(q);
  });

  filtered.sort((a, b) => {
    if (state.sortBy === 'index_desc') {
      if (b.indexTokens !== a.indexTokens) return b.indexTokens - a.indexTokens;
      return a.name.localeCompare(b.name);
    }
    if (state.sortBy === 'total_desc') {
      if (b.totalTokens !== a.totalTokens) return b.totalTokens - a.totalTokens;
      return a.name.localeCompare(b.name);
    }
    if (state.sortBy === 'name_asc') {
      return a.name.localeCompare(b.name);
    }
    if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
    const aAct = a.status === 'active' ? 0 : 1;
    const bAct = b.status === 'active' ? 0 : 1;
    if (aAct !== bAct) return aAct - bAct;
    return a.name.localeCompare(b.name);
  });

  return filtered;
}

function getOrderedVisibleItems() {
  const filtered = getFilteredItems();
  if (state.viewMode === 'flat' || state.sortBy !== 'default') return filtered;
  const groups = new Map();
  for (const item of filtered) {
    if (!groups.has(item.groupId)) groups.set(item.groupId, []);
    groups.get(item.groupId).push(item);
  }
  const ordered = [];
  for (const [gid, list] of groups.entries()) {
    if (!state.collapsedGroups.has(gid)) {
      ordered.push(...list);
    }
  }
  return ordered;
}

function computeFilterCounts() {
  const items = state.payload?.items || [];
  return {
    all: items.length,
    active: items.filter((i) => i.status === 'active').length,
    slash: items.filter((i) => i.slashVisible).length,
    favorites: items.filter((i) => i.isFavorite).length,
    plugin: items.filter((i) => i.scopeType === 'plugin').length,
    global: items.filter((i) => i.scopeType === 'global').length,
    workspace: items.filter((i) => i.scopeType === 'workspace').length,
    builtin: items.filter((i) => i.scopeType === 'builtin' || i.scopeType === 'slash_builtin').length,
    auto: items.filter((i) => i.status === 'active' && !i.slashVisible && i.autoModelVisible).length,
    inactive: items.filter((i) => i.status !== 'active').length,
  };
}

async function fetchSkillDetail(id) {
  if (!id || state.detailCache.has(id)) return;
  const reqSeq = ++state.detailReqSeq;
  state.loadingDetail = true;
  renderDetailOnly();
  try {
    const res = await app.callServerTool({
      name: 'skill_hub_get_detail',
      arguments: {
        id,
        workspace: state.payload?.selectedWorkspace || '',
      },
    });
    if (res?.structuredContent) {
      state.detailCache.set(id, res.structuredContent);
    }
  } catch (err) {
    if (state.selectedId === id) {
      showToast(t('detailLoadFailed', err?.message || err));
    }
  } finally {
    if (state.detailReqSeq === reqSeq) {
      state.loadingDetail = false;
    }
    if (state.selectedId === id) {
      renderDetailOnly();
    }
  }
}

async function openSubfilePreview(skillId, relPath) {
  if (!skillId || !relPath) return;
  if (state.activeSubfile && state.activeSubfile.skillId === skillId && state.activeSubfile.relPath === relPath) {
    state.activeSubfile = null;
    renderDetailOnly();
    return;
  }
  const cacheKey = `${skillId}::${relPath}`;
  if (state.subfileCache.has(cacheKey)) {
    state.activeSubfile = {
      skillId,
      relPath,
      loading: false,
      data: state.subfileCache.get(cacheKey),
      error: null,
    };
    renderDetailOnly();
    return;
  }

  state.activeSubfile = { skillId, relPath, loading: true, data: null, error: null };
  renderDetailOnly();
  try {
    const res = await app.callServerTool({
      name: 'skill_hub_read_subfile',
      arguments: {
        id: skillId,
        relPath,
        workspace: state.payload?.selectedWorkspace || '',
      },
    });
    if (res?.isError || res?.structuredContent?.error) {
      const msg = res?.structuredContent?.error || 'Read failed';
      if (state.activeSubfile?.skillId === skillId && state.activeSubfile?.relPath === relPath) {
        state.activeSubfile = { skillId, relPath, loading: false, data: null, error: msg };
        renderDetailOnly();
      }
      showToast(t('subfileLoadFailed', msg));
      return;
    }
    if (res?.structuredContent) {
      state.subfileCache.set(cacheKey, res.structuredContent);
      if (state.activeSubfile?.skillId === skillId && state.activeSubfile?.relPath === relPath) {
        state.activeSubfile = { skillId, relPath, loading: false, data: res.structuredContent, error: null };
        renderDetailOnly();
      }
    }
  } catch (err) {
    const msg = err?.message || String(err);
    if (state.activeSubfile?.skillId === skillId && state.activeSubfile?.relPath === relPath) {
      state.activeSubfile = { skillId, relPath, loading: false, data: null, error: msg };
      renderDetailOnly();
    }
    showToast(t('subfileLoadFailed', msg));
  }
}

async function selectSkill(id, openMobile = false) {
  const changed = state.selectedId !== id;
  state.selectedId = id;
  state.showNoteEditor = false;
  state.showChatComposer = null;
  state.composerSubmitting = false;
  if (changed) {
    state.chatBanner = null;
    state.activeSubfile = null;
  }

  if (openMobile) {
    state.mobileDetailOpen = true;
    render();
  } else {
    // Update selected card highlight in-place to preserve list scroll position
    const listPane = document.getElementById('sh-list-pane');
    if (listPane) {
      listPane.querySelectorAll('.sh-card.is-selected').forEach((el) => el.classList.remove('is-selected'));
      listPane.querySelectorAll('.sh-card[data-skill-id]').forEach((el) => {
        if (el.dataset.skillId === id) el.classList.add('is-selected');
      });
      renderDetailOnly();
      const detailPane = document.getElementById('sh-detail-pane');
      if (detailPane && changed) detailPane.scrollTop = 0;
    } else {
      render();
    }
  }
  await fetchSkillDetail(id);
}

async function callStateMutation(args) {
  try {
    const res = await app.callServerTool({
      name: 'skill_hub_update_state',
      arguments: args,
    });
    if (res?.structuredContent) {
      if (res.structuredContent.workspaceErrorPath) {
        showToast(t('wsNotFound', res.structuredContent.workspaceErrorPath));
      } else if (res.structuredContent.workspaceError) {
        showToast(res.structuredContent.workspaceError);
      }
      state.payload = res.structuredContent;
      state.detailCache.clear();
      state.subfileCache.clear();
      if (state.payload?.state?.uiLang) {
        state.lang = state.payload.state.uiLang;
      }
      if (state.selectedId && !(state.payload.items || []).some((x) => x.id === state.selectedId)) {
        state.selectedId = null;
        state.chatBanner = null;
        state.activeSubfile = null;
      }
      render();
      if (state.selectedId) {
        void fetchSkillDetail(state.selectedId);
      }
    }
  } catch (err) {
    showToast(t('saveFailed', err?.message || err));
  }
}

async function refreshInventory(workspaceOverride) {
  try {
    const ws = workspaceOverride !== undefined ? workspaceOverride : state.payload?.selectedWorkspace || '';
    const res = await app.callServerTool({
      name: 'skill_hub_refresh',
      arguments: { workspace: ws },
    });
    if (res?.structuredContent) {
      state.payload = res.structuredContent;
      state.detailCache.clear();
      state.subfileCache.clear();
      state.activeSubfile = null;
      if (!state.selectedId || !(state.payload.items || []).some((x) => x.id === state.selectedId)) {
        const filtered = getFilteredItems();
        state.selectedId = filtered[0]?.id || null;
      }
      render();
      showToast(t('refreshedToast'));
      if (state.selectedId) {
        void fetchSkillDetail(state.selectedId);
      }
    }
  } catch (err) {
    showToast(t('refreshFailed', err?.message || err));
  }
}

function renderCardHtml(item) {
  const isSelected = item.id === state.selectedId;
  const isInactive = item.status !== 'active';
  const cmdClass = isInactive ? 'is-disabled' : !item.slashVisible ? 'is-auto' : '';
  const cmdLabel = item.slashVisible ? item.command : `${item.name} (${t('autoOnlyBadge')})`;
  const catLabel = getCategoryLabel(item);
  const scopeText = formatScopeLabel(item.scopeKind, item.scopeDetail, item.scopeLabel);

  let statusBadge = '';
  if (item.status === 'disabled_plugin') {
    statusBadge = `<span class="sh-badge sh-badge-amber">${escapeHtml(t('disabledBadge'))}</span>`;
  } else if (item.status === 'overridden') {
    statusBadge = `<span class="sh-badge sh-badge-amber">${escapeHtml(t('overriddenBadge'))}</span>`;
  } else if (item.slashVisible) {
    statusBadge = `<span class="sh-badge sh-badge-green">${escapeHtml(t('slashBadge'))}</span>`;
  } else {
    statusBadge = `<span class="sh-badge sh-badge-purple">${escapeHtml(t('autoOnlyBadge'))}</span>`;
  }

  return `
    <div class="sh-card ${isSelected ? 'is-selected' : ''} ${isInactive ? 'is-inactive' : ''}" data-skill-id="${escapeHtml(item.id)}">
      <div class="sh-card-top">
        <div class="sh-card-left">
          <span class="sh-cmd ${cmdClass}">${escapeHtml(cmdLabel)}</span>
          <button type="button" class="sh-badge sh-badge-blue sh-badge-clickable" data-cat-filter="${escapeHtml(item.categoryKey || '')}" title="${escapeHtml(t('filterCatTitle'))}">${escapeHtml(catLabel)}</button>
          ${statusBadge}
        </div>
        <div class="sh-card-actions">
          <button class="sh-star-btn ${item.isFavorite ? 'is-fav' : ''}" data-star-id="${escapeHtml(item.id)}" title="${escapeHtml(item.isFavorite ? t('unstar') : t('star'))}">
            ${item.isFavorite ? '★' : '☆'}
          </button>
          <button class="sh-btn sh-btn-sm" data-copy-skill-id="${escapeHtml(item.id)}">${escapeHtml(t('copyShort'))}</button>
        </div>
      </div>
      <div class="sh-card-zh">${escapeHtml(item.zhSummary)}</div>
      <div class="sh-card-desc">${escapeHtml(item.description || '—')}</div>
      <div class="sh-card-foot">
        <span>${escapeHtml(scopeText)}</span>
        <span>~${formatTokens(item.indexTokens)} / ${formatTokens(item.totalTokens)} tok</span>
      </div>
    </div>
  `;
}

function renderListHtml(filtered) {
  if (!filtered.length) {
    return `<div class="sh-empty">${escapeHtml(t('empty'))}</div>`;
  }

  if (state.viewMode === 'flat' || state.sortBy !== 'default') {
    return filtered.map(renderCardHtml).join('');
  }

  const groups = new Map();
  for (const item of filtered) {
    if (!groups.has(item.groupId)) {
      groups.set(item.groupId, { id: item.groupId, label: formatGroupLabel(item.groupId, item), items: [] });
    }
    groups.get(item.groupId).items.push(item);
  }

  return [...groups.values()]
    .map((g) => {
      const collapsed = state.collapsedGroups.has(g.id);
      const activeCnt = g.items.filter((i) => i.status === 'active').length;
      return `
        <div>
          <div class="sh-group-header" data-group-toggle="${escapeHtml(g.id)}">
            <span>${collapsed ? '▶' : '▼'} ${escapeHtml(g.label)}</span>
            <span class="sh-group-meta">${activeCnt}/${g.items.length}</span>
          </div>
          ${collapsed ? '' : `<div class="sh-group-items" style="margin-top:6px;">${g.items.map(renderCardHtml).join('')}</div>`}
        </div>
      `;
    })
    .join('');
}

function renderChatBannerHtml() {
  const b = state.chatBanner;
  if (!b) return '';
  if (b.type === 'success') {
    const idLine = b.conversationId
      ? `<div class="sh-banner-meta">${escapeHtml(t('newChatIdLabel'))}: <code>${escapeHtml(b.conversationId)}</code></div>`
      : '';
    return `
      <div class="sh-banner sh-banner-success" id="sh-chat-banner">
        <div class="sh-banner-head">
          <strong>✅ ${escapeHtml(t('newChatSuccessTitle'))}</strong>
          <button type="button" id="sh-banner-dismiss" class="sh-banner-dismiss" title="${escapeHtml(t('dismiss'))}">✕</button>
        </div>
        <div>${escapeHtml(t('newChatSuccessBody'))}</div>
        ${idLine}
      </div>
    `;
  }
  const isPath = b.type === 'fallback_path';
  const title = isPath ? t('fallbackPathTitle') : t('newChatFallbackTitle');
  const body = isPath ? t('fallbackPathBody') : t('newChatFallbackBody');
  const copyBtnLabel = isPath ? t('copySourcePath') : t('copyPrompt');
  return `
    <div class="sh-banner sh-banner-warn" id="sh-chat-banner">
      <div class="sh-banner-head">
        <strong>ℹ️ ${escapeHtml(title)}</strong>
        <button type="button" id="sh-banner-dismiss" class="sh-banner-dismiss" title="${escapeHtml(t('dismiss'))}">✕</button>
      </div>
      <div>${escapeHtml(body)}</div>
      <div class="sh-fallback-copy-row">
        <input id="sh-fallback-input" class="sh-input" type="text" readonly value="${escapeHtml(b.promptText || '')}" />
        <button type="button" id="sh-fallback-copy-btn" class="sh-btn sh-btn-primary">📋 ${escapeHtml(copyBtnLabel)}</button>
      </div>
    </div>
  `;
}

function renderDetailHtml() {
  const item = (state.payload?.items || []).find((x) => x.id === state.selectedId);
  if (!item) {
    return `<div class="sh-empty">${escapeHtml(t('selectPrompt'))}</div>`;
  }

  const detail = state.detailCache.get(item.id);
  const canMessage = Boolean(state.caps?.message);
  const canUpdateCtx = Boolean(state.caps?.updateModelContext);
  const canAuxFile = canMessage || canUpdateCtx;

  let statusBanner = '';
  if (item.status === 'disabled_plugin') {
    statusBanner = `
      <div class="sh-banner sh-banner-warn">
        <strong>⚠️ ${escapeHtml(t('disabledBadge'))}：</strong>
        ${t('disabledBanner', escapeHtml(item.pluginDir || item.pluginName || ''))}
      </div>
    `;
  } else if (item.status === 'overridden' && item.overriddenBy) {
    const obScope = formatScopeLabel(
      item.overriddenBy.scopeKind,
      item.overriddenBy.scopeDetail,
      item.overriddenBy.scopeLabel
    );
    statusBanner = `
      <div class="sh-banner sh-banner-warn">
        <strong>ℹ️ ${escapeHtml(t('overriddenBadge'))}：</strong>
        ${t('overriddenBanner', escapeHtml(obScope), escapeHtml(item.overriddenBy.path))}
      </div>
    `;
  } else if (item.sharedSlashWithSkill) {
    const sharedScope = formatScopeLabel(
      item.sharedSlashWithScopeKind,
      item.sharedSlashWithScopeDetail,
      item.sharedSlashWithSkill
    );
    statusBanner = `
      <div class="sh-banner">
        <strong>ℹ️ ${escapeHtml(t('sharedSlashTitle'))}：</strong>
        ${t('sharedSlashBanner', escapeHtml(sharedScope), escapeHtml(`/${item.name}`))}
      </div>
    `;
  }

  let composerHtml = '';
  if (state.showChatComposer === 'send' || state.showChatComposer === 'new_chat') {
    const isNew = state.showChatComposer === 'new_chat';
    const submitLabel = state.composerSubmitting
      ? isNew
        ? t('creating')
        : t('sending')
      : isNew
        ? t('createNow')
        : t('sendNow');
    const warnLine =
      item.status !== 'active'
        ? `<div class="sh-composer-hint is-warn">⚠️ ${escapeHtml(t('inactiveComposerWarn'))}</div>`
        : !item.slashVisible
          ? `<div class="sh-composer-hint">💡 ${escapeHtml(t('autoOnlyComposerHint'))}</div>`
          : '';
    composerHtml = `
      <div class="sh-inline-box">
        <div style="font-size:11.5px;font-weight:600;">
          ${isNew ? '💬 ' + escapeHtml(t('newChat')) : '🚀 ' + escapeHtml(t('sendToChat'))} (<code>${escapeHtml(item.slashVisible ? item.command : item.name)}</code>)
        </div>
        ${warnLine}
        <div class="sh-inline-row">
          <input id="sh-composer-input" class="sh-input" type="text" placeholder="${escapeHtml(t('promptPlaceholder'))}" ${state.composerSubmitting ? 'disabled' : ''} />
          <button id="sh-composer-submit" class="sh-btn sh-btn-primary" ${state.composerSubmitting ? 'disabled' : ''}>${escapeHtml(submitLabel)}</button>
          <button id="sh-composer-cancel" class="sh-btn" ${state.composerSubmitting ? 'disabled' : ''}>${escapeHtml(t('cancel'))}</button>
        </div>
      </div>
    `;
  }

  let noteEditorHtml = '';
  if (state.showNoteEditor) {
    noteEditorHtml = `
      <div class="sh-inline-box">
        <div style="font-size:11.5px;font-weight:600;">✏️ ${escapeHtml(t('editNote'))} (${escapeHtml(item.name)})</div>
        <div class="sh-inline-row">
          <input id="sh-note-input" class="sh-input" type="text" value="${escapeHtml(item.zhSummary)}" />
          <button id="sh-note-save" class="sh-btn sh-btn-primary">${escapeHtml(t('saveNote'))}</button>
          <button id="sh-note-reset" class="sh-btn">${escapeHtml(t('resetNote'))}</button>
          <button id="sh-note-cancel" class="sh-btn">${escapeHtml(t('cancel'))}</button>
        </div>
      </div>
    `;
  }

  const activeSub = state.activeSubfile && state.activeSubfile.skillId === item.id ? state.activeSubfile : null;
  let subfilePreviewHtml = '';
  if (activeSub) {
    let previewBody = '';
    let metaLine = '';
    if (activeSub.loading) {
      previewBody = `<div class="sh-empty" style="padding:18px;">${escapeHtml(t('subfileLoading'))}</div>`;
    } else if (activeSub.error) {
      previewBody = `<div class="sh-empty" style="padding:18px;">${escapeHtml(activeSub.error)}</div>`;
    } else if (activeSub.data) {
      const d = activeSub.data;
      metaLine = d.isBinary
        ? formatBytes(d.bytes)
        : t('subfileLines', d.lines, formatBytes(d.bytes));
      if (d.isBinary) {
        previewBody = `<div class="sh-empty" style="padding:18px;">${escapeHtml(t('subfileBinary'))}</div>`;
      } else {
        const truncNote = d.truncated
          ? `<div class="sh-banner sh-banner-warn" style="margin-bottom:8px;">${escapeHtml(t('subfileTruncated'))}</div>`
          : '';
        previewBody =
          d.ext === 'md' || d.ext === 'markdown'
            ? `${truncNote}<div class="sh-md" style="border-top:none;padding-top:0;">${renderSafeMarkdown(d.content)}</div>`
            : `${truncNote}<pre><code>${escapeHtml(d.content)}</code></pre>`;
      }
    }
    subfilePreviewHtml = `
      <div class="sh-subfile-preview" id="sh-subfile-preview">
        <div class="sh-subfile-preview-head">
          <div>
            <span class="sh-subfile-preview-title">📄 ${escapeHtml(activeSub.relPath)}</span>
            ${metaLine ? `<span class="sh-subfile-preview-meta"> · ${escapeHtml(metaLine)}</span>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:5px;">
            ${activeSub.data && !activeSub.data.isBinary ? `<button type="button" id="sh-subfile-copy" class="sh-btn sh-btn-sm">📋 ${escapeHtml(t('subfileCopy'))}</button>` : ''}
            ${activeSub.data?.fileUri && canAuxFile ? `<button type="button" id="sh-subfile-open" class="sh-btn sh-btn-sm">↗ ${escapeHtml(t('subfileOpen'))}</button>` : ''}
            <button type="button" id="sh-subfile-close" class="sh-banner-dismiss" title="${escapeHtml(t('dismiss'))}">✕</button>
          </div>
        </div>
        <div class="sh-subfile-preview-body">${previewBody}</div>
      </div>
    `;
  }

  const subfilesHtml = detail?.subfiles?.length
    ? `
      <div class="sh-box-label">${escapeHtml(t('subfilesLabel'))} (${detail.subfiles.length})</div>
      <div class="sh-subfiles">
        ${detail.subfiles
          .map((f) => {
            const isActive = activeSub?.relPath === f;
            return `<button type="button" class="sh-subfile-chip ${isActive ? 'is-active' : ''}" data-subfile-path="${escapeHtml(f)}">${escapeHtml(f)}</button>`;
          })
          .join('')}
      </div>
      ${subfilePreviewHtml}
    `
    : '';

  const bodyHtml = state.loadingDetail && !detail
    ? `<div class="sh-empty">${escapeHtml(t('loadingDetail'))}</div>`
    : renderSafeMarkdown(detail?.markdownBody || '');

  const sourceBtn = item.fileUri
    ? canAuxFile
      ? `<button class="sh-btn" id="sh-detail-open">📄 ${escapeHtml(t('openSource'))}</button>`
      : `<button class="sh-btn" id="sh-detail-copy-path">📋 ${escapeHtml(t('copySourcePath'))}</button>`
    : '';

  const catLabel = getCategoryLabel(item);
  const scopeText = formatScopeLabel(item.scopeKind, item.scopeDetail, item.scopeLabel);

  return `
    <button id="sh-back-btn" class="sh-btn sh-detail-back">${escapeHtml(t('backToList'))}</button>
    <div class="sh-detail-header">
      <div>
        <h2 class="sh-detail-title">${escapeHtml(item.slashVisible ? item.command : item.name)}</h2>
        <div class="sh-detail-badges">
          <button type="button" class="sh-badge sh-badge-blue sh-badge-clickable" data-cat-filter="${escapeHtml(item.categoryKey || '')}" title="${escapeHtml(t('filterCatTitle'))}">${escapeHtml(catLabel)}</button>
          <span class="sh-badge">${escapeHtml(scopeText)}</span>
          ${item.slashVisible ? `<span class="sh-badge sh-badge-green">${escapeHtml(t('slashBadge'))}</span>` : ''}
          ${item.autoModelVisible ? `<span class="sh-badge sh-badge-purple">${escapeHtml(t('autoModelBadge'))}</span>` : ''}
          ${item.hasCustomNote ? `<span class="sh-badge sh-badge-amber">${escapeHtml(t('customNoteBadge'))}</span>` : ''}
        </div>
      </div>
      <button class="sh-btn ${item.isFavorite ? 'sh-btn-primary' : ''}" id="sh-detail-star">
        ${item.isFavorite ? '★ ' + escapeHtml(t('unstar')) : '☆ ' + escapeHtml(t('star'))}
      </button>
    </div>

    ${statusBanner}
    ${renderChatBannerHtml()}

    <div class="sh-action-bar">
      <button class="sh-btn sh-btn-primary" id="sh-detail-copy">📋 ${escapeHtml(item.slashVisible ? t('copyCmd') : t('copyPrompt'))}</button>
      ${canUpdateCtx ? `<button class="sh-btn" id="sh-detail-attach">📎 ${escapeHtml(t('attachChat'))}</button>` : ''}
      ${canMessage ? `<button class="sh-btn" id="sh-detail-send">🚀 ${escapeHtml(t('sendToChat'))}</button>` : ''}
      <button class="sh-btn" id="sh-detail-newchat">💬 ${escapeHtml(t('newChat'))}</button>
      ${sourceBtn}
      <button class="sh-btn" id="sh-detail-edit-note">✏️ ${escapeHtml(t('editNote'))}</button>
    </div>

    ${composerHtml}
    ${noteEditorHtml}

    <div class="sh-detail-box">
      <div class="sh-box-label">
        <span>${escapeHtml(t('zhGuideLabel'))}</span>
      </div>
      <div style="font-weight:600;font-size:13px;">${escapeHtml(item.zhSummary)}</div>
    </div>

    <div class="sh-detail-box">
      <div class="sh-box-label">
        <span>${escapeHtml(t('origDescLabel'))}</span>
      </div>
      <div style="color:var(--sh-text-2);white-space:pre-wrap;">${escapeHtml(item.description || '—')}</div>
      ${item.path ? `<div style="margin-top:6px;font-size:11px;color:var(--sh-text-3);font-family:var(--sh-mono);word-break:break-all;">${escapeHtml(item.path)}</div>` : ''}
    </div>

    <div class="sh-token-bar">
      <div class="sh-token-cell">
        <span>${escapeHtml(t('tokIndex'))}</span>
        <strong>~${item.indexTokens} tok</strong>
      </div>
      <div class="sh-token-cell">
        <span>${escapeHtml(t('tokBody'))}</span>
        <strong>~${item.bodyTokens} tok</strong>
      </div>
      <div class="sh-token-cell">
        <span>${escapeHtml(t('tokTotal'))}</span>
        <strong>~${item.totalTokens} tok</strong>
      </div>
    </div>

    ${subfilesHtml}

    <div class="sh-box-label">${escapeHtml(t('markdownLabel'))}</div>
    <div class="sh-md">${bodyHtml}</div>
  `;
}

function renderDetailOnly() {
  const pane = document.getElementById('sh-detail-pane');
  if (pane) {
    pane.innerHTML = renderDetailHtml();
    bindDetailEvents();
  }
}

function renderPluginPanelHtml() {
  if (!state.showPluginsPanel) return '';
  const plugins = [...(state.payload?.plugins || [])].sort((a, b) => {
    if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
    if ((b.indexTokens || 0) !== (a.indexTokens || 0)) return (b.indexTokens || 0) - (a.indexTokens || 0);
    return (a.displayName || a.name).localeCompare(b.displayName || b.name);
  });
  return `
    <section class="sh-plugin-panel" id="sh-plugin-panel">
      <div class="sh-plugin-panel-head">
        <span>🧩 ${escapeHtml(t('pluginsPanelTitle'))}</span>
        <div style="display:flex;gap:6px;align-items:center;">
          ${state.pluginFilter ? `<button type="button" id="sh-plugin-clear-btn" class="sh-btn sh-btn-sm">${escapeHtml(t('pluginsClearFilter'))}</button>` : ''}
          <button type="button" id="sh-plugin-close-btn" class="sh-banner-dismiss" title="${escapeHtml(t('dismiss'))}">✕</button>
        </div>
      </div>
      <div class="sh-plugin-grid">
        ${plugins
          .map(
            (p) => `
          <button type="button" class="sh-plugin-card ${p.enabled ? '' : 'is-disabled'} ${state.pluginFilter === p.dir ? 'is-selected' : ''}" data-plugin-dir="${escapeHtml(p.dir)}">
            <div class="sh-plugin-card-top">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.displayName || p.name)}</span>
              <span class="sh-badge ${p.enabled ? 'sh-badge-green' : 'sh-badge-amber'}">${escapeHtml(p.enabled ? t('pluginOn') : t('pluginOff'))}</span>
            </div>
            <div class="sh-plugin-card-meta">
              <span>${escapeHtml(t('pluginSkillCount', p.activeSkillCount ?? 0, p.skillCount ?? 0))}</span>
              <span>~${formatTokens(p.indexTokens || 0)} tok</span>
            </div>
          </button>
        `
          )
          .join('')}
      </div>
    </section>
  `;
}

function render() {
  const root = document.getElementById('app');
  if (!root || !state.payload) return;

  const prevListScroll = document.getElementById('sh-list-pane')?.scrollTop || 0;
  const prevDetailScroll = document.getElementById('sh-detail-pane')?.scrollTop || 0;

  root.className = `sh-root ${state.mobileDetailOpen ? 'has-mobile-detail' : ''}`;

  const { stats, workspaces = [], selectedWorkspace = '', plugins = [] } = state.payload;
  const filtered = getFilteredItems();
  const counts = computeFilterCounts();
  const selectedWsMeta = workspaces.find((w) => w.path === selectedWorkspace);
  const canRemoveWs = Boolean(selectedWsMeta && selectedWsMeta.source === 'saved');

  const isLive = Boolean(state.payload.lsConnected || state.payload.bridgeConnected);
  const connLabel =
    state.payload.lsConnected && state.payload.bridgeConnected
      ? t('connLiveBridge')
      : state.payload.lsConnected
        ? t('connLiveLs')
        : t('connOffline');
  const connTip =
    state.payload.lsConnected && state.payload.bridgeConnected
      ? t('connLiveBridgeTip')
      : state.payload.lsConnected
        ? t('connLiveLsTip')
        : t('connOfflineTip');

  const activePluginObj = state.pluginFilter ? plugins.find((p) => p.dir === state.pluginFilter) : null;
  const activeChipsHtml =
    state.categoryFilter || state.pluginFilter
      ? `
      <div class="sh-active-filters">
        ${
          state.categoryFilter
            ? `<span class="sh-active-chip">${escapeHtml(t('activeCatChip', getCategoryLabel(state.categoryFilter)))}<button type="button" id="sh-clear-cat-chip" title="${escapeHtml(t('dismiss'))}">✕</button></span>`
            : ''
        }
        ${
          state.pluginFilter
            ? `<span class="sh-active-chip">${escapeHtml(t('activePluginChip', activePluginObj?.displayName || state.pluginFilter))}<button type="button" id="sh-clear-plugin-chip" title="${escapeHtml(t('dismiss'))}">✕</button></span>`
            : ''
        }
      </div>
    `
      : '';

  const filterDefs = [
    ['all', t('filterAll'), counts.all],
    ['active', `✅ ${t('filterActive')}`, counts.active],
    ['slash', `⌨️ ${t('filterSlash')}`, counts.slash],
    ['favorites', `⭐ ${t('filterFav')}`, counts.favorites],
    ['plugin', `🧩 ${t('filterPlugin')}`, counts.plugin],
    ['global', `🌐 ${t('filterGlobal')}`, counts.global],
    ['workspace', `📁 ${t('filterWorkspace')}`, counts.workspace],
    ['builtin', `⚙️ ${t('filterBuiltin')}`, counts.builtin],
    ['auto', `🤖 ${t('filterAuto')}`, counts.auto],
    ['inactive', `🚫 ${t('filterInactive')}`, counts.inactive],
  ];

  root.innerHTML = `
    <header class="sh-header">
      <div class="sh-brand">
        <div class="sh-brand-icon">/</div>
        <div>
          <h1 class="sh-brand-title">${escapeHtml(t('title'))}</h1>
          <div class="sh-brand-sub">
            <span>${escapeHtml(t('subtitle'))}</span>
            <button type="button" id="sh-plugins-toggle" class="sh-plugin-trigger ${state.showPluginsPanel || state.pluginFilter ? 'is-active' : ''}">
              🧩 ${escapeHtml(t('pluginsEnabled', stats.pluginsEnabled, stats.pluginsTotal))}
            </button>
            <span class="sh-conn-pill ${isLive ? 'is-live' : ''}" title="${escapeHtml(connTip)}">
              <span class="sh-conn-dot"></span>
              <span>${escapeHtml(connLabel)}</span>
            </span>
          </div>
        </div>
      </div>
      <div class="sh-header-controls">
        <select id="sh-ws-select" class="sh-select" title="${escapeHtml(t('wsSelectTitle'))}">
          <option value="" ${selectedWorkspace === '' ? 'selected' : ''}>${escapeHtml(t('globalView'))}</option>
          ${workspaces
            .map(
              (w) =>
                `<option value="${escapeHtml(w.path)}" ${selectedWorkspace === w.path ? 'selected' : ''}>📁 ${escapeHtml(w.name)}</option>`
            )
            .join('')}
        </select>
        ${canRemoveWs ? `<button id="sh-ws-remove-btn" class="sh-btn" title="${escapeHtml(t('removeWorkspace'))}">🗑</button>` : ''}
        <button id="sh-ws-add-btn" class="sh-btn">${escapeHtml(t('addWorkspace'))}</button>
        <button id="sh-refresh-btn" class="sh-btn">🔄 ${escapeHtml(t('refresh'))}</button>
        <button id="sh-lang-btn" class="sh-btn">${state.lang === 'zh' ? 'EN' : '中文'}</button>
      </div>
    </header>

    ${renderPluginPanelHtml()}

    ${
      state.showWsAdder
        ? `
      <div class="sh-ws-adder">
        <input id="sh-ws-input" class="sh-input" type="text" placeholder="${escapeHtml(t('wsPlaceholder'))}" />
        <button id="sh-ws-confirm" class="sh-btn sh-btn-primary">${escapeHtml(t('confirm'))}</button>
        <button id="sh-ws-cancel" class="sh-btn">${escapeHtml(t('cancel'))}</button>
      </div>
    `
        : ''
    }

    <section class="sh-stats">
      <button class="sh-stat-card ${state.filter === 'all' ? 'is-active' : ''}" data-stat-filter="all">
        <div class="sh-stat-label"><span>${escapeHtml(t('statTotal'))}</span><span>📦</span></div>
        <div class="sh-stat-value">${stats.totalInstalled}</div>
        <div class="sh-stat-sub">${escapeHtml(t('statTotalSub', stats.skillsInstalledCount, stats.builtinSlashCount))}</div>
      </button>
      <button class="sh-stat-card sh-stat-green ${state.filter === 'active' ? 'is-active' : ''}" data-stat-filter="active">
        <div class="sh-stat-label"><span>${escapeHtml(t('statActive'))}</span><span>✅</span></div>
        <div class="sh-stat-value">${stats.activeCount}</div>
        <div class="sh-stat-sub">${escapeHtml(t('statActiveSub', formatTokens(stats.totalIndexTokens)))}</div>
      </button>
      <button class="sh-stat-card sh-stat-accent ${state.filter === 'slash' ? 'is-active' : ''}" data-stat-filter="slash">
        <div class="sh-stat-label"><span>${escapeHtml(t('statSlash'))}</span><span>⌨️</span></div>
        <div class="sh-stat-value">${stats.slashCount}</div>
        <div class="sh-stat-sub">${escapeHtml(t('statSlashSub', stats.autoOnlyCount))}</div>
      </button>
      <button class="sh-stat-card sh-stat-amber ${state.filter === 'inactive' ? 'is-active' : ''}" data-stat-filter="inactive">
        <div class="sh-stat-label"><span>${escapeHtml(t('statInactive'))}</span><span>⏸️</span></div>
        <div class="sh-stat-value">${stats.inactiveCount}</div>
        <div class="sh-stat-sub">${escapeHtml(t('statInactiveSub', stats.disabledPluginCount, stats.overriddenCount))}</div>
      </button>
    </section>

    <section class="sh-toolbar">
      <div class="sh-search-row">
        <div class="sh-search-wrap">
          <span class="sh-search-icon">🔍</span>
          <input id="sh-search-input" class="sh-input" type="text" value="${escapeHtml(state.query)}" placeholder="${escapeHtml(t('searchPlaceholder'))}" />
          <button id="sh-search-clear" class="sh-search-clear" title="${escapeHtml(t('clearSearch'))}" style="display:${state.query ? 'inline-flex' : 'none'}">✕</button>
        </div>
        <select id="sh-sort-select" class="sh-select" style="max-width:140px;">
          <option value="default" ${state.sortBy === 'default' ? 'selected' : ''}>${escapeHtml(t('sortDefault'))}</option>
          <option value="index_desc" ${state.sortBy === 'index_desc' ? 'selected' : ''}>${escapeHtml(t('sortIndexDesc'))}</option>
          <option value="total_desc" ${state.sortBy === 'total_desc' ? 'selected' : ''}>${escapeHtml(t('sortTotalDesc'))}</option>
          <option value="name_asc" ${state.sortBy === 'name_asc' ? 'selected' : ''}>${escapeHtml(t('sortNameAsc'))}</option>
        </select>
        <button id="sh-viewmode-btn" class="sh-btn" ${state.sortBy !== 'default' ? 'disabled' : ''}>${state.viewMode === 'grouped' && state.sortBy === 'default' ? '📂 ' + escapeHtml(t('groupMode')) : '📄 ' + escapeHtml(t('flatMode'))}</button>
      </div>
      <div class="sh-pills">
        ${filterDefs
          .map(
            ([key, label, cnt]) => `
          <button class="sh-pill ${state.filter === key ? 'is-active' : ''}" data-filter="${key}">
            <span>${escapeHtml(label)}</span>
            <span class="sh-pill-count">${cnt}</span>
          </button>
        `
          )
          .join('')}
      </div>
      ${activeChipsHtml}
    </section>

    <main class="sh-main">
      <div id="sh-list-pane" class="sh-list-pane">
        ${renderListHtml(filtered)}
      </div>
      <div id="sh-detail-pane" class="sh-detail-pane">
        ${renderDetailHtml()}
      </div>
    </main>
  `;

  const nextListPane = document.getElementById('sh-list-pane');
  if (nextListPane) nextListPane.scrollTop = prevListScroll;
  const nextDetailPane = document.getElementById('sh-detail-pane');
  if (nextDetailPane) nextDetailPane.scrollTop = prevDetailScroll;

  bindGlobalEvents();
  bindListEvents();
  bindDetailEvents();
}

function bindGlobalEvents() {
  const wsSel = document.getElementById('sh-ws-select');
  wsSel?.addEventListener('change', (e) => {
    void callStateMutation({ selectedWorkspace: e.target.value });
  });

  document.getElementById('sh-ws-remove-btn')?.addEventListener('click', () => {
    const cur = state.payload?.selectedWorkspace;
    if (cur) void callStateMutation({ removeWorkspace: cur });
  });

  document.getElementById('sh-ws-add-btn')?.addEventListener('click', () => {
    state.showWsAdder = !state.showWsAdder;
    render();
    document.getElementById('sh-ws-input')?.focus();
  });

  document.getElementById('sh-ws-cancel')?.addEventListener('click', () => {
    state.showWsAdder = false;
    render();
  });

  const submitWorkspace = () => {
    const val = document.getElementById('sh-ws-input')?.value?.trim();
    if (val) {
      state.showWsAdder = false;
      void callStateMutation({ addWorkspace: val });
    }
  };

  document.getElementById('sh-ws-confirm')?.addEventListener('click', submitWorkspace);

  document.getElementById('sh-ws-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitWorkspace();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      state.showWsAdder = false;
      render();
    }
  });

  document.getElementById('sh-refresh-btn')?.addEventListener('click', () => {
    void refreshInventory();
  });

  document.getElementById('sh-lang-btn')?.addEventListener('click', () => {
    const nextLang = state.lang === 'zh' ? 'en' : 'zh';
    state.lang = nextLang;
    render();
    void callStateMutation({ uiLang: nextLang });
  });

  document.getElementById('sh-plugins-toggle')?.addEventListener('click', () => {
    state.showPluginsPanel = !state.showPluginsPanel;
    render();
  });

  document.getElementById('sh-plugin-close-btn')?.addEventListener('click', () => {
    state.showPluginsPanel = false;
    render();
  });

  document.getElementById('sh-plugin-clear-btn')?.addEventListener('click', () => {
    state.pluginFilter = '';
    render();
  });

  document.querySelectorAll('[data-plugin-dir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = btn.dataset.pluginDir || '';
      state.pluginFilter = state.pluginFilter === dir ? '' : dir;
      if (state.pluginFilter) state.filter = 'all';
      render();
    });
  });

  document.getElementById('sh-clear-cat-chip')?.addEventListener('click', () => {
    state.categoryFilter = '';
    render();
  });

  document.getElementById('sh-clear-plugin-chip')?.addEventListener('click', () => {
    state.pluginFilter = '';
    render();
  });

  document.getElementById('sh-sort-select')?.addEventListener('change', (e) => {
    state.sortBy = e.target.value || 'default';
    render();
  });

  document.getElementById('sh-viewmode-btn')?.addEventListener('click', () => {
    state.viewMode = state.viewMode === 'grouped' ? 'flat' : 'grouped';
    render();
  });

  const searchInput = document.getElementById('sh-search-input');
  const clearBtn = document.getElementById('sh-search-clear');
  searchInput?.addEventListener('input', (e) => {
    state.query = e.target.value;
    if (clearBtn) clearBtn.style.display = state.query ? 'inline-flex' : 'none';
    const listPane = document.getElementById('sh-list-pane');
    if (listPane) {
      listPane.innerHTML = renderListHtml(getFilteredItems());
      bindListEvents();
    }
  });

  clearBtn?.addEventListener('click', () => {
    state.query = '';
    if (searchInput) searchInput.value = '';
    clearBtn.style.display = 'none';
    const listPane = document.getElementById('sh-list-pane');
    if (listPane) {
      listPane.innerHTML = renderListHtml(getFilteredItems());
      bindListEvents();
    }
    searchInput?.focus();
  });

  document.querySelectorAll('[data-filter], [data-stat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter || btn.dataset.statFilter || 'all';
      render();
    });
  });
}

function bindListEvents() {
  const listPane = document.getElementById('sh-list-pane');
  if (!listPane) return;

  listPane.querySelectorAll('[data-group-toggle]').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      const gid = hdr.dataset.groupToggle;
      if (state.collapsedGroups.has(gid)) state.collapsedGroups.delete(gid);
      else state.collapsedGroups.add(gid);
      listPane.innerHTML = renderListHtml(getFilteredItems());
      bindListEvents();
    });
  });

  listPane.querySelectorAll('[data-star-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      void callStateMutation({ toggleFavoriteId: btn.dataset.starId });
    });
  });

  listPane.querySelectorAll('[data-cat-filter]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = btn.dataset.catFilter || '';
      if (!key) return;
      state.categoryFilter = state.categoryFilter === key ? '' : key;
      render();
    });
  });

  listPane.querySelectorAll('[data-copy-skill-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = (state.payload?.items || []).find((x) => x.id === btn.dataset.copySkillId);
      if (!target) return;
      const copyVal = target.slashVisible ? target.command : buildSkillPrompt(target, '');
      void copyText(copyVal, copyVal);
    });
  });

  listPane.querySelectorAll('[data-skill-id]').forEach((card) => {
    card.addEventListener('click', () => {
      const isNarrow = window.innerWidth < 760;
      void selectSkill(card.dataset.skillId, isNarrow);
    });
  });
}

function bindDetailEvents() {
  const item = (state.payload?.items || []).find((x) => x.id === state.selectedId);
  if (!item) return;

  const canMessage = Boolean(state.caps?.message);

  document.getElementById('sh-back-btn')?.addEventListener('click', () => {
    state.mobileDetailOpen = false;
    render();
  });

  document.getElementById('sh-banner-dismiss')?.addEventListener('click', () => {
    state.chatBanner = null;
    renderDetailOnly();
  });

  document.getElementById('sh-fallback-copy-btn')?.addEventListener('click', () => {
    const val = document.getElementById('sh-fallback-input')?.value || state.chatBanner?.promptText || '';
    if (val) void copyText(val, val);
  });

  document.getElementById('sh-detail-star')?.addEventListener('click', () => {
    void callStateMutation({ toggleFavoriteId: item.id });
  });

  document.getElementById('sh-detail-copy')?.addEventListener('click', () => {
    const copyVal = item.slashVisible ? item.command : buildSkillPrompt(item, '');
    void copyText(copyVal, copyVal);
  });

  document.getElementById('sh-detail-attach')?.addEventListener('click', async () => {
    try {
      const detail = state.detailCache.get(item.id);
      const label = item.slashVisible ? item.command : item.name;
      const ctxText = `Skill ${label} (${item.scopeLabel}): ${item.zhSummary}\n\n${detail?.markdownBody || item.description}`;
      await app.updateModelContext({
        content: [
          {
            type: 'text',
            text: ctxText,
            _meta: {
              'com.google.antigravity/ui': {
                label,
              },
            },
          },
        ],
      });
      showToast(t('attachedToast', label));
    } catch (err) {
      showToast(t('attachFailed', err?.message || err));
    }
  });

  document.getElementById('sh-detail-send')?.addEventListener('click', () => {
    state.showChatComposer = state.showChatComposer === 'send' ? null : 'send';
    state.composerSubmitting = false;
    renderDetailOnly();
    document.getElementById('sh-composer-input')?.focus();
  });

  document.getElementById('sh-detail-newchat')?.addEventListener('click', () => {
    state.showChatComposer = state.showChatComposer === 'new_chat' ? null : 'new_chat';
    state.composerSubmitting = false;
    renderDetailOnly();
    document.getElementById('sh-composer-input')?.focus();
  });

  document.getElementById('sh-composer-cancel')?.addEventListener('click', () => {
    state.showChatComposer = null;
    state.composerSubmitting = false;
    renderDetailOnly();
  });

  const submitComposer = async () => {
    if (state.composerSubmitting) return;
    const mode = state.showChatComposer;
    const promptVal = document.getElementById('sh-composer-input')?.value?.trim() || '';
    const fullText = buildSkillPrompt(item, promptVal);
    state.composerSubmitting = true;
    renderDetailOnly();

    if (mode === 'send') {
      try {
        await app.sendMessage({
          role: 'user',
          content: [{ type: 'text', text: fullText }],
        });
        state.showChatComposer = null;
        state.composerSubmitting = false;
        renderDetailOnly();
        showToast(t('sentToast', item.slashVisible ? item.command : item.name));
      } catch (err) {
        state.showChatComposer = null;
        state.composerSubmitting = false;
        state.chatBanner = {
          type: 'fallback',
          promptText: fullText,
          reason: err?.message || '',
        };
        renderDetailOnly();
      }
      return;
    }

    // mode === 'new_chat'
    if (canMessage) {
      try {
        const res = await app.sendMessage({
          role: 'user',
          content: [{ type: 'text', text: fullText }],
          _meta: {
            'com.google.antigravity/message': {
              target: 'new',
            },
          },
        });
        const convId = res?._meta?.['com.google.antigravity/message']?.conversationId || '';
        state.showChatComposer = null;
        state.composerSubmitting = false;
        if (res?.isError) {
          state.chatBanner = {
            type: 'fallback',
            promptText: fullText,
            reason: 'Host rejected new conversation message',
          };
        } else {
          state.chatBanner = {
            type: 'success',
            conversationId: convId,
            promptText: fullText,
          };
          showToast(t('newChatSuccessTitle'));
        }
        renderDetailOnly();
      } catch (err) {
        state.showChatComposer = null;
        state.composerSubmitting = false;
        state.chatBanner = {
          type: 'fallback',
          promptText: fullText,
          reason: err?.message || '',
        };
        renderDetailOnly();
      }
      return;
    }

    // global sidebar: invoke server tool backed by local ls_bridge sidecar
    try {
      const res = await app.callServerTool({
        name: 'skill_hub_start_conversation',
        arguments: {
          command: item.name,
          userPrompt: promptVal,
          workspace: state.payload?.selectedWorkspace || '',
          isAutoOnly: !item.slashVisible,
        },
      });
      state.showChatComposer = null;
      state.composerSubmitting = false;
      if (res?.structuredContent?.created) {
        state.chatBanner = {
          type: 'success',
          conversationId: res.structuredContent.conversationId || '',
          promptText: res.structuredContent.promptText || fullText,
        };
        showToast(t('newChatSuccessTitle'));
      } else {
        state.chatBanner = {
          type: 'fallback',
          promptText: res?.structuredContent?.promptText || fullText,
          reason: res?.structuredContent?.reason || '',
        };
      }
      renderDetailOnly();
    } catch (err) {
      state.showChatComposer = null;
      state.composerSubmitting = false;
      state.chatBanner = {
        type: 'fallback',
        promptText: fullText,
        reason: err?.message || '',
      };
      renderDetailOnly();
    }
  };

  document.getElementById('sh-composer-submit')?.addEventListener('click', () => {
    void submitComposer();
  });

  document.getElementById('sh-composer-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void submitComposer();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      state.showChatComposer = null;
      state.composerSubmitting = false;
      renderDetailOnly();
    }
  });

  document.getElementById('sh-detail-open')?.addEventListener('click', async () => {
    if (!item.fileUri) return;
    try {
      const res = await app.request(
        {
          method: 'com.google.antigravity/toggle-aux-pane',
          params: { tabType: 'fileView', uri: item.fileUri },
        },
        ToggleAuxPaneResultSchema
      );
      if (res?.isError) {
        state.chatBanner = { type: 'fallback_path', promptText: item.path || item.fileUri };
        renderDetailOnly();
      }
    } catch {
      state.chatBanner = { type: 'fallback_path', promptText: item.path || item.fileUri };
      renderDetailOnly();
    }
  });

  document.getElementById('sh-detail-copy-path')?.addEventListener('click', () => {
    if (item.path) void copyText(item.path, item.path);
  });

  document.getElementById('sh-detail-edit-note')?.addEventListener('click', () => {
    state.showNoteEditor = !state.showNoteEditor;
    renderDetailOnly();
    document.getElementById('sh-note-input')?.focus();
  });

  document.getElementById('sh-note-cancel')?.addEventListener('click', () => {
    state.showNoteEditor = false;
    renderDetailOnly();
  });

  const saveNote = () => {
    const noteVal = document.getElementById('sh-note-input')?.value || '';
    state.showNoteEditor = false;
    void callStateMutation({ noteKey: item.name, noteValue: noteVal });
  };

  document.getElementById('sh-note-save')?.addEventListener('click', saveNote);

  document.getElementById('sh-note-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveNote();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      state.showNoteEditor = false;
      renderDetailOnly();
    }
  });

  document.getElementById('sh-note-reset')?.addEventListener('click', () => {
    state.showNoteEditor = false;
    void callStateMutation({ noteKey: item.name, noteValue: '' });
  });

  document.querySelectorAll('#sh-detail-pane [data-cat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.catFilter || '';
      if (!key) return;
      state.categoryFilter = state.categoryFilter === key ? '' : key;
      render();
    });
  });

  document.querySelectorAll('[data-subfile-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rel = btn.dataset.subfilePath;
      if (rel) void openSubfilePreview(item.id, rel);
    });
  });

  document.getElementById('sh-subfile-close')?.addEventListener('click', () => {
    state.activeSubfile = null;
    renderDetailOnly();
  });

  document.getElementById('sh-subfile-copy')?.addEventListener('click', () => {
    const content = state.activeSubfile?.data?.content;
    if (typeof content === 'string') {
      void copyText(content, state.activeSubfile.relPath);
    }
  });

  document.getElementById('sh-subfile-open')?.addEventListener('click', async () => {
    const uri = state.activeSubfile?.data?.fileUri;
    const fullPath = state.activeSubfile?.data?.fullPath;
    if (!uri) return;
    try {
      const res = await app.request(
        {
          method: 'com.google.antigravity/toggle-aux-pane',
          params: { tabType: 'fileView', uri },
        },
        ToggleAuxPaneResultSchema
      );
      if (res?.isError) {
        state.chatBanner = { type: 'fallback_path', promptText: fullPath || uri };
        renderDetailOnly();
      }
    } catch {
      state.chatBanner = { type: 'fallback_path', promptText: fullPath || uri };
      renderDetailOnly();
    }
  });

  document.querySelectorAll('#sh-detail-pane [data-copy-code]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const codeEl = btn.closest('.sh-pre-wrap')?.querySelector('pre code');
      if (codeEl) void copyText(codeEl.textContent || '', t('copyCode'));
    });
  });

  document.querySelectorAll('.sh-md a[href]').forEach((a) => {
    a.addEventListener('click', async (e) => {
      const href = a.getAttribute('href');
      if (!href || !/^https?:\/\//i.test(href)) return;
      e.preventDefault();
      try {
        await app.openLink({ url: href });
      } catch {
        void copyText(href, href);
      }
    });
  });
}

window.addEventListener('keydown', (e) => {
  const activeTag = document.activeElement?.tagName;
  const inInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

  if (e.key === '/' && !inInput) {
    e.preventDefault();
    document.getElementById('sh-search-input')?.focus();
    return;
  }

  if (e.key === 'Escape') {
    if (document.activeElement?.id === 'sh-search-input' && state.query) {
      state.query = '';
      render();
      return;
    }
    if (state.showPluginsPanel) {
      state.showPluginsPanel = false;
      render();
      return;
    }
    if (state.activeSubfile) {
      state.activeSubfile = null;
      renderDetailOnly();
      return;
    }
    if (state.showChatComposer || state.showNoteEditor) {
      state.showChatComposer = null;
      state.showNoteEditor = false;
      renderDetailOnly();
      return;
    }
  }

  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !inInput && state.payload) {
    const visible = getOrderedVisibleItems();
    if (!visible.length) return;
    e.preventDefault();
    const idx = visible.findIndex((x) => x.id === state.selectedId);
    const nextIdx =
      idx < 0
        ? 0
        : e.key === 'ArrowDown'
          ? Math.min(visible.length - 1, idx + 1)
          : Math.max(0, idx - 1);
    const nextItem = visible[nextIdx];
    if (nextItem && nextItem.id !== state.selectedId) {
      void selectSkill(nextItem.id, false);
      const listPane = document.getElementById('sh-list-pane');
      listPane?.querySelectorAll('.sh-card[data-skill-id]').forEach((el) => {
        if (el.dataset.skillId === nextItem.id) {
          el.scrollIntoView({ block: 'nearest' });
        }
      });
    }
  }
});

function applyPayload(data) {
  if (!data) return;
  state.payload = data;
  if (typeof data.initialQuery === 'string' && data.initialQuery) {
    state.query = data.initialQuery;
  }
  if (typeof data.initialFilter === 'string' && data.initialFilter) {
    state.filter = data.initialFilter;
  }
  if (data.state?.uiLang) {
    state.lang = data.state.uiLang;
  }
  if (state.selectedId && !(data.items || []).some((x) => x.id === state.selectedId)) {
    state.selectedId = null;
    state.chatBanner = null;
  }
  let autoSelected = null;
  if (!state.selectedId) {
    const filtered = getFilteredItems();
    if (filtered.length) {
      state.selectedId = filtered[0].id;
      autoSelected = filtered[0].id;
    }
  }
  render();
  if (autoSelected) {
    void fetchSkillDetail(autoSelected);
  }
}

// Register MCP App handlers BEFORE connect()
app.ontoolinput = () => {
  // Keep existing view if already loaded; initial screen already shows spinner
};

app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    applyPayload(result.structuredContent);
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function init() {
  try {
    await app.connect();
    state.caps = app.getHostCapabilities() || {};
    const ctx = app.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

    setTimeout(() => {
      if (!state.payload) {
        void refreshInventory();
      }
    }, 350);
  } catch (err) {
    const root = document.getElementById('app');
    if (root && !state.payload) {
      root.innerHTML = `<div class="sh-empty"><h3>技能中心 (Skill Hub)</h3><p>请在 Antigravity 客户端的左侧边栏、右侧分栏或通过 <code>/skill-hub</code> 打开此面板。</p><p style="font-size:11px;opacity:0.7;">${escapeHtml(err?.message || '')}</p></div>`;
    }
  }
}

void init();

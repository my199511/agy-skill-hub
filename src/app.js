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

const I18N = {
  zh: {
    title: '技能中心',
    subtitle: '已安装 Skill 与 / 斜杠菜单全景面板',
    globalView: '🌐 全局默认视图',
    addWorkspace: '+ 添加项目目录',
    wsPlaceholder: '输入本地项目绝对路径（含 .agents/skills）...',
    confirm: '确认',
    cancel: '取消',
    refresh: '刷新',
    statTotal: '已安装总数',
    statActive: '当前生效可用',
    statSlash: '/ 菜单可唤出',
    statInactive: '未启用 / 被覆盖',
    searchPlaceholder: '搜索 /指令、中文导读、英文描述、分类或插件名... (按 / 聚焦)',
    groupMode: '按来源分组',
    flatMode: '平铺列表',
    filterAll: '全部',
    filterSlash: '/ 菜单可唤出',
    filterFav: '星标收藏',
    filterPlugin: '插件技能',
    filterGlobal: '全局技能',
    filterWorkspace: '项目技能',
    filterBuiltin: '系统内置',
    filterAuto: '仅后台自动调用',
    filterInactive: '未启用/被覆盖',
    backToList: '← 返回列表',
    copyCmd: '复制 /指令',
    copied: '已复制',
    star: '收藏置顶',
    unstar: '取消收藏',
    editNote: '自定义中文备注',
    saveNote: '保存备注',
    resetNote: '恢复默认',
    attachChat: '挂载到当前对话',
    sendToChat: '发送到当前对话',
    newChat: '以此 Skill 新建对话',
    openSource: '侧栏打开源文件',
    zhGuideLabel: '中文用途导读',
    origDescLabel: '原始 / 菜单说明',
    subfilesLabel: '附属目录文件',
    markdownLabel: '完整 SKILL.md 正文',
    tokIndex: '常驻索引 Token',
    tokBody: '按需正文 Token',
    tokTotal: '激活总计 Token',
    autoOnlyBadge: '仅后台触发',
    slashBadge: '/ 可唤出',
    disabledBadge: '所属插件未启用',
    overriddenBadge: '已被高优先级覆盖',
    activeBadge: '已生效',
    empty: '没有匹配当前筛选条件的 Skill',
    selectPrompt: '请在左侧选择一个 Skill 查看详情',
    promptPlaceholder: '输入你想配合此 Skill 执行的任务说明（可留空）...',
    sendNow: '立即发送',
    createNow: '新建并发送',
    noBody: '暂无 Markdown 正文。',
  },
  en: {
    title: 'Skill Hub',
    subtitle: 'Installed & Active Skills + Slash Commands',
    globalView: '🌐 Global Default',
    addWorkspace: '+ Add Project',
    wsPlaceholder: 'Absolute path to project with .agents/skills...',
    confirm: 'Add',
    cancel: 'Cancel',
    refresh: 'Refresh',
    statTotal: 'Total Installed',
    statActive: 'Active Now',
    statSlash: '/ Menu Visible',
    statInactive: 'Disabled / Shadowed',
    searchPlaceholder: 'Search /command, guide, description, category, or plugin... (press /)',
    groupMode: 'Grouped',
    flatMode: 'Flat List',
    filterAll: 'All',
    filterSlash: '/ Menu',
    filterFav: 'Starred',
    filterPlugin: 'Plugins',
    filterGlobal: 'Global',
    filterWorkspace: 'Project',
    filterBuiltin: 'Built-in',
    filterAuto: 'Auto-only',
    filterInactive: 'Inactive',
    backToList: '← Back to list',
    copyCmd: 'Copy /cmd',
    copied: 'Copied',
    star: 'Star',
    unstar: 'Unstar',
    editNote: 'Edit Note',
    saveNote: 'Save Note',
    resetNote: 'Reset',
    attachChat: 'Attach to Chat',
    sendToChat: 'Send to Chat',
    newChat: 'New Chat with Skill',
    openSource: 'Open Source File',
    zhGuideLabel: 'Chinese Guide / Summary',
    origDescLabel: 'Original / Menu Description',
    subfilesLabel: 'Bundled Files',
    markdownLabel: 'Full SKILL.md Content',
    tokIndex: 'Index Tokens',
    tokBody: 'Body Tokens',
    tokTotal: 'Total Active',
    autoOnlyBadge: 'Auto-only',
    slashBadge: '/ Menu',
    disabledBadge: 'Plugin Disabled',
    overriddenBadge: 'Overridden',
    activeBadge: 'Active',
    empty: 'No skills match your current search or filter.',
    selectPrompt: 'Select a skill on the left to inspect details',
    promptPlaceholder: 'Optional task prompt to send with this skill...',
    sendNow: 'Send',
    createNow: 'Start Chat',
    noBody: 'No markdown body.',
  },
};

const state = {
  payload: null,
  query: '',
  filter: 'all',
  viewMode: 'grouped', // grouped | flat
  collapsedGroups: new Set(),
  selectedId: null,
  mobileDetailOpen: false,
  detailCache: new Map(),
  loadingDetail: false,
  showWsAdder: false,
  showNoteEditor: false,
  showChatComposer: null, // 'send' | 'new_chat' | null
  toastTimer: null,
  toastText: '',
  lang: 'zh',
  caps: {},
};

const app = new App({ name: 'Skill Hub', version: '1.0.0' }, {});

function t(key) {
  return (I18N[state.lang] || I18N.zh)[key] || key;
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

function showToast(text) {
  state.toastText = text;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  renderToastOnly();
  state.toastTimer = setTimeout(() => {
    state.toastText = '';
    renderToastOnly();
  }, 2200);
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
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${t('copied')}: ${label || text}`);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(`${t('copied')}: ${label || text}`);
  }
}

function renderInlineMd(raw) {
  let s = escapeHtml(raw);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const clean = href.replace(/&amp;/g, '&');
    if (/^https?:\/\//i.test(clean)) {
      return `<a href="${clean}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
    return `<code>${label}</code>`;
  });
  return s;
}

function renderSafeMarkdown(md) {
  if (!md || !md.trim()) return `<p class="sh-empty">${escapeHtml(t('noBody'))}</p>`;
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false;
  let codeLines = [];
  let listType = null;
  let inTable = false;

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

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      closeList();
      closeTable();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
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
      continue;
    }

    // Table row
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeList();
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

    const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      closeList();
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${renderInlineMd(hMatch[2])}</h${lvl}>`);
      continue;
    }

    if (trimmed.startsWith('>')) {
      closeList();
      out.push(`<blockquote>${renderInlineMd(trimmed.replace(/^>\s?/, ''))}</blockquote>`);
      continue;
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
    out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }
  closeList();
  closeTable();
  return out.join('\n');
}

function getFilteredItems() {
  const items = state.payload?.items || [];
  const q = state.query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    switch (state.filter) {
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

    if (!q) return true;
    const hay = `${item.name} ${item.command} ${item.zhSummary} ${item.description} ${item.category} ${item.scopeLabel} ${item.pluginName || ''}`.toLowerCase();
    return hay.includes(q);
  });

  // Sort favorites first, then active before inactive, then alphabetical
  filtered.sort((a, b) => {
    if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
    const aAct = a.status === 'active' ? 0 : 1;
    const bAct = b.status === 'active' ? 0 : 1;
    if (aAct !== bAct) return aAct - bAct;
    return a.name.localeCompare(b.name);
  });

  return filtered;
}

function computeFilterCounts() {
  const items = state.payload?.items || [];
  return {
    all: items.length,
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

async function selectSkill(id, openMobile = false) {
  state.selectedId = id;
  state.showNoteEditor = false;
  state.showChatComposer = null;
  if (openMobile) state.mobileDetailOpen = true;
  render();

  if (!id || state.detailCache.has(id)) return;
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
    showToast(`加载详情失败: ${err?.message || err}`);
  } finally {
    state.loadingDetail = false;
    renderDetailOnly();
  }
}

async function callStateMutation(args) {
  try {
    const res = await app.callServerTool({
      name: 'skill_hub_update_state',
      arguments: args,
    });
    if (res?.structuredContent) {
      if (res.structuredContent.workspaceError) {
        showToast(res.structuredContent.workspaceError);
      }
      state.payload = res.structuredContent;
      state.detailCache.clear();
      if (state.payload?.state?.uiLang) {
        state.lang = state.payload.state.uiLang;
      }
      render();
      if (state.selectedId) {
        void selectSkill(state.selectedId, false);
      }
    }
  } catch (err) {
    showToast(`保存失败: ${err?.message || err}`);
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
      render();
      showToast(state.lang === 'zh' ? '已刷新最新 Skill 清单' : 'Inventory refreshed');
      if (state.selectedId) {
        void selectSkill(state.selectedId, false);
      }
    }
  } catch (err) {
    showToast(`刷新失败: ${err?.message || err}`);
  }
}

function renderCardHtml(item) {
  const isSelected = item.id === state.selectedId;
  const isInactive = item.status !== 'active';
  const cmdClass = isInactive ? 'is-disabled' : !item.slashVisible ? 'is-auto' : '';
  const cmdLabel = item.slashVisible ? item.command : `${item.name} (${t('autoOnlyBadge')})`;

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
          <span class="sh-badge sh-badge-blue">${escapeHtml(item.category)}</span>
          ${statusBadge}
        </div>
        <div class="sh-card-actions">
          <button class="sh-star-btn ${item.isFavorite ? 'is-fav' : ''}" data-star-id="${escapeHtml(item.id)}" title="${escapeHtml(item.isFavorite ? t('unstar') : t('star'))}">
            ${item.isFavorite ? '★' : '☆'}
          </button>
          <button class="sh-btn sh-btn-sm" data-copy-cmd="${escapeHtml(item.command)}">${state.lang === 'zh' ? '复制' : 'Copy'}</button>
        </div>
      </div>
      <div class="sh-card-zh">${escapeHtml(item.zhSummary)}</div>
      <div class="sh-card-desc">${escapeHtml(item.description || '—')}</div>
      <div class="sh-card-foot">
        <span>${escapeHtml(item.scopeLabel)}</span>
        <span>~${formatTokens(item.indexTokens)} / ${formatTokens(item.totalTokens)} tok</span>
      </div>
    </div>
  `;
}

function renderListHtml(filtered) {
  if (!filtered.length) {
    return `<div class="sh-empty">${escapeHtml(t('empty'))}</div>`;
  }

  if (state.viewMode === 'flat') {
    return filtered.map(renderCardHtml).join('');
  }

  // Group by groupId preserving order
  const groups = new Map();
  for (const item of filtered) {
    if (!groups.has(item.groupId)) {
      groups.set(item.groupId, { id: item.groupId, label: item.groupLabel, items: [] });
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

function renderDetailHtml() {
  const item = (state.payload?.items || []).find((x) => x.id === state.selectedId);
  if (!item) {
    return `<div class="sh-empty">${escapeHtml(t('selectPrompt'))}</div>`;
  }

  const detail = state.detailCache.get(item.id);
  const canMessage = Boolean(state.caps?.message);
  const canUpdateCtx = Boolean(state.caps?.updateModelContext);

  let statusBanner = '';
  if (item.status === 'disabled_plugin') {
    statusBanner = `
      <div class="sh-banner sh-banner-warn">
        <strong>⚠️ ${escapeHtml(t('disabledBadge'))}：</strong>
        此 Skill 属于插件 <code>${escapeHtml(item.pluginDir || item.pluginName || '')}</code>，目前处于关闭状态，因此不会出现在 <code>/</code> 菜单中。可在客户端左侧 <strong>Plugins → Installed</strong> 中开启后生效。
      </div>
    `;
  } else if (item.status === 'overridden' && item.overriddenBy) {
    statusBanner = `
      <div class="sh-banner sh-banner-warn">
        <strong>ℹ️ ${escapeHtml(t('overriddenBadge'))}：</strong>
        存在同名的高优先级生效 Skill（来源：<strong>${escapeHtml(item.overriddenBy.scopeLabel)}</strong>，路径：<code>${escapeHtml(item.overriddenBy.path)}</code>），当前条目已被屏蔽。
      </div>
    `;
  } else if (item.sharedSlashWithSkill) {
    statusBanner = `
      <div class="sh-banner">
        <strong>ℹ️ 同名斜杠指令：</strong>当前环境同时安装了 <strong>${escapeHtml(item.sharedSlashWithSkill)}</strong> 中的 <code>/${escapeHtml(item.name)}</code>。
      </div>
    `;
  }

  let composerHtml = '';
  if (state.showChatComposer === 'send' || state.showChatComposer === 'new_chat') {
    const isNew = state.showChatComposer === 'new_chat';
    composerHtml = `
      <div class="sh-inline-box">
        <div style="font-size:11.5px;font-weight:600;">
          ${isNew ? '💬 ' + escapeHtml(t('newChat')) : '🚀 ' + escapeHtml(t('sendToChat'))} (<code>${escapeHtml(item.command)}</code>)
        </div>
        <div class="sh-inline-row">
          <input id="sh-composer-input" class="sh-input" type="text" placeholder="${escapeHtml(t('promptPlaceholder'))}" />
          <button id="sh-composer-submit" class="sh-btn sh-btn-primary">${escapeHtml(isNew ? t('createNow') : t('sendNow'))}</button>
          <button id="sh-composer-cancel" class="sh-btn">${escapeHtml(t('cancel'))}</button>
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

  const subfilesHtml = detail?.subfiles?.length
    ? `
      <div class="sh-box-label">${escapeHtml(t('subfilesLabel'))} (${detail.subfiles.length})</div>
      <div class="sh-subfiles">
        ${detail.subfiles.map((f) => `<span class="sh-subfile-chip">${escapeHtml(f)}</span>`).join('')}
      </div>
    `
    : '';

  const bodyHtml = state.loadingDetail && !detail
    ? `<div class="sh-empty">正在读取完整 SKILL.md...</div>`
    : renderSafeMarkdown(detail?.markdownBody || '');

  return `
    <button id="sh-back-btn" class="sh-btn sh-detail-back">${escapeHtml(t('backToList'))}</button>
    <div class="sh-detail-header">
      <div>
        <h2 class="sh-detail-title">${escapeHtml(item.command)}</h2>
        <div class="sh-detail-badges">
          <span class="sh-badge sh-badge-blue">${escapeHtml(item.category)}</span>
          <span class="sh-badge">${escapeHtml(item.scopeLabel)}</span>
          ${item.slashVisible ? `<span class="sh-badge sh-badge-green">${escapeHtml(t('slashBadge'))}</span>` : ''}
          ${item.autoModelVisible ? `<span class="sh-badge sh-badge-purple">AI 自动发现</span>` : ''}
          ${item.hasCustomNote ? `<span class="sh-badge sh-badge-amber">自定义备注</span>` : ''}
        </div>
      </div>
      <button class="sh-btn ${item.isFavorite ? 'sh-btn-primary' : ''}" id="sh-detail-star">
        ${item.isFavorite ? '★ ' + escapeHtml(t('unstar')) : '☆ ' + escapeHtml(t('star'))}
      </button>
    </div>

    ${statusBanner}

    <div class="sh-action-bar">
      <button class="sh-btn sh-btn-primary" id="sh-detail-copy">📋 ${escapeHtml(t('copyCmd'))}</button>
      ${canUpdateCtx ? `<button class="sh-btn" id="sh-detail-attach">📎 ${escapeHtml(t('attachChat'))}</button>` : ''}
      ${canMessage ? `<button class="sh-btn" id="sh-detail-send">🚀 ${escapeHtml(t('sendToChat'))}</button>` : `<button class="sh-btn" id="sh-detail-newchat">💬 ${escapeHtml(t('newChat'))}</button>`}
      ${item.fileUri ? `<button class="sh-btn" id="sh-detail-open">📄 ${escapeHtml(t('openSource'))}</button>` : ''}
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

function render() {
  const root = document.getElementById('app');
  if (!root || !state.payload) return;

  root.className = `sh-root ${state.mobileDetailOpen ? 'has-mobile-detail' : ''}`;

  const { stats, workspaces = [], selectedWorkspace = '' } = state.payload;
  const filtered = getFilteredItems();
  const counts = computeFilterCounts();

  if (!state.selectedId && filtered.length) {
    state.selectedId = filtered[0].id;
    void selectSkill(state.selectedId, false);
  }

  const filterDefs = [
    ['all', t('filterAll'), counts.all],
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
          <div class="sh-brand-sub">${escapeHtml(t('subtitle'))} · ${stats.pluginsEnabled}/${stats.pluginsTotal} 插件启用</div>
        </div>
      </div>
      <div class="sh-header-controls">
        <select id="sh-ws-select" class="sh-select" title="切换项目工作区以扫描 .agents/skills">
          <option value="" ${selectedWorkspace === '' ? 'selected' : ''}>${escapeHtml(t('globalView'))}</option>
          ${workspaces
            .map(
              (w) =>
                `<option value="${escapeHtml(w.path)}" ${selectedWorkspace === w.path ? 'selected' : ''}>📁 ${escapeHtml(w.name)}</option>`
            )
            .join('')}
        </select>
        <button id="sh-ws-add-btn" class="sh-btn">${escapeHtml(t('addWorkspace'))}</button>
        <button id="sh-refresh-btn" class="sh-btn">🔄 ${escapeHtml(t('refresh'))}</button>
        <button id="sh-lang-btn" class="sh-btn">${state.lang === 'zh' ? 'EN' : '中文'}</button>
      </div>
    </header>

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
        <div class="sh-stat-sub">Skill ${stats.skillsInstalledCount} + 原生 / ${stats.builtinSlashCount}</div>
      </button>
      <button class="sh-stat-card sh-stat-green ${state.filter === 'all' ? '' : ''}" data-stat-filter="all">
        <div class="sh-stat-label"><span>${escapeHtml(t('statActive'))}</span><span>✅</span></div>
        <div class="sh-stat-value">${stats.activeCount}</div>
        <div class="sh-stat-sub">索引常驻 ~${formatTokens(stats.totalIndexTokens)} tok</div>
      </button>
      <button class="sh-stat-card sh-stat-accent ${state.filter === 'slash' ? 'is-active' : ''}" data-stat-filter="slash">
        <div class="sh-stat-label"><span>${escapeHtml(t('statSlash'))}</span><span>⌨️</span></div>
        <div class="sh-stat-value">${stats.slashCount}</div>
        <div class="sh-stat-sub">另有 ${stats.autoOnlyCount} 项仅后台触发</div>
      </button>
      <button class="sh-stat-card sh-stat-amber ${state.filter === 'inactive' ? 'is-active' : ''}" data-stat-filter="inactive">
        <div class="sh-stat-label"><span>${escapeHtml(t('statInactive'))}</span><span>⏸️</span></div>
        <div class="sh-stat-value">${stats.inactiveCount}</div>
        <div class="sh-stat-sub">未启插件 ${stats.disabledPluginCount} · 覆盖 ${stats.overriddenCount}</div>
      </button>
    </section>

    <section class="sh-toolbar">
      <div class="sh-search-row">
        <div class="sh-search-wrap">
          <span class="sh-search-icon">🔍</span>
          <input id="sh-search-input" class="sh-input" type="text" value="${escapeHtml(state.query)}" placeholder="${escapeHtml(t('searchPlaceholder'))}" />
          ${state.query ? `<button id="sh-search-clear" class="sh-search-clear" title="清空">✕</button>` : ''}
        </div>
        <button id="sh-viewmode-btn" class="sh-btn">${state.viewMode === 'grouped' ? '📂 ' + escapeHtml(t('groupMode')) : '📄 ' + escapeHtml(t('flatMode'))}</button>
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

  bindGlobalEvents();
  bindListEvents();
  bindDetailEvents();
}

function bindGlobalEvents() {
  const wsSel = document.getElementById('sh-ws-select');
  wsSel?.addEventListener('change', (e) => {
    void callStateMutation({ selectedWorkspace: e.target.value });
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

  document.getElementById('sh-ws-confirm')?.addEventListener('click', () => {
    const val = document.getElementById('sh-ws-input')?.value?.trim();
    if (val) {
      state.showWsAdder = false;
      void callStateMutation({ addWorkspace: val });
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

  document.getElementById('sh-viewmode-btn')?.addEventListener('click', () => {
    state.viewMode = state.viewMode === 'grouped' ? 'flat' : 'grouped';
    render();
  });

  const searchInput = document.getElementById('sh-search-input');
  searchInput?.addEventListener('input', (e) => {
    state.query = e.target.value;
    const listPane = document.getElementById('sh-list-pane');
    if (listPane) {
      listPane.innerHTML = renderListHtml(getFilteredItems());
      bindListEvents();
    }
  });

  document.getElementById('sh-search-clear')?.addEventListener('click', () => {
    state.query = '';
    render();
    document.getElementById('sh-search-input')?.focus();
  });

  document.querySelectorAll('[data-filter], [data-stat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter || btn.dataset.statFilter || 'all';
      render();
    });
  });
}

function bindListEvents() {
  document.querySelectorAll('[data-group-toggle]').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      const gid = hdr.dataset.groupToggle;
      if (state.collapsedGroups.has(gid)) state.collapsedGroups.delete(gid);
      else state.collapsedGroups.add(gid);
      const listPane = document.getElementById('sh-list-pane');
      if (listPane) {
        listPane.innerHTML = renderListHtml(getFilteredItems());
        bindListEvents();
      }
    });
  });

  document.querySelectorAll('[data-star-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      void callStateMutation({ toggleFavoriteId: btn.dataset.starId });
    });
  });

  document.querySelectorAll('[data-copy-cmd]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      void copyText(btn.dataset.copyCmd, btn.dataset.copyCmd);
    });
  });

  document.querySelectorAll('[data-skill-id]').forEach((card) => {
    card.addEventListener('click', () => {
      const isNarrow = window.innerWidth < 760;
      void selectSkill(card.dataset.skillId, isNarrow);
    });
  });
}

function bindDetailEvents() {
  const item = (state.payload?.items || []).find((x) => x.id === state.selectedId);
  if (!item) return;

  document.getElementById('sh-back-btn')?.addEventListener('click', () => {
    state.mobileDetailOpen = false;
    render();
  });

  document.getElementById('sh-detail-star')?.addEventListener('click', () => {
    void callStateMutation({ toggleFavoriteId: item.id });
  });

  document.getElementById('sh-detail-copy')?.addEventListener('click', () => {
    void copyText(item.command, item.command);
  });

  document.getElementById('sh-detail-attach')?.addEventListener('click', async () => {
    try {
      const detail = state.detailCache.get(item.id);
      const ctxText = `Skill ${item.command} (${item.scopeLabel}): ${item.zhSummary}\n\n${detail?.markdownBody || item.description}`;
      await app.updateModelContext({
        content: [
          {
            type: 'text',
            text: ctxText,
            _meta: {
              'com.google.antigravity/ui': {
                label: item.command,
              },
            },
          },
        ],
      });
      showToast(`已挂载 ${item.command} 到下一条消息上下文`);
    } catch (err) {
      showToast(`挂载失败: ${err?.message || err}`);
    }
  });

  document.getElementById('sh-detail-send')?.addEventListener('click', () => {
    state.showChatComposer = state.showChatComposer === 'send' ? null : 'send';
    renderDetailOnly();
    document.getElementById('sh-composer-input')?.focus();
  });

  document.getElementById('sh-detail-newchat')?.addEventListener('click', () => {
    state.showChatComposer = state.showChatComposer === 'new_chat' ? null : 'new_chat';
    renderDetailOnly();
    document.getElementById('sh-composer-input')?.focus();
  });

  document.getElementById('sh-composer-cancel')?.addEventListener('click', () => {
    state.showChatComposer = null;
    renderDetailOnly();
  });

  document.getElementById('sh-composer-submit')?.addEventListener('click', async () => {
    const promptVal = document.getElementById('sh-composer-input')?.value?.trim() || '';
    const fullText = promptVal ? `${item.command} ${promptVal}` : item.command;
    if (state.showChatComposer === 'send') {
      try {
        await app.sendMessage({
          role: 'user',
          content: [{ type: 'text', text: fullText }],
        });
        state.showChatComposer = null;
        renderDetailOnly();
        showToast(`已发送 ${item.command} 到当前对话`);
      } catch (err) {
        await copyText(fullText, fullText);
      }
    } else {
      try {
        const res = await app.callServerTool({
          name: 'skill_hub_start_conversation',
          arguments: { command: item.name, userPrompt: promptVal },
        });
        state.showChatComposer = null;
        renderDetailOnly();
        if (res?.structuredContent?.created) {
          showToast(`已创建新对话（请查看左侧对话列表）`);
        } else {
          await copyText(fullText, fullText);
          showToast(`已复制指令 ${fullText}，可粘贴到新对话`);
        }
      } catch {
        await copyText(fullText, fullText);
      }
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
        await copyText(item.path, '文件路径（全局视图不支持分栏打开）');
      }
    } catch {
      await copyText(item.path, '文件路径');
    }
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

  document.getElementById('sh-note-save')?.addEventListener('click', () => {
    const noteVal = document.getElementById('sh-note-input')?.value || '';
    state.showNoteEditor = false;
    void callStateMutation({ noteKey: item.name, noteValue: noteVal });
  });

  document.getElementById('sh-note-reset')?.addEventListener('click', () => {
    state.showNoteEditor = false;
    void callStateMutation({ noteKey: item.name, noteValue: '' });
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
    e.preventDefault();
    document.getElementById('sh-search-input')?.focus();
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
  }
  render();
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

    // If opened directly without an immediate toolresult push, fetch via refresh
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

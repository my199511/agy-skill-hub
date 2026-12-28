/**
 * Curated Chinese 1-sentence guides & categories for Antigravity skills and
 * built-in slash commands, plus smart fallback generation for third-party skills.
 */

export const CATEGORY_META = {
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

const ZH_TO_CATEGORY_KEY = Object.fromEntries(
  Object.entries(CATEGORY_META).map(([key, meta]) => [meta.zh, key])
);

export function getCategoryKey(zhCategory) {
  return ZH_TO_CATEGORY_KEY[zhCategory] || 'custom';
}

export const BUILTIN_SLASH_COMMANDS = [
  {
    name: 'goal',
    description:
      'Recommend this when the user wants to run a long-running task (e.g., overnight) and wants the agent to be extra thorough and not stop until the goal is fully achieved.',
    zhSummary: '开启持久目标模式，适合跨夜或长周期复杂任务，要求 AI 彻底验证直至完全达成目标。',
    category: '规划与协作',
  },
  {
    name: 'compact',
    description:
      'Recommend this when the conversation is getting long and the user wants to compact or summarize the context to free up the context window.',
    zhSummary: '压缩并摘要当前过长的对话上下文，释放上下文窗口空间。',
    category: '界面与上下文',
  },
  {
    name: 'schedule',
    description:
      'Recommend this when the user wants to run an instruction on a recurring schedule or set a one-time timer.',
    zhSummary: '设置定时任务或周期性自动执行指令（Cron / 一次性定时器）。',
    category: '办公与自动化',
  },
  {
    name: 'browser',
    description:
      'Recommend this when the user\'s task involves web browsing, searching the web, or interacting with web applications.',
    zhSummary: '调用内置浏览器代理浏览网页、检索信息或自动化操作 Web 应用。',
    category: '办公与自动化',
  },
  {
    name: 'plan',
    description:
      'Recommend this when the task is complex and requires careful step-by-step planning before execution.',
    zhSummary: '进入规划模式，在动手修改前先制定详尽的分步实施计划。',
    category: '规划与协作',
  },
  {
    name: 'grill-me',
    description:
      'Recommend this when the user wants to align on a plan through an interactive interview to resolve design decisions.',
    zhSummary: '通过一问一答的交互式追问访谈，逐项敲定方案细节与设计分支。',
    category: '规划与协作',
  },
  {
    name: 'teamwork',
    description:
      'Recommend this when the user has a large project that would benefit from a team of autonomous agents working together.',
    zhSummary: '组建多智能体协作团队，并行拆解并推进大型工程任务。',
    category: '规划与协作',
  },
  {
    name: 'learn',
    description:
      'Recommend this when the user has corrected the agent or solved a complex setup and wants the agent to persist this behavior for future tasks.',
    zhSummary: '将本次纠错或复杂配置经验固化保存为持久规则/技能，供后续对话复用。',
    category: '系统与定制',
  },
  {
    name: 'boost',
    description:
      'Recommend this when the user has a complex coding or research project that requires deep thinking, strategic planning, multiple perspectives, and rigorous verification.',
    zhSummary: '开启高强度深度推理与多视角严格验证模式，适合攻坚复杂研发或调研任务。',
    category: '规划与协作',
  },
];

export const SKILL_ZH_CATALOG = {
  // Built-in Antigravity skills
  'agy-customizations': {
    zhSummary: 'Antigravity 定制体系总览指南，说明 Rules、Skills、Plugins、Hooks 与 MCP 的加载优先级和写法。',
    category: '系统与定制',
  },
  'antigravity-guide': {
    zhSummary: 'Antigravity 官方使用手册与实时文档索引，涵盖模型档位、账号配额、CLI、IDE 及桌面端功能。',
    category: '系统与定制',
  },
  automation: {
    zhSummary: '交互式设计、创建并排查后台定时自动化任务（Cron 周期任务或一次性延时提醒）。',
    category: '办公与自动化',
  },
  conversations: {
    zhSummary: '通过本地 HTTP+JSON 接口编程管理会话（创建、列出、归档、置顶、标星或删除对话）。',
    category: '系统与定制',
  },
  document_deliverables: {
    zhSummary: '规范生成高质量文档交付物（报告、方案、表格或演示文稿）的排版与交付标准。',
    category: '办公与自动化',
  },
  generative_ui: {
    zhSummary: '在对话内或独立面板中渲染交互式 HTML 组件、图表、流程图与可视化演示。',
    category: '界面与上下文',
  },
  'mcp-app-development': {
    zhSummary: '开发、打包与调试 Antigravity MCP App 交互界面插件（支持对话内嵌、右侧分栏与左侧全屏入口）。',
    category: '系统与定制',
  },
  'migrate-agent-settings': {
    zhSummary: '将 Claude Code、Codex、Cursor 或 Gemini CLI 的配置、MCP 与技能一键迁移为 Antigravity 插件。',
    category: '系统与定制',
  },
  'migrate-workflows': {
    zhSummary: '扫描旧版 workflows 文件并自动迁移为新版 SKILL.md 技能规范，同时安全归档旧文件。',
    category: '系统与定制',
  },
  swarm: {
    zhSummary: '原生多 Agent 蜂群协作编排指南，用于规划子智能体分工、共享看板与并行交付。',
    category: '规划与协作',
  },
  'permissioned-github': {
    zhSummary: '通过受控权限流程安全访问和操作 GitHub 仓库、PR 与 Issue。',
    category: '代码与架构',
  },
  plugin: {
    zhSummary: '管理与打包 Antigravity 插件（查询已安装清单、启停/卸载引导、打包技能与 MCP 配置）。',
    category: '系统与定制',
  },
  'run-workflow': {
    zhSummary: '编写并运行 Python 动态工作流脚本（run_workflow），对多文件或多阶段 Agent 任务做扇出编排。',
    category: '规划与协作',
  },
  swarm_monitor: {
    zhSummary: '原生蜂群监控员专用技能，定时检测协作进度是否停滞并唤醒对应成员。',
    category: '规划与协作',
  },
  swarm_narrator: {
    zhSummary: '蜂群协作解说员专用技能，用于向用户同步多智能体团队的阶段性进展。',
    category: '规划与协作',
  },
  swarm_pane: {
    zhSummary: '蜂群协调者专用技能，用于更新 Swarm 侧边看板的全局目标、任务分组与时间线。',
    category: '规划与协作',
  },
  theme: {
    zhSummary: '定制与切换 Antigravity 界面主题配色与视觉风格规范。',
    category: '界面与上下文',
  },
  'ui-plugin-navigation': {
    zhSummary: '在对话中识别并生成可点击的 sidecar:// 快捷胶囊，一键打开对应的插件侧栏面板。',
    category: '界面与上下文',
  },

  // Installed productivity & UI plugins
  'skill-hub': {
    zhSummary: '打开「技能中心」可视化面板，盘点已安装与当前可用 Skill、查看 `/` 指令中文导读与 Token 占用。',
    category: '界面与上下文',
  },
  context: {
    zhSummary: '打开原生 Context 侧边栏，实时查看当前对话窗口 Token 占用、缓存命中率与分类明细。',
    category: '界面与上下文',
  },
  'context-mode': {
    zhSummary: '通过本地 SQLite FTS5 检索与沙盒执行压缩大文件/日志输出，大幅节省上下文窗口 Token。',
    category: '界面与上下文',
  },
  'branch-session': {
    zhSummary: '从当前完整对话轨迹的指定历史轮次分叉创建全新会话，方便回溯尝试不同思路。',
    category: '界面与上下文',
  },
  'agy-beautify': {
    zhSummary: '管理 AGY Beautify 全能美化与效率套件（DIY 模块、外部子代理、监控台、免 TUN 代理等）。',
    category: '界面与上下文',
  },
  'sidecar-studio': {
    zhSummary: '打开 Sidecar Studio 三合一侧边工作台（文件树、Office/PDF/媒体预览、划词引用与对话轨迹）。',
    category: '界面与上下文',
  },
  'colab-sniper': {
    zhSummary: '监控 Google Colab 算力状态并自动排队抢占 GPU/TPU 计算资源。',
    category: '办公与自动化',
  },
  'usage-panel': {
    zhSummary: '打开用量统计面板，查看各模型 Token 消耗、API 等价费用与缓存节省情况。',
    category: '界面与上下文',
  },
  gmail: {
    zhSummary: '使用 Go CLI 读取、搜索、发送、回复与管理 Gmail 邮件、草稿、标签及附件。',
    category: '办公与自动化',
  },

  // Matt Pocock engineering skills
  'ask-matt': {
    zhSummary: '以资深工程顾问视角审视代码与方案取舍，给出务实的技术建议。',
    category: '代码与架构',
  },
  'code-review': {
    zhSummary: '并行从「代码规范」与「需求规格」两个维度对当前分支或变更集做全面 Code Review。',
    category: '代码与架构',
  },
  'codebase-design': {
    zhSummary: '运用深模块（Deep Modules）设计词汇优化模块边界、接口抽象与 AI 可读性。',
    category: '代码与架构',
  },
  'diagnosing-bugs': {
    zhSummary: '针对疑难 Bug 与性能回退执行系统化根因定位与复现排查循环。',
    category: '代码与架构',
  },
  'domain-modeling': {
    zhSummary: '梳理并沉淀项目领域模型、术语表（GLOSSARY.md）及架构决策记录（ADR）。',
    category: '代码与架构',
  },
  'grill-me': {
    zhSummary: '通过持续追问对方案或设计做压力测试，帮助提前暴露边界与隐含假设。',
    category: '规划与协作',
  },
  'grill-with-docs': {
    zhSummary: '结合项目文档与外部资料对设计方案进行深度拷问与对齐。',
    category: '规划与协作',
  },
  grilling: {
    zhSummary: '以设计树方式分轮次精准追问决策分支，直到双方对方案达成完全一致。',
    category: '规划与协作',
  },
  handoff: {
    zhSummary: '生成结构化的会话交接摘要，便于在新对话或新 Agent 中无缝衔接工作进度。',
    category: '规划与协作',
  },
  implement: {
    zhSummary: '按照既定方案端到端推进功能编码、测试与落地交付。',
    category: '代码与架构',
  },
  'implement-spec': {
    zhSummary: '严格对照需求/技术规格说明书逐项实现功能并完成验收核对。',
    category: '代码与架构',
  },
  'improve-codebase-architecture': {
    zhSummary: '分析代码库耦合点与坏味道，规划渐进式架构重构方案。',
    category: '代码与架构',
  },
  pr: {
    zhSummary: '根据当前变更集自动提炼清晰、结构化的 Pull Request 描述正文。',
    category: '代码与架构',
  },
  prototype: {
    zhSummary: '快速搭建一次性轻量原型，用于验证状态模型、交互逻辑或 UI 效果。',
    category: '代码与架构',
  },
  research: {
    zhSummary: '依据高可信一手源码与官方文档展开调研，并将结论沉淀为仓库 Markdown 文档。',
    category: '规划与协作',
  },
  retro: {
    zhSummary: '对已完成的开发阶段或任务进行复盘总结，提炼经验与改进项。',
    category: '规划与协作',
  },
  'setup-matt-pocock-skills': {
    zhSummary: '初始化或配置 Matt Pocock 工程技能套件的工作流环境。',
    category: '系统与定制',
  },
  tdd: {
    zhSummary: '严格遵循测试驱动开发（红-绿-重构）流程编写集成测试与业务实现。',
    category: '代码与架构',
  },
  teach: {
    zhSummary: '循序渐进地讲解代码原理或技术概念，结合示例帮助理解掌握。',
    category: '规划与协作',
  },
  'to-questionnaire': {
    zhSummary: '将模糊需求整理成结构化调研问卷，以便快速收集关键决策信息。',
    category: '规划与协作',
  },
  'to-spec': {
    zhSummary: '把零散想法或对话讨论收敛为清晰可执行的功能规格说明书（Spec）。',
    category: '规划与协作',
  },
  'to-tickets': {
    zhSummary: '将规格说明拆解为粒度适中、带验收标准的研发任务单（Tickets）。',
    category: '规划与协作',
  },
  triage: {
    zhSummary: '对大量 Issue、报错或待办事项进行优先级分级与分诊归类。',
    category: '规划与协作',
  },
  'wait-what': {
    zhSummary: '在发现反常现象或逻辑矛盾时暂停核查，快速梳理事实并澄清疑问。',
    category: '规划与协作',
  },
  wayfinder: {
    zhSummary: '在陌生代码库或复杂任务起步阶段快速指明探索路径与切入点。',
    category: '规划与协作',
  },
  wizard: {
    zhSummary: '生成交互式 Bash 向导脚本，引导人工完成秘钥配置、基础设施开通等操作。',
    category: '办公与自动化',
  },
  'writing-for-agents': {
    zhSummary: '编写与优化面向 AI Agent 的提示文档（SKILL.md、AGENTS.md、CLAUDE.md）。',
    category: '系统与定制',
  },

  // Firebase plugin
  'firebase-basics': {
    zhSummary: 'Firebase CLI 基础配置指南：安装检查、登录认证、项目创建切换及客户端配置文件下载。',
    category: 'Firebase 云开发',
  },
  'firebase-auth-basics': {
    zhSummary: '在应用中集成 Firebase Authentication 用户登录认证、账号管理与规则鉴权。',
    category: 'Firebase 云开发',
  },
  'firebase-firestore': {
    zhSummary: '配置与查询 Cloud Firestore 数据库，涵盖数据建模、复合索引及多端 SDK 集成。',
    category: 'Firebase 云开发',
  },
  'firestore-rules-creation': {
    zhSummary: '设计、编写并加固生产级 Cloud Firestore 安全规则（firestore.rules）。',
    category: 'Firebase 云开发',
  },
  'firebase-security-rules-auditor': {
    zhSummary: '对 Firestore 与 Cloud Storage 安全规则进行红队审计，排查越权与逻辑漏洞。',
    category: 'Firebase 云开发',
  },
  'firebase-hosting-basics': {
    zhSummary: '部署与配置经典 Firebase Hosting 静态站点、SPA 路由重写与预览通道。',
    category: 'Firebase 云开发',
  },
  'firebase-app-hosting-basics': {
    zhSummary: '使用 Firebase App Hosting 部署 Next.js / Angular 等全栈 SSR 应用并管理密钥。',
    category: 'Firebase 云开发',
  },
  'firebase-ai-logic-basics': {
    zhSummary: '在 Web 应用中安全集成 Firebase AI Logic（Gemini API）多模态推理与结构化输出。',
    category: 'Firebase 云开发',
  },
  'firebase-data-connect': {
    zhSummary: '构建并部署基于 PostgreSQL 的 Firebase Data Connect 强类型关系型后端与 SDK。',
    category: 'Firebase 云开发',
  },
  'firebase-crashlytics': {
    zhSummary: '为移动或桌面应用开通并集成 Firebase Crashlytics 崩溃监控与错误上报。',
    category: 'Firebase 云开发',
  },
  'firebase-remote-config-basics': {
    zhSummary: '管理 Firebase Remote Config 云端参数模板、灰度开关与实时配置拉取。',
    category: 'Firebase 云开发',
  },
  'extension-to-functions-codebase': {
    zhSummary: '将 Firebase Extension 转换为独立的 Cloud Functions 代码库或可发布 npm 包。',
    category: 'Firebase 云开发',
  },
  'xcode-project-setup': {
    zhSummary: '安全修改 Xcode 工程（.pbxproj），自动添加 Swift Package 依赖并链接库文件。',
    category: 'Firebase 云开发',
  },

  // Gemini API plugin
  'gemini-api-cli': {
    zhSummary: '通过命令行调用 Gemini API 生成图片/音视频、转写音频、深度调研或分析 YouTube。',
    category: 'Gemini 与多模态',
  },
  'gemini-api-dev': {
    zhSummary: '使用最新版 google-genai SDK 开发文本、多模态理解、语音克隆、图像/视频生成等应用。',
    category: 'Gemini 与多模态',
  },
  'gemini-embeddings-rag': {
    zhSummary: '基于 Gemini Embeddings 与 File Search 构建检索增强生成（RAG）、向量检索与引用溯源。',
    category: 'Gemini 与多模态',
  },
  'gemini-live-api-dev': {
    zhSummary: '基于 Gemini Live API 构建低延迟双向音视频流式交互、实时转录与同声传译应用。',
    category: 'Gemini 与多模态',
  },
  'gemini-omni-flash-api': {
    zhSummary: '使用 Gemini Omni 1.2 Flash 进行生成式视频编辑、文生视频、首尾帧过渡与视频延展。',
    category: 'Gemini 与多模态',
  },
  'genie-4-live-world': {
    zhSummary: '接入 Genie 4 实时交互世界模型，实现 16:9 24fps 实时交互视频流与动作控制模拟。',
    category: 'Gemini 与多模态',
  },

  // Chrome DevTools plugin
  'chrome-devtools': {
    zhSummary: '通过 Chrome DevTools MCP 调试网页、自动化浏览器交互、分析性能与抓包排查网络请求。',
    category: '浏览器与调试',
  },
  'a11y-debugging': {
    zhSummary: '使用 Chrome DevTools MCP 审计与修复网页无障碍访问（ARIA、键盘导航、对比度与语义 HTML）。',
    category: '浏览器与调试',
  },
  'cookie-debugging': {
    zhSummary: '检查并排查 Cookie、会话鉴权（401/403）、SameSite/Partitioned 警告与隐私合规问题。',
    category: '浏览器与调试',
  },
  'debug-optimize-lcp': {
    zhSummary: '使用 Chrome DevTools 诊断并优化网页最大内容绘制（LCP）与 Core Web Vitals 加载性能。',
    category: '浏览器与调试',
  },
  'inspect-in-devtools': {
    zhSummary: '直连 Chrome DevTools 界面进行交互式 UI/UX 审查、查看当前选中元素与响应页面评论线程。',
    category: '浏览器与调试',
  },
  'memory-leak-debugging': {
    zhSummary: '借助 Chrome DevTools 堆快照采集与对比，定位并解决前端或 Node.js 内存泄漏与 OOM 问题。',
    category: '浏览器与调试',
  },
  troubleshooting: {
    zhSummary: '排查 Chrome DevTools MCP 连接失败、页面目标不可达或服务初始化异常等问题。',
    category: '浏览器与调试',
  },

  // Superpowers engineering workflow plugin
  brainstorming: {
    zhSummary: '在动手写代码前先展开结构化头脑风暴，澄清用户真实意图、边界约束与设计方案。',
    category: '规划与协作',
  },
  'diagnosing-superpowers': {
    zhSummary: '自检与排查 Superpowers 插件技能加载状态、触发链路及工作流环境问题。',
    category: '系统与定制',
  },
  'dispatching-parallel-agents': {
    zhSummary: '将相互独立的多项排查或研发子任务并行派发给多个子代理协同推进。',
    category: '规划与协作',
  },
  'executing-plans': {
    zhSummary: '按既定实施计划分批执行编码与验证任务，并在关键检查点汇报对齐进度。',
    category: '规划与协作',
  },
  'finishing-a-development-branch': {
    zhSummary: '在开发分支测试通过后引导完成收尾决策（合并主干、提 PR、保留或清理分支）。',
    category: '代码与架构',
  },
  'receiving-code-review': {
    zhSummary: '以技术事实为依据理性评估并落实 Code Review 意见，避免盲目附和或遗漏验证。',
    category: '代码与架构',
  },
  'requesting-code-review': {
    zhSummary: '在完成关键功能或合并前主动发起结构化代码审查，核对规范与需求偏差。',
    category: '代码与架构',
  },
  'subagent-driven-development': {
    zhSummary: '在当前会话内按实施计划逐项派发独立子代理完成编码与双阶段复核。',
    category: '规划与协作',
  },
  'systematic-debugging': {
    zhSummary: '面对 Bug、测试失败或异常行为时坚持先定位根因再修复的四阶段系统化调试法。',
    category: '代码与架构',
  },
  'test-driven-development': {
    zhSummary: '在编写任何业务代码前先写失败测试（红-绿-重构），保证变更可验证且无回退。',
    category: '代码与架构',
  },
  'using-git-worktrees': {
    zhSummary: '使用隔离的 Git Worktree 工作目录推进新特性研发，避免污染主工作区。',
    category: '代码与架构',
  },
  'using-superpowers': {
    zhSummary: 'Superpowers 技能总控入口，规范在每轮任务开始前如何检索并遵循已安装技能流程。',
    category: '系统与定制',
  },
  'verification-before-completion': {
    zhSummary: '在宣称完成、修复或提交之前强制运行真实校验命令并核对输出证据。',
    category: '代码与架构',
  },
  'writing-plans': {
    zhSummary: '将多步骤需求细化为可直接按步执行的详细技术实施计划与验证清单。',
    category: '规划与协作',
  },
  'writing-skills': {
    zhSummary: '编写、迭代并用实战场景验证新的 SKILL.md 技能规范文档。',
    category: '系统与定制',
  },

  // Popular official & community ecosystem skills
  'context7-mcp': {
    zhSummary: '通过 Context7 MCP 实时查询第三方框架与库的最新官方文档和精准代码示例。',
    category: '代码与架构',
  },
  github: {
    zhSummary: '通过官方 gh CLI 管理 GitHub PR、Issue、Actions CI 日志、Release 与仓库检索。',
    category: '代码与架构',
  },
  memory: {
    zhSummary: '跨会话检索、沉淀与维护长期记忆与项目背景知识。',
    category: '界面与上下文',
  },
  'agent-reach': {
    zhSummary: '只读读取多平台公开内容（小红书、B站、X/Twitter、Reddit、YouTube 字幕、GitHub、雪球等）。',
    category: '办公与自动化',
  },

  // InVideo plugin
  invideo: {
    zhSummary: 'InVideo 视频制作核心入口：统筹剪辑、拼接、字幕、调色与项目时间线导出。',
    category: 'InVideo 视频工作流',
  },
  'invideo-generate': {
    zhSummary: '在 InVideo 中生成 AI 画面、视频片段、配音旁白、配乐、音效与 3D 素材。',
    category: 'InVideo 视频工作流',
  },
  'invideo-media': {
    zhSummary: '检索、管理与校验 InVideo 上传素材、商用图库视频、音乐版权与音频降噪配音。',
    category: 'InVideo 视频工作流',
  },
  'invideo-timeline': {
    zhSummary: '精细操作 InVideo 时间线：帧级计算、多轨叠加、关键帧动画、变速与调色 LUT。',
    category: 'InVideo 视频工作流',
  },
  'invideo-pipeline': {
    zhSummary: '批量自动化视频流水线（CSV 批量成片、JSON 输出、幂等键与多 Agent 协作）。',
    category: 'InVideo 视频工作流',
  },
  'higgsfield-to-invideo': {
    zhSummary: '将 Higgsfield 生成的视频片段导入 InVideo 排序剪辑、配字幕配乐并成片导出。',
    category: 'InVideo 视频工作流',
  },
  'hyperframes-to-invideo': {
    zhSummary: '将 HyperFrames 合成工程渲染上传至 InVideo 完成二次剪辑、加字幕配乐与导出。',
    category: 'InVideo 视频工作流',
  },
  'magnific-to-invideo': {
    zhSummary: '将 Magnific 生成的视频片段导入 InVideo 完成编排、字幕配乐与成品导出。',
    category: 'InVideo 视频工作流',
  },
  'openedit-to-invideo': {
    zhSummary: '将 OpenEdit 剪辑方案渲染并导入 InVideo 精修剪辑、添加字幕配乐与导出。',
    category: 'InVideo 视频工作流',
  },
  'remotion-to-invideo': {
    zhSummary: '将 Remotion 编程视频合成渲染上传至 InVideo 完成剪辑、加字幕配乐与导出。',
    category: 'InVideo 视频工作流',
  },
  'runway-to-invideo': {
    zhSummary: '将 Runway 生成的视频片段导入 InVideo 完成排序剪辑、字幕配乐与导出。',
    category: 'InVideo 视频工作流',
  },
};

const CJK_RE = /[\u4e00-\u9fff]/;

function inferCategory(name, description, scope) {
  const hay = `${name} ${description} ${scope}`.toLowerCase();
  if (hay.includes('firebase') || hay.includes('firestore') || hay.includes('xcode')) {
    return 'Firebase 云开发';
  }
  if (hay.includes('gemini') || hay.includes('genie-4')) {
    return 'Gemini 与多模态';
  }
  if (hay.includes('invideo')) {
    return 'InVideo 视频工作流';
  }
  if (
    hay.includes('devtools') ||
    hay.includes('a11y') ||
    hay.includes('cookie') ||
    hay.includes('lcp') ||
    hay.includes('memory-leak') ||
    hay.includes('chrome')
  ) {
    return '浏览器与调试';
  }
  if (hay.includes('context') || hay.includes('ui') || hay.includes('theme') || hay.includes('beautify') || hay.includes('sidecar') || hay.includes('usage') || hay.includes('memory')) {
    return '界面与上下文';
  }
  if (hay.includes('review') || hay.includes('tdd') || hay.includes('bug') || hay.includes('code') || hay.includes('pr') || hay.includes('github') || hay.includes('domain') || hay.includes('prototype') || hay.includes('worktree') || hay.includes('debug')) {
    return '代码与架构';
  }
  if (hay.includes('plan') || hay.includes('swarm') || hay.includes('grill') || hay.includes('research') || hay.includes('workflow') || hay.includes('triage') || hay.includes('spec') || hay.includes('brainstorm') || hay.includes('subagent')) {
    return '规划与协作';
  }
  if (hay.includes('plugin') || hay.includes('skill') || hay.includes('mcp') || hay.includes('migrat') || hay.includes('custom') || hay.includes('conversation') || hay.includes('superpower')) {
    return '系统与定制';
  }
  if (hay.includes('mail') || hay.includes('schedule') || hay.includes('automat') || hay.includes('document') || hay.includes('browser') || hay.includes('colab') || hay.includes('reach')) {
    return '办公与自动化';
  }
  return '自定义扩展';
}

function buildFallbackZhSummary(name, description, scope) {
  const text = (description || '').replace(/\s+/g, ' ').trim();
  if (!text) {
    return `来自 ${scope} 的技能（暂无描述，可点击查看 SKILL.md 正文）。`;
  }
  if (CJK_RE.test(text)) {
    const firstSentence = text.split(/[。！？\n]/)[0].trim();
    return firstSentence ? `${firstSentence}。` : text.slice(0, 90);
  }
  const triggerMatch = /(?:Use (?:this skill )?when|Trigger when|Activate for)\s+([^.!?]+)/i.exec(text);
  const firstClause = text.split(/[.!?]/)[0].trim();
  if (triggerMatch) {
    const cond = triggerMatch[1].trim().slice(0, 90);
    return `适用场景：${cond}（点击右侧查看完整英文说明与 SKILL.md）。`;
  }
  return `英文技能导读：${firstClause.slice(0, 100)}${firstClause.length > 100 ? '...' : ''}`;
}

export function resolveZhMetadata(name, description, scope, customNotes = {}) {
  const customNote = typeof customNotes?.[name] === 'string' ? customNotes[name].trim() : '';
  const preset = SKILL_ZH_CATALOG[name];
  const category = preset?.category || inferCategory(name, description, scope);
  const categoryKey = getCategoryKey(category);
  const baseZhSummary = preset?.zhSummary || buildFallbackZhSummary(name, description, scope);
  const zhSummary = customNote || baseZhSummary;
  const isNativeZh = CJK_RE.test(description || '');
  return {
    zhSummary,
    defaultZhSummary: baseZhSummary,
    hasCustomNote: Boolean(customNote),
    category,
    categoryKey,
    isNativeZh,
  };
}

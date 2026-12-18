---
name: skill-hub
description: >-
  Open the interactive Skill Hub (技能中心) dashboard to inspect all installed vs.
  active skills, `/` slash commands, bilingual Chinese/English summaries, token
  usage estimates, and source files. Use when the user asks to browse, search,
  audit, or count their Antigravity skills or runs `/skill-hub`.
---

# Skill Hub (技能中心)

Use the `open_skill_hub` MCP tool to open the interactive **技能中心 (Skill Hub)** UI and inspect the user's installed and active skills.

## Steps

1. Call `open_skill_hub` with optional filters if the user asked for a specific keyword or scope:
   - `query`: search keyword (optional)
   - `filter`: one of `all`, `slash`, `favorites`, `plugin`, `global`, `workspace`, `builtin`, `auto`, `inactive` (optional)
   - `workspace`: optional absolute path to a project directory to inspect `.agents/skills` overrides
2. Summarize the key counts returned (`totalInstalled`, `activeCount`, `slashCount`, `inactiveCount`) concisely in the user's language, and point out the rendered Skill Hub panel.

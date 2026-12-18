#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${HOME}/.gemini/config/plugins/agy-skill-hub"

echo "Installing agy-skill-hub (技能中心) to ${TARGET_DIR} ..."
mkdir -p "${TARGET_DIR}"

rm -rf "${TARGET_DIR}/mcp" "${TARGET_DIR}/ui" "${TARGET_DIR}/assets" "${TARGET_DIR}/skills"
cp "${SCRIPT_DIR}/plugin.json" "${TARGET_DIR}/plugin.json"
cp "${SCRIPT_DIR}/mcp_config.json" "${TARGET_DIR}/mcp_config.json"
cp "${SCRIPT_DIR}/LICENSE" "${TARGET_DIR}/LICENSE"
[ -f "${SCRIPT_DIR}/README.md" ] && cp "${SCRIPT_DIR}/README.md" "${TARGET_DIR}/README.md" || true
[ -f "${SCRIPT_DIR}/README_EN.md" ] && cp "${SCRIPT_DIR}/README_EN.md" "${TARGET_DIR}/README_EN.md" || true

cp -R "${SCRIPT_DIR}/mcp" "${TARGET_DIR}/mcp"
cp -R "${SCRIPT_DIR}/ui" "${TARGET_DIR}/ui"
cp -R "${SCRIPT_DIR}/assets" "${TARGET_DIR}/assets"
cp -R "${SCRIPT_DIR}/skills" "${TARGET_DIR}/skills"

echo "Installed successfully!"
echo "Open Antigravity -> left sidebar '技能中心' (or run /skill-hub in chat)."

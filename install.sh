#!/usr/bin/env bash
set -euo pipefail

REPO_SLUG="my199511/agy-skill-hub"
TARGET_DIR="${HOME}/.gemini/config/plugins/agy-skill-hub"

SCRIPT_DIR=""
if [ -n "${BASH_SOURCE[0]:-}" ] && [ -f "${BASH_SOURCE[0]}" ]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fi

copy_runtime_files() {
  local src_dir="$1"
  echo "Installing agy-skill-hub (技能中心) to ${TARGET_DIR} ..."
  mkdir -p "${TARGET_DIR}"

  rm -rf "${TARGET_DIR}/mcp" "${TARGET_DIR}/sidecars" "${TARGET_DIR}/ui" "${TARGET_DIR}/assets" "${TARGET_DIR}/skills"
  cp "${src_dir}/plugin.json" "${TARGET_DIR}/plugin.json"
  cp "${src_dir}/mcp_config.json" "${TARGET_DIR}/mcp_config.json"
  cp "${src_dir}/LICENSE" "${TARGET_DIR}/LICENSE"
  [ -f "${src_dir}/README.md" ] && cp "${src_dir}/README.md" "${TARGET_DIR}/README.md" || true
  [ -f "${src_dir}/README_EN.md" ] && cp "${src_dir}/README_EN.md" "${TARGET_DIR}/README_EN.md" || true

  cp -R "${src_dir}/mcp" "${TARGET_DIR}/mcp"
  [ -d "${src_dir}/sidecars" ] && cp -R "${src_dir}/sidecars" "${TARGET_DIR}/sidecars" || true
  cp -R "${src_dir}/ui" "${TARGET_DIR}/ui"
  cp -R "${src_dir}/assets" "${TARGET_DIR}/assets"
  cp -R "${src_dir}/skills" "${TARGET_DIR}/skills"
}

if [ -n "${SCRIPT_DIR}" ] && [ -f "${SCRIPT_DIR}/plugin.json" ]; then
  copy_runtime_files "${SCRIPT_DIR}"
else
  TMP_DIR="$(mktemp -d)"
  trap 'rm -rf "${TMP_DIR}"' EXIT
  ARCHIVE_URL="https://github.com/${REPO_SLUG}/archive/refs/heads/main.tar.gz"
  echo "Downloading ${REPO_SLUG} from GitHub..."
  curl -fsSL "${ARCHIVE_URL}" -o "${TMP_DIR}/agy-skill-hub.tar.gz"
  tar -xzf "${TMP_DIR}/agy-skill-hub.tar.gz" -C "${TMP_DIR}"
  SRC_ROOT="$(find "${TMP_DIR}" -maxdepth 2 -name "plugin.json" -print -quit | xargs dirname)"
  if [ -z "${SRC_ROOT}" ] || [ ! -f "${SRC_ROOT}/plugin.json" ]; then
    echo "Failed to locate plugin.json in downloaded archive." >&2
    exit 1
  fi
  copy_runtime_files "${SRC_ROOT}"
fi

echo "Installed successfully!"
echo "Open Antigravity -> left sidebar '技能中心' (or run /skill-hub in chat)."

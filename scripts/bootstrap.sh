#!/usr/bin/env bash
# Configure a repository created from the agent-repo-template.
#
# Requires: gh (authenticated with admin rights), node, bash.
set -euo pipefail

OWNER=""
REPO=""
HANDLE=""
RULESET_NAME="main-protection"
DRY_RUN=0
CHECKS=()

usage() {
  cat <<'EOF'
Usage: ./scripts/bootstrap.sh [options]

  --owner <owner>       GitHub owner (default: current repo)
  --repo <repo>         GitHub repo (default: current repo)
  --handle <handle>     CODEOWNERS handle without @ (default: gh api user)
  --check <name>        Required status check; repeatable
  --ruleset-name <n>    Ruleset name (default: main-protection)
  --dry-run             Print commands without executing
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --owner) OWNER="${2:?}"; shift 2 ;;
    --repo) REPO="${2:?}"; shift 2 ;;
    --handle) HANDLE="${2:?}"; shift 2 ;;
    --check) CHECKS+=("${2:?}"); shift 2 ;;
    --ruleset-name) RULESET_NAME="${2:?}"; shift 2 ;;
    --dry-run) DRY_RUN=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "unknown argument: $1" >&2; usage; exit 1 ;;
  esac
done

command -v gh >/dev/null 2>&1 || { echo "gh not found; install GitHub CLI first" >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "node not found" >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "run: gh auth login" >&2; exit 1; }

if [[ -z "$OWNER" || -z "$REPO" ]]; then
  read -r OWNER REPO < <(gh repo view --json owner,name --jq '.owner.login + " " + .name')
fi
if [[ -z "$HANDLE" ]]; then
  HANDLE="$(gh api user --jq .login)"
fi
if [[ ${#CHECKS[@]} -eq 0 ]]; then
  CHECKS=("verify (ubuntu-latest, node 22)")
fi

run() {
  if [[ "$DRY_RUN" == "1" ]]; then
    printf '[dry-run]'
    printf ' %q' "$@"
    printf '\n'
  else
    "$@"
  fi
}

echo "repo=$OWNER/$REPO handle=@$HANDLE ruleset=$RULESET_NAME"
echo "checks=${CHECKS[*]}"

# --- labels ---------------------------------------------------------------
while IFS='|' read -r name color desc; do
  [[ -z "$name" ]] && continue
  run gh label create "$name" --color "$color" --description "$desc" --force --repo "$OWNER/$REPO"
done <<'LABELS'
type:bug|d73a4a|缺陷
type:feat|a2eeef|功能
type:docs|0075ca|文档
needs-triage|fbca04|等待分诊
agent:go|0e8a16|允许 Agent 动代码
agent:queued|c2e0c6|已接单，排队
agent:running|1d76db|Agent 正在执行
agent:pr|5319e7|已开 PR
agent:blocked|b60205|卡住，需要人回答
needs-human|e99695|必须人处理
risk:high|d93f0b|高风险路径
automerge|0e8a16|允许自动合并（仅白名单）
agent:pause|6a737d|暂停该 Issue 的 Agent
LABELS

# --- CODEOWNERS -----------------------------------------------------------
if [[ -f .github/CODEOWNERS ]] && grep -q '@your-github-handle' .github/CODEOWNERS; then
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "[dry-run] replace @your-github-handle with @$HANDLE in .github/CODEOWNERS"
  else
    tmp="$(mktemp)"
    sed "s/@your-github-handle/@$HANDLE/g" .github/CODEOWNERS > "$tmp"
    mv "$tmp" .github/CODEOWNERS
    echo "updated .github/CODEOWNERS"
  fi
elif [[ ! -f .github/CODEOWNERS ]]; then
  echo "warning: .github/CODEOWNERS not found" >&2
fi

# --- ruleset --------------------------------------------------------------
USER_ID="$(gh api user --jq .id)"
RULESET_FILE="$(mktemp)"
trap 'rm -f "$RULESET_FILE"' EXIT
RULESET_ARGS=(--name "$RULESET_NAME" --bypass-user-id "$USER_ID")
for check in "${CHECKS[@]}"; do
  RULESET_ARGS+=(--check "$check")
done
node scripts/ruleset.mjs "${RULESET_ARGS[@]}" > "$RULESET_FILE"

EXISTING_ID="$(gh api "repos/$OWNER/$REPO/rulesets" \
  --jq ".[] | select(.name == \"$RULESET_NAME\") | .id" 2>/dev/null | head -n1 || true)"

if [[ "$DRY_RUN" == "1" ]]; then
  if [[ -n "$EXISTING_ID" ]]; then
    echo "[dry-run] update ruleset $RULESET_NAME ($EXISTING_ID)"
  else
    echo "[dry-run] create ruleset $RULESET_NAME"
  fi
else
  if [[ -n "$EXISTING_ID" ]]; then
    if ! gh api --method PUT "repos/$OWNER/$REPO/rulesets/$EXISTING_ID" --input "$RULESET_FILE" >/dev/null; then
      echo "ruleset update failed. Private repos on GitHub Free need Pro or public." >&2
      exit 1
    fi
    echo "updated ruleset $RULESET_NAME"
  else
    if ! gh api --method POST "repos/$OWNER/$REPO/rulesets" --input "$RULESET_FILE" >/dev/null; then
      echo "ruleset create failed. Private repos on GitHub Free need Pro or public." >&2
      exit 1
    fi
    echo "created ruleset $RULESET_NAME"
  fi
fi

# --- Dependabot -----------------------------------------------------------
if [[ "$DRY_RUN" == "1" ]]; then
  echo "[dry-run] enable Dependabot alerts + security updates"
else
  gh api --method PUT "repos/$OWNER/$REPO/vulnerability-alerts" >/dev/null 2>&1 \
    || echo "warning: could not enable Dependabot alerts" >&2
  gh api --method PUT "repos/$OWNER/$REPO/automated-security-fixes" >/dev/null 2>&1 \
    || echo "warning: could not enable Dependabot security updates" >&2
fi

cat <<EOF

Done.
- labels: 13
- CODEOWNERS: @$HANDLE
- ruleset: $RULESET_NAME
- checks: ${CHECKS[*]}

Next:
  git add .github/CODEOWNERS
  git commit -m "chore: configure CODEOWNERS"
  git push
EOF

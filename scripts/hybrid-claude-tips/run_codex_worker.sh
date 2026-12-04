#!/bin/bash
# Unattended Codex subscription worker sharing the hybrid 190-country queue ($0 API cost).
# Strictly 3 concurrent slots (1..3) per AGENTS.md.
# Usage: run_codex_worker.sh <slot>
cd /Users/juboklee/life-project/life-help/scripts/hybrid-claude-tips || exit 1
SLOT=$1
CODEX_BIN=$(ls -1 /Users/juboklee/.vscode/extensions/openai.chatgpt-*/bin/macos-aarch64/codex 2>/dev/null | head -n 1)
if [ -z "$CODEX_BIN" ]; then
  echo "ERR: codex binary not found" >&2
  exit 1
fi
mkdir -p /Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/out
LOG=/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/codex-worker-$SLOT.log
STOP=/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/STOP
fails=0
PROMPT='Read /Users/juboklee/life-project/life-help/scripts/hybrid-claude-tips/WORKER.md and follow it exactly in silent non-stop mode. Claim one task with /usr/bin/python3 claim.py d'"$SLOT"' and handle only that key according to its task_type. Complete every required key, write directly with /usr/bin/python3, and validate. On any ERR or missing/mismatched key, repair only the missing or invalid keys/fields, preserve the rest, resave the complete output, and rerun validation until OK. Never abandon a claimed key or claim another before OK. Continue until NONE or context near 60%. No network.'
while [ ! -e "$STOP" ]; do
  left=$(/usr/bin/python3 claim.py --peek)
  if [ "$left" = "NONE" ]; then echo "$(date +%T) queue empty" >> "$LOG"; break; fi
  out=$("$CODEX_BIN" exec --dangerously-bypass-approvals-and-sandbox \
        -C /Users/juboklee/life-project/life-help/scripts/hybrid-claude-tips \
        "$PROMPT" 2>&1); rc=$?
  echo "$(date +%T) rc=$rc $(echo "$out" | tail -c 300 | LC_ALL=C tr '\n' ' ')" >> "$LOG"
  if [ $rc -ne 0 ] || echo "$out" | grep -qiE "usage_limit_reached|rate_limit_exceeded|insufficient_quota|out of credits|quota exceeded"; then
    fails=$((fails+1))
  else
    fails=0
  fi
  if [ $fails -ge 3 ]; then echo "$(date +%T) STOPPED: 3 consecutive failures" >> "$LOG"; break; fi
  sleep 2
done

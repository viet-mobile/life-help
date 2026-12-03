#!/bin/bash
# Unattended Claude subscription worker for hybrid 190-country profiles ($0 API cost).
# Usage: run_worker.sh <slot>
cd /Users/juboklee/life-project/life-help/scripts/hybrid-claude-tips || exit 1
SLOT=$1
mkdir -p /Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/out
LOG=/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/worker-$SLOT.log
STOP=/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/STOP
fails=0
PROMPT='Read /Users/juboklee/life-project/life-help/scripts/hybrid-claude-tips/WORKER.md and follow it exactly: run the claim -> translate -> validate loop silently. Work dir is the current directory; run scripts as /usr/bin/python3 claim.py etc. Process items continuously; stop only on NONE or when your context is nearly used up.'
while [ ! -e "$STOP" ]; do
  left=$(/usr/bin/python3 claim.py --peek)
  if [ "$left" = "NONE" ]; then echo "$(date +%T) queue empty" >> "$LOG"; break; fi
  out=$(claude -p "$PROMPT" --model sonnet --max-turns 50 \
        --add-dir /Users/juboklee/life-project/life-help --permission-mode acceptEdits \
        --allowed-tools "Bash(/usr/bin/python3:*)" "Read" "Write(/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/**)" "Edit(/Users/juboklee/life-project/life-help/scratch/hybrid-claude-tips/**)" 2>&1); rc=$?
  echo "$(date +%T) rc=$rc $(echo "$out" | tail -c 300 | tr '\n' ' ')" >> "$LOG"
  if echo "$out" | grep -qi "Reached max turns"; then fails=0; elif [ $rc -ne 0 ] || echo "$out" | grep -qiE "usage limit|rate limit|quota|credit"; then fails=$((fails+1)); else fails=0; fi
  if [ $fails -ge 3 ]; then echo "$(date +%T) STOPPED: 3 consecutive failures (quota/limit?)" >> "$LOG"; break; fi
  sleep 2
done

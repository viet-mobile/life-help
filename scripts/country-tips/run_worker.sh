#!/bin/bash
# One slot of the unattended translation pool: re-invokes a headless Claude worker until the queue is empty, STOP exists, or it keeps failing.
# usage: run_worker.sh <slot>
cd /Users/juboklee/life-project/life-help/scripts/country-tips || exit 1
SLOT=$1; LOG=/Users/juboklee/life-project/life-help/scratch/country-tips/worker-$SLOT.log
STOP=/Users/juboklee/life-project/life-help/scratch/country-tips/STOP
fails=0
PROMPT='Read /Users/juboklee/life-project/life-help/scripts/country-tips/WORKER.md and follow it exactly: run the claim -> translate -> validate loop silently. Work dir is the current directory; run scripts as /usr/bin/python3 claim.py etc. Process chunks continuously; stop only on NONE or when your context is nearly used up.'
while [ ! -e "$STOP" ]; do
  left=$(/usr/bin/python3 claim.py --peek)
  if [ "$left" = "NONE" ]; then echo "$(date +%T) queue empty" >> "$LOG"; break; fi
  out=$(claude -p "$PROMPT" --model sonnet --max-turns 30 \
        --add-dir /Users/juboklee/life-project/life-help --permission-mode acceptEdits \
        --allowed-tools "Bash(/usr/bin/python3:*)" "Read" "Edit(/Users/juboklee/life-project/life-help/scratch/country-tips/**)" 2>&1); rc=$?
  echo "$(date +%T) rc=$rc $(echo "$out" | tail -c 300 | tr '\n' ' ')" >> "$LOG"
  if echo "$out" | grep -qi "Reached max turns"; then fails=0; elif [ $rc -ne 0 ] || echo "$out" | grep -qiE "usage limit|rate limit|quota|credit"; then fails=$((fails+1)); else fails=0; fi
  if [ $fails -ge 3 ]; then echo "$(date +%T) STOPPED: 3 consecutive failures (quota/limit?)" >> "$LOG"; break; fi
  sleep 2
done

#!/bin/bash
# Renders every script (or the ones named) to out/, three at a time: bash render-all.sh [script ...]
cd "$(dirname "$0")"; mkdir -p out
if [ $# -gt 0 ]; then printf '%s\n' "$@"; else ls scripts | sed 's/\.json$//'; fi | xargs -P 3 -I{} sh -c 'node render.js {} 2>&1 | grep -E "wrote|LONG|FAST|rror|failed" | cut -c1-200'

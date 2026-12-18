#!/usr/bin/env bash
# TURTLE STUDIO MVP — 로컬에서 실행
cd "$(dirname "$0")"
PORT="${1:-8080}"
echo "Open http://localhost:${PORT}  (같은 Wi-Fi의 휴대폰은 http://<PC IP>:${PORT})"
python3 -m http.server "${PORT}"

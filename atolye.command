#!/bin/bash
# Mac: double-click to open the card workshop. Close this window when you are done.
cd "$(dirname "$0")" || exit 1
URL=http://localhost:5173/atolye.html
if lsof -nP -iTCP:5173 -sTCP:LISTEN >/dev/null 2>&1; then
  if curl -fs "$URL" | cmp -s - atolye.html; then open "$URL"; exit 0; fi   # our own server is already running
  echo "5173 kapısını başka bir program ya da eski bir klasör kullanıyor. Onu kapatıp tekrar dene:"
  lsof -nP -iTCP:5173 -sTCP:LISTEN
  exit 1
fi
(sleep 1; open "$URL") &
exec python3 -m http.server 5173 --bind 127.0.0.1

#!/bin/zsh
set -eu
umask 077
app="$HOME/Library/Application Support/ShitiStudy"
cd "${0:A:h}/web"
url="http://127.0.0.1:4177"
label="local.shiti.study.$UID"
online() {
  /usr/bin/curl -fsS --max-time 2 "$url/" >/dev/null 2>&1 &&
  /usr/bin/curl -fsS --max-time 2 -H "Origin: $url" -H 'Content-Type: application/json' --data '{}' "$url/api/ping" 2>/dev/null | /usr/bin/grep -q '"app":"shiti"'
}
if ! online; then
  runtime="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
  if [[ ! -x "$runtime" ]]; then runtime="/Applications/ChatGPT.app/Contents/Resources/node"; fi
  if [[ ! -x "$runtime" ]]; then runtime="$(command -v node)"; fi
  if /bin/launchctl list "$label" >/dev/null 2>&1; then
    /bin/launchctl remove "$label"
    sleep 0.6
  fi
  "$runtime" deploy.js
  if ! /bin/launchctl list "$label" >/dev/null 2>&1; then
    /bin/launchctl submit -l "$label" -o "$HOME/Library/Logs/ShitiStudy.log" -e "$HOME/Library/Logs/ShitiStudy-error.log" -- /usr/bin/env "$runtime" "$app/server.mjs"
  fi
  for attempt in {1..60}; do
    if online; then break; fi
    sleep 0.2
  done
fi
if online; then
  print "拾题已在本机后台运行，关闭终端也可以使用。$url"
  if [[ "${1:-}" != "--no-open" ]]; then /usr/bin/open "$url"; fi
else
  /bin/launchctl remove "$label" 2>/dev/null || true
  print "后台启动失败，请检查 4177 端口和 ~/Library/Logs/ShitiStudy-error.log。"
  exit 1
fi

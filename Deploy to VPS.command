#!/bin/bash
# Deploys the latest committed Tbilisi Market to your VPS and installs Claude Code there.
cd "$(dirname "$0")" || exit 1
HOST="root@85.215.163.136"
SSH_OPTS=(-o ControlMaster=auto -o ControlPath=/tmp/tm-vps-%r@%h -o ControlPersist=300 -o StrictHostKeyChecking=accept-new)
finish() { echo; read -n 1 -s -r -p "Press any key to close"; exit "${1:-0}"; }
echo "== Tbilisi Market → VPS ($HOST) =="
echo
echo "Deploying commit: $(git log -1 --format='%h %s')"
echo
echo "Connecting (type the server's root password if asked)…"
ssh "${SSH_OPTS[@]}" "$HOST" 'echo "Connected to $(hostname) — $(. /etc/os-release; echo $PRETTY_NAME)"' || { echo "Could not connect. Copy the text above and send it to Claude."; finish 1; }

git archive --format=tar.gz -o /tmp/tbilisi-market.tgz HEAD || finish 1
scp "${SSH_OPTS[@]}" -q /tmp/tbilisi-market.tgz scripts/vps/server-setup.sh "$HOST":/tmp/ || finish 1

if ssh "${SSH_OPTS[@]}" "$HOST" 'test -s /opt/tbilisi-market/shared/.env.production.local && grep -q "^ADMIN_PASSWORD=." /opt/tbilisi-market/shared/.env.production.local'; then
  echo "Server already has settings — keeping them."
elif [ -f .env.local ]; then
  echo
  read -r -p "Copy your .env.local settings (admin password etc.) to the server? [y/N] " ans
  if [[ "$ans" =~ ^[Yy] ]]; then scp "${SSH_OPTS[@]}" -q .env.local "$HOST":/tmp/tbilisi-market-env && echo "Settings uploaded."; fi
fi

echo
ssh -t "${SSH_OPTS[@]}" "$HOST" 'bash /tmp/server-setup.sh && rm -f /tmp/server-setup.sh'
status=$?
ssh "${SSH_OPTS[@]}" -O exit "$HOST" 2>/dev/null
echo
if [ $status -eq 0 ]; then echo "Done! Open http://85.215.163.136/"; else echo "Something failed. Copy the text above and send it to Claude."; fi
finish $status

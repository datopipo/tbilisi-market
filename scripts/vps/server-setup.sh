#!/bin/bash
# Runs ON the VPS as root. Safe to run again: each run deploys a fresh release.
set -euo pipefail
APP=tbilisi-market
BASE=/opt/$APP
DATA=/var/lib/$APP
REL=$BASE/releases/$(date +%Y%m%d-%H%M%S)
say() { echo; echo "== $* =="; }

command -v apt-get >/dev/null || { echo "This script expects Ubuntu or Debian."; exit 1; }
export DEBIAN_FRONTEND=noninteractive

say "1/7 System packages"
apt-get update -qq
apt-get install -y -qq curl ca-certificates gnupg tar git >/dev/null

say "2/7 Swap (safety net for builds)"
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "Added 2 GB swap"
else echo "Swap already on"; fi

say "3/7 Node.js 22"
if ! node -v 2>/dev/null | grep -q '^v22'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
node -v

say "4/7 App user and folders"
id $APP >/dev/null 2>&1 || useradd --system --create-home --home-dir $BASE --shell /usr/sbin/nologin $APP
mkdir -p $BASE/releases $BASE/shared $DATA
touch $BASE/shared/.env.production.local
if [ -f /tmp/$APP-env ]; then
  cp /tmp/$APP-env $BASE/shared/.env.production.local && rm -f /tmp/$APP-env
  echo "Copied your settings from .env.local"
fi
if ! grep -q '^COMMERCE_SESSION_SECRET=.\{32,\}' $BASE/shared/.env.production.local; then
  sed -i '/^COMMERCE_SESSION_SECRET=/d' $BASE/shared/.env.production.local
  echo "COMMERCE_SESSION_SECRET=$(openssl rand -hex 32)" >> $BASE/shared/.env.production.local
fi
chmod 600 $BASE/shared/.env.production.local

say "5/7 Build the site (2–5 minutes)"
mkdir -p $REL
tar -xzf /tmp/$APP.tgz -C $REL && rm -f /tmp/$APP.tgz
ln -sf $BASE/shared/.env.production.local $REL/.env.production.local
chown -R $APP:$APP $BASE $DATA
cd $REL
sudo -u $APP -H npm ci --no-audit --no-fund --loglevel=error
sudo -u $APP -H env TM_LOCAL_STAGING=1 COMMERCE_LOCAL_DATA_DIR=$DATA npm run build
ln -sfn $REL $BASE/current
ls -1dt $BASE/releases/* | tail -n +4 | xargs -r rm -rf   # keep the 3 newest

cat > /etc/systemd/system/$APP.service <<UNIT
[Unit]
Description=Tbilisi Market (Next.js)
After=network.target

[Service]
User=$APP
WorkingDirectory=$BASE/current
Environment=NODE_ENV=production
Environment=TM_LOCAL_STAGING=1
Environment=COMMERCE_LOCAL_DATA_DIR=$DATA
ExecStart=/usr/bin/npm start -- -H 127.0.0.1 -p 3000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable $APP >/dev/null 2>&1
systemctl restart $APP

say "6/7 Web server (Caddy)"
if ! command -v caddy >/dev/null; then
  apt-get install -y -qq caddy >/dev/null 2>&1 || {
    apt-get install -y -qq debian-keyring debian-archive-keyring apt-transport-https >/dev/null
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq && apt-get install -y -qq caddy >/dev/null; }
fi
if [ ! -f /etc/caddy/.tbilisi-managed ]; then
  cat > /etc/caddy/Caddyfile <<'CADDY'
# Tbilisi Market. To add a domain later, replace ":80" with the domain name
# (e.g. "tbilisimarket.ge") and run: systemctl reload caddy  — HTTPS is automatic.
:80 {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
CADDY
  touch /etc/caddy/.tbilisi-managed
fi
systemctl enable caddy >/dev/null 2>&1; systemctl reload caddy 2>/dev/null || systemctl restart caddy
if command -v ufw >/dev/null && ufw status | grep -q active; then ufw allow OpenSSH >/dev/null; ufw allow 80,443/tcp >/dev/null; fi

say "7/7 Claude Code"
if ! command -v claude >/dev/null && [ ! -x /root/.local/bin/claude ]; then
  curl -fsSL https://claude.ai/install.sh | bash || npm install -g @anthropic-ai/claude-code
fi
grep -q '.local/bin' /root/.bashrc || echo 'export PATH="$HOME/.local/bin:$PATH"' >> /root/.bashrc
(/root/.local/bin/claude --version || claude --version) 2>/dev/null || true

echo; echo "Checking the site…"
for i in $(seq 1 30); do curl -fsS -o /dev/null http://127.0.0.1:3000/ && break; sleep 2; done
code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/ || true)
echo "Homepage through Caddy: HTTP $code"
[ "$code" = "200" ] && echo "LIVE: http://$(curl -fsS -4 https://ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')/"

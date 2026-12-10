#!/bin/bash
# ============================================================
# deploy.sh — Full deployment script for Guitar Neck App
# Target: VPS Virterion (guitar-app.amadler.pl)
# Usage:  bash scripts/deploy.sh
# ============================================================
set -euo pipefail

VPS_HOST="root@185.204.53.197"
VPS_FRONTEND_DIR="/home/deploy/guitarneck/www/guitar-app"
VPS_DEPLOY_DIR="/home/deploy/guitarneck"
VPS_BACKEND_DIR="${VPS_DEPLOY_DIR}/git/guitar-neck-agent"

echo "========================================"
echo "  Guitar Neck — Deployment v0.17.0"
echo "  Target: $VPS_HOST"
echo "========================================"

# --- Krok 1: Frontend build ---
echo ""
echo "[1/5] Building frontend..."
cd "$(dirname "$0")/.."
npm install
npm run build:prod
echo "  ✅ Frontend built"

# --- Krok 2: Update backendu przez SSH (przed frontendem!) ---
echo ""
echo "[2/5] Updating backend on VPS (before frontend)..."
ssh "${VPS_HOST}" bash -s << 'SSH_CMDS'
  set -e
  BACKEND_DIR="/home/deploy/guitarneck/git/guitar-neck-agent"
  DEPLOY_DIR="/home/deploy/guitarneck"

  echo "  Pulling latest code..."
  cd "$BACKEND_DIR"
  git pull origin master

  echo "  Copying Caddyfile to production directory..."
  cp "$BACKEND_DIR/Caddyfile.prod" "$DEPLOY_DIR/Caddyfile"

  echo "  Copying docker-compose to production directory..."
  cp "$BACKEND_DIR/docker-compose.prod.yml" "$DEPLOY_DIR/docker-compose.yml"

  echo "  Checking .env exists..."
  if [ ! -f "$DEPLOY_DIR/.env" ]; then
    echo "  ❌ .env not found at $DEPLOY_DIR/.env"
    echo "  Create it from template:"
    echo "    cp $BACKEND_DIR/.env.example $DEPLOY_DIR/.env"
    echo "    nano $DEPLOY_DIR/.env"
    exit 1
  fi
  echo "  ✅ .env exists"

  echo "  Building Docker image..."
  cd "$DEPLOY_DIR"
  docker compose build backend

  echo "  Migrating DB..."
  docker compose run --rm --build migrate
  echo "  Restarting backend container..."
  docker compose up -d --no-deps backend

  echo "  Restarting Caddy (config may have changed)..."
  docker compose restart caddy

  echo "  Waiting for backend to be ready (via Caddy)..."
  for i in $(seq 1 15); do
    if curl -fsS https://guitar-app.amadler.pl/api/health > /dev/null 2>&1; then
      echo "  ✅ Backend healthy via Caddy"
      break
    fi
    if [ "$i" -eq 15 ]; then
      echo "  ❌ Backend not healthy after 15 attempts"
      exit 1
    fi
    sleep 2
  done
SSH_CMDS
echo "  ✅ Backend updated and healthy"

# --- Krok 3: Upload frontendu na VPS (PO backendzie!) ---
echo ""
echo "[3/5] Uploading frontend to VPS..."
ssh "${VPS_HOST}" "mkdir -p ${VPS_FRONTEND_DIR}"
scp -r dist/guitar-neck-ui/browser/* "${VPS_HOST}:${VPS_FRONTEND_DIR}/"
echo "  ✅ Frontend uploaded"

# --- Krok 4: Weryfikacja zewnętrzna ---
echo ""
echo "[4/5] Verifying production..."
sleep 2
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "https://guitar-app.amadler.pl/" || echo "000")
HEALTH=$(curl -sf "https://guitar-app.amadler.pl/api/health" || echo '{"status":"error"}')

echo "  Frontend: HTTP $HTTP_CODE"
echo "  Backend:  $HEALTH"

if [ "$HTTP_CODE" = "200" ]; then
  echo ""
  echo "========================================"
  echo "  ✅ Deployment complete!"
  echo "  https://guitar-app.amadler.pl"
  echo "========================================"
else
  echo ""
  echo "  ⚠️  Something may be wrong — check manually."
  exit 1
fi

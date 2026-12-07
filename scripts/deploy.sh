#!/bin/bash
# ============================================================
# deploy.sh — Full deployment script for Guitar Neck App
# Target: VPS Virterion (guitar-app.amadler.pl)
# Usage:  bash scripts/deploy.sh
# Requires: bash, ssh, scp, curl (for verification step)
# ============================================================
set -euo pipefail

VPS_HOST="root@185.204.53.197"
VPS_FRONTEND_DIR="/var/www/guitar-app"
VPS_DEPLOY_DIR="/home/deploy/guitarneck"
VPS_BACKEND_DIR="${VPS_DEPLOY_DIR}/git/guitar-neck-agent"

echo "========================================"
echo "  Guitar Neck — Deployment v0.16.0"
echo "  Target: $VPS_HOST"
echo "========================================"

# --- Krok 1: Frontend build ---
echo ""
echo "[1/4] Building frontend..."
cd "$(dirname "$0")/.."

if [ ! -f "package.json" ]; then
  echo "  ❌ package.json not found — are you in the right directory?"
  exit 1
fi

npm install
npm run build:prod

if [ ! -d "dist/guitar-neck-ui/browser" ]; then
  echo "  ❌ Build failed — dist/guitar-neck-ui/browser not found"
  exit 1
fi
echo "  ✅ Frontend built (dist/guitar-neck-ui/browser)"

# --- Krok 2: Upload frontendu na VPS ---
echo ""
echo "[2/4] Uploading frontend to VPS..."
ssh "${VPS_HOST}" "mkdir -p ${VPS_FRONTEND_DIR}"
scp -r dist/guitar-neck-ui/browser/* "${VPS_HOST}:${VPS_FRONTEND_DIR}/"

# Verify upload
UPLOAD_COUNT=$(ssh "${VPS_HOST}" "ls -1 ${VPS_FRONTEND_DIR}/ | wc -l")
echo "  ✅ Frontend uploaded (${UPLOAD_COUNT} files to ${VPS_FRONTEND_DIR})"

# --- Krok 3: Update backendu przez SSH ---
echo ""
echo "[3/4] Updating backend on VPS..."
ssh "${VPS_HOST}" bash -s << 'SSH_CMDS'
  set -e
  BACKEND_DIR="/home/deploy/guitarneck/git/guitar-neck-agent"
  DEPLOY_DIR="/home/deploy/guitarneck"

  echo "  Pulling latest code..."
  cd "$BACKEND_DIR"
  git pull origin master
  echo "  ✅ Backend code updated (commit: $(git log --oneline -1))"

  echo "  Copying Caddyfile to production directory..."
  cp "$BACKEND_DIR/Caddyfile.prod" "$DEPLOY_DIR/Caddyfile"
  echo "  ✅ Caddyfile copied"

  echo "  Copying docker-compose to production directory..."
  cp "$BACKEND_DIR/docker-compose.prod.yml" "$DEPLOY_DIR/docker-compose.yml"
  echo "  ✅ docker-compose.yml copied"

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
  echo "  ✅ Backend image built"

  echo "  Restarting backend container..."
  docker compose up -d --no-deps backend
  echo "  ✅ Backend container restarted"

  echo "  Restarting Caddy (config may have changed)..."
  docker compose restart caddy
  echo "  ✅ Caddy restarted"

  echo "  Checking backend health (direct, via Docker network)..."
  sleep 3
  HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/api/health || echo "000")
  if [ "$HTTP_CODE" = "200" ]; then
    echo "  ✅ Backend healthy (HTTP $HTTP_CODE)"
  else
    echo "  ⚠️  Backend health check returned HTTP $HTTP_CODE"
    echo "  Checking logs..."
    docker compose logs backend --tail=20
  fi
SSH_CMDS
echo "  ✅ Backend updated"

# --- Krok 4: Weryfikacja ---
echo ""
echo "[4/4] Verifying production..."
sleep 2

# Check frontend
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "https://guitar-app.amadler.pl/" || echo "000")
echo "  Frontend (SPA):    HTTP $HTTP_CODE"

# Check API health via Caddy (tests the full chain: Caddy → backend)
HEALTH=$(curl -sf "https://guitar-app.amadler.pl/api/health" || echo '{"status":"error"}')
echo "  Backend (via TLS): $HEALTH"

echo ""
if [ "$HTTP_CODE" = "200" ]; then
  echo "========================================"
  echo "  ✅ Deployment complete!"
  echo "  https://guitar-app.amadler.pl"
  echo "========================================"
else
  echo "  ⚠️  Frontend returned HTTP $HTTP_CODE (expected 200)"
  echo "  Check manually: https://guitar-app.amadler.pl"
  exit 1
fi
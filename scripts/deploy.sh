#!/bin/bash
# ============================================================
# deploy.sh — Full deployment script for Guitar Neck App
# Target: VPS Virterion (guitar-app.amadler.pl)
# Usage:  bash scripts/deploy.sh
# ============================================================
set -euo pipefail

VPS_HOST="root@185.204.53.197"
VPS_FRONTEND_DIR="/var/www/guitar-app"
VPS_BACKEND_DIR="/home/deploy/guitarneck/git/guitar-neck-agent"

echo "========================================"
echo "  Guitar Neck — Deployment v0.16.0"
echo "  Target: $VPS_HOST"
echo "========================================"

# --- Krok 1: Frontend build ---
echo ""
echo "[1/4] Building frontend..."
cd "$(dirname "$0")/.."
npm ci
npm run build:prod
echo "  ✅ Frontend built"

# --- Krok 2: Upload frontendu + .env na VPS ---
echo ""
echo "[2/4] Uploading frontend to VPS..."
ssh "${VPS_HOST}" "mkdir -p ${VPS_FRONTEND_DIR}"
scp -r dist/guitar-neck-ui/browser/* "${VPS_HOST}:${VPS_FRONTEND_DIR}/"
echo "  ✅ Frontend uploaded"

# --- Upload .env do katalogu produkcyjnego ---
echo ""
echo "[2b/4] Uploading .env to production directory..."
scp "../guitar-neck-agent/.env" "${VPS_HOST}:/home/deploy/guitarneck/.env"
echo "  ✅ .env uploaded"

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

  echo "  Building Docker image..."
  cd "$DEPLOY_DIR"
  docker compose build backend

  echo "  Restarting backend container..."
  docker compose up -d --no-deps backend

  echo "  Checking health..."
  sleep 3
  curl -sf http://localhost:3001/api/health && echo "  ✅ Backend healthy"
SSH_CMDS
echo "  ✅ Backend updated"

# --- Krok 4: Weryfikacja ---
echo ""
echo "[4/4] Verifying production..."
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
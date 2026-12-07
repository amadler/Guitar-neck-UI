# Deployment Process

> **Domena:** `https://guitar-app.amadler.pl`
> **VPS:** Virterion `185.204.53.197` (Debian 13 Trixie)
> **Stack:** Caddy (reverse proxy) → Angular SPA (static) + Node backend (Docker) + PostgreSQL (Docker)

---

## Architecture

```
guitar-app.amadler.pl:443
  │
  ▼
┌──────────────────────────────────────────┐
│  Virterion VPS                           │
│  185.204.53.197                          │
│                                          │
│  ┌──────────────────────────────────────┐│
│  │  Caddy (reverse proxy + TLS)        ││
│  │  guitar-app.amadler.pl              ││
│  │                                     ││
│  │  /*        → /home/deploy/guitarneck/www/guitar-app/   ││
│  │             (Angular SPA, static)   ││
│  │  /api/*    → backend:3001           ││
│  └─────────────┬────────────────────────┘│
│                │                         │
│  ┌─────────────┴────────────────────────┐│
│  │  Docker bridge network (guitarneck)  ││
│  │                                      ││
│  │  ┌──────────┐  ┌──────────────────┐  ││
│  │  │ backend  │  │ postgres:16      │  ││
│  │  │ :3001    │  │ :5432            │  ││
│  │  │ Express  │  │ - app data       │  ││
│  │  │ Agent AI │  │ - LangGraph cp   │  ││
│  │  └──────────┘  │ - session store  │  ││
│  │                └──────────────────┘  ││
│  └──────────────────────────────────────┘│
│                                          │
│  Volumes:                                │
│  - pgdata (PostgreSQL)                   │
│  - caddy_data (certyfikaty Let's Encrypt)│
│  - caddy_config (konfiguracja Caddy)     │
│  - /home/deploy/guitarneck/backups/      │
└──────────────────────────────────────────┘
```

**Zalety:**
- Brak CORS w produkcji — frontend i API na tej samej domenie
- Jeden VPS, jeden stack Docker
- Subdomena `guitar-app.amadler.pl` zostawia miejsce na inne projekty

---

## Initial Deployment (one-time)

### 1. Server setup

```bash
# SSH do VPS
ssh deploy@185.204.53.197

# Instalacja Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
usermod -aG docker $USER
systemctl enable docker

# Instalacja git
apt install git -y

# Firewall
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow http
ufw allow https
ufw enable

# Rotacja logów Docker
cat > /etc/docker/daemon.json <<EOF
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
EOF
systemctl restart docker
```

### 2. DNS

Dodaj rekord A: `guitar-app.amadler.pl` → `185.204.53.197`

### 3. Clone repos on VPS

```bash
mkdir -p /home/deploy/guitarneck
cd /home/deploy/guitarneck
git clone <repo-url> git/guitar-neck-agent
```

### 4. Create .env with secrets

```bash
cd /home/deploy/guitarneck
nano .env
```

Required variables (see [`.env.example`](../.env.example)):
- `OPENROUTER_API_KEY`
- `SESSION_SECRET` — generate: `openssl rand -hex 32`
- `USER_CREDENTIALS_ENCRYPTION_KEY` — generate: `openssl rand -hex 32`
- `POSTGRES_PASSWORD` — generate: `openssl rand -base64 32`
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` — dla wysyłki emaili
- `CORS_ORIGIN=https://guitar-app.amadler.pl`
- `APP_URL=https://guitar-app.amadler.pl`

### 5. Start backend stack

```bash
cd /home/deploy/guitarneck
cp git/guitar-neck-agent/docker-compose.prod.yml docker-compose.yml
cp git/guitar-neck-agent/Caddyfile.prod Caddyfile

# Start all services
docker compose up -d

# Run database migrations
docker compose run --rm migrate
```

### 6. Build and deploy frontend

**Opcja A — build na VPS:**
```bash
cd /home/deploy/guitarneck
git clone <repo-url> git/guitar-neck-ui
cd git/guitar-neck-ui
npm ci
npm run build:prod
cp -r dist/guitar-neck-ui/browser/* /home/deploy/guitarneck/www/guitar-app/
```

**Opcja B — build lokalnie + upload:**
```bash
# Lokalnie:
cd /c/code/Guitar-neck-app/Guitar\ neck\ UI
npm run build:prod

# Upload na VPS:
scp -r dist/guitar-neck-ui/browser/* deploy@185.204.53.197:/home/deploy/guitarneck/www/guitar-app/
```

### 7. Verify

```bash
curl https://guitar-app.amadler.pl/api/health
# → {"status":"ok","db":"connected"}

curl https://guitar-app.amadler.pl/
# → HTML strony głównej
```

---

## Redeployment (update existing)

### Frontend only (Angular SPA)

```bash
# Lokalnie: zbuduj
cd /c/code/Guitar-neck-app/Guitar\ neck\ UI
git pull
npm ci
npm run build:prod

# Upload na VPS
scp -r dist/guitar-neck-ui/browser/* deploy@185.204.53.197:/home/deploy/guitarneck/www/guitar-app/
```

### Backend only (Node agent)

```bash
# Na VPS:
cd /home/deploy/guitarneck/git/guitar-neck-agent
git pull origin main
docker compose build backend
docker compose up -d --no-deps backend
docker compose logs -f backend
```

### Full stack (frontend + backend)

```bash
# 1. Zbuduj frontend lokalnie
cd /c/code/Guitar-neck-app/Guitar\ neck\ UI
git pull
npm ci
npm run build:prod

# 2. Upload frontendu
scp -r dist/guitar-neck-ui/browser/* deploy@185.204.53.197:/home/deploy/guitarneck/www/guitar-app/

# 3. SSH i update backendu
ssh deploy@185.204.53.197
cd /home/deploy/guitarneck/git/guitar-neck-agent
git pull origin main
docker compose build backend
docker compose up -d --no-deps backend
docker compose logs -f backend
```

### Database migrations

If the backend update includes new Drizzle migrations:

```bash
ssh deploy@185.204.53.197
cd /home/deploy/guitarneck
docker compose run --rm migrate
```

---

## Rollback

```bash
# Backend rollback
cd /home/deploy/guitarneck/git/guitar-neck-agent
git revert HEAD  # lub git checkout <poprzedni-commit>
docker compose build backend
docker compose up -d --no-deps backend

# Frontend rollback — przywróć poprzedni build z backupu lub
# zbuduj konkretny commit:
git checkout <poprzedni-commit>
npm run build:prod
scp -r dist/guitar-neck-ui/browser/* deploy@185.204.53.197:/home/deploy/guitarneck/www/guitar-app/
```

---

## Backups

Automatyczny backup bazy PostgreSQL codziennie o 3:00:

```bash
# Skrypt backupu: /home/deploy/guitarneck/scripts/backup.sh
# Logi: /home/deploy/guitarneck/backups/

# Ręczny backup:
docker compose exec -T postgres pg_dump -U guitarneck guitarneck > backup_$(date +%Y%m%d).sql
```

Virterion robi też snapshots VPS — dodatkowa warstwa bezpieczeństwa.

---

## Monitoring

```bash
# Logi backendu
docker compose logs -f backend

# Health check
curl https://guitar-app.amadler.pl/api/health

# Status kontenerów
docker compose ps
```

---

## Server details

| Parametr | Wartość |
|----------|---------|
| Provider | Virterion |
| IP | `185.204.53.197` |
| Hostname | `vps47451.virterion.net` |
| OS | Debian 13 (Trixie) |
| Domena | `guitar-app.amadler.pl` |
| Frontend | Caddy static → `/home/deploy/guitarneck/www/guitar-app/` |
| Backend | Docker → `backend:3001` |
| Baza | Docker → `postgres:5432` |
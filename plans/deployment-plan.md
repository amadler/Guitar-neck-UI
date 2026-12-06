# Plan implementacji — Deploy v0.16.0

**Data:** 2026-12-06
**Branch:** `master`
**Ostatni deploy:** v0.15.0 (2026-11-30)

---

## Decyzje

### Klucz OpenRouter — Opcja A: fallback zostaje

`OPENROUTER_API_KEY` w backendowym `.env` pozostaje jako **serwerowy fallback**.
- Backend najpierw próbuje klucz użytkownika z bazy (Settings → API Key)
- Jeśli brak — używa `OPENROUTER_API_KEY` z enva
- Nowi użytkownicy od razu mają AI Chat bez konfiguracji

Frontend (`environment.prod.ts`) już nie ma klucza — `geminiApiKey: ''` od dawna.

---

## Scope v0.16.0 — co wchodzi

Wszystko z `## Unreleased` w CHANGELOG.md:

| # | Co | Status |
|---|----|--------|
| P54 | Smoke test suite E2E (31 testów) | DONE |
| P22 | Wynik ćwiczenia na gryfie (feedback markers) | DONE |
| P34 | Etykiety strun E (niskie/wysokie) | DONE |
| P24 | Polski język interfejsu (i18n) | DONE |
| P20 | enabledStrings validation | DONE |
| P35 | Przycisk "Wyślij" enabled od startu | DONE |
| P52 | Signals migration (API services) | DONE |
| P53 | Beta badge | DONE |
| P41 | Lesson state persistence | DONE |
| P42 | Ukryty metronom | DONE |

---

## Pre-deployment checklist

- [ ] `npm test` — wszystkie testy jednostkowe
- [ ] `npm run build:prod` — build produkcyjny
- [ ] `npm run e2e` — smoke testy (opcjonalnie)
- [ ] Sprawdzić migracje Drizzle w backendzie
- [ ] Zaktualizować BACKLOG.md (przenieść DONE do CHANGELOG)
- [ ] Zaktualizować CHANGELOG.md (wydzielić v0.16.0)

---

## Deployment

### Frontend (Cloudflare Workers)

```bash
cd "c:\code\Guitar-neck-app\Guitar neck UI"
npx wrangler deploy
```

### Backend (Docker Compose na VPS)

```bash
cd c:\code\Guitar-neck-app\guitar-neck-agent
docker compose -f docker-compose.prod.yml up -d --build
```

---

## Kolejność wykonania

1. `npm test` + `npm run build:prod` — weryfikacja
2. Zaktualizować BACKLOG.md — przenieść DONE itemy
3. Zaktualizować CHANGELOG.md — wydzielić v0.16.0
4. Deploy frontendu (Cloudflare)
5. Deploy backendu (Docker Compose)
6. Weryfikacja na produkcji
# Guitar Neck UI 🎸

> **Status: Beta** — sprawdź [BACKLOG.md](BACKLOG.md) i [CHANGELOG.md](CHANGELOG.md) po szczegóły.

Interaktywna aplikacja edukacyjna do nauki gryfu gitary — skale, akordy, interwały i relacje między nimi, wizualizowane bezpośrednio na gryfie. Wbudowany asystent AI prowadzi lekcje i ćwiczenia.

Gryf jest centralnym elementem aplikacji. Celem jest wizualne i interaktywne przedstawienie teorii muzyki.

## Funkcje

- **Interaktywny gryf** — wizualizacja skal, akordów i wzorców na 6-strunowym gryfie
- **Tryb Compare** — porównanie skali i akordu z kolorowymi rolami markerów
- **Custom patterns** — budowanie własnych wzorców interwałowych
- **AI Chat** — lekcje muzyczne prowadzone przez asystenta AI z ćwiczeniami
- **System ćwiczeń** — zaznaczanie nut na gryfie z walidacją i feedbackiem
- **Persystencja sesji** — stan lekcji nie ginie po odświeżeniu strony
- **Metronom** — wbudowany silnik AudioContext z tap-tempo
- **Progress tracking** — śledzenie postępów w lekcjach
- **Autoryzacja** — rejestracja, logowanie, reset hasła

## Stack

- **Angular 22** (standalone components, Signals, OnPush)
- **TypeScript** (strict mode)
- **Vitest** — testy jednostkowe
- **Tonal.js** — lokalny silnik teorii muzyki
- **LangChain** — framework AI agenta
- **OpenRouter** — obecny dostawca LLM
- **VPS Virterion** — deployment (Caddy + Docker Compose)
- **PostgreSQL + Drizzle** — backend (guitar-neck-agent)

## Szybki start

```bash
npm install
npm start                   # frontend na http://localhost:4200
```

Cała teoria muzyki jest obliczana lokalnie przez Tonal.js — backend nie jest wymagany do podstawowych funkcji.

## Build

```bash
npm run build             # development build → dist/guitar-neck-ui
npm run build:prod        # production build → dist/guitar-neck-ui
```

## Testy

```bash
npm test                  # Vitest
```

## Dokumentacja

- [Przegląd produktu](PRODUCT_OVERVIEW.md)
- [Glossary — Ubiquitous Language](docs/glossary.md)
- [Architecture Decision Records](docs/adr/)
- [Domain Contract API](docs/api/domain-contract-api.md)
- [Backlog](BACKLOG.md)
- [Changelog](CHANGELOG.md)
- [Paleta kolorów](docs/color-palette.md)

## Deployment

Aplikacja deployowana na **VPS Virterion** pod domeną `https://guitar-app.amadler.pl`.

Stack: **Caddy** (reverse proxy + TLS) → Angular SPA (static) + Node backend (Docker) + PostgreSQL (Docker).

Szczegółowa instrukcja deploymentu i redeploymentu: [`docs/deployment-process.md`](docs/deployment-process.md)

## Repozytoria

Projekt składa się z dwóch repozytoriów:

| Repozytorium | Lokalizacja | Opis |
|-------------|-------------|------|
| **guitar-neck-ui** (to repo) | `c:/code/Guitar-neck-app/Guitar neck UI/` | Frontend Angular — interaktywny gryf, toolbox, czat AI |
| **guitar-neck-agent** | `c:/code/Guitar-neck-app/guitar-neck-agent/` | Backend Express — API czatu, autoryzacja, persystencja sesji |

## Licencja

Projekt prywatny — nie udostępniony publicznie.
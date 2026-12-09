# AGENTS.md

This file defines the **implementation pipeline** and **available skills** for this project.

Agents MUST follow the pipeline when implementing backlog items. Do not skip steps.

---

## Implementation Pipeline

When asked to implement a backlog item (e.g. "implement P42" or "implement plan from /plans/foo.md"), follow this sequence:

```
Preflight -> [Groom] -> Implement -> Code Review -> Merge (HITL) -> Close
```

### Step 0: Preflight (ALWAYS)
1. Identify the backlog item (P##) or plan file
2. **Determine the default branch**: run `git symbolic-ref refs/remotes/origin/HEAD` or use `master` as fallback
3. **Check current branch** — if on the default branch (master/main), STOP and create a branch: `git checkout -b feature/PXX-short-description`
4. If branch already exists, use it (resuming work)
5. Load relevant skills from the list below

### Step 1: Groom (if plan exists in /plans/)
Use skill: **plan-grooming**
- Read the plan from /plans/
- Check if BACKLOG.md entry already exists — do NOT duplicate
- Check consistency with other plans and ADRs — report conflicts, do not block
- Create/update BACKLOG.md entry with link to plan
- Mark plan as ## Groomed: YYYY-MM-DD

### Step 2: Implement
Use skill: **implement-backlog-item**
- Work exclusively on the feature branch
- Implement + tests
- Commit with descriptive message
- You MAY push the feature branch (not the default branch)

### Step 3: Code Review
Use skill: **code-review**
- Review changes against project standards and spec
- Fix any issues found

### Step 4: Merge (HITL — Human In The Loop)
1. Present summary of changes to the user
2. Wait for user decision:
   - User says "merge" → `git checkout $DEFAULT_BRANCH && git merge feature/PXX --no-ff`
   - User says "I'll merge manually" → stop here
3. Do NOT push the default branch

### Step 5: Close (after merge)
Use skill: **close-backlog-item**
- Verify: npm run build, npm test
- Mark BACKLOG.md as DONE
- Archive plan to zip (max 1 per month)
- Add entry to CHANGELOG.md under ## Unreleased
- Perform a local maintenance commit on the default branch (limited files only)
- Do NOT push the default branch

---

## Available Skills

### Core Pipeline Skills (MUST use)
| Skill                      | When to use                                     |
| -------------------------- | ----------------------------------------------- |
| **plan-grooming**          | When a plan in /plans/ needs a BACKLOG.md entry |
| **implement-backlog-item** | When implementing a backlog item                |
| **code-review**            | After implementation, before merge              |
| **close-backlog-item**     | After merge, to close the item properly         |

### Supporting Skills (use when needed)
| Skill                             | When to use                                      |
| --------------------------------- | ------------------------------------------------ |
| **working-with-GIT-repositories** | All git operations (branch, commit, merge, push) |
| **updating-backlog**              | Creating or updating BACKLOG.md entries          |
| **audit-project-backlog**         | Periodic cleanup and consistency audit           |
| **e2e-writing**                  | Write Playwright E2E tests (on demand)           |

---

## Critical Rules

0. **HINL: Dirty Working Tree** — if the working tree is not clean at task start: STOP, do not modify files, do not stash, do not reset, report to user.

1. **ALWAYS work on a feature branch** — never implement on the default 
2. **You MAY push feature/fix/hotfix branches** — never push the default branch
3. **ALWAYS run build + tests** before marking anything as DONE
4. **Maintenance commit on the default branch** is ONLY allowed via close-backlog-item after merge, and ONLY for: BACKLOG.md, CHANGELOG.md, README.md, PRODUCT_OVERVIEW.md, plans/* removal, archived-plans_*.zip
5. **ALWAYS present a checklist summary** before attempt_completion
6. **NEVER modify ADRs or plans** outside Architect mode — they are read-only
7. **Keep BACKLOG.md entries concise** — link to plans instead of duplicating

---

## Build / Test / Lint

- **Dev server**: `npm start` (ng serve)
- **Build prod**: `npm run build:prod`
- **Run all tests**: `npm test` (Vitest runner)
- **Compodoc docs**: `npm run compodoc` (serves at localhost:8080)
- **Deploy**: via VPS (Virterion) — see [`docs/deployment-process.md`](docs/deployment-process.md)

## Code Style

- **Single quotes** for TypeScript (`.editorconfig`), double quotes for HTML templates
- **SCSS** for component styles (configured in `angular.json`)
- **2-space indentation**, UTF-8, final newline
- **Strict TypeScript** (`strict: true`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`)
- **Interfaces over types** for domain models (see `DomainState`, `DomainCommand`, `DomainQuery`)
- **`@Injectable({ providedIn: 'root' })`** for all services — no manual providers
- **`inject()` function** over constructor injection (Angular 14+ pattern)
- **Signals** for state management (`signal<T>()`, `.asReadonly()`) — no RxJS Subjects for state

## Environment

- **Platform:** Windows 10 (win32)
- **Shell:** `cmd.exe` (default). Use `cmd` for all shell commands — do NOT use PowerShell or Python.
- **Package manager:** npm (comes with Node.js)
- **Node.js:** 20+ (required by project)
- **Docker:** Available via `docker compose` (for PostgreSQL)
- **No sandbox** — this is a local Windows machine, not a sandbox or container.

### Shell Compatibility (Windows cmd.exe)

This machine does NOT have Unix tools or PowerShell in PATH. Use ONLY the commands below:

| ✅ Works | ❌ Does NOT work |
|----------|-----------------|
| `node`, `npm` | `ssh`, `scp` (not in PATH) |
| `git` | `curl` (not installed) |
| `cd`, `dir`, `del`, `mkdir`, `copy`, `move`, `type`, `findstr` | `tar` (not available on Windows) |
| `npm run archive:plan` (archives plans to ZIP) | `powershell` / `pwsh` (not in PATH) |
| `npm run build`, `npm test`, `npm start` | `where` (not in PATH) |
| `npx ...` | `bash`, `grep`, `sed`, `awk`, `chmod` (Unix-only) |

**Rule:** If you need a Unix tool, use a Node.js script or npm script instead. Never try `tar`, `powershell`, `ssh`, or `curl`.

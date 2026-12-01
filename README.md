# coding-agent-workflow

Template for AI-agent-assisted project workflow.

## What is this?

A reusable template that defines a complete **implementation pipeline** for AI coding agents.
It ensures consistent handling of plans, backlog, implementation, review, and archiving.

## Pipeline

```
Preflight -> [Groom] -> Implement -> Code Review -> Merge (HITL) -> Close
```

See [AGENTS.md](AGENTS.md) for full details.

## Git Rules

| Action                | master/main      | feature/* |
| --------------------- | ---------------- | --------- |
| Implement             | NEVER            | ALWAYS    |
| Commit                | Maintenance only | Yes       |
| Push                  | NEVER            | Yes       |
| Receive feature merge | Yes              | N/A       |

## Skills included

| Skill                         | Description                                                           |
| ----------------------------- | --------------------------------------------------------------------- |
| plan-grooming                 | Process plans from /plans/ into BACKLOG.md entries                    |
| implement-backlog-item        | Implement a single backlog item on a feature branch                   |
| code-review                   | Review changes against standards and spec                             |
| close-backlog-item            | Close completed items: verify, archive, CHANGELOG, maintenance commit |
| working-with-GIT-repositories | Git workflow: branch, commit, merge, push rules                       |
| updating-backlog              | Create, update, complete backlog items                                |
| audit-project-backlog         | Periodic cleanup and consistency audit                                |

## Setup

### 1. Install Husky

```bash
npm install husky --save-dev
npx husky init
```

### 2. Restore template hooks

`husky init` creates default hooks. Replace them with the hooks from this template:

After husky init, replace the generated hooks with .husky/pre-commit and .husky/pre-push from this template.

### 3. Edit AGENTS.md

Add project-specific:
- Build/test commands under ## Build / Test / Lint
- Non-obvious project facts under ## Non-Obvious Project Facts
- Code style rules under ## Code Style

## Requirements

- Node.js 18+
- Git
- Zoo (or compatible AI coding agent)

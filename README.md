# PlanBoard-V1

An application for organizing business plans, tasks, and project milestones. It helps teams collaborate and monitor planned activities.

## Local Development

This project is organized as a multi-service monorepo:

**Services:**
- `planboard-v1-ui/` — frontend-app (TypeScript, Next.js) — port 6428
- `planboard-v1-backend/` — modular-monolith-backend (TypeScript, NestJS) — port 7153
- `planboard-v1-db/` — database-migrations (SQL, Flyway/PostgreSQL)

**Infrastructure:**
- PostgreSQL 16 — port 5432

### Prerequisites

- Docker & Docker Compose v2

### Quick Start (Docker)

```bash
# Copy environment file and fill in POSTGRES_PASSWORD
cp .env.example .env

# Start all services (postgres → migrations → backend → ui)
docker compose up --build

# View logs
docker compose logs -f

# Stop services (data volume preserved)
docker compose down
```

**Service ports:**
| Service | URL |
|---|---|
| planboard-v1-ui (frontend) | http://localhost:6428 |
| planboard-v1-backend (API) | http://localhost:7153 |
| PostgreSQL | localhost:5432 |

### Running Tests

```bash
# Run every service's Gherkin suite
task test

# Run a single service's suite
task test:planboard-v1-ui
task test:planboard-v1-backend
```

### Component Library

**All UI components MUST use shadcn/ui (latest).**

This project uses the MedCore Design System (shadcn/ui) for consistent UI:
- Component archetypes: form, dialog, table, card, stats, timeline, filter, upload, auth
- Design tokens: `.design-tokens.json`
- Primary: `#1e3a5f`, Accent: `#0d9488`, Surface: `#f8f7f4`
- Fonts: Lato (display), Source Sans Pro (body), IBM Plex Mono (mono)

When developing UI: use only shadcn/ui components, reference token values from `.design-tokens.json`.

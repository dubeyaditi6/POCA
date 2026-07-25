# POCA

**Personal Oncology Care Assistant** — a mobile-first web app that helps patients and caregivers organize oncology care: documents, medications, specialists, appointments, medical opinions, and a chronological care timeline.

Monorepo: React frontend, Spring Boot backend, PostgreSQL.

## Structure

```
frontend/   React + Vite + Tailwind
backend/    Kotlin + Spring Boot
docs/       overview.md
```

## Prerequisites

Node 20+, Java 21, Docker

## Run locally

```bash
# 1. Env templates (first time)
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Database
docker compose up -d

# 3. Backend (port 8080)
cd backend
set -a && source .env && set +a
./gradlew bootRun

# 4. Frontend (port 5173) — separate terminal
cd frontend
npm install
npm run dev
```

- **UI:** http://localhost:5173
- **API health:** http://localhost:8080/api/v1/health
- **Auth:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`

## Notes

- Spring Security protects all routes except health and auth register/login.
- JWT is stored in `sessionStorage` on the frontend.
- Flyway migrations run on startup.

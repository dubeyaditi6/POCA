# POCA Overview

**POCA** — **P**ersonal **O**ncology **C**are **A**ssistant

Mobile-first web app for oncology patients and caregivers: documents, medications, specialists, appointments, opinions, and a hybrid care timeline.

## Stack

React + TypeScript + Vite + Tailwind · Kotlin + Spring Boot + PostgreSQL + Flyway

## MVP scope (next milestones)

1. Auth (register, login, logout) ✓
2. Patient profile (one account → one profile)
3. Specialists, appointments, medications, documents, opinions ✓
4. Hybrid timeline ✓ · dashboard ✓ · patient journey summary ✓
5. Favorite doctors, recent facilities, appointment prep questions

## Architecture notes

- **Ownership:** every resource scoped to the account's `patient_profile_id`
- **Timeline:** hybrid model — generated entries from source records at read time + persisted manual events only (see [timeline-architecture.md](./timeline-architecture.md))
- **Storage:** local files now, S3 later

See the root [README](../README.md) for local setup.

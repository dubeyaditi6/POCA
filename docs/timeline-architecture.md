# Timeline Architecture

## Decision: hybrid model (generated + persisted manual events)

POCA's timeline combines **generated events** from existing care records with **persisted manual events** that users enter directly.

### Options considered

| Approach | Pros | Cons |
|----------|------|------|
| **Generated only** | No duplication; always in sync with source data | Cannot represent diagnosis, surgery, milestones, etc. without a source record |
| **Persisted projections** | Fast reads; uniform storage | Duplicates data; requires sync jobs or triggers on every appointment/document/medication/opinion change |
| **Hybrid (chosen)** | Source records stay canonical; manual events are first-class; no sync layer | Timeline assembly work at read time (acceptable at MVP scale) |

### What we persist

Only **manual timeline events** in `manual_timeline_events`:

- Diagnosis, surgery, hospitalization, treatment, procedure, milestone, or other user-entered events
- Fields: title, date, optional end date, description, location, optional linked specialist

Manual events are the only timeline rows stored in PostgreSQL.

### What we generate at read time

The timeline service queries source tables for the current patient profile and builds ephemeral entries:

| Source | Timeline category | Event date | Notes |
|--------|-------------------|------------|-------|
| Appointments | `APPOINTMENT` | `appointment_date` | Includes status and type in summary |
| Medical documents | `DOCUMENT` | `date_of_service`, fallback to `created_at` date | Uses display name and document type |
| Medications | `MEDICATION` | `start_date` | "Started …" event |
| Medications | `MEDICATION` | `end_date` or completion | "Ended …" when end date exists or status is `COMPLETED` |
| Medical opinions | `OPINION` | `opinion_date` | Uses opinion label and organization |

Generated entries are **not duplicated** in a projections table. When a source record is updated or deleted, the timeline reflects that on the next read automatically.

### Linking back to sources

Each timeline entry exposes:

- `eventKey` — stable identifier, e.g. `appointment:{uuid}`, `document:{uuid}`, `manual:{uuid}`
- `sourceType` + `sourceId` — for generated events, links to the originating record
- `sourcePath` — frontend route hint (e.g. `/appointments`)

Manual events use `sourceType: MANUAL` and are editable/deletable via `/api/v1/timeline/manual-events`.

### API surface

- `GET /api/v1/timeline?category=` — unified chronological list (oldest → newest)
- `GET /api/v1/timeline/events/detail?eventKey=` — expanded detail for any entry
- `POST|PUT|DELETE /api/v1/timeline/manual-events[/{id}]` — manual event CRUD only

### Future considerations

If timeline reads become slow at scale, we can add optional materialized projections **without changing the external API**, by upserting projection rows from existing service layer hooks. The hybrid model keeps that path open while avoiding premature complexity.

# Architectural Specification & Data Flow Blueprint

This document details the software design, security constraints, and data mappings of the NexusHR system.

---

## 1. System Integration Map

```mermaid
graph TD
  User([User Agent / Next.js Web Portal]) -->|1. REST / GraphQL / Socket| NodeBackend[Node.js Express Server]
  User -->|2. RAG Assistant Voice| NodeBackend
  
  NodeBackend -->|3. Relational Queries| NeonPostgres[(PostgreSQL DB)]
  NodeBackend -->|4. Unstructured Profiles| AtlasMongo[(MongoDB DB)]
  NodeBackend -->|5. Session / Locks / Limits| RedisCache[(Upstash/Local Redis)]
  NodeBackend -->|6. Heavy Analytics proxy| FastAPI[FastAPI AI Service]
  
  FastAPI -->|7. Embeddings / RAG| Chroma[(ChromaDB Vector Store)]
  FastAPI -->|8. Cosine Similarity / Bias / Calibration| GeminiHF[Gemini 1.5 & HuggingFace APIs]
```

---

## 2. Microservice Boundaries & Responsibilities

### A. Next.js 14 Web Frontend
- Interfaces with the Express server via REST routes and GraphQL queries.
- Manages client-side optimistic UI state transitions (e.g., immediate leave approval feedbacks).
- Provides a voice-guided chatbot panel leveraging Web Speech API synthesis/recognition.

### B. Node.js Express Gateway
- Enforces security: Sanitizes inputs (`express-validator`), parses CORS headers, sets security tags (`helmet`), and limits rate calls.
- Authenticates users: Verifies access/refresh tokens, validates `tokenVersion` to block obsolete sessions, and queries Redis to filter out deactivated users.
- Connects databases: Fetches relational leave states from Postgres and flexible user records from MongoDB.
- Queues background batch operations (such as payroll runs of 5,000+ records) inside Bull to avoid API execution timeouts.

### C. FastAPI AI Microservice
- Extracts documents text (PDF, DOCX) and ranks candidate suitability using HuggingFace embeddings.
- Executes semantic RAG searches for HR policies using a local Chroma database.
- Implements Isolation Forest outliers filters to detect late clock-in times.
- Runs Random Forest Classifiers on employee records to compute attrition probability scores.

---

## 3. Relational vs. Non-Relational Data Distribution

| Component | PostgreSQL (Neon) | MongoDB (Atlas) | Redis Cache (Upstash) |
| :--- | :--- | :--- | :--- |
| **User Access** | Core credentials, Roles, `tokenVersion`, Activation status | personal PII, Address, bank records | `session:<id>`, Token blacklists |
| **Leaves** | Dates, Durations, Status, Version locks | — | — |
| **Payroll** | Basic, Allowances, PF/PT/TDS splits, bank snap | — | Batch calculation lock keys |
| **Recruitment** | Interview interviewer matches | Job descriptions, resumes text, AI match ratings | Batch processing queues |
| **Performance** | — | Cascade OKR targets, Key results progress | Model threshold counters |

---

## 4. Security Controls Implementation

### Token Version Control (Revocation Loop)
To instantly terminate session tokens (e.g. employee deleted mid-session or passwords reset across multiple devices):

1. On login, the JWT payload embeds a `tokenVersion` (default `1`).
2. If a password resets or a user is deactivated, `tokenVersion` increments in PostgreSQL and the Redis cache key `user_status:<id>` is cleared.
3. On protected routes, the auth middleware retrieves the user's current status and compares the JWT `tokenVersion` with the database value.
4. Mismatches return `401 Unauthorized` and trigger a client-side logout redirect.

### Bank Snapshot Protection (Fraud Prevention)
To prevent unauthorized payouts when bank details are changed after salary generation:
1. When a payroll draft is processed, a copy of the employee's bank details (`accountNumber`, `ifscCode`) is archived inside the SQL `Payroll` record as `bankSnapshot`.
2. When the payout run is executed, the system cross-references the current MongoDB bank details with the generated `bankSnapshot`.
3. Mismatches block the payout immediately and flag the item for HR audit.

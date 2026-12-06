# Enterprise B2B Helpdesk & Incident Ticketing SaaS

A full-stack, multi-tenant **B2B Helpdesk & Incident Ticketing SaaS** engineered with **Clean Architecture**, hybrid relational-document data modeling (**PostgreSQL UUID + JSONB**), high-speed **Redis In-Memory Caching**, an **Asynchronous Background Queue Worker**, and a mobile-first **Neumorphic UI**.

![Dashboard Preview](./preview.png)

---

## Overview & Business Problem Solved

In fast-paced engineering and IT operations teams, reporting technical incidents through informal chat channels often leads to lost requests, unclear ownership, and zero audit traceability.

This platform centralizes incident management into a structured, multi-tenant ticketing workflow (`OPEN` → `IN_PROGRESS` → `RESOLVED`):
- **Multi-Tenant Organization Isolation:** Designed with an `Organization` entity so multiple client companies can operate within a single SaaS deployment without data leakage.
- **Sub-Millisecond Telemetry:** Frequently accessed dashboard metrics are served from Redis RAM rather than hitting the primary database on every page load.
- **Non-Blocking Incident Dispatch:** Notification jobs are offloaded to an asynchronous Redis queue worker so users receive immediate API responses.
- **Immutable Audit Trail:** Every ticket creation and lifecycle transition is automatically recorded inside a PostgreSQL `JSONB` column for compliance and SLA reviews.

---

## System Architecture

```text
┌───────────────────────────┐      REST API (JSON)      ┌──────────────────────────────────────┐
│   Next.js App Router UI   │ ◄───────────────────────► │      Express.js + TypeScript API     │
│  (Neumorphic Mobile-First) │                           │  (Controller → Service → Repository) │
└───────────────────────────┘                           └──────────┬───────────────┬───────────┘
                                                                   │               │
                                          Cache & Queue (ioredis)  │               │ Prisma ORM
                                                                   ▼               ▼
                                                        ┌──────────────────┐ ┌──────────────────┐
                                                        │     Redis 7      │ │  PostgreSQL 16   │
                                                        │ • Stats Cache    │ │ • UUID Keys      │
                                                        │ • BRPOP Worker   │ │ • JSONB AuditLog │
                                                        └──────────────────┘ └──────────────────┘
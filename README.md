cat << 'EOF' > README.md
# Enterprise B2B Helpdesk & Incident Ticketing SaaS

A full-stack, multi-tenant **B2B Helpdesk & Incident Ticketing SaaS** engineered with **Clean Architecture**, hybrid relational-document data modeling (**PostgreSQL UUID + JSONB**), high-speed **Redis In-Memory Caching**, an **Asynchronous Background Queue Worker**, and a mobile-first **Neumorphic UI**.

![Dashboard Preview](./preview.png)

---

## Overview & Business Problem Solved

In fast-paced engineering and IT operations teams, reporting technical incidents through informal chat channels often leads to lost requests, unclear ownership, and zero audit traceability.

This platform centralizes incident management into a structured, multi-tenant ticketing workflow (`OPEN` -> `IN_PROGRESS` -> `RESOLVED`):
- **Multi-Tenant Organization Isolation:** Designed with an `Organization` entity so multiple client companies can operate within a single SaaS deployment without data leakage.
- **Sub-Millisecond Telemetry:** Frequently accessed dashboard metrics are served from Redis RAM rather than hitting the primary database on every page load.
- **Non-Blocking Incident Dispatch:** Notification jobs are offloaded to an asynchronous Redis queue worker so users receive immediate API responses.
- **Immutable Audit Trail:** Every ticket creation and lifecycle transition is automatically recorded inside a PostgreSQL `JSONB` column for compliance and SLA reviews.

---

## System Architecture

```text
+---------------------------+      REST API (JSON)      +--------------------------------------+
|   Next.js App Router UI   | <-----------------------> |      Express.js + TypeScript API     |
|  (Neumorphic Mobile-First)|                           |  (Controller -> Service -> Repository) |
+---------------------------+                           +----------+---------------+-----------+
                                                                   |               |
                                          Cache & Queue (ioredis)  |               | Prisma ORM
                                                                   v               v
                                                        +------------------+ +------------------+
                                                        |     Redis 7      | |  PostgreSQL 16   |
                                                        | - Stats Cache    | | - UUID Keys      |
                                                        | - BRPOP Worker   | | - JSONB AuditLog |
                                                        +------------------+ +------------------+
```

---

## Key Features

- **Clean Architecture Backend:** Strict separation of concerns across `Controller` (HTTP transport), `Service` (business rules, cache invalidation, audit logging), and `Repository` (Prisma database queries).
- **Advanced PostgreSQL Modeling:**
  - Native `UUID` primary keys for security and distributed scalability.
  - Hybrid `JSONB` metadata storage for dynamic, schema-less audit logs.
  - Composite indexing (`[organizationId, status, createdAt]`) for fast multi-tenant filtering.
- **Redis Caching & Asynchronous Worker:**
  - `GET /api/tickets/stats` caches aggregated metrics in Redis with a 60-second TTL and automatic cache invalidation upon ticket creation, status updates, or deletion.
  - Background queue worker (`LPUSH` / `BRPOP`) processes ticket notification events asynchronously.
- **Mobile-First Neumorphic Frontend:**
  - Built with Next.js App Router (`Server Components` + `Suspense`) and TypeScript.
  - Soft UI Neumorphic design system (`Poppins` typography + `Font Awesome` icons) featuring real-time search, status filtering, one-click lifecycle progression, interactive JSONB audit log inspection, and a floating mobile bottom navigation bar.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, Font Awesome |
| **Backend** | Node.js, Express.js, TypeScript, Prisma ORM |
| **Database & Cache** | PostgreSQL 16, Redis 7 (`ioredis`) |
| **Infrastructure** | Docker, Docker Compose |

---

## Project Structure

```text
helpdesk-saas/
├── docker-compose.yml          # PostgreSQL 16 & Redis 7 container orchestration
├── .gitignore                  # Excludes secrets, build artifacts, and node_modules
├── LICENSE                     # MIT License
├── README.md                   # Project documentation
├── backend/
│   ├── .env.example            # Environment variable template
│   ├── prisma/
│   │   └── schema.prisma       # Multi-tenant database schema (Organization, User, Ticket)
│   └── src/
│       ├── index.ts            # Express server entry point & worker bootstrap
│       ├── controller.ts       # HTTP request validation & response formatting
│       ├── service.ts          # Business logic, Redis caching & JSONB audit trail
│       ├── repository.ts       # Prisma database access layer
│       └── redis.ts            # Redis client & asynchronous BRPOP queue worker
└── frontend/
    └── src/app/
        ├── layout.tsx          # Poppins font & Font Awesome setup
        ├── globals.css         # Custom Neumorphism shadow utilities
        ├── page.tsx            # Server Component data fetching with Suspense
        ├── DashboardClient.tsx # Responsive Neumorphic dashboard & mobile navigation
        └── TicketForm.tsx      # Incident submission form component
```

---

## Getting Started (Local Setup)

### Prerequisites
- **Node.js** v20+
- **Docker Desktop** (running PostgreSQL and Redis containers)

### 1. Start PostgreSQL & Redis Containers
From the root directory (`helpdesk-saas`):
```bash
docker compose up -d
```

### 2. Configure & Run the Backend API
```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init_tables
npx tsx src/index.ts
```
The API server and Redis background worker will start at `http://localhost:4000`.

### 3. Run the Frontend Dashboard
Open a second terminal from the root directory (`helpdesk-saas`):
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
EOF
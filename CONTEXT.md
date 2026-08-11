# Rides App — Build Context & Plan

Planning notes for the next project: an Uber-style ride-hailing backend. This is
project #2 after the payments platform (`~/Desktop/payment-app`), continuing the
same goal — deep, senior-level backend engineering, built in vertical slices,
going slow, one concept at a time, understanding every line.

## What we're building

A ride-hailing backend, designed **multi-tenant from day one** (the platform is
sold to multiple ride companies — each company is a tenant, with its own
riders/drivers/trips fully isolated).

Core domain:
- **Riders & drivers** — auth + profiles (reuse patterns from payment-app: JWT,
  bcrypt, layered routes→controller→service→repository, DTOs, global errors).
- **Driver location stream** — drivers emit GPS pings every few seconds. High
  volume, ordered per driver. → **Kafka**.
- **Geospatial matching** — find the nearest available drivers to a rider
  (nearest-neighbor). → **PostGIS** (or geohashing as a learning option).
- **Trip lifecycle** — a state machine:
  `requested → matched → driver_arriving → in_progress → completed | canceled`.
- **Matching engine** — assign a driver to a request safely when two riders may
  want the same driver (claiming/locking under contention — same instincts as the
  wallet locking in payment-app).
- **Real-time tracking** — push the driver's live location to the rider
  (WebSockets / SSE).
- **Fare & surge pricing** — cost from distance/time; raise prices when demand >
  supply.
- **Payment at trip end** — plug in everything learned in the payments app.

## New senior concepts (vs the payments app)

- **Event streaming with Kafka** — a replayable, high-throughput log (different
  from a task queue).
- **Geospatial queries** — PostGIS / geohashing for nearest-driver search.
- **Real-time push** — WebSockets/SSE for live tracking.
- **Concurrent assignment** — two riders, one driver.
- **Stream processing** — deriving ETAs / state from the location stream.
- **Multitenancy** — designed in from the start (see below).

## Kafka — why, and where (NOT everywhere)

We already know **RabbitMQ** deeply from the payments app (webhook outbox → queue
→ delivery). The point here is knowing when to reach for a *different* tool. The
RabbitMQ-vs-Kafka distinction is a classic senior interview question:

| | RabbitMQ (task queue) | Kafka (distributed log) |
|---|---|---|
| Message | consumed once, then gone | retained & replayable |
| Best for | "do this one task, ack it" | "a firehose many consumers read" |
| Ordering | weak | ordered within a partition |
| Throughput | high | very high |
| Consumers | compete for messages | consumer groups each read the whole stream |

**Kafka fits the driver-location stream:** thousands of pings/sec, and multiple
independent consumers want the same data — matching, live-tracking push, ETA
calc, analytics/heatmaps. One ordered, replayable stream, partitioned by
`driverId` (keeps each driver's pings in order), many consumer groups.

**Keep Postgres + RabbitMQ where they fit:** transactional state (trips,
payments) stays in Postgres with the `withTransaction` discipline; command-style
"do one task" work stays RabbitMQ-shaped. Use Kafka ONLY for the event backbone.
Being able to explain that boundary is the senior signal.

## Multitenancy design (baked in from day one)

A tenant = an isolated customer org (a ride company). Framework for the design:

**Isolation models (pick per requirements):**
1. **Shared DB, shared schema** (`tenant_id` on every row) — cheapest, scales to
   many tenants; isolation enforced by the app + Postgres RLS. ← default choice.
2. **Shared DB, schema per tenant** — medium isolation; migrations get harder.
3. **Database per tenant** — strongest isolation; expensive/ops-heavy; for few
   large/regulated tenants. Real systems often go **hybrid** (pool small tenants
   shared, silo big ones).

**For the rides app:** shared-schema, `tenant_id` on every table, resolved from a
JWT claim, enforced by app-level scoping **and Postgres Row-Level Security (RLS)**
as defense-in-depth — so a forgotten `WHERE tenant_id = …` can't leak data across
tenants. (The cross-tenant data leak is the catastrophic failure mode
interviewers probe hardest.)

**Cross-cutting concerns to handle:** tenant resolution (JWT claim), isolation
enforcement (app + RLS), noisy-neighbor (per-tenant rate limits/quotas),
provisioning a new tenant, migrations across tenants, per-tenant config/limits,
per-tenant observability + billing (tenant_id as a metric label — mind
cardinality).

> Note: the payment-app is already row-level multitenant (merchant = tenant,
> every query scoped by merchant_id). A deferred enhancement there is adding RLS
> as defense-in-depth — a strong interview artifact.

## Stack

Node.js + TypeScript (ESM), Express, PostgreSQL + **PostGIS**, **Kafka** (via
`kafkajs`), WebSockets, Docker Compose. Carry over the observability setup (pino
logs w/ trace_id, Prometheus RED+USE, Grafana, Alertmanager, OpenTelemetry →
Jaeger, tail sampling) and the Vitest + supertest testing harness.

## Proposed first slice

Auth + rider/driver profiles (multi-tenant, with `tenant_id` + RLS from the
start) + the **driver-location Kafka pipeline** (a producer on the API, a
consumer that stores latest positions). This gets hands-on with Kafka topics /
partitions / consumer groups immediately, and establishes the multitenancy
foundation everything else builds on.

## Later phase — AWS deployment (ECR, ECS, S3, etc.)

Once the core domain logic (auth, matching, Kafka pipeline) is working locally via
Docker Compose, add a deployment slice covering AWS:
- **ECR** — host the Docker images already being built locally.
- **ECS** (likely Fargate) — run those containers in the cloud.
- **S3** — object storage (driver documents/vehicle photos, log/backup artifacts).

Sequenced deliberately *after* the app works, not interleaved — deploying
infra before there's real domain logic behind it means learning ECS/ECR
without a concrete app to anchor the concepts to.

## Teaching approach (same as payment-app)

- Build in vertical slices, not top-down.
- Go slow, one concept at a time; explain every line.
- Break things on purpose to feel why a concept exists (like the wallet race in
  payment-app).
- Confirm the plan before making changes; the user runs project commands
  themselves (I provide the commands).

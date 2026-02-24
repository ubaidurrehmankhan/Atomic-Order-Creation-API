# Atomic Order Creation API

Atomic Orders is a production-minded mini system where every order and line item is written together or not at all. It supports safe retries with Idempotency-Key, clean structured API contracts, and a NestJS + PostgreSQL backend with a React frontend built for real-world validation, pagination, and async UX.

## Table of Contents

1. [Purpose and Problem](#purpose-and-problem)
2. [Story Walkthrough](#story-walkthrough)
3. [Architecture and Flow](#architecture-and-flow)
4. [Tools and Tech Stack](#tools-and-tech-stack)
5. [What Is Implemented](#what-is-implemented)
6. [API Contracts](#api-contracts)
7. [How to Test](#how-to-test)
8. [What to Notice During Review](#what-to-notice-during-review)
9. [Assumptions](#assumptions)
10. [Engineering and React Concepts Used](#engineering-and-react-concepts-used)
11. [Follow-up Work](#follow-up-work)
12. [Known Gaps](#known-gaps)

## Purpose and Problem

### Purpose

The assignment demonstrates how to build a reliable order creation API and a client that uses it safely.

### The problem it solves

In real systems, a common failure mode is partial persistence:
- `orders` row is written
- `order_items` rows fail
- system ends up in inconsistent state

This project solves that by design:
- one database transaction for order + items
- strict validation at API boundary
- idempotency key handling for retry safety
- structured error envelopes for client decisions

## Story Walkthrough

Imagine a customer clicks "Create Order." At that same moment:
- network may retry
- DB may be slow
- service may crash mid-write

A production-grade flow must answer:
- Can we guarantee all-or-nothing writes?
- Can we prevent duplicate orders under retries?
- Can the UI and API communicate errors consistently?

This assignment answers those with:
- atomic transaction with `SERIALIZABLE` isolation
- idempotency key check inside transaction
- consistent success and error envelopes
- frontend that handles loading, error, empty, and success states explicitly

## Architecture and Flow

### High-level components

- Frontend: React 19 + React Query + React Hook Form + Zod
- Backend: NestJS + TypeORM
- Database: PostgreSQL
- Runtime: Docker Compose

### Request lifecycle

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant FE as Frontend (React)
  participant BE as Backend (NestJS)
  participant DB as PostgreSQL

  U->>FE: Fill order form and submit
  FE->>FE: Validate with Zod + form rules
  FE->>BE: POST /v1/orders + Idempotency-Key
  BE->>BE: Validate DTO at controller boundary
  BE->>DB: BEGIN TRANSACTION (SERIALIZABLE)
  BE->>DB: Check existing order by idempotency_key
  alt Existing key found
    DB-->>BE: Existing order
    BE->>DB: ROLLBACK
    BE-->>FE: 201 with existing order (safe retry)
  else New key
    BE->>DB: Insert order
    BE->>DB: Insert order_items
    BE->>DB: COMMIT
    BE-->>FE: 201 with created order
  end
  FE->>FE: Normalize numeric fields
  FE->>U: Render success + refresh recent orders
```

## Tools and Tech Stack

### Backend
- NestJS 10
- TypeORM 0.3
- PostgreSQL 15
- Zod (DTO validation)
- pino-nestjs (structured logging)

### Frontend
- React 19
- TypeScript
- Vite
- React Query v5
- React Hook Form
- Zod + `@hookform/resolvers`
- Axios

### Infrastructure
- Docker + Docker Compose
- Multi-stage Dockerfiles for frontend/backend

## What Is Implemented

### Backend
- `POST /v1/orders` with idempotency key
- `GET /v1/orders/:id`
- `GET /v1/orders?cursor=&limit=`
- transaction-based atomic order creation
- cursor pagination
- global exception filter with retryability metadata
- request ID interceptor + structured logs
- DB migration for tables, constraints, and indexes

### Frontend
- order creation form
- dynamic order items
- recent orders list
- loading/error/empty/success states
- typed API layer
- numeric normalization for decimal fields returned as strings

## API Contracts

Base URL:
- Backend local: `http://localhost:3000`

Success envelope:

```json
{
  "data": {},
  "requestId": "uuid"
}
```

Error envelope:

```json
{
  "error": {
    "code": "ORDER_VALIDATION_ERROR",
    "message": "Invalid order payload",
    "details": {},
    "retryable": false
  },
  "requestId": "uuid"
}
```

### POST `/v1/orders`

Required header:
- `Idempotency-Key: <string>`

Request body:

```json
{
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "items": [
    {
      "productName": "Widget",
      "productSku": "WDG-001",
      "quantity": 2,
      "unitPrice": 29.99
    }
  ]
}
```

Behavior:
- same idempotency key + same payload -> returns same logical order
- totals are computed server-side

Response data shape:

```json
{
  "id": "uuid",
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "totalAmount": 59.98,
  "status": "pending",
  "items": [
    {
      "id": "uuid",
      "productName": "Widget",
      "productSku": "WDG-001",
      "quantity": 2,
      "unitPrice": 29.99,
      "lineTotal": 59.98
    }
  ],
  "createdAt": "ISO_DATE",
  "updatedAt": "ISO_DATE"
}
```

### GET `/v1/orders/:id`

Returns one order by ID.

### GET `/v1/orders?cursor=<uuid>&limit=20`

Returns:

```json
{
  "orders": [],
  "nextCursor": "uuid-or-null",
  "hasMore": true
}
```

## How to Test

### 1) Start services

```bash
cp .env.example .env
docker compose up --build
```

Expected:
- frontend on `5173`
- backend on `3000`

### 2) Health check

```bash
curl -s http://localhost:3000/health | jq
```

Notice:
- envelope includes `requestId`

### 3) Create order (happy path)

```bash
curl -s -X POST http://localhost:3000/v1/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-key-1" \
  -d '{
    "customerName":"Alice",
    "customerEmail":"alice@example.com",
    "items":[
      {"productName":"Book","productSku":"BK-001","quantity":2,"unitPrice":15.50}
    ]
  }' | jq
```

Notice:
- status `201`
- `totalAmount` and `lineTotal` are server-calculated

### 4) Idempotency behavior

Repeat the exact same request with the same `Idempotency-Key`.

Notice:
- no duplicate order created
- response points to same order intent

### 5) List orders

```bash
curl -s "http://localhost:3000/v1/orders?limit=20" | jq
```

Notice:
- response includes `orders`, `nextCursor`, `hasMore`

### 6) Validation failure

```bash
curl -s -X POST http://localhost:3000/v1/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: bad-input-key" \
  -d '{"customerName":"","items":[]}' | jq
```

Notice:
- structured error envelope
- `retryable: false` for business/validation errors

### 7) Frontend behavior checks

In the UI:
- create valid order
- submit invalid values
- verify loading spinner, error alerts, success card, empty state handling
- verify "Recent Orders" refreshes after create

## What to Notice During Review

- transaction boundary is in service layer, not controller
- idempotency check is inside transaction, avoiding race conditions
- contracts are explicit and envelope-based
- retryability metadata is part of error model
- request correlation (`requestId`) is consistent
- frontend does not call HTTP directly from UI components
- numeric fields are normalized safely before render

## Assumptions

- this is a single-service transactional boundary (no distributed saga)
- payment/inventory are outside current scope
- PostgreSQL is the source of truth
- eventual advanced concerns (auth, outbox, queues) are future work
- data volume is moderate enough for current pagination/index setup

## Engineering and React Concepts Used

### Engineering / API Mastery concepts

- atomicity with DB transaction
- `SERIALIZABLE` isolation for strongest consistency
- idempotent API design using request key
- DTO validation at API edge
- consistent success/error envelopes
- retryability classification for errors
- migration-first schema management
- structured logging and request correlation
- cursor-based pagination over offset paging
- separation of concerns (controller/service/domain/entity)

### React concepts

- feature-based architecture (`features/orders`)
- React Query for server-state lifecycle
- mutation + cache invalidation
- React Hook Form for controlled form handling
- Zod schema validation and coercion
- explicit async UX states (loading/error/empty/success)
- typed API client boundary and response normalization

## Follow-up Work

1. Add automated tests:
   - backend unit tests for service + domain
   - API integration tests for idempotency and pagination
   - frontend component tests for async states
2. Add outbox pattern for domain events.
3. Introduce authn/authz and role checks.
4. Add rate limiting and abuse controls.
5. Add metrics, tracing, and dashboards.
6. Add retry/backoff policy for retryable infrastructure failures.
7. Add load testing and p95/p99 performance budgets.
8. Add OpenAPI/Swagger for machine-readable contracts.

## Known Gaps

- no E2E automation currently
- no queue/outbox implementation yet
- no auth/payment/inventory workflows
- limited resilience testing under high concurrency

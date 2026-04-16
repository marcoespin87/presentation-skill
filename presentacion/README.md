# CreditSim — Credit Card Payment Simulation Platform

> Enterprise-grade distributed payment simulation system built on Java 17 + Spring Boot 3.x with event-driven architecture, PCI-DSS compliance patterns, and real-time fraud scoring.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture — C4 Model](#2-architecture--c4-model)
   - [Level 1 — System Context](#level-1--system-context)
   - [Level 2 — Container Diagram](#level-2--container-diagram)
   - [Level 3 — Component Diagram (Transaction Service)](#level-3--component-diagram-transaction-service)
3. [Microservices Catalog](#3-microservices-catalog)
4. [Primary Payment Flow](#4-primary-payment-flow)
5. [Event-Driven Communication](#5-event-driven-communication)
6. [Infrastructure & Deployment](#6-infrastructure--deployment)
7. [Security Architecture](#7-security-architecture)
8. [Data Model Overview](#8-data-model-overview)
9. [Observability Stack](#9-observability-stack)
10. [Local Development](#10-local-development)
11. [API Reference Summary](#11-api-reference-summary)
12. [Resilience Patterns](#12-resilience-patterns)
13. [ADRs — Architecture Decision Records](#13-adrs--architecture-decision-records)

---

## 1. System Overview

**CreditSim** is a simulation platform that replicates the full lifecycle of a credit card payment transaction, from point-of-sale authorization through interchange clearing and statement generation. It is designed for:

- Load and performance testing of payment networks
- Integration testing of merchant-facing SDKs
- Regulatory sandbox environments (PSD2, EMV 3DS)
- Training environments for fraud analyst teams

The system is composed of **10 autonomous microservices** communicating asynchronously via Apache Kafka and synchronously via REST/gRPC where latency SLAs demand it. Each service owns its own datastore (Database-per-Service pattern), enforcing strict bounded-context isolation aligned with Domain-Driven Design (DDD) principles.

### Key Technical Facts

| Attribute | Value |
|---|---|
| Language | Java 17 (LTS) |
| Framework | Spring Boot 3.2.x + Spring Cloud 2023.x |
| Build Tool | Maven 3.9 (multi-module) |
| Primary Messaging | Apache Kafka 3.6 (KRaft mode) |
| Service Mesh | Istio 1.20 (mTLS, traffic shaping) |
| Container Runtime | Docker + Kubernetes 1.29 |
| CI/CD | GitHub Actions + ArgoCD |
| API Style | REST (OpenAPI 3.1) + gRPC (proto3) |
| Observability | OpenTelemetry → Grafana Stack |
| Secret Management | HashiCorp Vault |

---

## 2. Architecture — C4 Model

### Level 1 — System Context

```mermaid
C4Context
    title System Context — CreditSim Payment Platform

    Person(merchant, "Merchant / POS Terminal", "Initiates card-present or card-not-present transactions via REST SDK")
    Person(analyst, "Fraud Analyst", "Reviews flagged transactions and adjusts rule engine via backoffice portal")
    Person(admin, "Platform Admin", "Manages card portfolios, credit limits, and simulation scenarios")

    System(creditsim, "CreditSim Platform", "Simulates full payment lifecycle: authorization, clearing, settlement, and reporting")

    System_Ext(visa_sim, "Visa/Mastercard Network Simulator", "External ISO 8583 gateway mock for interchange")
    System_Ext(smtp, "Email/SMS Provider", "SendGrid + Twilio for cardholder notifications")
    System_Ext(hsm, "Hardware Security Module (Simulated)", "Key management for PAN encryption (DUKPT)")
    System_Ext(siem, "SIEM / SOC Platform", "Splunk for security event ingestion")

    Rel(merchant, creditsim, "POST /v1/authorize, POST /v1/capture", "HTTPS/REST")
    Rel(analyst, creditsim, "Reviews alerts, overrides rules", "HTTPS/Browser")
    Rel(admin, creditsim, "Card provisioning, scenario config", "HTTPS/Browser")
    Rel(creditsim, visa_sim, "ISO 8583 authorization request", "TCP/TLS")
    Rel(creditsim, smtp, "Cardholder notifications", "HTTPS")
    Rel(creditsim, hsm, "Encrypt/Decrypt PAN, CVV", "PKCS#11")
    Rel(creditsim, siem, "Security audit events", "Syslog/TLS")
```

---

### Level 2 — Container Diagram

```mermaid
C4Container
    title Container Diagram — CreditSim Platform

    Person(merchant, "Merchant / POS", "")
    Person(analyst, "Fraud Analyst", "")

    System_Boundary(creditsim, "CreditSim Platform") {
        Container(gateway, "API Gateway", "Spring Cloud Gateway 4.x", "TLS termination, JWT validation, rate limiting, request routing")
        Container(auth_svc, "Auth Service", "Spring Boot + Spring Security", "OAuth2/OIDC provider, JWT issuance, RBAC")
        Container(card_svc, "Card Management Service", "Spring Boot + JPA", "Card lifecycle: issuance, activation, block, limits")
        Container(txn_svc, "Transaction Service", "Spring Boot + CQRS", "Core transaction orchestrator — authorizes, captures, voids")
        Container(auth_engine, "Authorization Engine", "Spring Boot + Drools", "Rules-based approval/decline engine, credit limit checks")
        Container(fraud_svc, "Fraud Detection Service", "Spring Boot + ML client", "Real-time scoring, velocity checks, geolocation anomaly")
        Container(notif_svc, "Notification Service", "Spring Boot + async", "Event-driven email/SMS dispatch")
        Container(audit_svc, "Audit Service", "Spring Boot + Kafka Streams", "Immutable audit log, compliance reporting")
        Container(settlement_svc, "Settlement Service", "Spring Boot + batch", "Daily clearing, interchange file generation")
        Container(reporting_svc, "Reporting Service", "Spring Boot + OLAP", "Dashboards, statements, MIS reports")

        ContainerDb(card_db, "Card DB", "PostgreSQL 16", "Card portfolio, account data — encrypted at rest")
        ContainerDb(txn_db, "Transaction DB", "PostgreSQL 16", "Transaction ledger (append-only)")
        ContainerDb(fraud_db, "Fraud DB", "MongoDB 7", "Scoring events, rule results, ML feature store")
        ContainerDb(audit_db, "Audit DB", "Cassandra 5", "Immutable event store, time-series optimized")
        ContainerDb(report_db, "Report DB", "ClickHouse", "OLAP columnar store for analytics queries")
        ContainerDb(cache, "Distributed Cache", "Redis 7.2 Cluster", "Session tokens, card status, rate limit counters")
        Container(broker, "Message Broker", "Apache Kafka 3.6", "Event backbone — 14 topics, 3 partitions each, RF=3")
    }

    System_Ext(visa_sim, "Network Simulator", "")
    System_Ext(smtp, "Email/SMS", "")

    Rel(merchant, gateway, "HTTPS/REST", "443")
    Rel(analyst, gateway, "HTTPS/REST", "443")
    Rel(gateway, auth_svc, "Validates token", "gRPC")
    Rel(gateway, txn_svc, "Routes txn requests", "HTTP")
    Rel(gateway, card_svc, "Routes card requests", "HTTP")
    Rel(txn_svc, auth_engine, "Sync authorization check", "gRPC")
    Rel(txn_svc, fraud_svc, "Async fraud score request", "Kafka")
    Rel(txn_svc, card_svc, "Debit/credit available balance", "gRPC")
    Rel(txn_svc, broker, "Publishes txn.* events", "Kafka")
    Rel(audit_svc, broker, "Consumes all topics", "Kafka")
    Rel(notif_svc, broker, "Consumes notification.* events", "Kafka")
    Rel(settlement_svc, broker, "Consumes txn.captured events", "Kafka")
    Rel(fraud_svc, fraud_db, "Reads/writes scoring data", "")
    Rel(txn_svc, txn_db, "Write-ahead ledger", "")
    Rel(card_svc, card_db, "Card CRUD", "")
    Rel(audit_svc, audit_db, "Append-only writes", "")
    Rel(reporting_svc, report_db, "OLAP queries", "")
    Rel(txn_svc, cache, "Card status, idempotency keys", "Redis")
    Rel(settlement_svc, visa_sim, "ISO 8583 clearing", "TCP/TLS")
    Rel(notif_svc, smtp, "Dispatch notifications", "HTTPS")
```

---

### Level 3 — Component Diagram (Transaction Service)

```mermaid
C4Component
    title Component Diagram — Transaction Service

    Container_Boundary(txn_svc, "Transaction Service") {
        Component(rest_ctrl, "TransactionController", "Spring MVC @RestController", "Exposes /v1/authorize, /v1/capture, /v1/void, /v1/refund")
        Component(idempotency, "IdempotencyFilter", "Spring OncePerRequestFilter", "Deduplicates requests using X-Idempotency-Key header + Redis")
        Component(txn_app, "TransactionApplicationService", "Spring @Service", "Orchestrates use cases: authorize, capture, void, refund")
        Component(domain, "TransactionDomain", "Pure Java domain model", "Transaction aggregate, value objects (Money, MerchantInfo, CardRef)")
        Component(auth_client, "AuthorizationEngineClient", "Spring gRPC stub", "Calls Authorization Engine for approval/decline decision")
        Component(fraud_publisher, "FraudEventPublisher", "Spring Kafka Producer", "Publishes FraudScoreRequested event to fraud.score.request topic")
        Component(event_publisher, "DomainEventPublisher", "Spring Kafka Producer", "Publishes TransactionAuthorized, TransactionCaptured, etc.")
        Component(txn_repo, "TransactionRepository", "Spring Data JPA", "Append-only writes to transaction_ledger table")
        Component(card_client, "CardServiceClient", "Spring gRPC stub", "Reads available balance, debits hold")
        Component(saga_mgr, "SagaManager", "Spring StateMachine", "Manages distributed saga for capture/settlement flow")
    }

    Rel(rest_ctrl, idempotency, "Filter chain")
    Rel(idempotency, txn_app, "Passes deduplicated request")
    Rel(txn_app, domain, "Instantiates/mutates aggregate")
    Rel(txn_app, auth_client, "gRPC: AuthorizeRequest")
    Rel(txn_app, fraud_publisher, "Async: FraudScoreRequested")
    Rel(txn_app, card_client, "gRPC: DebitHoldRequest")
    Rel(txn_app, txn_repo, "Persist transaction")
    Rel(txn_app, event_publisher, "Publish domain events")
    Rel(txn_app, saga_mgr, "Coordinate capture saga")
```

---

## 3. Microservices Catalog

### 3.1 API Gateway Service
**Repository:** `creditsim/api-gateway`
**Port:** `8080` | **gRPC:** N/A

The API Gateway is the single entry point for all external traffic. Built on **Spring Cloud Gateway 4.x** with reactive WebFlux, it handles:

- **TLS termination** — Certificates provisioned via cert-manager (Let's Encrypt in dev, internal PKI in prod)
- **JWT validation** — Integrates with Auth Service via gRPC to validate `Authorization: Bearer` tokens on every request; token introspection results are cached in Redis for 30 seconds (TTL aligned with token max-age)
- **Rate limiting** — Token bucket algorithm via Redis. Default: 100 req/s per `client_id`, configurable per merchant tier. Returns `429 Too Many Requests` with `Retry-After` header
- **Request routing** — Path-based routing table defined in `gateway-routes.yml`; supports weighted routing for canary deployments
- **Circuit breaker** — Resilience4j `CircuitBreaker` wrapping downstream calls; fallback returns `503` with `X-Circuit-Open: true` header
- **Correlation ID propagation** — Injects `X-Correlation-ID` (UUID v4) into every request; forwarded downstream and included in all log entries
- **mTLS enforcement** — For internal service-to-service traffic, Istio sidecar enforces mutual TLS

**Key Dependencies:**
```xml
spring-cloud-starter-gateway
spring-boot-starter-oauth2-resource-server
resilience4j-spring-boot3
micrometer-tracing-bridge-otel
```

**Critical Configuration:**
```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: transaction-service
          uri: lb://transaction-service
          predicates:
            - Path=/v1/authorize/**, /v1/capture/**, /v1/void/**, /v1/refund/**
          filters:
            - name: RequestRateLimiter
              args:
                redis-rate-limiter.replenishRate: 100
                redis-rate-limiter.burstCapacity: 200
            - name: CircuitBreaker
              args:
                name: txnCircuitBreaker
                fallbackUri: forward:/fallback/transaction
```

---

### 3.2 Auth Service
**Repository:** `creditsim/auth-service`
**Port:** `8081` | **gRPC:** `9081`

Implements a full **OAuth2 Authorization Server** using **Spring Authorization Server 1.2.x**. Acts as the identity provider for the entire platform.

- **Grant types supported:** `client_credentials` (M2M), `authorization_code` + PKCE (browser clients), `refresh_token`
- **JWT signing:** RSA-256 (2048-bit); public JWKS endpoint at `/.well-known/jwks.json`
- **RBAC:** Claims-based authorization. Roles: `ROLE_MERCHANT`, `ROLE_FRAUD_ANALYST`, `ROLE_ADMIN`, `ROLE_SETTLEMENT_PROCESSOR`. Roles embedded in JWT `roles` claim
- **Token TTL:** Access token 15 min, Refresh token 24h (sliding window), revocation via Redis blocklist
- **gRPC endpoint:** `AuthService.ValidateToken(TokenRequest)` — used by API Gateway for high-throughput synchronous validation
- **Client registry:** Stored in PostgreSQL `oauth2_registered_client` table (Spring Authorization Server standard schema)
- **MFA (simulated):** TOTP-based second factor for `ROLE_ADMIN` login via `/v1/auth/mfa/verify`

**Token Structure (decoded JWT):**
```json
{
  "sub": "merchant-client-001",
  "iss": "https://auth.creditsim.internal",
  "aud": ["transaction-service", "card-service"],
  "roles": ["ROLE_MERCHANT"],
  "merchant_id": "MER-00342",
  "tier": "GOLD",
  "iat": 1710000000,
  "exp": 1710000900,
  "jti": "a1b2c3d4-e5f6-..."
}
```

---

### 3.3 Card Management Service
**Repository:** `creditsim/card-service`
**Port:** `8082` | **gRPC:** `9082`

Manages the complete **card lifecycle** for simulated cardholders. Persists to PostgreSQL with column-level encryption for PCI-DSS sensitive fields.

**Domain Entities:**
- `Card` — Primary entity. Fields: `card_id`, `masked_pan` (last 4), `pan_token` (format-preserving token from Vault Transit), `cardholder_name`, `expiry_date`, `cvv_hash` (bcrypt), `status` (`INACTIVE|ACTIVE|BLOCKED|EXPIRED`), `credit_limit`, `available_balance`, `billing_cycle_day`
- `CardTransaction` — Embedded value object within Card aggregate for hold tracking
- `CardholderProfile` — Billing address, contact info, preferences

**Key Operations (gRPC + REST):**
| Operation | Protocol | Description |
|---|---|---|
| `IssueCard` | REST POST /v1/cards | Creates new card, generates PAN via Vault, stores token |
| `GetCardStatus` | gRPC | High-throughput status check by card token |
| `DebitHold` | gRPC | Places authorization hold; decrements `available_balance` |
| `ReleaseHold` | gRPC | Releases hold on void/expiry |
| `SettleHold` | gRPC | Converts hold to posted transaction on capture |
| `BlockCard` | REST PATCH /v1/cards/{id}/block | Immediate block; event published to `card.blocked` topic |
| `UpdateLimit` | REST PATCH /v1/cards/{id}/limit | Admin-only; audited operation |

**PAN Tokenization Flow:**
```
Raw PAN → Vault Transit Encrypt → FPE Token stored in DB
         ↓
Vault Transit Decrypt (only on explicit admin request, audited)
```

**Balance Locking:** Uses PostgreSQL `SELECT FOR UPDATE SKIP LOCKED` on the card row during hold operations to prevent overselling under concurrent load.

---

### 3.4 Transaction Service
**Repository:** `creditsim/transaction-service`
**Port:** `8083` | **gRPC:** `9083`

The **core orchestrator** of the payment lifecycle. Implements **CQRS** (Command Query Responsibility Segregation): commands mutate the transaction ledger; queries are served from a read-replica or the reporting service.

**Transaction State Machine:**

```mermaid
stateDiagram-v2
    [*] --> PENDING : AuthorizeRequest received
    PENDING --> AUTHORIZED : Authorization Engine approved + hold placed
    PENDING --> DECLINED : Authorization Engine declined
    PENDING --> ERROR : System fault (timeout, downstream unavailable)
    AUTHORIZED --> CAPTURED : CaptureRequest received within TTL (24h)
    AUTHORIZED --> VOIDED : VoidRequest received
    AUTHORIZED --> EXPIRED : TTL elapsed without capture
    CAPTURED --> SETTLED : Settlement service processed
    CAPTURED --> REFUNDED : Full refund requested
    SETTLED --> REFUNDED : Post-settlement refund
    DECLINED --> [*]
    VOIDED --> [*]
    EXPIRED --> [*]
    REFUNDED --> [*]
    SETTLED --> [*]
```

**Saga — Capture Flow:**

```mermaid
sequenceDiagram
    participant Merchant
    participant TxnSvc as Transaction Service
    participant CardSvc as Card Service (gRPC)
    participant AuthEngine as Authorization Engine (gRPC)
    participant Kafka
    participant SettleSvc as Settlement Service

    Merchant->>TxnSvc: POST /v1/capture {txn_id, amount}
    TxnSvc->>TxnSvc: Load transaction aggregate (state=AUTHORIZED)
    TxnSvc->>CardSvc: SettleHold(card_token, amount)
    CardSvc-->>TxnSvc: HoldSettled
    TxnSvc->>TxnSvc: Transition state → CAPTURED
    TxnSvc->>TxnSvc: Persist to transaction_ledger
    TxnSvc->>Kafka: Publish txn.captured event
    TxnSvc-->>Merchant: 200 OK {txn_id, status: CAPTURED}
    Kafka-->>SettleSvc: Consumes txn.captured
    SettleSvc->>SettleSvc: Enqueues for daily batch clearing
```

**Idempotency:** Every mutating request requires `X-Idempotency-Key` (UUID). The key is stored in Redis with the response payload for 24h. Duplicate requests return the cached response without re-processing.

---

### 3.5 Authorization Engine
**Repository:** `creditsim/authorization-engine`
**Port:** `8084` | **gRPC:** `9084`

A **rules-based decision engine** that determines whether a transaction should be approved or declined. Built on **Drools 9 (BRMS)** embedded in Spring Boot, enabling hot-reloadable rule updates without service restart.

**Decision Pipeline:**

```mermaid
flowchart TD
    A([AuthorizeRequest]) --> B{Card Status Check}
    B -- BLOCKED/EXPIRED --> Z1([DECLINED: CARD_INVALID])
    B -- ACTIVE --> C{Credit Limit Check}
    C -- Insufficient balance --> Z2([DECLINED: INSUFFICIENT_FUNDS])
    C -- OK --> D{Merchant Category Check}
    D -- Blocked MCC --> Z3([DECLINED: MERCHANT_BLOCKED])
    D -- OK --> E{Velocity Check}
    E -- Exceeds threshold --> Z4([DECLINED: VELOCITY_EXCEEDED])
    E -- OK --> F{Fraud Score Check}
    F -- Score > 0.85 --> Z5([DECLINED: HIGH_FRAUD_RISK])
    F -- Score 0.60-0.85 --> G{3DS Challenge Required}
    G --> H([CHALLENGE: 3DS_REQUIRED])
    F -- Score < 0.60 --> I{Geographic Check}
    I -- Impossible travel --> Z6([DECLINED: GEO_ANOMALY])
    I -- OK --> J([APPROVED])
```

**Rule Examples (DRL):**
```drool
rule "Block high-risk MCCs"
    when
        $req : AuthorizeRequest(merchantCategoryCode in ("7995", "5933"))
        $card : Card(status == CardStatus.ACTIVE)
    then
        $req.setDecision(Decision.DECLINED);
        $req.setDeclineReason("MERCHANT_BLOCKED");
end

rule "Velocity: max 5 transactions per 60 minutes"
    when
        $req : AuthorizeRequest()
        $count : Number(intValue > 5) from accumulate(
            $t : Transaction(cardToken == $req.cardToken,
                             createdAt > (System.currentTimeMillis() - 3600000)),
            count($t)
        )
    then
        $req.setDecision(Decision.DECLINED);
        $req.setDeclineReason("VELOCITY_EXCEEDED");
end
```

**gRPC Interface:**
```protobuf
service AuthorizationService {
  rpc Authorize (AuthorizeRequest) returns (AuthorizeResponse);
  rpc GetDecisionAudit (DecisionAuditRequest) returns (DecisionAuditResponse);
}

message AuthorizeRequest {
  string transaction_id = 1;
  string card_token = 2;
  string merchant_id = 3;
  string merchant_category_code = 4;
  int64 amount_cents = 5;
  string currency_code = 6;
  double fraud_score = 7;
  string ip_address = 8;
  GeoLocation merchant_location = 9;
}
```

---

### 3.6 Fraud Detection Service
**Repository:** `creditsim/fraud-detection-service`
**Port:** `8085` | **gRPC:** N/A (Kafka-driven)

**Real-time fraud scoring** service operating asynchronously. Consumes `fraud.score.request` Kafka topic, computes a composite risk score, and publishes results to `fraud.score.result`.

**Scoring Pipeline:**

```mermaid
flowchart LR
    A([Kafka: fraud.score.request]) --> B[Feature Extraction]
    B --> C1[Velocity Rules Engine]
    B --> C2[Geolocation Analyzer]
    B --> C3[Device Fingerprint Check]
    B --> C4[ML Model Client - REST]
    C1 --> D[Score Aggregator]
    C2 --> D
    C3 --> D
    C4 --> D
    D --> E[Composite Score 0.0 - 1.0]
    E --> F([Kafka: fraud.score.result])
    E --> G[(MongoDB: fraud_events)]
```

**Feature Vectors:**
- **Velocity:** Transactions per card in last 1m/5m/1h/24h (Redis sorted sets)
- **Geolocation:** Distance from last known transaction location; impossible travel detection (haversine distance / time delta)
- **Device:** Merchant terminal ID consistency, IP reputation score (via internal blocklist)
- **Behavioral:** Transaction amount deviation from 90-day rolling average (z-score)
- **ML Model:** Gradient Boosted Tree model (XGBoost via REST sidecar) trained on synthetic labeled dataset; returns probability of fraud

**Score Aggregation:**
```
composite_score = 0.35 * ml_score
               + 0.25 * velocity_score
               + 0.20 * geo_score
               + 0.15 * device_score
               + 0.05 * amount_deviation_score
```

**Alert Thresholds:**
| Score Range | Action |
|---|---|
| 0.00 – 0.59 | Pass-through (approved by Auth Engine) |
| 0.60 – 0.84 | 3DS challenge required |
| 0.85 – 1.00 | Auto-decline, analyst alert published |

---

### 3.7 Notification Service
**Repository:** `creditsim/notification-service`
**Port:** `8086` | **gRPC:** N/A (Kafka-driven)

Fully **event-driven** notification dispatcher. Consumes domain events from multiple topics and dispatches email/SMS notifications to simulated cardholders.

**Consumed Topics & Notification Triggers:**
| Kafka Topic | Event | Notification |
|---|---|---|
| `txn.authorized` | TransactionAuthorized | "Your card was charged $X at Merchant Y" |
| `txn.declined` | TransactionDeclined | "Transaction declined at Merchant Y — contact us" |
| `txn.captured` | TransactionCaptured | "Payment of $X confirmed" |
| `txn.refunded` | TransactionRefunded | "Refund of $X processed, 3-5 business days" |
| `card.blocked` | CardBlocked | "Your card has been blocked. Call us immediately" |
| `fraud.alert` | FraudAlertRaised | "Suspicious activity detected on your account" |
| `settlement.completed` | SettlementCompleted | Monthly statement ready |

**Template Engine:** Thymeleaf for HTML emails, Mustache for SMS. Templates stored in `notification-service/src/main/resources/templates/`.

**Delivery:** SendGrid (email) and Twilio (SMS) are simulated via WireMock stubs in test/staging environments. Actual adapters implement a `NotificationPort` interface (hexagonal architecture), swappable per environment.

**Retry Policy:** Failed deliveries retry 3x with exponential backoff (1s, 5s, 25s). After 3 failures, event is sent to `notification.dead-letter` topic for manual inspection.

---

### 3.8 Audit Service
**Repository:** `creditsim/audit-service`
**Port:** `8087` | **gRPC:** N/A

Implements a **tamper-evident, immutable audit log** for all system events. Required for PCI-DSS Requirement 10 compliance (log all access to cardholder data, all system events).

**Architecture:**
- Consumes **every Kafka topic** via a wildcard consumer (`spring.kafka.consumer.topics=.*`)
- Enriches events with `audit_timestamp`, `ingestion_latency_ms`, `schema_version`
- Persists to **Apache Cassandra** (wide-column store) partitioned by `(service_name, date)` — optimized for time-range queries per service
- **Hash chaining:** Each audit record includes `SHA-256(previous_record_hash + current_record_payload)` — any tampering breaks the chain, detectable via `/v1/audit/integrity-check`

**Cassandra Schema:**
```cql
CREATE TABLE audit_events (
    service_name  TEXT,
    event_date    DATE,
    event_time    TIMEUUID,
    event_type    TEXT,
    entity_id     TEXT,
    actor_id      TEXT,
    payload       TEXT,        -- JSON
    record_hash   TEXT,        -- SHA-256 chain
    PRIMARY KEY ((service_name, event_date), event_time)
) WITH CLUSTERING ORDER BY (event_time DESC)
  AND default_time_to_live = 31536000;  -- 1 year retention
```

**Query API:**
- `GET /v1/audit/events?service=transaction-service&from=2024-01-01&to=2024-01-31`
- `GET /v1/audit/events?entity_id=TXN-00012345`
- `GET /v1/audit/integrity-check?service=card-service&date=2024-01-15` — verifies hash chain

---

### 3.9 Settlement Service
**Repository:** `creditsim/settlement-service`
**Port:** `8088` | **gRPC:** N/A

Implements **batch daily clearing and interchange file generation**. Simulates the ACH/Visa clearing cycle.

**Settlement Flow:**

```mermaid
flowchart TD
    A([Cron: 23:55 UTC daily]) --> B[Load all CAPTURED txns\nfor current business day]
    B --> C[Group by merchant / acquirer]
    C --> D[Calculate net positions:\ngross - fees - chargebacks]
    D --> E[Generate ISO 8583 clearing file]
    E --> F[Transmit to Network Simulator\nvia TCP/TLS]
    F --> G{Network ACK?}
    G -- ACK --> H[Update txn status → SETTLED]
    H --> I[Publish settlement.completed events per merchant]
    I --> J[Generate settlement report → ClickHouse]
    G -- NACK --> K[Retry up to 3x]
    K -- Still failing --> L[Publish settlement.failed → manual intervention]
```

**Spring Batch Architecture:**
- `SettlementJob` → Step 1: `TransactionItemReader` (JDBC paginated), Step 2: `SettlementItemProcessor` (fee calc, grouping), Step 3: `ClearingFileItemWriter` (ISO 8583 generation)
- Job is triggered by `@Scheduled` cron; also triggerable via `POST /v1/settlement/trigger` (admin only)
- **Restartability:** Uses Spring Batch `JobRepository` to checkpoint progress; failed jobs can be restarted from last successful step

**Fee Calculation:**
```
interchange_fee = amount * interchange_rate(mcc, card_tier)
processing_fee  = max(0.10, amount * 0.0015)
net_to_merchant = amount - interchange_fee - processing_fee
```

---

### 3.10 Reporting Service
**Repository:** `creditsim/reporting-service`
**Port:** `8089` | **gRPC:** N/A

OLAP-backed **analytics and reporting** service. Aggregates data from the Kafka event stream into **ClickHouse** for sub-second analytical queries across millions of transactions.

**Data Ingestion:**
- Kafka Connect sink connector (`ClickHouseSinkConnector`) streams events from `txn.*` and `settlement.*` topics into ClickHouse materialized tables in near real-time (< 5s lag)
- Aggregated views are maintained via ClickHouse **Materialized Views** (no ETL jobs)

**Available Reports:**
| Report | Description | Endpoint |
|---|---|---|
| Transaction Summary | Count, volume, approval rate by date/merchant | `GET /v1/reports/transactions/summary` |
| Fraud Report | Flagged txns, score distribution, FP/FN rates | `GET /v1/reports/fraud/summary` |
| Settlement Report | Net positions per merchant per day | `GET /v1/reports/settlement/{date}` |
| Card Statement | Full transaction history per card | `GET /v1/reports/statements/{card_id}` |
| Decline Analysis | Decline reasons breakdown, trend over time | `GET /v1/reports/declines/analysis` |

**ClickHouse Example Query (behind Statement endpoint):**
```sql
SELECT
    toDate(authorized_at)            AS txn_date,
    merchant_name,
    sum(amount_cents) / 100.0        AS total_amount,
    countIf(status = 'CAPTURED')     AS captured_count,
    countIf(status = 'DECLINED')     AS declined_count
FROM transactions_mv
WHERE card_token = :cardToken
  AND authorized_at BETWEEN :from AND :to
GROUP BY txn_date, merchant_name
ORDER BY txn_date DESC
```

---

## 4. Primary Payment Flow

### Full Authorization → Capture Lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant POS as POS Terminal / Merchant
    participant GW as API Gateway
    participant TXN as Transaction Service
    participant AUTH as Authorization Engine (gRPC)
    participant CARD as Card Service (gRPC)
    participant FRAUD as Fraud Detection (Kafka)
    participant NOTIF as Notification Service (Kafka)
    participant AUDIT as Audit Service (Kafka)

    POS->>GW: POST /v1/authorize\n{card_token, amount, merchant_id, mcc}
    GW->>GW: Validate JWT, rate limit check
    GW->>TXN: Route request (X-Correlation-ID injected)

    TXN->>TXN: Check idempotency key (Redis)
    TXN->>CARD: GetCardStatus(card_token) [gRPC]
    CARD-->>TXN: {status: ACTIVE, available_balance: 150000}

    TXN->>FRAUD: Publish FraudScoreRequested [Kafka async]
    Note over TXN,FRAUD: Fraud score computed asynchronously\ndefault score=0.0 used if not returned within 500ms

    TXN->>AUTH: Authorize(txn_id, card_token, amount, fraud_score) [gRPC sync]
    AUTH->>AUTH: Execute Drools ruleset
    AUTH-->>TXN: {decision: APPROVED, auth_code: A1B2C3}

    TXN->>CARD: DebitHold(card_token, amount) [gRPC]
    CARD-->>TXN: HoldPlaced

    TXN->>TXN: Persist transaction (status=AUTHORIZED)
    TXN->>TXN: Publish TransactionAuthorized [Kafka]
    TXN-->>GW: 200 OK {txn_id, auth_code, status: AUTHORIZED}
    GW-->>POS: 200 OK

    par Async processing
        FRAUD-->>TXN: FraudScoreResult [Kafka] (retrospective update)
        NOTIF->>NOTIF: Consume txn.authorized → send SMS/email
        AUDIT->>AUDIT: Consume txn.authorized → append audit record
    end

    Note over POS,TXN: Merchant triggers capture (within 24h)

    POS->>GW: POST /v1/capture {txn_id, amount}
    GW->>TXN: Route request
    TXN->>CARD: SettleHold(card_token, amount) [gRPC]
    CARD-->>TXN: HoldSettled
    TXN->>TXN: Persist (status=CAPTURED)
    TXN->>TXN: Publish TransactionCaptured [Kafka]
    TXN-->>GW: 200 OK {txn_id, status: CAPTURED}
    GW-->>POS: 200 OK
```

---

## 5. Event-Driven Communication

### Kafka Topic Registry

| Topic | Producer | Consumers | Key | Partitions | Retention |
|---|---|---|---|---|---|
| `txn.authorize.request` | API Gateway | Transaction Service | `card_token` | 12 | 7 days |
| `txn.authorized` | Transaction Service | Notification, Audit, Reporting | `txn_id` | 12 | 30 days |
| `txn.declined` | Transaction Service | Notification, Audit, Reporting | `txn_id` | 12 | 30 days |
| `txn.captured` | Transaction Service | Settlement, Notification, Audit | `txn_id` | 12 | 30 days |
| `txn.voided` | Transaction Service | Card Service, Notification, Audit | `txn_id` | 6 | 30 days |
| `txn.refunded` | Transaction Service | Card Service, Notification, Audit | `txn_id` | 6 | 30 days |
| `fraud.score.request` | Transaction Service | Fraud Detection | `card_token` | 12 | 1 day |
| `fraud.score.result` | Fraud Detection | Transaction Service | `txn_id` | 12 | 7 days |
| `fraud.alert` | Fraud Detection | Notification, Audit | `card_token` | 6 | 90 days |
| `card.blocked` | Card Service | Notification, Audit, Auth Engine | `card_id` | 6 | 30 days |
| `settlement.completed` | Settlement Service | Notification, Reporting, Audit | `merchant_id` | 6 | 365 days |
| `settlement.failed` | Settlement Service | Audit | `batch_id` | 3 | 365 days |
| `notification.dead-letter` | Notification Service | Audit (manual review) | `event_id` | 3 | 90 days |
| `audit.integrity-alert` | Audit Service | SIEM | `service_name` | 3 | 365 days |

### Event Schema (Avro — `TransactionAuthorized`)

```json
{
  "namespace": "com.creditsim.events.transaction",
  "type": "record",
  "name": "TransactionAuthorized",
  "fields": [
    {"name": "event_id",       "type": "string"},
    {"name": "event_version",  "type": "string", "default": "1.0"},
    {"name": "occurred_at",    "type": "long",   "logicalType": "timestamp-millis"},
    {"name": "transaction_id", "type": "string"},
    {"name": "card_token",     "type": "string"},
    {"name": "merchant_id",    "type": "string"},
    {"name": "mcc",            "type": "string"},
    {"name": "amount_cents",   "type": "long"},
    {"name": "currency_code",  "type": "string"},
    {"name": "auth_code",      "type": "string"},
    {"name": "fraud_score",    "type": "double"},
    {"name": "correlation_id", "type": "string"}
  ]
}
```

All events are registered in **Confluent Schema Registry** (compatibility mode: `BACKWARD`). Schema evolution follows backward-compatible rules: new optional fields only, no field removal.

---

## 6. Infrastructure & Deployment

### Kubernetes Architecture

```mermaid
graph TB
    subgraph "Kubernetes Cluster — Production"
        subgraph "Ingress Layer"
            ING[Nginx Ingress Controller\nTLS termination]
        end

        subgraph "Namespace: creditsim-prod"
            GW_D[api-gateway\n2 replicas HPA 2-10]
            AUTH_D[auth-service\n2 replicas]
            TXN_D[transaction-service\n3 replicas HPA 3-20]
            CARD_D[card-service\n2 replicas HPA 2-8]
            AUTHENG_D[authorization-engine\n2 replicas HPA 2-8]
            FRAUD_D[fraud-detection\n2 replicas HPA 2-8]
            NOTIF_D[notification-service\n1 replica]
            AUDIT_D[audit-service\n2 replicas]
            SETTLE_D[settlement-service\n1 replica CronJob]
            REPORT_D[reporting-service\n2 replicas]
        end

        subgraph "Namespace: creditsim-infra"
            KAFKA[Kafka KRaft\n3-broker StatefulSet]
            SCHEMA[Schema Registry]
            REDIS[Redis Cluster\n3 master + 3 replica]
            PG_TXN[PostgreSQL — txn\nPrimary + 1 Replica]
            PG_CARD[PostgreSQL — card\nPrimary + 1 Replica]
            PG_AUTH[PostgreSQL — auth\nPrimary]
            MONGO[MongoDB\n3-node ReplicaSet]
            CASS[Cassandra\n3-node Ring]
            CLICK[ClickHouse\n2-node cluster]
            VAULT[HashiCorp Vault\n3-node HA]
        end

        subgraph "Namespace: observability"
            OTEL[OTel Collector]
            PROM[Prometheus]
            LOKI[Loki]
            TEMPO[Tempo]
            GRAFANA[Grafana]
            ALERT[Alertmanager]
        end
    end

    ING --> GW_D
    GW_D --> TXN_D & CARD_D & AUTH_D & REPORT_D
    TXN_D --> KAFKA & REDIS & PG_TXN
    CARD_D --> PG_CARD & VAULT
    AUTHENG_D --> REDIS
    FRAUD_D --> MONGO & KAFKA
    AUDIT_D --> CASS & KAFKA
    SETTLE_D --> PG_TXN & KAFKA
    REPORT_D --> CLICK
    KAFKA --> SCHEMA
```

### Resource Requests/Limits (Transaction Service — example)

```yaml
resources:
  requests:
    cpu: "500m"
    memory: "512Mi"
  limits:
    cpu: "2000m"
    memory: "1Gi"
```

### HPA Configuration (Transaction Service)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: transaction-service-hpa
spec:
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 65
    - type: Pods
      pods:
        metric:
          name: kafka_consumer_lag
        target:
          type: AverageValue
          averageValue: "1000"
```

---

## 7. Security Architecture

### Defense-in-Depth Model

```mermaid
flowchart TD
    A[Internet] -->|HTTPS only| B[WAF — AWS Shield / Cloudflare]
    B --> C[Nginx Ingress — TLS 1.3 only]
    C --> D[API Gateway — JWT auth + rate limit]
    D --> E[Istio Service Mesh — mTLS between all pods]
    E --> F[Spring Security — method-level RBAC]
    F --> G[Application Layer — input validation, OWASP]
    G --> H[(Database — encrypted at rest AES-256)]
    H --> I[Vault — PAN tokens, secrets rotation]
```

### PCI-DSS Relevant Controls

| PCI Requirement | Implementation |
|---|---|
| Req 2 — No default credentials | All service credentials rotated via Vault dynamic secrets |
| Req 3 — Protect stored CHD | PAN never stored in plain text; Vault FPE tokenization |
| Req 4 — Encrypt transmission | TLS 1.3 external; mTLS internal (Istio) |
| Req 6 — Secure development | SAST (SonarQube) + SCA (Snyk) in CI pipeline |
| Req 7 — Restrict access | RBAC enforced at JWT claim level + K8s NetworkPolicy |
| Req 8 — Identify users | OAuth2 client credentials; no shared service accounts |
| Req 10 — Log and monitor | Immutable Cassandra audit log; Splunk SIEM integration |
| Req 11 — Pen test | Automated DAST (OWASP ZAP) in staging pipeline |

---

## 8. Data Model Overview

### Transaction Ledger (PostgreSQL — Transaction Service)

```sql
CREATE TABLE transaction_ledger (
    txn_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_token      VARCHAR(64)     NOT NULL,
    merchant_id     VARCHAR(64)     NOT NULL,
    mcc             CHAR(4)         NOT NULL,
    amount_cents    BIGINT          NOT NULL CHECK (amount_cents > 0),
    currency_code   CHAR(3)         NOT NULL DEFAULT 'USD',
    status          VARCHAR(20)     NOT NULL,
    auth_code       VARCHAR(10),
    decline_reason  VARCHAR(50),
    fraud_score     NUMERIC(4,3),
    authorized_at   TIMESTAMPTZ,
    captured_at     TIMESTAMPTZ,
    settled_at      TIMESTAMPTZ,
    correlation_id  UUID            NOT NULL,
    idempotency_key UUID            NOT NULL UNIQUE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT now()
);

CREATE INDEX idx_txn_card_token    ON transaction_ledger (card_token, created_at DESC);
CREATE INDEX idx_txn_merchant      ON transaction_ledger (merchant_id, created_at DESC);
CREATE INDEX idx_txn_status        ON transaction_ledger (status) WHERE status IN ('AUTHORIZED','CAPTURED');
```

---

## 9. Observability Stack

### Three Pillars

```mermaid
graph LR
    subgraph "Services (all 10)"
        SVC[Spring Boot Apps\nOTel Java Agent]
    end

    SVC -->|Traces OTLP gRPC| OTEL[OTel Collector]
    SVC -->|Metrics Prometheus scrape| PROM[Prometheus]
    SVC -->|Logs JSON stdout| LOKI[Loki via Promtail]

    OTEL -->|Traces| TEMPO[Grafana Tempo]
    PROM --> GRAFANA[Grafana]
    LOKI --> GRAFANA
    TEMPO --> GRAFANA
    PROM --> ALERT[Alertmanager → PagerDuty]
```

### Key SLIs / SLOs

| Service | Metric | SLO Target |
|---|---|---|
| Transaction Service | P99 authorization latency | < 800ms |
| Transaction Service | Authorization availability | 99.95% |
| Authorization Engine | P99 gRPC response time | < 200ms |
| Fraud Detection | P99 score response time | < 500ms |
| API Gateway | Error rate (5xx) | < 0.1% |
| Settlement Service | Daily batch completion | 100% by 01:00 UTC |

### Critical Alerting Rules

```yaml
groups:
  - name: creditsim-slo
    rules:
      - alert: TransactionServiceHighLatency
        expr: histogram_quantile(0.99, rate(http_server_requests_seconds_bucket{service="transaction-service"}[5m])) > 0.8
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "Transaction Service P99 latency exceeds 800ms SLO"

      - alert: AuthorizationCircuitOpen
        expr: resilience4j_circuitbreaker_state{name="authEngineCircuitBreaker", state="open"} == 1
        for: 30s
        labels:
          severity: page
```

---

## 10. Local Development

### Prerequisites

| Tool | Version |
|---|---|
| Java | 17+ (SDKMAN recommended) |
| Maven | 3.9+ |
| Docker + Compose | 24+ |
| kubectl | 1.29+ (for K8s testing) |
| Vault CLI | 1.15+ |

### Spin Up Infrastructure

```bash
# Clone the platform repo
git clone https://github.com/creditsim/platform.git
cd platform

# Start all infrastructure dependencies
docker compose -f docker/compose.infra.yml up -d
# Starts: Kafka, Schema Registry, PostgreSQL x3, MongoDB, Cassandra,
#         Redis Cluster, ClickHouse, Vault (dev mode), WireMock stubs

# Verify all containers are healthy
docker compose -f docker/compose.infra.yml ps

# Seed Vault with dev secrets
./scripts/vault-seed-dev.sh

# Build all services (multi-module Maven)
mvn clean package -DskipTests

# Start all services (Spring Boot local profiles)
./scripts/start-all-services.sh
# Each service starts with SPRING_PROFILES_ACTIVE=local
```

### Service Ports (local)

| Service | HTTP | gRPC |
|---|---|---|
| API Gateway | 8080 | — |
| Auth Service | 8081 | 9081 |
| Card Service | 8082 | 9082 |
| Transaction Service | 8083 | 9083 |
| Authorization Engine | 8084 | 9084 |
| Fraud Detection | 8085 | — |
| Notification Service | 8086 | — |
| Audit Service | 8087 | — |
| Settlement Service | 8088 | — |
| Reporting Service | 8089 | — |

### Quick Test — Full Payment Flow

```bash
# 1. Get access token (client_credentials)
TOKEN=$(curl -s -X POST http://localhost:8081/oauth2/token \
  -d "grant_type=client_credentials&client_id=test-merchant&client_secret=test-secret" \
  | jq -r .access_token)

# 2. Issue a test card
CARD=$(curl -s -X POST http://localhost:8080/v1/cards \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cardholder_name":"John Doe","credit_limit_cents":500000}' \
  | jq -r .card_token)

# 3. Authorize a transaction
TXN=$(curl -s -X POST http://localhost:8080/v1/authorize \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: $(uuidgen)" \
  -d "{\"card_token\":\"$CARD\",\"amount_cents\":9999,\"merchant_id\":\"MER-001\",\"mcc\":\"5411\"}" \
  | jq -r .txn_id)

echo "Transaction ID: $TXN"

# 4. Capture
curl -s -X POST http://localhost:8080/v1/capture \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: $(uuidgen)" \
  -d "{\"txn_id\":\"$TXN\",\"amount_cents\":9999}" | jq
```

### Running Tests

```bash
# Unit tests (all modules)
mvn test

# Integration tests (requires infra up)
mvn verify -P integration-tests

# Contract tests (Pact)
mvn verify -P pact-tests

# Load test (k6)
k6 run tests/load/authorize-flow.js --vus 100 --duration 60s
```

---

## 11. API Reference Summary

All APIs follow [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0). Swagger UI available at `http://localhost:{port}/swagger-ui.html` per service.

### Core Endpoints

| Method | Path | Service | Description |
|---|---|---|---|
| `POST` | `/v1/authorize` | Transaction | Authorize a payment |
| `POST` | `/v1/capture` | Transaction | Capture an authorized payment |
| `POST` | `/v1/void` | Transaction | Void an authorization |
| `POST` | `/v1/refund` | Transaction | Refund a captured transaction |
| `GET` | `/v1/transactions/{id}` | Transaction | Get transaction detail |
| `POST` | `/v1/cards` | Card | Issue a new card |
| `GET` | `/v1/cards/{id}` | Card | Get card detail |
| `PATCH` | `/v1/cards/{id}/block` | Card | Block a card |
| `PATCH` | `/v1/cards/{id}/limit` | Card | Update credit limit |
| `POST` | `/oauth2/token` | Auth | Get access token |
| `GET` | `/.well-known/jwks.json` | Auth | Public key set |
| `GET` | `/v1/audit/events` | Audit | Query audit log |
| `POST` | `/v1/settlement/trigger` | Settlement | Manual settlement trigger |
| `GET` | `/v1/reports/transactions/summary` | Reporting | Transaction analytics |
| `GET` | `/v1/reports/statements/{card_id}` | Reporting | Card statement |

### Standard Error Response

```json
{
  "error_code": "INSUFFICIENT_FUNDS",
  "message": "Card available balance insufficient for requested amount",
  "txn_id": "a1b2c3d4-...",
  "correlation_id": "x9y8z7w6-...",
  "timestamp": "2024-03-15T14:32:10.123Z",
  "path": "/v1/authorize"
}
```

HTTP status codes: `400` (validation), `401` (unauthenticated), `403` (unauthorized), `404` (not found), `409` (idempotency conflict), `422` (business rule violation), `429` (rate limit), `503` (circuit open).

---

## 12. Resilience Patterns

| Pattern | Implementation | Services |
|---|---|---|
| Circuit Breaker | Resilience4j `CircuitBreaker` | API Gateway → all; TXN → AuthEngine, CardSvc |
| Retry | Resilience4j `Retry` (3x, exp backoff) | TXN → CardSvc gRPC; NotifSvc → SendGrid |
| Bulkhead | Resilience4j `ThreadPoolBulkhead` | Fraud Detection ML calls |
| Rate Limiter | Redis token bucket (API Gateway) | All external traffic |
| Idempotency | Redis + `X-Idempotency-Key` | All mutating endpoints |
| Saga (Choreography) | Kafka + domain events | Authorization → Capture → Settlement |
| Dead Letter Queue | Kafka DLT per topic | Notification failures |
| Outbox Pattern | PostgreSQL + CDC (Debezium) | TXN Service event publishing |

### Outbox Pattern Detail

Transaction Service never publishes directly to Kafka. Instead:
1. Domain events are written to `outbox_events` table **in the same DB transaction** as the business mutation
2. **Debezium CDC** connector tails PostgreSQL WAL and publishes events to Kafka
3. Guarantees **at-least-once** delivery with no dual-write inconsistency

---

## 13. ADRs — Architecture Decision Records

### ADR-001: Database-per-Service over Shared Database
**Status:** Accepted  
**Decision:** Each microservice owns its own database schema and DBMS instance, with no cross-service joins.  
**Rationale:** Prevents tight coupling at the data layer; allows independent scaling and technology choices (PostgreSQL for ACID transactions, Cassandra for audit time-series, ClickHouse for OLAP).  
**Trade-off:** Eventual consistency across services; cross-service queries must use APIs or event materialization.

### ADR-002: Choreography Saga over Orchestration Saga
**Status:** Accepted  
**Decision:** The capture/settlement flow uses choreography (event-driven reactions) rather than a central orchestrator.  
**Rationale:** Avoids a single point of failure in the orchestrator; services remain autonomous.  
**Trade-off:** Harder to visualize end-to-end flow; compensating transactions require careful design. Mitigated by centralized distributed tracing.

### ADR-003: gRPC for Synchronous Critical-Path Calls
**Status:** Accepted  
**Decision:** Authorization Engine and Card Service expose gRPC interfaces for latency-sensitive synchronous calls.  
**Rationale:** gRPC + HTTP/2 multiplexing and binary serialization (protobuf) reduces P99 latency by ~40% vs REST+JSON for these high-frequency calls.  
**Trade-off:** Higher operational complexity; requires proto schema management.

### ADR-004: Avro + Schema Registry for Kafka Events
**Status:** Accepted  
**Decision:** All Kafka events use Avro serialization registered in Confluent Schema Registry with `BACKWARD` compatibility enforcement.  
**Rationale:** Schema evolution is controlled; incompatible changes are rejected at publish time before they break consumers.  
**Trade-off:** Registry becomes a dependency for service startup; mitigated by local caching of schemas.

### ADR-005: Fraud Score Async with Timeout Fallback
**Status:** Accepted  
**Decision:** Fraud scoring is asynchronous. Authorization Engine uses a default score of `0.0` if the fraud result is not received within 500ms.  
**Rationale:** Fraud service should not be on the critical path for authorization latency. Retrospective scoring still flags suspicious transactions after the fact.  
**Trade-off:** A small window exists where a fraudulent transaction might be approved before the score arrives. Acceptable risk given < 2% probability at p99 latency.

---

## Contributing

```
creditsim/
├── api-gateway/
├── auth-service/
├── card-service/
├── transaction-service/
├── authorization-engine/
├── fraud-detection-service/
├── notification-service/
├── audit-service/
├── settlement-service/
├── reporting-service/
├── shared/
│   ├── creditsim-events/        # Avro schemas + generated Java classes
│   ├── creditsim-proto/         # Protobuf definitions
│   └── creditsim-common/        # Shared exceptions, tracing utils
├── docker/
│   ├── compose.infra.yml
│   └── compose.services.yml
├── k8s/
│   ├── base/
│   └── overlays/{dev,staging,prod}/
├── scripts/
└── tests/
    ├── load/                    # k6 scripts
    ├── integration/             # TestContainers-based
    └── contract/                # Pact consumer/provider tests
```

Branch strategy: **Trunk-based development**. Feature branches → PR → 1 approval required → squash merge to `main`. `main` deploys to staging via ArgoCD on every merge. Production promotion is manual via ArgoCD sync.

---

*Generated by the CreditSim Platform team. For architecture questions, open an issue or refer to the internal Confluence space under `Engineering > CreditSim`.*

const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const {
  FaShieldAlt, FaExchangeAlt, FaCreditCard, FaBolt,
  FaDatabase, FaCloud, FaLock, FaChartBar, FaCogs,
  FaCheckCircle, FaBell, FaSearch, FaServer, FaCodeBranch,
  FaNetworkWired, FaFileAlt, FaLayerGroup, FaKey
} = require("react-icons/fa");

// ─── Color palette ─────────────────────────────────────────────────────────
const C = {
  dark:    "0D1B2A",   // deep navy
  mid:     "1B3A5C",   // medium navy
  accent:  "00C2B5",   // teal accent
  accent2: "F96167",   // coral/red accent
  light:   "E8F4F8",   // very light blue
  white:   "FFFFFF",
  gray:    "94A3B8",
  text:    "1E293B",
  textlt:  "64748B",
  card:    "132238",   // card bg
};

// ─── Icon helper ────────────────────────────────────────────────────────────
async function iconPng(IconComp, color = "#FFFFFF", size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(IconComp, { color, size: String(size) })
  );
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function makeShadow() {
  return { type: "outer", color: "000000", blur: 8, offset: 3, angle: 135, opacity: 0.18 };
}

function addCard(slide, x, y, w, h, fillColor) {
  slide.addShape("rect", {
    x, y, w, h,
    fill: { color: fillColor || C.card },
    line: { color: C.mid, width: 0.5 },
    shadow: makeShadow(),
  });
}

function sectionLabel(slide, text, x, y) {
  slide.addShape("rect", {
    x, y, w: 0.04, h: 0.35,
    fill: { color: C.accent }, line: { color: C.accent, width: 0 },
  });
  slide.addText(text.toUpperCase(), {
    x: x + 0.12, y, w: 9, h: 0.35,
    fontSize: 9, bold: true, color: C.accent, charSpacing: 3,
    fontFace: "Calibri", margin: 0,
  });
}

// ─── Build presentation ─────────────────────────────────────────────────────
async function build() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.title   = "CreditSim — Credit Card Payment Simulation Platform";
  pres.author  = "CreditSim Platform Team";

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 1 — TITLE
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    // background grid lines (subtle)
    for (let i = 0; i < 6; i++) {
      s.addShape("line", { x: 0, y: i * 0.95, w: 10, h: 0, line: { color: "1A3050", width: 0.5 } });
    }

    // left accent bar
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });

    // teal circle decoration
    s.addShape("ellipse", { x: 7.5, y: -1.2, w: 4.5, h: 4.5, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("ellipse", { x: 7.9, y: -0.8, w: 3.5, h: 3.5, fill: { color: "143050" }, line: { color: "143050", width: 0 } });

    // icon
    const shieldIcon = await iconPng(FaShieldAlt, "#00C2B5", 512);
    s.addImage({ data: shieldIcon, x: 8.2, y: 0.3, w: 1.1, h: 1.1 });

    // title text
    s.addText("CreditSim", {
      x: 0.4, y: 1.2, w: 7.5, h: 1.2,
      fontSize: 60, bold: true, color: C.white,
      fontFace: "Calibri", margin: 0,
    });
    s.addText("Credit Card Payment Simulation Platform", {
      x: 0.4, y: 2.4, w: 7.5, h: 0.6,
      fontSize: 20, color: C.accent, fontFace: "Calibri", margin: 0,
    });

    // divider
    s.addShape("line", { x: 0.4, y: 3.1, w: 6, h: 0, line: { color: C.accent, width: 1.5 } });

    // subtitle description
    s.addText("Enterprise-grade distributed payment simulation system\nbuilt on Java 17 · Spring Boot 3.x · Apache Kafka · Kubernetes", {
      x: 0.4, y: 3.3, w: 8, h: 0.9,
      fontSize: 13, color: C.gray, fontFace: "Calibri", margin: 0,
    });

    // tags row
    const tags = ["PCI-DSS", "Event-Driven", "Microservices", "Real-time Fraud Scoring", "CQRS"];
    tags.forEach((tag, i) => {
      s.addShape("rect", {
        x: 0.4 + i * 1.88, y: 4.5, w: 1.7, h: 0.32,
        fill: { color: C.mid }, line: { color: C.accent, width: 0.8 },
      });
      s.addText(tag, {
        x: 0.4 + i * 1.88, y: 4.5, w: 1.7, h: 0.32,
        fontSize: 8.5, color: C.accent, fontFace: "Calibri", align: "center", valign: "middle", margin: 0,
      });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 2 — SYSTEM OVERVIEW
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: "F0F4F8" };

    // header bar
    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.dark }, line: { color: C.dark, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("SYSTEM OVERVIEW", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // purpose headline
    s.addText("What is CreditSim?", {
      x: 0.4, y: 1.0, w: 9.2, h: 0.45,
      fontSize: 16, bold: true, color: C.text, fontFace: "Calibri", margin: 0,
    });
    s.addText(
      "CreditSim replicates the full lifecycle of a credit card payment transaction — from point-of-sale authorization through interchange clearing and statement generation — providing a safe, configurable sandbox for performance testing, integration, and compliance.",
      { x: 0.4, y: 1.5, w: 9.2, h: 0.7, fontSize: 11, color: C.textlt, fontFace: "Calibri", margin: 0 }
    );

    // 4 use-case cards
    const useCases = [
      { icon: FaChartBar,    title: "Load & Performance Testing",   desc: "Simulate millions of transactions to test payment network capacity" },
      { icon: FaCodeBranch,  title: "Integration Testing",          desc: "Test merchant-facing SDKs against realistic payment flows" },
      { icon: FaFileAlt,     title: "Regulatory Sandbox",           desc: "PSD2 & EMV 3DS compliant simulation for certification" },
      { icon: FaSearch,      title: "Fraud Analyst Training",       desc: "Realistic fraud scenarios for analyst team upskilling" },
    ];
    for (let i = 0; i < 4; i++) {
      const x = 0.3 + i * 2.38;
      addCard(s, x, 2.35, 2.2, 2.2, C.white);
      s.addShape("rect", { x, y: 2.35, w: 2.2, h: 0.06, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
      const ic = await iconPng(useCases[i].icon, "#00C2B5", 256);
      s.addImage({ data: ic, x: x + 0.85, y: 2.5, w: 0.5, h: 0.5 });
      s.addText(useCases[i].title, {
        x: x + 0.1, y: 3.1, w: 2.0, h: 0.45, fontSize: 10, bold: true,
        color: C.text, fontFace: "Calibri", align: "center", margin: 0,
      });
      s.addText(useCases[i].desc, {
        x: x + 0.1, y: 3.6, w: 2.0, h: 0.7, fontSize: 8.5,
        color: C.textlt, fontFace: "Calibri", align: "center", margin: 0,
      });
    }

    // Key facts table
    sectionLabel(s, "Key Technical Facts", 0.4, 4.65);
    const facts = [
      ["Language", "Java 17 (LTS)"],
      ["Framework", "Spring Boot 3.2.x + Spring Cloud 2023.x"],
      ["Messaging", "Apache Kafka 3.6 (KRaft mode)"],
      ["Service Mesh", "Istio 1.20 (mTLS)"],
      ["Container", "Docker + Kubernetes 1.29"],
    ];
    s.addTable(
      [
        [{ text: "Attribute", options: { bold: true, color: C.white, fill: { color: C.dark }, fontSize: 9 } },
         { text: "Value",     options: { bold: true, color: C.white, fill: { color: C.dark }, fontSize: 9 } }],
        ...facts.map(([a, v], i) => [
          { text: a, options: { bold: true, color: C.text, fill: { color: i % 2 === 0 ? C.light : C.white }, fontSize: 9 } },
          { text: v, options: { color: C.textlt, fill: { color: i % 2 === 0 ? C.light : C.white }, fontSize: 9 } },
        ]),
      ],
      { x: 0.4, y: 5.0, w: 9.2, colW: [2.5, 6.7] }
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 3 — MICROSERVICES CATALOG
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("10 AUTONOMOUS MICROSERVICES", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    const services = [
      { name: "API Gateway",           port: "8080", tech: "Spring Cloud Gateway 4.x",  icon: FaNetworkWired, color: "028090" },
      { name: "Auth Service",          port: "8081", tech: "Spring Auth Server 1.2.x",  icon: FaKey,          color: "6D2E46" },
      { name: "Card Management",       port: "8082", tech: "Spring Boot + JPA",         icon: FaCreditCard,   color: "065A82" },
      { name: "Transaction Service",   port: "8083", tech: "Spring Boot + CQRS",        icon: FaExchangeAlt,  color: "B85042" },
      { name: "Authorization Engine",  port: "8084", tech: "Spring Boot + Drools 9",    icon: FaCogs,         color: "2C5F2D" },
      { name: "Fraud Detection",       port: "8085", tech: "Spring Boot + ML / Kafka",  icon: FaShieldAlt,    color: "990011" },
      { name: "Notification Service",  port: "8086", tech: "Spring Boot + Thymeleaf",   icon: FaBell,         color: "036280" },
      { name: "Audit Service",         port: "8087", tech: "Spring Boot + Cassandra",   icon: FaFileAlt,      color: "4A4A6A" },
      { name: "Settlement Service",    port: "8088", tech: "Spring Batch",              icon: FaLayerGroup,   color: "2E5B3B" },
      { name: "Reporting Service",     port: "8089", tech: "Spring Boot + ClickHouse",  icon: FaChartBar,     color: "1B4F8A" },
    ];

    // 5 columns × 2 rows
    for (let i = 0; i < services.length; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = 0.2 + col * 1.94;
      const y = 0.95 + row * 2.25;
      const svc = services[i];

      s.addShape("rect", { x, y, w: 1.84, h: 2.0, fill: { color: svc.color }, line: { color: "FFFFFF", width: 0.3 }, shadow: makeShadow() });
      s.addShape("rect", { x, y, w: 1.84, h: 0.05, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });

      const ic = await iconPng(svc.icon, "#FFFFFF", 256);
      s.addImage({ data: ic, x: x + 0.67, y: y + 0.2, w: 0.5, h: 0.5 });

      s.addText(svc.name, {
        x: x + 0.05, y: y + 0.8, w: 1.74, h: 0.55,
        fontSize: 10, bold: true, color: C.white, fontFace: "Calibri",
        align: "center", margin: 0,
      });
      s.addText(`Port ${svc.port}`, {
        x: x + 0.05, y: y + 1.35, w: 1.74, h: 0.25,
        fontSize: 8, color: C.accent, fontFace: "Calibri", align: "center", margin: 0,
      });
      s.addText(svc.tech, {
        x: x + 0.05, y: y + 1.6, w: 1.74, h: 0.3,
        fontSize: 7.5, color: "AACCDD", fontFace: "Calibri", align: "center", margin: 0,
      });
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 4 — ARCHITECTURE C4 OVERVIEW (text-based, no diagrams)
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: "F0F4F8" };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.dark }, line: { color: C.dark, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("ARCHITECTURE — C4 MODEL", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // C4 Level pills
    const levels = [
      { level: "L1", name: "System Context", desc: "CreditSim interacts with Merchants, Fraud Analysts, and external systems: Visa/MC Network Simulator, Email/SMS Provider (SendGrid+Twilio), HSM (DUKPT), and SIEM/Splunk." },
      { level: "L2", name: "Container Diagram", desc: "10 microservices behind API Gateway. Synchronous calls via REST/gRPC; asynchronous via Kafka. Polyglot persistence: PostgreSQL, MongoDB, Cassandra, ClickHouse, Redis." },
      { level: "L3", name: "Component (Transaction Svc)", desc: "RestController → IdempotencyFilter → ApplicationService → Domain Aggregate. Clients: AuthorizationEngineClient (gRPC), CardServiceClient (gRPC), FraudEventPublisher (Kafka), DomainEventPublisher (Kafka), SagaManager (Spring StateMachine)." },
    ];
    levels.forEach((l, i) => {
      const y = 0.95 + i * 1.45;
      s.addShape("rect", { x: 0.3, y, w: 0.9, h: 0.7, fill: { color: C.accent }, line: { color: C.accent, width: 0 }, shadow: makeShadow() });
      s.addText(l.level, { x: 0.3, y, w: 0.9, h: 0.7, fontSize: 22, bold: true, color: C.white, fontFace: "Calibri", align: "center", valign: "middle", margin: 0 });
      s.addShape("rect", { x: 1.3, y, w: 8.4, h: 0.7, fill: { color: C.white }, line: { color: "CBD5E1", width: 0.5 }, shadow: makeShadow() });
      s.addText(l.name, { x: 1.4, y: y + 0.05, w: 8.2, h: 0.25, fontSize: 11, bold: true, color: C.text, fontFace: "Calibri", margin: 0 });
      s.addText(l.desc, { x: 1.4, y: y + 0.3, w: 8.2, h: 0.35, fontSize: 8.5, color: C.textlt, fontFace: "Calibri", margin: 0 });
    });

    // External systems
    sectionLabel(s, "External Systems & Actors", 0.3, 5.1);
    const externals = [
      { name: "Visa/MC Network Simulator", desc: "ISO 8583 gateway mock" },
      { name: "Email/SMS Provider",         desc: "SendGrid + Twilio" },
      { name: "HSM (Simulated)",            desc: "DUKPT key management" },
      { name: "SIEM Platform",              desc: "Splunk audit ingestion" },
    ];
    externals.forEach((e, i) => {
      const x = 0.3 + i * 2.38;
      s.addShape("rect", { x, y: 5.45, w: 2.2, h: 0.75, fill: { color: C.light }, line: { color: C.accent, width: 0.8 } });
      s.addText(e.name, { x: x + 0.05, y: 5.48, w: 2.1, h: 0.3, fontSize: 9, bold: true, color: C.text, fontFace: "Calibri", align: "center", margin: 0 });
      s.addText(e.desc, { x: x + 0.05, y: 5.78, w: 2.1, h: 0.3, fontSize: 8, color: C.textlt, fontFace: "Calibri", align: "center", margin: 0 });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 5 — PRIMARY PAYMENT FLOW
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent2 }, line: { color: C.accent2, width: 0 } });
    s.addText("PRIMARY PAYMENT FLOW", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // Two-phase flow
    const phases = [
      {
        title: "Phase 1 — Authorization",
        color: "065A82",
        steps: [
          "① POS → POST /v1/authorize (card_token, amount, merchant_id, mcc)",
          "② API Gateway validates JWT + rate limit check",
          "③ Transaction Service checks idempotency key (Redis)",
          "④ Card Service (gRPC) → GetCardStatus",
          "⑤ Fraud Detection (Kafka async) → FraudScoreRequested (500ms timeout fallback)",
          "⑥ Authorization Engine (gRPC sync) → Drools ruleset evaluation",
          "⑦ Card Service (gRPC) → DebitHold (SELECT FOR UPDATE SKIP LOCKED)",
          "⑧ Transaction persisted (status = AUTHORIZED) + events published to Kafka",
          "⑨ Async: Notification, Audit, Fraud services consume domain events",
        ],
      },
      {
        title: "Phase 2 — Capture & Settlement",
        color: "2C5F2D",
        steps: [
          "① POS → POST /v1/capture {txn_id, amount} within 24h TTL",
          "② Card Service (gRPC) → SettleHold converts hold to posted transaction",
          "③ Transaction state → CAPTURED, persisted to ledger",
          "④ Kafka: txn.captured event published",
          "⑤ Settlement Service consumes txn.captured, enqueues for daily batch",
          "⑥ Nightly cron (23:55 UTC): ISO 8583 clearing file → Network Simulator",
          "⑦ On ACK: status → SETTLED, settlement.completed event published",
          "⑧ Reporting Service materializes data to ClickHouse via Kafka Connect",
        ],
      },
    ];

    phases.forEach((phase, pi) => {
      const x = 0.2 + pi * 4.95;
      s.addShape("rect", { x, y: 0.9, w: 4.7, h: 4.55, fill: { color: phase.color }, line: { color: "FFFFFF", width: 0.3 }, shadow: makeShadow() });
      s.addShape("rect", { x, y: 0.9, w: 4.7, h: 0.42, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
      s.addText(phase.title, { x: x + 0.1, y: 0.9, w: 4.5, h: 0.42, fontSize: 11, bold: true, color: C.dark, fontFace: "Calibri", valign: "middle", margin: 0 });

      phase.steps.forEach((step, si) => {
        s.addText(step, {
          x: x + 0.12, y: 1.38 + si * 0.44, w: 4.46, h: 0.4,
          fontSize: 8.5, color: C.white, fontFace: "Calibri", margin: 0,
        });
      });
    });

    // Key design note
    s.addShape("rect", { x: 0.2, y: 5.52, w: 9.6, h: 0.37, fill: { color: "143050" }, line: { color: C.accent, width: 0.5 } });
    s.addText("⚡  Outbox Pattern (Debezium CDC) guarantees at-least-once Kafka delivery with no dual-write inconsistency  |  Idempotency: X-Idempotency-Key cached in Redis 24h", {
      x: 0.35, y: 5.52, w: 9.3, h: 0.37,
      fontSize: 8.5, color: C.accent, fontFace: "Calibri", valign: "middle", margin: 0,
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 6 — TRANSACTION STATE MACHINE
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: "F0F4F8" };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.dark }, line: { color: C.dark, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("TRANSACTION STATE MACHINE", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // State nodes
    const states = [
      { name: "PENDING",    x: 4.2,  y: 1.0, color: "94A3B8" },
      { name: "AUTHORIZED", x: 4.2,  y: 2.0, color: "028090" },
      { name: "CAPTURED",   x: 4.2,  y: 3.1, color: "2C5F2D" },
      { name: "SETTLED",    x: 4.2,  y: 4.2, color: "065A82" },
      { name: "DECLINED",   x: 0.8,  y: 2.0, color: C.accent2 },
      { name: "VOIDED",     x: 7.5,  y: 2.5, color: "B85042" },
      { name: "EXPIRED",    x: 7.5,  y: 1.5, color: "6D2E46" },
      { name: "REFUNDED",   x: 7.5,  y: 3.5, color: "4A4A6A" },
      { name: "ERROR",      x: 0.8,  y: 1.0, color: "990011" },
    ];

    states.forEach(st => {
      s.addShape("rect", { x: st.x, y: st.y, w: 1.6, h: 0.42, fill: { color: st.color }, line: { color: "FFFFFF", width: 0.5 }, shadow: makeShadow() });
      s.addText(st.name, { x: st.x, y: st.y, w: 1.6, h: 0.42, fontSize: 10, bold: true, color: C.white, fontFace: "Calibri", align: "center", valign: "middle", margin: 0 });
    });

    // Transition labels (lines approximated)
    const arrows = [
      { from: "Auth request received",      x: 3.3,  y: 1.18, w: 0.85 },
      { from: "Engine approved + hold",     x: 3.3,  y: 2.18, w: 0.85 },
      { from: "Capture within 24h",         x: 3.3,  y: 3.28, w: 0.85 },
      { from: "Settlement processed",       x: 3.3,  y: 4.38, w: 0.85 },
    ];
    arrows.forEach(a => {
      s.addText(a.from, { x: a.x, y: a.y, w: a.w, h: 0.3, fontSize: 7, color: C.textlt, fontFace: "Calibri", align: "center", margin: 0 });
    });

    // Terminal states summary
    sectionLabel(s, "Terminal States", 0.3, 5.05);
    const terms = [
      { st: "DECLINED",  reason: "Auth Engine ruled: insufficient funds, blocked MCC, velocity, high fraud" },
      { st: "VOIDED",    reason: "Merchant cancelled before capture" },
      { st: "EXPIRED",   reason: "24h TTL elapsed without capture" },
      { st: "REFUNDED",  reason: "Full refund post-capture or post-settlement" },
      { st: "SETTLED",   reason: "Cleared via ISO 8583 with Network Simulator" },
    ];
    terms.forEach((t, i) => {
      const x = 0.3 + i * 1.9;
      s.addShape("rect", { x, y: 5.3, w: 1.82, h: 0.6, fill: { color: C.light }, line: { color: "CBD5E1", width: 0.5 } });
      s.addText(t.st, { x: x + 0.05, y: 5.32, w: 1.72, h: 0.22, fontSize: 8.5, bold: true, color: C.text, fontFace: "Calibri", align: "center", margin: 0 });
      s.addText(t.reason, { x: x + 0.05, y: 5.55, w: 1.72, h: 0.3, fontSize: 7, color: C.textlt, fontFace: "Calibri", align: "center", margin: 0 });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 7 — FRAUD DETECTION
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent2 }, line: { color: C.accent2, width: 0 } });
    s.addText("FRAUD DETECTION SERVICE", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // Score formula
    addCard(s, 0.2, 0.9, 5.5, 1.55, "132238");
    s.addText("Composite Fraud Score Formula", { x: 0.35, y: 0.95, w: 5.2, h: 0.3, fontSize: 10, bold: true, color: C.accent, fontFace: "Calibri", margin: 0 });
    const formula = [
      { w: 0.35, label: "35%", comp: "ML Model (XGBoost gradient boosted tree)",   color: C.accent2 },
      { w: 0.25, label: "25%", comp: "Velocity Rules (1m / 5m / 1h / 24h windows)", color: "F96167" },
      { w: 0.20, label: "20%", comp: "Geolocation (impossible travel via haversine)", color: "028090" },
      { w: 0.15, label: "15%", comp: "Device Fingerprint + IP reputation",           color: "2C5F2D" },
      { w: 0.05, label: "5%",  comp: "Amount deviation (z-score, 90-day baseline)",  color: "94A3B8" },
    ];
    // bar
    let bx = 0.35;
    const totalW = 4.9;
    formula.forEach(f => {
      const bw = totalW * f.w;
      s.addShape("rect", { x: bx, y: 1.35, w: bw - 0.03, h: 0.28, fill: { color: f.color }, line: { color: f.color, width: 0 } });
      if (bw > 0.4) {
        s.addText(f.label, { x: bx, y: 1.35, w: bw - 0.03, h: 0.28, fontSize: 8, bold: true, color: C.white, fontFace: "Calibri", align: "center", valign: "middle", margin: 0 });
      }
      bx += bw;
    });
    formula.forEach((f, i) => {
      s.addText(`${f.label}  ${f.comp}`, { x: 0.35, y: 1.72 + i * 0.14, w: 5.1, h: 0.14, fontSize: 7.5, color: "AACCDD", fontFace: "Calibri", margin: 0 });
    });

    // Thresholds
    addCard(s, 5.85, 0.9, 3.95, 1.55, "132238");
    s.addText("Alert Thresholds", { x: 6.0, y: 0.95, w: 3.65, h: 0.3, fontSize: 10, bold: true, color: C.accent, fontFace: "Calibri", margin: 0 });
    const thresholds = [
      { range: "0.00 – 0.59", action: "Pass-through — approved",    color: "2C5F2D" },
      { range: "0.60 – 0.84", action: "3DS challenge required",      color: "B85042" },
      { range: "0.85 – 1.00", action: "Auto-decline + analyst alert", color: C.accent2 },
    ];
    thresholds.forEach((t, i) => {
      s.addShape("rect", { x: 6.0, y: 1.32 + i * 0.37, w: 3.65, h: 0.3, fill: { color: t.color }, line: { color: "FFFFFF", width: 0.2 } });
      s.addText(`${t.range}  →  ${t.action}`, { x: 6.05, y: 1.32 + i * 0.37, w: 3.55, h: 0.3, fontSize: 8.5, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0 });
    });

    // Feature vectors
    sectionLabel(s, "Feature Vectors", 0.2, 2.55);
    const features = [
      { title: "Velocity",    icon: FaBolt,     desc: "Txns per card: last 1m, 5m, 1h, 24h\nStored in Redis sorted sets" },
      { title: "Geolocation", icon: FaSearch,   desc: "Distance from last known location\nImpossible travel (haversine / Δt)" },
      { title: "Device",      icon: FaServer,   desc: "Terminal ID consistency\nIP reputation via internal blocklist" },
      { title: "Behavioral",  icon: FaChartBar, desc: "Amount z-score vs 90-day\nrolling average per card" },
      { title: "ML Model",    icon: FaCogs,     desc: "XGBoost via REST sidecar\nSynthetic labeled training data" },
    ];
    for (let i = 0; i < 5; i++) {
      const x = 0.2 + i * 1.94;
      addCard(s, x, 2.85, 1.84, 2.55, "0D1B2A");
      s.addShape("rect", { x, y: 2.85, w: 1.84, h: 0.06, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
      const ic = await iconPng(features[i].icon, "#00C2B5", 256);
      s.addImage({ data: ic, x: x + 0.67, y: 3.0, w: 0.5, h: 0.5 });
      s.addText(features[i].title, { x: x + 0.05, y: 3.6, w: 1.74, h: 0.35, fontSize: 9.5, bold: true, color: C.white, fontFace: "Calibri", align: "center", margin: 0 });
      s.addText(features[i].desc, { x: x + 0.05, y: 4.0, w: 1.74, h: 1.2, fontSize: 8, color: "AACCDD", fontFace: "Calibri", align: "center", margin: 0 });
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 8 — EVENT-DRIVEN COMMUNICATION
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: "F0F4F8" };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.dark }, line: { color: C.dark, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("EVENT-DRIVEN COMMUNICATION — KAFKA TOPICS", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // Topic table
    const topics = [
      ["txn.authorized",        "Transaction Svc",    "Notification, Audit, Reporting",  "12", "30d"],
      ["txn.declined",          "Transaction Svc",    "Notification, Audit, Reporting",  "12", "30d"],
      ["txn.captured",          "Transaction Svc",    "Settlement, Notification, Audit", "12", "30d"],
      ["txn.voided / refunded", "Transaction Svc",    "Card Svc, Notification, Audit",   "6",  "30d"],
      ["fraud.score.request",   "Transaction Svc",    "Fraud Detection",                 "12", "1d"],
      ["fraud.score.result",    "Fraud Detection",    "Transaction Svc",                 "12", "7d"],
      ["fraud.alert",           "Fraud Detection",    "Notification, Audit",             "6",  "90d"],
      ["card.blocked",          "Card Service",       "Notification, Audit, Auth Engine","6",  "30d"],
      ["settlement.completed",  "Settlement Svc",     "Notification, Reporting, Audit",  "6",  "365d"],
      ["notification.dead-letter","Notification Svc", "Audit (manual review)",           "3",  "90d"],
      ["audit.integrity-alert", "Audit Service",      "SIEM/Splunk",                     "3",  "365d"],
    ];

    const headerStyle = { bold: true, color: C.white, fill: { color: C.dark }, fontSize: 8.5 };
    s.addTable(
      [
        [
          { text: "Topic",      options: headerStyle },
          { text: "Producer",   options: headerStyle },
          { text: "Consumers",  options: headerStyle },
          { text: "Partitions", options: headerStyle },
          { text: "Retention",  options: headerStyle },
        ],
        ...topics.map(([t, p, c, pt, rt], i) => {
          const bg = i % 2 === 0 ? C.light : C.white;
          return [
            { text: t,  options: { bold: true, color: "028090",  fill: { color: bg }, fontSize: 8 } },
            { text: p,  options: { color: C.text,   fill: { color: bg }, fontSize: 8 } },
            { text: c,  options: { color: C.textlt, fill: { color: bg }, fontSize: 8 } },
            { text: pt, options: { color: C.text,   fill: { color: bg }, fontSize: 8, align: "center" } },
            { text: rt, options: { color: C.text,   fill: { color: bg }, fontSize: 8, align: "center" } },
          ];
        }),
      ],
      { x: 0.3, y: 0.95, w: 9.4, colW: [2.4, 1.7, 2.7, 1.0, 1.0] }
    );

    // Avro + Schema Registry note
    s.addShape("rect", { x: 0.3, y: 5.3, w: 9.4, h: 0.45, fill: { color: "EFF6FF" }, line: { color: "BFDBFE", width: 0.8 } });
    s.addText("All events use Avro serialization · Confluent Schema Registry (BACKWARD compatibility) · Keys: card_token (fraud/card) or txn_id (txn events)", {
      x: 0.4, y: 5.3, w: 9.2, h: 0.45,
      fontSize: 8.5, color: "1E40AF", fontFace: "Calibri", valign: "middle", margin: 0,
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 9 — SECURITY ARCHITECTURE
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("SECURITY & PCI-DSS ARCHITECTURE", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // Defense-in-depth layers (concentric)
    const layers = [
      { label: "Internet", desc: "WAF — AWS Shield / Cloudflare",                  color: "990011", w: 9.4, x: 0.3 },
      { label: "Ingress",  desc: "Nginx Ingress — TLS 1.3 only",                   color: "B85042", w: 8.4, x: 0.8 },
      { label: "Gateway",  desc: "API Gateway — JWT auth + rate limiting",          color: "6D2E46", w: 7.4, x: 1.3 },
      { label: "Mesh",     desc: "Istio Service Mesh — mTLS between all pods",     color: "2C5F2D", w: 6.4, x: 1.8 },
      { label: "App",      desc: "Spring Security — method-level RBAC",            color: "065A82", w: 5.4, x: 2.3 },
      { label: "Data",     desc: "PostgreSQL — AES-256 encrypted at rest",         color: "028090", w: 4.4, x: 2.8 },
      { label: "Secrets",  desc: "HashiCorp Vault — PAN tokenization (FPE/DUKPT)", color: "036280", w: 3.4, x: 3.3 },
    ];
    layers.forEach((l, i) => {
      s.addShape("rect", { x: l.x, y: 0.95 + i * 0.53, w: l.w, h: 0.48, fill: { color: l.color }, line: { color: "FFFFFF", width: 0.3 } });
      s.addText(`${l.label}  ·  ${l.desc}`, {
        x: l.x + 0.1, y: 0.95 + i * 0.53, w: l.w - 0.2, h: 0.48,
        fontSize: 9, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
      });
    });

    // PCI-DSS table
    sectionLabel(s, "PCI-DSS Controls", 0.3, 4.75);
    const pciRows = [
      ["Req 3", "Protect stored CHD",         "PAN never stored plain; Vault FPE tokenization"],
      ["Req 4", "Encrypt transmission",        "TLS 1.3 external · mTLS internal (Istio)"],
      ["Req 7", "Restrict access",             "RBAC at JWT claim level + K8s NetworkPolicy"],
      ["Req 8", "Identify users",              "OAuth2 client credentials; no shared service accounts"],
      ["Req 10","Log and monitor",             "Immutable Cassandra audit log; Splunk SIEM"],
    ];
    s.addTable(
      pciRows.map(([req, ctrl, impl], i) => [
        { text: req,  options: { bold: true, color: C.accent, fill: { color: i % 2 === 0 ? "0D2235" : "0A1C2E" }, fontSize: 8.5 } },
        { text: ctrl, options: { bold: true, color: C.white,  fill: { color: i % 2 === 0 ? "0D2235" : "0A1C2E" }, fontSize: 8.5 } },
        { text: impl, options: { color: "AACCDD",             fill: { color: i % 2 === 0 ? "0D2235" : "0A1C2E" }, fontSize: 8 } },
      ]),
      { x: 0.3, y: 5.0, w: 9.4, colW: [0.8, 2.3, 6.3] }
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 10 — INFRASTRUCTURE & KUBERNETES
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: "F0F4F8" };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.dark }, line: { color: C.dark, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("INFRASTRUCTURE & KUBERNETES DEPLOYMENT", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // Namespaces
    const namespaces = [
      {
        name: "creditsim-prod",
        color: "065A82",
        items: [
          "api-gateway  (HPA 2–10 replicas)",
          "auth-service  (2 replicas)",
          "transaction-service  (HPA 3–20)",
          "card-service  (HPA 2–8)",
          "authorization-engine  (HPA 2–8)",
          "fraud-detection  (HPA 2–8)",
          "notification-service  (1 replica)",
          "audit-service  (2 replicas)",
          "settlement-service  (CronJob)",
          "reporting-service  (2 replicas)",
        ],
      },
      {
        name: "creditsim-infra",
        color: "2C5F2D",
        items: [
          "Kafka KRaft  (3-broker StatefulSet)",
          "Schema Registry",
          "Redis Cluster  (3 master + 3 replica)",
          "PostgreSQL txn  (Primary + 1 Replica)",
          "PostgreSQL card  (Primary + 1 Replica)",
          "PostgreSQL auth",
          "MongoDB  (3-node ReplicaSet)",
          "Cassandra  (3-node Ring)",
          "ClickHouse  (2-node cluster)",
          "HashiCorp Vault  (3-node HA)",
        ],
      },
      {
        name: "observability",
        color: "6D2E46",
        items: [
          "OTel Collector",
          "Prometheus",
          "Loki (logs)",
          "Grafana Tempo (traces)",
          "Grafana (dashboards)",
          "Alertmanager → PagerDuty",
        ],
      },
    ];

    namespaces.forEach((ns, i) => {
      const x = 0.2 + i * 3.27;
      s.addShape("rect", { x, y: 0.9, w: 3.12, h: 4.5, fill: { color: C.white }, line: { color: "CBD5E1", width: 0.5 }, shadow: makeShadow() });
      s.addShape("rect", { x, y: 0.9, w: 3.12, h: 0.38, fill: { color: ns.color }, line: { color: ns.color, width: 0 } });
      s.addText(ns.name, { x: x + 0.08, y: 0.9, w: 2.96, h: 0.38, fontSize: 9.5, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0 });
      ns.items.forEach((item, j) => {
        s.addShape("rect", { x: x + 0.1, y: 1.33 + j * 0.38, w: 0.06, h: 0.06, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
        s.addText(item, { x: x + 0.22, y: 1.32 + j * 0.38, w: 2.82, h: 0.3, fontSize: 8.5, color: C.text, fontFace: "Calibri", margin: 0 });
      });
    });

    // HPA note
    s.addShape("rect", { x: 0.2, y: 5.48, w: 9.6, h: 0.45, fill: { color: "EFF6FF" }, line: { color: "BFDBFE", width: 0.8 } });
    s.addText("HPA metrics: CPU utilization (65%) + custom Kafka consumer lag (avg 1000)  |  CI/CD: GitHub Actions → ArgoCD (trunk-based, squash merge, manual prod promotion)", {
      x: 0.3, y: 5.48, w: 9.4, h: 0.45,
      fontSize: 8.5, color: "1E40AF", fontFace: "Calibri", valign: "middle", margin: 0,
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 11 — OBSERVABILITY & SLOs
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("OBSERVABILITY — THREE PILLARS & SLOs", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    // Three pillars
    const pillars = [
      { title: "Metrics",  icon: FaChartBar, tool: "Prometheus + Grafana",    desc: "Scrape endpoint per service\nCustom business metrics\nAlertmanager → PagerDuty" },
      { title: "Logs",     icon: FaFileAlt,  tool: "Loki + Promtail",         desc: "JSON structured stdout\nCorrelation ID on every log\nKubernetes pod metadata" },
      { title: "Traces",   icon: FaNetworkWired, tool: "OTel + Grafana Tempo", desc: "OTel Java Agent auto-instrumentation\nContext propagated via Kafka headers\nDistributed trace across all services" },
    ];
    for (let i = 0; i < 3; i++) {
      const x = 0.25 + i * 3.22;
      addCard(s, x, 0.95, 3.05, 2.8, "0D2235");
      s.addShape("rect", { x, y: 0.95, w: 3.05, h: 0.08, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
      const ic = await iconPng(pillars[i].icon, "#00C2B5", 256);
      s.addImage({ data: ic, x: x + 1.27, y: 1.12, w: 0.52, h: 0.52 });
      s.addText(pillars[i].title, { x: x + 0.1, y: 1.72, w: 2.85, h: 0.38, fontSize: 16, bold: true, color: C.white, fontFace: "Calibri", align: "center", margin: 0 });
      s.addText(pillars[i].tool, { x: x + 0.1, y: 2.12, w: 2.85, h: 0.28, fontSize: 9, color: C.accent, fontFace: "Calibri", align: "center", margin: 0 });
      s.addText(pillars[i].desc, { x: x + 0.1, y: 2.45, w: 2.85, h: 1.2, fontSize: 8.5, color: "AACCDD", fontFace: "Calibri", align: "center", margin: 0 });
    }

    // SLOs
    sectionLabel(s, "Service Level Objectives (SLOs)", 0.25, 3.9);
    const slos = [
      { svc: "Transaction Svc",  metric: "P99 authorization latency",  target: "< 800ms",      color: "028090" },
      { svc: "Transaction Svc",  metric: "Authorization availability",  target: "99.95%",       color: "2C5F2D" },
      { svc: "Auth Engine",      metric: "P99 gRPC response time",      target: "< 200ms",      color: "065A82" },
      { svc: "Fraud Detection",  metric: "P99 score response time",     target: "< 500ms",      color: "6D2E46" },
      { svc: "API Gateway",      metric: "Error rate (5xx)",            target: "< 0.1%",       color: "B85042" },
      { svc: "Settlement Svc",   metric: "Daily batch completion",      target: "100% by 01:00 UTC", color: "990011" },
    ];
    slos.forEach((sl, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 0.25 + col * 3.22;
      const y = 4.15 + row * 0.6;
      s.addShape("rect", { x, y, w: 3.05, h: 0.52, fill: { color: sl.color }, line: { color: "FFFFFF", width: 0.3 } });
      s.addText(sl.svc, { x: x + 0.08, y: y + 0.03, w: 1.6, h: 0.22, fontSize: 8, bold: true, color: C.white, fontFace: "Calibri", margin: 0 });
      s.addText(sl.target, { x: x + 1.8, y: y + 0.02, w: 1.15, h: 0.25, fontSize: 11, bold: true, color: C.accent, fontFace: "Calibri", align: "right", margin: 0 });
      s.addText(sl.metric, { x: x + 0.08, y: y + 0.27, w: 2.88, h: 0.22, fontSize: 8, color: "DDEEEE", fontFace: "Calibri", margin: 0 });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 12 — RESILIENCE PATTERNS
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: "F0F4F8" };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.dark }, line: { color: C.dark, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("RESILIENCE PATTERNS", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    const patterns = [
      { name: "Circuit Breaker",   impl: "Resilience4j CircuitBreaker",                  where: "API GW → all services; TXN → Auth Engine, Card Svc" },
      { name: "Retry",             impl: "Resilience4j Retry (3×, exp backoff)",          where: "TXN → Card Svc gRPC; Notification → SendGrid" },
      { name: "Bulkhead",          impl: "Resilience4j ThreadPoolBulkhead",               where: "Fraud Detection ML calls" },
      { name: "Rate Limiter",      impl: "Redis token bucket",                            where: "All external traffic at API Gateway (100 req/s)" },
      { name: "Idempotency",       impl: "Redis + X-Idempotency-Key header",             where: "All mutating endpoints (24h cache)" },
      { name: "Saga (Choreography)","impl": "Kafka domain events",                       where: "Authorization → Capture → Settlement" },
      { name: "Dead Letter Queue", impl: "Kafka DLT per topic",                          where: "Notification failures (3× exp retry, then DLT)" },
      { name: "Outbox Pattern",    impl: "PostgreSQL outbox + Debezium CDC",             where: "Transaction Service event publishing (at-least-once)" },
    ];

    patterns.forEach((p, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 0.25 + col * 4.87;
      const y = 0.95 + row * 1.08;
      s.addShape("rect", { x, y, w: 4.7, h: 0.95, fill: { color: C.white }, line: { color: "CBD5E1", width: 0.5 }, shadow: makeShadow() });
      s.addShape("rect", { x, y, w: 0.08, h: 0.95, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
      s.addText(p.name, { x: x + 0.18, y: y + 0.05, w: 4.44, h: 0.3, fontSize: 11, bold: true, color: C.text, fontFace: "Calibri", margin: 0 });
      s.addText(p.impl,  { x: x + 0.18, y: y + 0.35, w: 4.44, h: 0.25, fontSize: 9, color: "028090", fontFace: "Calibri", margin: 0 });
      s.addText(p.where, { x: x + 0.18, y: y + 0.62, w: 4.44, h: 0.25, fontSize: 8.5, color: C.textlt, fontFace: "Calibri", margin: 0 });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 13 — ADRs
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    s.addShape("rect", { x: 0, y: 0, w: 10, h: 0.85, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 0.85, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });
    s.addText("ARCHITECTURE DECISION RECORDS (ADRs)", {
      x: 0.3, y: 0, w: 9.5, h: 0.85,
      fontSize: 18, bold: true, color: C.white, fontFace: "Calibri", valign: "middle", margin: 0,
    });

    const adrs = [
      {
        id: "ADR-001", title: "Database-per-Service",
        decision: "Each microservice owns its own DB schema and DBMS instance; no cross-service joins.",
        rationale: "Prevents coupling; enables independent scaling and polyglot persistence.",
        tradeoff: "Eventual consistency; cross-service queries via APIs or event materialization.",
      },
      {
        id: "ADR-002", title: "Choreography Saga over Orchestration",
        decision: "Capture/settlement flow uses event-driven choreography, not a central orchestrator.",
        rationale: "Avoids single point of failure; services remain autonomous.",
        tradeoff: "Harder to visualize end-to-end flow; mitigated by distributed tracing.",
      },
      {
        id: "ADR-003", title: "gRPC for Critical-Path Calls",
        decision: "Auth Engine and Card Service expose gRPC for latency-sensitive synchronous calls.",
        rationale: "HTTP/2 multiplexing + protobuf reduces P99 latency ~40% vs REST+JSON.",
        tradeoff: "Higher operational complexity; requires proto schema management.",
      },
      {
        id: "ADR-004", title: "Avro + Schema Registry",
        decision: "All Kafka events use Avro + Confluent Schema Registry (BACKWARD compatibility).",
        rationale: "Schema evolution is controlled; incompatible changes rejected at publish time.",
        tradeoff: "Registry dependency at startup; mitigated by local schema caching.",
      },
      {
        id: "ADR-005", title: "Fraud Score Async with Timeout Fallback",
        decision: "Fraud scoring is async; Auth Engine uses default score 0.0 if no result within 500ms.",
        rationale: "Fraud service must not be on the critical authorization path.",
        tradeoff: "Small window where fraudulent txn may be approved; < 2% probability at P99.",
      },
    ];

    adrs.forEach((adr, i) => {
      const y = 0.92 + i * 0.88;
      s.addShape("rect", { x: 0.2, y, w: 0.85, h: 0.7, fill: { color: C.accent }, line: { color: C.accent, width: 0 }, shadow: makeShadow() });
      s.addText(adr.id, { x: 0.2, y, w: 0.85, h: 0.7, fontSize: 9, bold: true, color: C.dark, fontFace: "Calibri", align: "center", valign: "middle", margin: 0 });
      s.addShape("rect", { x: 1.15, y, w: 8.65, h: 0.7, fill: { color: "0D2235" }, line: { color: C.mid, width: 0.3 } });
      s.addText(adr.title, { x: 1.25, y: y + 0.02, w: 8.45, h: 0.24, fontSize: 10, bold: true, color: C.white, fontFace: "Calibri", margin: 0 });
      s.addText(`Decision: ${adr.decision}`, { x: 1.25, y: y + 0.26, w: 8.45, h: 0.2, fontSize: 8, color: "AACCDD", fontFace: "Calibri", margin: 0 });
      s.addText(`Rationale: ${adr.rationale}  |  Trade-off: ${adr.tradeoff}`, { x: 1.25, y: y + 0.47, w: 8.45, h: 0.2, fontSize: 7.5, color: C.gray, fontFace: "Calibri", margin: 0 });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SLIDE 14 — CLOSING
  // ══════════════════════════════════════════════════════════════════════════
  {
    const s = pres.addSlide();
    s.background = { color: C.dark };

    // background shape
    s.addShape("rect", { x: 0, y: 0, w: 10, h: 5.625, fill: { color: "050E1A" }, line: { color: "050E1A", width: 0 } });
    s.addShape("ellipse", { x: -1.5, y: 2.5, w: 6, h: 6, fill: { color: C.mid }, line: { color: C.mid, width: 0 } });
    s.addShape("ellipse", { x: -1.2, y: 2.8, w: 5, h: 5, fill: { color: "0A1624" }, line: { color: "0A1624", width: 0 } });

    // right accent bar
    s.addShape("rect", { x: 9.82, y: 0, w: 0.18, h: 5.625, fill: { color: C.accent }, line: { color: C.accent, width: 0 } });

    // shield icon large
    const bigShield = await iconPng(FaShieldAlt, "#00C2B5", 512);
    s.addImage({ data: bigShield, x: 4.1, y: 0.5, w: 1.8, h: 1.8 });

    s.addText("CreditSim", {
      x: 1, y: 2.4, w: 8, h: 1.0,
      fontSize: 52, bold: true, color: C.white, fontFace: "Calibri", align: "center", margin: 0,
    });
    s.addText("Enterprise-grade payment simulation — built to scale, secured by design.", {
      x: 1, y: 3.45, w: 8, h: 0.5,
      fontSize: 14, color: C.accent, fontFace: "Calibri", align: "center", margin: 0,
    });
    s.addShape("line", { x: 2.5, y: 4.1, w: 5, h: 0, line: { color: C.accent, width: 1 } });
    s.addText("github.com/creditsim/platform  ·  Engineering > CreditSim (Confluence)", {
      x: 1, y: 4.25, w: 8, h: 0.4,
      fontSize: 10, color: C.gray, fontFace: "Calibri", align: "center", margin: 0,
    });
  }

  const outFile = "CreditSim-Platform.pptx";
  await pres.writeFile({ fileName: outFile });
  console.log(`✅  Saved: ${outFile}`);
}

build().catch(err => { console.error(err); process.exit(1); });

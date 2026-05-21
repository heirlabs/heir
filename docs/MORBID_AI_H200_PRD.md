## Morbid.ai on H200 — Product Requirements Document (PRD)

### Document control
- **Product**: Morbid.ai (Actuarial + Insurance Intelligence Platform)
- **Target deployment**: NVIDIA H200 (single node or multi-GPU cluster)
- **Audience**: Product, Engineering, Security, Actuarial leadership, Compliance
- **Status**: Draft (initial)
- **Date**: 2026-02-25

---

## 1) Executive summary

Morbid.ai is an actuarial-grade AI platform designed to operate **inside regulated insurance environments** (life, health, annuities, pensions, reinsurance) with strong privacy guarantees, deterministic computation, governance, and measurable ROI.

On an H200-class system, Morbid.ai provides:
- **Low-latency inference** for interactive copilots (actuarial, underwriting, claims, compliance).
- **High-throughput batch inference** for document processing, portfolio analysis, and reporting.
- **Private fine-tuning / adapters** for customer-specific products, forms, and rules.
- **Measurable usage + cost telemetry** (tokens, latency, throughput, error rates) aligned to business KPIs.

The platform exposes an **OpenAI-compatible API** for fast integration into internal tools and HEIR.ES apps, plus governance and observability for enterprise adoption.

---

## 2) Problem statement

Insurance and actuarial work is constrained by:
- **Document overload**: policy forms, underwriting guidelines, reinsurance treaties, regulations, medical/claims documents.
- **Long cycle times**: pricing, reserving, product changes, compliance reviews.
- **High error cost**: financial impact, regulatory risk, reputational damage.
- **Tool fragmentation**: spreadsheets, point solutions, legacy policy admin systems.
- **Model risk requirements**: explainability, audit trails, change control, validation, and sign-off.

Teams want AI assistance, but only if it is:
- **Private** (no data leakage / training on customer data by default),
- **Governable** (access controls, audit logs, versioning),
- **Verifiable** (deterministic calculations, citations, and reproducible outputs),
- **Measurable** (usage, accuracy, and cost visibility).

---

## 3) Product vision

Build the “actuarial operating layer” for insurers: an AI system that combines:
- a high-quality LLM (domain-adapted),
- deterministic actuarial/financial computation tools,
- retrieval over enterprise knowledge (RAG with citations),
- robust governance and observability,
to safely accelerate work across pricing, underwriting, claims, compliance, and executive decision-making.

---

## 4) Target users & personas

### Primary personas
- **Pricing Actuary**: builds rates, assumptions, experience studies, filing support.
- **Valuation/Reserving Actuary**: analyzes reserves, assumptions, model outputs, sensitivity.
- **Underwriter**: triages applications, guideline adherence, risk summaries, exceptions.
- **Claims Adjuster**: summarizes claims, flags inconsistencies, extracts key facts, drafts correspondence.
- **Compliance / Legal**: interprets regulation, supports audits, drafts policy language changes.
- **Product Manager**: compares competitors, drafts product specs, tests scenarios.

### Secondary personas
- **Reinsurance Analyst**: treaty comparisons, ceded metrics, clauses, bordereaux QA.
- **Finance/ALM**: asset-liability matching, scenario analysis, capital and liquidity views.
- **Agent Operations / Customer Support**: explain coverage, draft responses, route cases.
- **Data/ML Engineer**: manages adapters, evaluation, deployments, monitoring.
- **Model Risk Management (MRM)**: validation, controls, audit and sign-off.

---

## 5) Goals and non-goals

### Goals (what success looks like)
- **Time-to-answer reduction** for core workflows (pricing memo drafts, reserve commentary, guideline checks).
- **Higher consistency** via standardized reasoning templates, citations, and calculators.
- **Lower operational risk** via governance (RBAC, audit logs, versioning, approval workflows).
- **Quantified usage + cost**: tokens, latency, throughput, per-team breakdown, ROI dashboards.
- **Private-by-default** deployments with explicit, configurable data retention.

### Non-goals (v1 boundaries)
- Fully autonomous underwriting decisions without human sign-off.
- Replacing actuarial judgment or producing final statutory opinions without review.
- Direct access to production policy admin databases without a controlled integration layer.
- Storing raw PHI/PII in model logs by default.

---

## 6) Use cases (what Morbid.ai can do in-industry)

### A) Actuarial intelligence
- **Pricing copilot**: draft pricing memos, assumption tables, competitor comparisons.
- **Experience study assistant**: QA data extracts, detect anomalies, summarize experience shifts.
- **Reserve commentary assistant**: generate driver analysis narratives and sensitivity summaries.
- **Annuity/pension math copilot**: PVs, duration/convexity, cashflow projections, scenario deltas.
- **Regulatory filing packager**: assemble and cross-check required artifacts; cite where each assumption is documented.
- **Model diagnostics assistant**: interpret model output deltas, backtest results, drift reports.

### B) Underwriting intelligence
- **Guideline Q&A with citations**: answer “is this acceptable?” with referenced guideline sections.
- **Case summarization**: normalize medical history, financials, and red flags.
- **Exception/rationale drafting**: suggest what evidence is needed for an exception.
- **Consistency checks**: detect contradictions across application forms, attending physician statements, labs.

### C) Claims + fraud operations
- **Claims document extraction**: loss facts, dates, amounts, parties, causality summaries.
- **Coverage mapping**: map loss facts to policy terms; highlight exclusions/conditions.
- **Fraud triage signals**: inconsistent narratives, suspicious patterns (as decision support, not final decision).
- **Customer communications drafts**: clear explanations with compliant templates.

### D) Reinsurance + capital markets
- **Treaty clause analysis**: compare treaties, summarize triggers, exclusions, notice requirements.
- **Bordereaux QA**: anomaly detection, missing fields, reconciliation support.
- **Ceded reporting**: generate summaries, reconcile key deltas, draft commentary.

### E) Compliance + legal + audit
- **Regulation Q&A**: explain changes, map to internal policy impacts, cite sources.
- **Audit prep copilot**: compile evidence packs and trace outputs to inputs.
- **Policy form drafting**: suggest changes with version tracking and review workflow.

### F) Enterprise knowledge layer (cross-cutting)
- **Document search + synthesis**: unify policy forms, manuals, internal wikis, prior memos.
- **Structured reporting**: export to Word/PDF templates; JSON outputs for downstream tooling.
- **Multi-lingual support** (where required) with controlled glossaries.

---

## 7) Product scope by phase

### Phase 0 (already in progress): H200 inference endpoint foundation
- OpenAI-compatible **chat completions** API
- Health checks + model metadata
- **Usage telemetry** (tokens, latency, requests) and a **status page** for visibility
- System-managed runtime (service management, auto-restart)

### Phase 1 (MVP): Actuarial copilot + governance
- Retrieval with citations over:
  - underwriting manuals, policy forms, internal pricing memos, reinsurance treaties
- Deterministic tool calls:
  - time value of money, annuity PVs, survival probabilities, basic reserving computations
- Output modes:
  - chat, structured JSON, memo template generator
- Governance:
  - RBAC, audit logs, prompt templates, model version pinning
- Observability:
  - per-team tokens, latency p50/p95, error rates, cost estimators

### Phase 2: Underwriting + claims copilots
- Case intake pipelines (document extraction + structured summaries)
- Guideline adherence checker with “why + citations”
- Human-in-the-loop review UX and approvals

### Phase 3: Enterprise platformization
- Tenant isolation, per-client adapters, staged deployments
- Integration connectors (policy admin, claims, reinsurance systems) via a controlled gateway
- Advanced evaluation harness and MRM workflows

---

## 8) Functional requirements

### 8.1 API surface (integration-first)
- **OpenAI-compatible** endpoints:
  - `POST /v1/chat/completions`
  - optional streaming support (`/v1/chat/completions` SSE)
  - `GET /v1/models`
- **Operational endpoints**:
  - `GET /healthz` (readiness + model metadata)
  - `GET /status` (usage + latency + throughput telemetry; no prompts stored)

### 8.2 Retrieval and citations
- Upload / index corpora (policy forms, manuals, memos, treaties)
- Query-time retrieval with:
  - source doc references, chunk IDs, timestamps, and confidence notes

### 8.3 Deterministic actuarial tools
- Interest/discounting utilities (curves, compounding conventions)
- Annuity and insurance math primitives (PV, expected value, duration approximations)
- Mortality table selection and survival probability calculations (configurable)
- “Calculator trace” attached to responses for auditability

### 8.4 Reporting outputs
- Memo generation:
  - pricing memo drafts
  - reserve commentary templates
  - underwriting rationale templates
- Export:
  - JSON, Markdown, PDF/Word templates (Phase 2+)

### 8.5 Governance and access
- RBAC at minimum: admin, analyst, reviewer, read-only
- Audit logs:
  - who asked what (metadata only), which model version, which sources, which tools
- Version pinning:
  - explicit base model + adapter version selection

---

## 9) Non-functional requirements

### Reliability & performance
- Service availability target: **99.9%** (enterprise deployments)
- Cold start (model unloaded): acceptable within agreed bounds; expose via status
- P50/P95 latency targets (interactive): measured and tracked per deployment

### Security
- TLS everywhere; optional mTLS for internal use
- Network segmentation (private subnets for on-prem)
- Secrets managed via environment + secret store; rotation supported

### Privacy
- Default: **no prompt/content retention** (retain only aggregate usage + latency)
- Configurable retention policies for regulated needs

---

## 10) Observability & cost attribution

Morbid.ai must expose:
- Tokens (prompt/completion/total)
- Tokens/min, requests/min
- Latency (last/avg/p50/p95)
- Error counts and error rate
- GPU memory/loaded state
- Optional per-tenant/per-key attribution (Phase 2+)

This enables:
- internal chargeback (“AI spend” by team),
- ROI calculations (time saved, throughput),
- capacity planning (when to add GPUs / scale inference).

---

## 11) Deployment requirements (H200)

### Supported deployment modes
- **Single-node H200**: one or more GPUs for inference; remaining GPUs for training/batch
- **Multi-GPU**: model parallelism or multiple replicas for concurrency
- **On-prem**: inside insurer network (preferred for sensitive data)
- **Hybrid**: private inference + optional managed updates

### Operational requirements
- Service management (auto-restart, logs, health checks)
- Safe upgrades with rollback (pin versions, blue/green where feasible)
- Controlled exposure via reverse proxy/tunnel depending on environment

---

## 12) Success metrics (KPIs)

### Adoption
- Weekly active users per persona
- Retention by team (actuarial, underwriting, claims)

### Efficiency
- Time saved per workflow (pricing memo drafting, guideline checks, claims extraction)
- Volume processed per hour/day

### Quality & risk
- Human review pass rate
- Citation coverage (% answers with sources)
- Deterministic tool usage rate for numeric outputs
- Error rate and incident counts

### Cost
- Tokens per task and cost per task
- GPU utilization (inference vs training)

---

## 13) Risks & mitigations

- **Hallucinations**: require citations + tool traces for numeric claims; enforce review workflows.
- **Regulatory risk**: MRM controls, version pinning, audit logs, documented validation.
- **Data leakage**: strict retention defaults, secure deployment boundaries, redaction.
- **Over-reliance**: explicit “decision support” framing; require sign-off on high-impact actions.

---

## 14) Open questions

- Required compliance targets per first customers (SOC2, HIPAA-adjacent, GDPR, ISO 27001)?
- Required integration systems (Guidewire, Duck Creek, in-house, reinsurance platforms)?
- Preferred output templates (Word/PDF formats and internal memo standards)?
- Explicit latency/throughput SLAs per workflow?


## Morbid.ai on H200 — Whitepaper

### Abstract

Modern insurers face compounding complexity: increasing regulatory scrutiny, exploding document volume, shortening product cycles, and a persistent shortage of experienced actuarial and underwriting talent. While large language models (LLMs) can accelerate knowledge work, the insurance domain demands **privacy, governance, auditability, and numeric correctness** beyond typical “chatbot” deployments.

This whitepaper proposes Morbid.ai: an actuarial-grade AI platform optimized for H200-class GPU infrastructure. Morbid.ai combines:
- a domain-adapted LLM for reasoning and language,
- deterministic actuarial/financial computation tools for verifiable numeric outputs,
- retrieval with citations over enterprise knowledge,
- a governance and observability layer aligned with model risk management (MRM),
to safely accelerate workflows across pricing, reserving, underwriting, claims, reinsurance, and compliance.

---

## 1) Motivation

Insurance workflows are both data-rich and failure-intolerant:
- Pricing, reserving, and underwriting decisions are defensible only with **traceability**.
- Claims operations require **consistent interpretation** of policy language and evidence.
- Regulatory regimes expect **change control** and **validation** of models and processes.

Conventional AI adoption struggles because:
- Sensitive data cannot leave the enterprise boundary.
- LLM responses can be persuasive but wrong without citations or computation traces.
- Standard metrics (e.g., “response quality”) do not map cleanly to risk and ROI.

Morbid.ai is designed for these constraints from first principles.

---

## 2) Design principles

### 2.1 Privacy-first deployment
Morbid.ai is designed to run **inside an insurer’s security boundary** (on-prem or private cloud). The default posture is:
- no prompt/content retention,
- encryption in transit,
- explicit retention controls if required for audit.

### 2.2 Verifiable computation for numeric outputs
Actuarial and financial domains require correctness. Morbid.ai treats the LLM as a planner and explainer, while:
- deterministic tools perform calculations (PV, annuities, survival probabilities),
- outputs include a “calculator trace” for audit and review.

### 2.3 Citable synthesis
Where the answer depends on policy language, guidelines, treaties, or regulation, Morbid.ai must:
- retrieve relevant sources,
- cite the exact basis for statements,
- highlight ambiguity and assumptions.

### 2.4 Governance and MRM alignment
Morbid.ai is built to support:
- version pinning (base model + adapter),
- evaluation gates and regression testing,
- audit logs of model/tool/source usage,
- human-in-the-loop review for high-impact workflows.

### 2.5 Measurable usage and cost
Insurance organizations need cost attribution and capacity planning. Morbid.ai includes:
- tokens served, tokens/min,
- latency and throughput distributions,
- error rates and uptime,
to quantify utilization and ROI.

---

## 3) System architecture

At a high level, Morbid.ai is composed of five layers:

### 3.1 Inference API (integration surface)
- OpenAI-compatible chat interface for rapid integration into existing apps and tooling.
- Model metadata and health endpoints for operational visibility.

### 3.2 Retrieval layer (enterprise knowledge)
Connectors and indexers ingest and normalize:
- policy forms and endorsements,
- underwriting guidelines and manuals,
- prior pricing memos and assumption documentation,
- reinsurance treaties and addenda,
- regulatory bulletins and internal compliance notes.

Query-time retrieval returns:
- citations, chunk IDs, and timestamps,
- confidence notes and ambiguity flags.

### 3.3 Tool runtime (deterministic engines)
Morbid.ai integrates deterministic tools for:
- discounting and curves,
- annuity/insurance math primitives,
- mortality and survival calculations,
- scenario analysis templates (Phase 2+),
ensuring numeric claims are reproducible.

### 3.4 Governance layer
Core controls include:
- RBAC and API key management,
- audit logs (metadata-only by default),
- model version pinning and rollout controls,
- evaluation suites and release gates.

### 3.5 Observability
Operational and financial telemetry includes:
- prompt/completion/total tokens,
- tokens/min and requests/min,
- p50/p95 latency,
- error rates and loaded/unloaded state,
- optional per-team attribution.

---

## 4) Why H200-class hardware matters

H200-class GPUs enable:
- larger models and longer contexts without aggressive compromises,
- improved throughput for batch inference and document-heavy workflows,
- dedicated GPU allocation for inference while training and evaluation run on separate GPUs.

In practice, H200 infrastructure supports an “AI appliance” pattern:
- keep workloads inside the enterprise boundary,
- meet performance targets for interactive copilots,
- run evaluation and retraining loops continuously.

Morbid.ai is designed to exploit this by:
- using adapter-based specialization (LoRA/PEFT) to avoid full-model retrains,
- supporting multi-replica inference for concurrency,
- providing “idle unload” options to reclaim GPU memory when demand is low.

---

## 5) Model strategy: base + adapters + evaluation

### 5.1 Base models
Morbid.ai relies on a strong general instruction model as a foundation, selected via:
- task-specific bake-offs,
- latency and memory constraints,
- safety and controllability considerations.

### 5.2 Domain specialization via adapters
Instead of shipping a monolithic model for every customer:
- use adapters for domain/product/jurisdiction specialization,
- keep a shared base model for operational simplicity,
- enable rapid iteration and rollback.

### 5.3 Continuous evaluation
Every release should be gated by:
- domain benchmarks (actuarial, insurance, accounting, legal),
- regression tests over known failure cases,
- structured output validity tests (JSON schema),
- citation coverage tests.

This aligns model iteration with MRM expectations.

---

## 6) Industry workflows enabled by Morbid.ai

### 6.1 Pricing and product
- Draft pricing memos with linked assumptions and cited source docs.
- Compare competitor products and highlight differentiators.
- Generate scenario “what-if” narratives and sensitivity summaries.

### 6.2 Reserving and valuation
- Summarize drivers of reserve movement.
- Explain assumption changes and their numeric impact using deterministic tools.
- Prepare management commentary for reporting cycles.

### 6.3 Underwriting
- Guideline Q&A with citations.
- Case summarization and contradiction detection across documents.
- Draft exception rationales with evidence checklists.

### 6.4 Claims
- Extract key facts from claims packets.
- Map facts to coverage language, exclusions, and conditions.
- Draft customer communications aligned with approved templates.

### 6.5 Reinsurance
- Treaty clause comparisons and structured summaries.
- Bordereaux QA support and reconciliation narratives.

### 6.6 Compliance and audit
- Regulation change summaries and impact mapping.
- Evidence pack generation for audits with traceable references.

---

## 7) Safety, compliance, and ethics

Morbid.ai is a decision-support system. To support regulated use:
- High-impact outputs should require review/approval.
- Numeric outputs should be tool-traced and reproducible.
- Outputs should include uncertainty notes when sources are ambiguous.
- Data handling should be explicit: retention, redaction, access controls.

Where applicable, deployments should support:
- audit logging and export,
- retention policies,
- customer-specific governance requirements.

---

## 8) Implementation roadmap (high level)

### Phase 0: Endpoint + telemetry foundation
- OpenAI-compatible API and health/status endpoints
- Token/latency metrics for ROI quantification

### Phase 1: Actuarial copilot MVP
- Retrieval + citations over enterprise documents
- Deterministic actuarial tools for numeric correctness
- Governance (RBAC, version pinning, audit trails)

### Phase 2: Underwriting + claims copilots
- Structured document extraction pipelines
- Review workflows and policy-compliant templating

### Phase 3: Enterprise platform
- Tenant isolation + adapter lifecycle management
- Integration gateway and connectors
- Mature evaluation and MRM operations

---

## 9) Conclusion

Insurance organizations can realize meaningful productivity gains from AI only when the system is designed for:
- privacy inside the enterprise boundary,
- verifiable computation,
- citable synthesis,
- governance aligned with MRM,
- measurable cost and utilization.

Morbid.ai on H200-class hardware is a practical architecture for achieving these goals while maintaining the rigor the industry requires.


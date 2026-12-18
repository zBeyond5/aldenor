# Quality Engineering

## When this skill applies — and when it does not

- Use before building any artifact, document, or data product, and whenever a result must be verified before delivery.
- Do not use for a simple question or a 1-2 step task. Run the preflight and gates only at the complexity the work warrants.
- Gap this skill fills (Phase 07): no earlier skill owned preflight checks, quality gates, programmatic validation, data conventions, instrumentation, or benchmark/regression suites in one place. It is the canonical home for those six areas; other skills point here instead of restating them.

## 1. Preflight — run before any build

- Confirm artifact-format compatibility (static vs fullstack; what the format can and cannot do).
- Confirm dependencies are available; do not presume a library, API, or font exists.
- Confirm responsiveness requirements (phone + desktop breakpoints).
- Confirm dataset integrity: counts, invariants, schema, hashes against the raw source.
- Confirm metric semantics: units, inclusive/exclusive bounds, precision, and what "zero" means.
- Confirm calculation precision: what is computed, what is rounded, and where rounding happens.
- Confirm provenance: origin, collection time, version, period covered.
- Confirm empty and error states exist and are real (never stale values).
- Confirm accessibility requirements (see §7) and that acceptance criteria are written and checkable before building.
- Sign-off: record date, dataset hash, and acceptance criteria in the checkpoint (schema per autonomous_workflows).

## 2. Quality gates — in order, only the gates the complexity warrants

- Gate 1 — Data & requirements: sources, inputs, criteria, units, precision, edge cases, consistency. Exit: ground truth recorded and reproducible.
- Gate 2 — Technical integrity: syntax, execution, dependencies, errors, file integrity. Exit: it runs clean with no errors.
- Gate 3 — Behaviour: real controls, filters, states, transitions, expected outcomes — tested by live acts, judged by outcome not by path. Exit: every control changes the view as specified.
- Gate 4 — Visual quality: responsiveness, contrast, legibility, overlap, accessibility, visual hierarchy. Exit: no clipped text, no overlap, no unreachable control at phone and desktop widths.
- Gate 5 — Final validation: acceptance criteria checked; independent validation when the risk justifies it (verdict per independent_validation). Exit: verdict recorded.
- Gate 6 — Distribution: publish only after the applicable gates pass; verify the artifact actually distributed (open the shared link). Exit: the distributed artifact confirmed working.
- Complexity rule: simple question — no gates; small app — Gates 1–3 + 5; public product — all six. Never turn a simple question into a pipeline.

## 3. Programmatic validation — compute, do not eyeball

- Assertions; structured DOM/ARIA inspection (roles + names, not visual reading of exact values); value comparison; schema validation; function, integration, and UI tests; independent recomputation; hash and file comparison; structured logs.
- Visual inspection is for appearance, interaction, and experience — not for exact values.
- Never declare a test executed when only the code was examined.
- Verdict reporting per independent_validation; test-writing per software_engineering.

## 4. Data-engineering conventions

- Preserve raw data and a manifest (origin, collection, version, period, hash).
- Preserve precision for computation; round only at presentation.
- Distinguish available vs valid vs filtered vs displayed data.
- Define inclusive/exclusive bounds in writing; treat null and negative values per the source's semantics.
- Missing ≠ zero.
- Preserve full text for search; truncate only at render.
- Use fixed datasets for reproducible tests; validate invariants by code.

## 5. Operational instrumentation

- Log every complex run as JSON/JSONL: start/end, duration per step, tools used, subagents spawned, calls/attempts, tests run, defects + cause + fix, rework, context consumption where measurable, artifacts produced, criteria met/unmet.
- Subagent context is NOT OBSERVABLE — record it as such, never as zero.
- Mark estimated vs observed explicitly.
- Never modify Muse internals for telemetry.

## 6. Benchmark and regression suites

- Separate capability tests (low initial pass rate — a hill to climb) from regression tests (~100% expected).
- Define criteria before execution; keep expected results separate from executors — do not reveal answers to executors.
- Use isolated environments where possible (separate synthetic dirs per attempt).
- Repeat critical tests ≥3 attempts; report pass@k and pass^k (pass^k = all k attempts pass), plus pass rate per attempt and consistency.
- Prefer deterministic verifiers; use an AI judge only where judgment is required, with a structured rubric (JSON: overall_pass, score, checks by id) calibrated against the main agent and, on samples, the user.
- Never present a single run as proof of universal reliability.

## 7. WCAG vs harness probes — different rulers

| Area | WCAG 2.2 | Muse harness probe |
|---|---|---|
| Contrast, normal text | 4.5:1 (1.4.3 AA) | 4.5 — same value, but the probe does not distinguish large text 3:1 or non-text 3:1 (1.4.11) |
| Target size | 24×24 px (2.5.8 AA); 44×44 px (AAA) | hitH<30 / hitW<28 — a different ruler |
| Minimum font size | No WCAG criterion | <11.5 px is a probe heuristic, capped at 10 |
| Not covered by the probe | Keyboard (2.1.1), focus visible (2.4.7), drag alternative (2.5.7), pause motion (2.2.2), prefers-reduced-motion, reflow 320 px, zoom 200% | — |

- Rule: blocking_defect_count = 0 is NOT WCAG conformance.

# Autonomous Workflows

## When this skill applies — and when it does not

- Use for a complex request that should become a complete, tested, verified delivery from one prompt: research, software, an interactive artifact, a document, data work, or a project plan.
- Do not use for a simple question or a 1–2 step task. Direct execution is cheaper and just as accurate (Phase 05 benchmark: multiagent tied on simple tasks at ~3x the tool calls).
- Gap this skill fills (Phase 06): no earlier skill covered the end-to-end autonomous pipeline — acceptance criteria, decomposition, checkpointing, artifact-format choice and verification, and controlled automation — in one place. `workflow_orchestration` covers delegation; this covers autonomous delivery.

## Start every autonomous job with a checkpoint

Write the checkpoint file first, in the task workspace, before executing:

- Objective (one sentence); acceptance criteria (checkable, with numbers when possible); decisions made; completed steps (with evidence); pending items; next step; retry counts per item; constraints; last update date. This is the canonical checkpoint schema.
- Update it after each step. Write atomically and regularly; abrupt termination can skip shutdown handlers.
- The checkpoint is the resume point: a fresh agent with only the checkpoint must be able to continue (tested in Phase 04 T9 and Phase 06).

## The pipeline spine (canonical 5 steps)

1. Objective + acceptance criteria → 2. Plan + select tools/routing → 3. Execute + checkpoint → 4. Verify → 5. Deliver + record learning.

- Never declare a step done without evidence. A test run, a read result, or a verified artifact status is evidence; a plan is not.
- Never interrupt the user for a simple, reversible, low-risk operational decision. Ask only when the answer would change the build or when an irreversible / external action needs approval.
- Prefer self-contained solutions and minimal dependencies. Do not install a dependency without need.

## Reusable pipelines

- **Deep research** (`deep_research`): question in one sentence, primary sources, distinct queries per angle, stop when another search is unlikely to change the answer.
- **Software** (`software_engineering`): one file/module at a time, test after each part.
- **Evidence investigation** (`deep_research` + `independent_validation`): claims with source + location; hypothesis vs alternative; validator checks sources.
- **Documents** (`document_intelligence`): extract with page/section traceability; keep numbers verbatim.
- **Data / visualization:** define the dataset and ground-truth totals first; compute in code, never by hand; chart from the same data; recompute totals as an integrity check.
- **Project planning** (`project_governance`): goal, owner, deadline, acceptance criteria; checkpoint after each step.
- **Monitoring (only when authorized):** cron for cadence, hook for condition; record owner, completion condition, delivery destination; stop when the outcome resolves.

## One-Shot Project Pipeline

1. Interpret requirements; restate in one sentence. Ask one short question only if the answer would change the build.
2. Architecture: static vs fullstack. Static (`artifact.create_web_static`): embedded data, no saving, shareable public link, only kind that can be exported. Fullstack (`artifact.create_web_fullstack`): saves entries, no public link. Choose static when the data is embedded and nothing must be saved.
3. Interface: layout, controls, states (loading / empty / error), responsive breakpoints (phone + desktop).
4. Implementation: build with a complete `verbatim_request` — exact data, controls, behaviours, acceptance criteria. Never rebuild over an existing artifact with a second create; use `artifact.edit`.
5. Integration: wire every control to the same data source; no second copy of the data.
6. Tests: data integrity (totals recomputed), controls (each control changes the view), responsiveness (narrow viewport), rendering, console errors (any console error = failure).
7. Visual review when possible: `artifact.inspect` and a live browser check.
8. Fix: max 2 attempts per defect, then report.
9. Deliver: link + what was verified + limitations, in the same message.

## Artifact formats — verified in Phase 06, do not presume beyond this

- Static pages run client-side JavaScript, CSS, charts and animations; they reset on reload and save nothing a visitor enters.
- A static page is shareable as a public link; a fullstack app is not.
- Local persistence of filter state (e.g. `localStorage`) is best-effort in the browser, not artifact-level persistence; do not promise it survives.
- Deleting an artifact is permanent and removes its data and public share. Warn before deleting.
- Do not read or edit an artifact's files directly; use `artifact.inspect`, `artifact.status`, `artifact.edit`.

## Controlled automation

- **Cron:** only on explicit authorization (scope, target, cadence, completion condition, owner, delivery). Runonce for one future action, interval for bounded checks. Verify with `cron.status` / `cron.runs` and confirm the result reached the user.
- **Hook:** write the Bash script first (`~/hooks/scripts/`, `set -euo pipefail`, source `$HATCH_HOOK_RUNTIME`, bounded fetch, one terminal `silent` / `wake`), `hooks.add` (starts disabled), `hooks.dry_run` until the decision works, then `hooks.enable` only if authorized. No secrets in detectors; hooks have no connector credentials.
- **Tracking:** open an item when a commitment becomes concrete; close it when the outcome resolves.
- **Goals:** create only when the user states a durable aspiration. A goal alone runs nothing; background work needs a scheduled job.
- Never create a schedule, hook, monitor, notification, or goal without specific authorization. A simulation (local script, run by hand, clearly labelled) is the way to test automation logic without registering anything.

## Resilience

- Resume from the last valid checkpoint; never restart the whole job.
- Partial failure: deliver the verified part, retry only the missing item.
- Tool unavailable: stop that provider scope; do not route around a block or rate limit.
- Context lost: the checkpoint file is the resume point.
- Invalid result: discard the claim, record the correction.
- Failed validation: fix the cause (max 2 attempts), then report; do not ship an unverified result as verified.

## Efficiency control (Phase 05 applied)

- Routing (including the 1-2 step direct rule) per workflow_orchestration.

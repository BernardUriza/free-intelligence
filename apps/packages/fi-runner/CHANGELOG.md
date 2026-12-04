# Changelog — fi-runner

All notable changes to **fi-runner** are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Policy:

- **PATCH** (`0.x.y` → `0.x.y+1`): backwards-compatible bug fixes; no public-API change.
- **MINOR** (`0.x.y` → `0.x+1.0`): backwards-compatible feature additions; new backends, new capability factories, new guards.
- **MAJOR** (`x.y.z` → `x+1.0.0`): breaking changes to public API (`Runner`, `AgentBackend`, `ToolPolicy`, capability factory signatures, guard contracts).

Pre-1.0 (`0.x.y`): no backwards-compat shims required. Stability promise applies at 1.0.0.

`fi-runner` depends on `fi-core>=1.0,<2`. Only a fi-core MAJOR needs a fi-runner release.

---

## [Unreleased]

### Removed
- `sse.iter_frames` (only its tests called it; `aiter_frames` is the reader) and
  `Runner.install_signal_handlers` (no caller in the monorepo).

## [0.28.1] — 2026-12-04

### Fixed
- `mcp_http`: `tools/call` with params that are not an object answers `-32602`, and a tool that
  raises answers `-32603` (logged, its message withheld) instead of a 500.

## [0.28.0] — 2026-12-04

### Added

- `fi_runner.bearer`: the fixed shared bearer a service puts in front of its peer-only routes. `check_bearer` returns a verdict (ok, unconfigured, missing, invalid), `bearer_matches` is the closed-when-unset boolean, and `require_bearer` raises FastAPI's 401/503 with `when_unset="refuse"|"open"`. Stdlib only; FastAPI is imported lazily. og118 and server-bot each carried their own copies.
- `fi_runner.sse`: `iter_frames`/`aiter_frames` cut a line stream into `SseFrame(data, event, id)`, the Python twin of core's `takeSseFrames`, held to the same `turno-real.sse` fixture. `AIREBackend` and og118's external engine now read through it instead of their own parsers.
- `fi_runner.mcp_http`: the stateless MCP-over-HTTP server a service exposes its tools through. `handle_jsonrpc` answers `initialize`, `tools/list`, `tools/call`, `ping` (notification → no body, unknown method → -32601, non-object body → -32600); `serve_mcp` puts it behind a FastAPI request (202 for a notification); `text_result` builds a tool result. Held to `contracts/mcp-http-vectors.json`. og118's files and background doors drop their own protocol code.
- `fi_runner.turn_jobs`: the client side of persona-runner's turn tickets. `poll_turn_job` long-polls `GET /v1/turn/jobs/{id}` until done or a monotonic deadline and reports how it ended (`JobPoll`: done, vanished, refused with its status and body preview, invalid, unreachable, expired), retrying transient errors up to a cap or while the clock lasts; `tail_turn_job` follows `/events`, reconnecting from `Last-Event-ID`, until `done`. og118's external engine drops its own poll and tail.

### Fixed

- A non-ASCII bearer header answered 500 instead of 401: `hmac.compare_digest` raises `TypeError` on a non-ASCII `str`. Tokens are now compared as UTF-8 bytes, also in `make_auth_dependency`'s legacy bearer.

## [0.27.0] — 2026-12-02

### Changed

- Depends on `fi-core>=1.0,<2` (pip and conda alike; conda used to say only `>=0.25`). A fi-core minor no longer needs a fi-runner release.
- License file and conda metadata now say PolyForm Noncommercial 1.0.0, as `pyproject.toml` already did; until now they read MIT.

(Add entries here as work lands on `dev`.)

### Changed — 0.26.2: fi-core cap 0.38

- `fi-core>=0.35,<0.38`: 0.37 adds `sync_documents`, exact search and the chunker
  ceiling. Document endings the chunker used to drop are now kept.

### Changed — 0.26.1: fi-core cap 0.37

- `fi-core>=0.35,<0.37`: 0.36 adds `rag.Bm25Index` and `rag.evaluation`, additive.

### Changed — 0.26.0: fi-core floor 0.35

- `narrate._extract_mermaid` strips the fence with `fi_core.text.strip_code_fence`,
  so the requirement is now `fi-core>=0.35,<0.36`.

### Changed — `runner.py` is the orchestrator again (no public-API change)

- One backend attempt (stream normalization, plan events, plan veto) moved to
  `fi_runner/_turn_attempt.py`; `Runner._attempt_stream` keeps only the retry loop.
- `fold_history` now lives in `fi_runner.conversation`; `render_context_prompt`
  and `stamp_pinned_args` in `fi_runner.context_binding`.
- `run` and `run_stream` share one preamble (`_prepare_turn` owns the event
  buffer and the attachments) instead of two copies.
- Field rationale moved from 105 lines of comments to the `Runner` docstring.

### Removed

- `fi_runner.runner._derive_plan_events` / `_PlanStreamObserver` re-exports.
  Import them from `fi_runner._plan_events`.

---

## [0.25.0] — 2026-10-28

### Added — `provider` on `AIREBackend.run_turn_stream`

`run_turn_stream(provider="codex")` puts `provider` in the body the door
receives, so a consumer can ask AIRE for the backend a persona rides (Claude by
default; Codex on the ChatGPT plan seat, aire-server #49/#52). Omitted, the body
is byte-identical to 0.24. persona-runner's Astra persona is the first caller.

Note: 0.24.0 was never tagged or published (`__version__` and the conda recipe
stayed at 0.23.0); its `reactions` field ships with this release.

---

## [0.24.0] — 2026-10-17

### Added — `reactions` on `TurnResultPayload` (schema 1.2.0)

The og118 server had been forwarding the persona's reactions on the `result`
frame since server-bot F5 without the contract declaring them. The web read the
field by hand; the Swift types, generated from this schema, could not see it, so
a reaction-only turn reached the iPhone as "frames without text" and a retry
button. The field is now part of the stream contract — additive, optional on
the wire — and every generated consumer carries it.

---

## [0.21.9] — 2026-09-22

### Changed — cap de `fi-core` subido a `<0.34`

fi-core 0.33 amplía dos corpora de PSYCHIATRY con las decisiones de Alex en
discord-bot #55: `named_diagnosis` nombra depresión, trastornos alimentarios,
borderline (en/es) y ansiedad generalizada (#490), y el silenciador de sustancias
del eje de recuperación aprende sus 26 frases coloquiales con cópula libre (#491).
Más frases puntúan o silencian; ningún eje, peso ni umbral cambia, así que el
runner no necesita tocarse. El CI lo cachó igual que en 0.21.8: `fenix`, `og118`
y `fi-runner: tests` instalan fi-core editable y fi-runner declaraba un cap que
excluía justo la versión que el PR publica.

---

## [0.21.8] — 2026-09-10

### Changed — cap de `fi-core` subido a `<0.33`

fi-core 0.32 publica el eje de recuperación (`PSYCHIATRY.recovery_signals`, H4 del
issue #55 de discord-bot) y `silenced_by`, que apaga un eje ENTERO en vez de cortar
un span. Es aditivo para el runner: `silenced_by` se declara en exactamente un eje
—el nuevo— así que ningún score existente cambia. El guard clínico envuelve
`UrgencyClassifier` vía `DOMAINS` y hereda el eje nuevo, que es lo que se quiere.

El cap vive sólo en la metadata pip; la receta conda declara `fi-core >=0.25` sin
tope, así que la fi-runner publicada nunca bloqueó a fi-core 0.32. El bump existe
para que `0.21.7` no signifique dos listas de dependencias distintas.

---

## [0.21.6] — 2026-09-09

### Changed

- **fi-core cap raised to `<0.32`.** fi-core 0.31.0 makes
  `StoreBackedRetriever.ingest` REPLACE a `source_ref`'s chunks on a
  `DocumentChunkStore` (re-ingesting a corrected document no longer leaves the
  old version retrievable) and makes Contextual Retrieval reachable through
  `RagStore.from_components(contextualizer=...)`. `RagStore.ingest`, which
  `fi_runner.rag_store` fronts, keeps its quota / `NothingToIndex` / metadata
  contract; the change is additive. Suite passes against 0.31.0.

---

## [0.21.5] — 2026-09-08

### Changed

- **fi-core cap raised to `<0.31`.** fi-core 0.30.0 types
  `GravityScore.reasons` (`UrgencyReason`, log-safe `kind`/`key`/`weight`,
  prose via `render()`), adds `ClinicalDomain.assess()` and `fi_core.audit`.
  The clinical guard's `metadata["reasons"]` keeps its string contract through
  `score.explain()`; the typed `score` was already in the metadata for callers
  that want the structure. Suite passes against 0.30.0.

---

## [0.21.4] — 2026-09-07

### Changed

- **fi-core cap raised to `<0.30`.** fi-core 0.29.0 adds exclusions (idiom,
  media topic, work venting, third-party exposure), the `preparatory_acts`
  acute group and the two chronic exposure groups for `PSYCHIATRY` (fi #461,
  Alex's H1/H2). The clinical guard wraps `UrgencyClassifier` via `DOMAINS`, so
  `urgency_classifier()` now hands it the domain's exclusions — intended; the
  suite passes against 0.29.0.

---

## [0.21.3] — 2026-09-07

### Changed

- **fi-core cap raised to `<0.29`.** fi-core 0.28.0 changes how negation is read
  (two tiers by register; a chat "sin" no longer negates the whole sentence) and
  adds `VocabularyHits.denied` + `scan_terms` (discord-bot #64). The clinical
  guard (`guards.py`) wraps `UrgencyClassifier` via `DOMAINS`, so the negation
  change reaches it — intended, and its suite passes against 0.28.0. The bump
  also lets `fi-core=0.28.0` + `fi-runner` resolve in discord-bot's conda env.

---

## [0.21.2] — 2026-09-03

### Changed

- **fi-core cap raised to `<0.28`.** fi-core 0.27.0 adds `ClinicalDomain.match`
  (the folded, negation-aware vocabulary matcher, fi-core #458) and touches
  nothing the runner imports; the previous `<0.27` cap would have made the
  pair unresolvable for consumers pinning both.

---

## [0.17.1] — 2026-05-26

### Added

- P1+P2 robustness hardening (PR #168, merged 2026-05-26):
  - **R5** — `FlowNarrator.max_inflight_narrations: int = 8`; `schedule_narration` emits `narration_dropped` event when pool at cap. Prevents narrator task-set from growing unbounded under slow-narrator + burst-turn scenarios.
  - **R7** — `MCPServerSpec.__post_init__` lint warning when `command` is `sh`/`bash`/`zsh` (full path OR basename). Shell-wrapped commands hide the child PID from the harness's tracker → zombie risk.
  - **R8** — `_TRACKER` alias in `fi_core.task_tracker.mcp_server` replaced with module-level `__getattr__` (PEP 562) that delegates to the live `_registry._TRACKER`. Existing internal tests unaffected.
  - **R10** — `Runner.run_stream` post-stream pipeline wrapped in `try/except` that emits `stream_postprocess_error`; final `yield {"type":"result"...}` is OUTSIDE the guarded block, so the consumer ALWAYS receives a result event even if the pipeline crashes.
  - **R11** — `Runner.install_signal_handlers()` opt-in helper. Registers SIGTERM/SIGINT via `loop.add_signal_handler`; emits `runner_signal_received` + calls `aclose()`. Catches `NotImplementedError` on Windows.
  - **R13** — `_TTLStore.values()/.items()` return `list(...)` snapshots so a future async-lock migration won't race purge against iteration.
  - **R14** — `Runner.pre_emit_append: bool = False` (write-ahead variant of conversation_store append). Append body extracted to a single `_append_to_store(phase=…)` helper.
- mcp pin bumped: `mcp>=1.27,<2` (RFC 8707 OAuth + StreamableHTTP timeout).
- New `narration_dropped`, `stream_postprocess_error`, `runner_signal_received`, `runner_shutdown_error`, `runner_signal_install_skipped`, `conversation_store_error` events.

### Changed

- `Runner` constructor adds `pre_emit_append: bool = False`. Default behavior unchanged.

### Documentation

- `capabilities.py` module docstring + `task_tracker()` factory warn about MCP stdio one-client-per-server bottleneck under multi-tenant fan-out. HTTP variant deferred until second-consumer trigger.

---

## [0.17.0]

Internal milestone (no published artifact). See git log for details.

---

## [0.15.0] — last anaconda.org publish

Tag at which the anaconda.org channel was last updated. Drift from 0.15.0 to 0.17.1 corresponds to PR #168 (P1+P2 robustness) plus the eval-set work in fi-core 0.24.x.

[Unreleased]: https://github.com/BernardUriza/free-intelligence/compare/fi-runner-v0.17.1...HEAD
[0.17.1]: https://github.com/BernardUriza/free-intelligence/releases/tag/fi-runner-v0.17.1
[0.17.0]: internal
[0.15.0]: https://anaconda.org/bernardurizaorozco/fi-runner/0.15.0

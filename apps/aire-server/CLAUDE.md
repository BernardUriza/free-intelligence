# AIRE — context for agents

**A**rtificial **I**ntelligence **R**eflector **E**nvelope. An HTTP server that wraps
the Claude Agent SDK and mirrors each session's transcript to Postgres.

**Since 2026-10-08 this directory is `apps/aire-server` inside the
free-intelligence monorepo** (the standalone `BernardUriza/aire-server` repo is
archived; its issue numbers cited below still resolve there). The workflows live
at the monorepo root, prefixed: `aire-server-ci-front.yml`,
`aire-server-deploy-front.yml`, `aire-server-deploy-server.yml`,
`aire-server-costwatch.yml`. The droplet checks out only this directory's
`server/` cone and keeps `/opt/aire/server` as a symlink into it.

**This is a MONOREPO** (backlog #20, 2026-07-20): `server/` is the daemon — the
pen, role `aire`, deployed to the DigitalOcean droplet by
`aire-server-deploy-server.yml`; `front/` is the waiter — read-only, role
`aire_reader`, Next.js SSR on Azure Container Apps, deployed by its own
path-filtered workflow. One repo, still two deployments and two credentials:
the CQRS wall is credential-and-pipeline, not folder. **The front NEVER rides
to the droplet**: the body clones partial+sparse and materializes `server/`
only (Bernard's law, 2026-07-20). And **`aire` is a reserved project name** —
AIRE is the structure that contains conversations, never a project itself
(enforced in `server/aire/names.py`). Everything below this line describes the
SERVER half; the front's law rides in
`front/.claude/rules/read-only-waiter.md`.

The story — the Mecano song, the EC-GPS blueprint, the log-is-truth science — lives in
[`server/docs/genesis.md`](server/docs/genesis.md); the competitive pitch in
[`server/docs/thesis.md`](server/docs/thesis.md). This file is only what an agent needs to ACT.

**The litmus test for every design decision** (from the genesis):

> *Does this give the agent a body back? Then no.*

Everything below was **verified against the source code of the installed SDK**
(`claude-agent-sdk` 0.2.116) or by observing the running system — never against
memory. To contradict anything here, verify it first the same way.

## The decisions, already made

1. **AIRE is a SERVICE, not a library.** You don't import it: you call it over HTTP.
   The SDK lives in one place, the Postgres credentials live in one place, any
   language can talk to it.
0. **THE DAEMON HAS NO FACE — it never returns HTML. Not one byte, not ever.**
   Bernard's settled conclusion (re-affirmed 2026-07-14 after an SSR page briefly
   shipped here and scared him — that surface was reverted the same hour). The old
   "the server is the interface / streaming SSR" thesis is DEAD in this repo: the
   daemon's only mouths are `/health` (JSON), the message endpoint (SSE events),
   and — since 2026-08-07 (backlog #30) — the gateway door (`/v1/*`), which only
   relays Anthropic's own JSON/SSE byte-for-byte and never renders anything. Its
   mirror stores the request as a DELTA since #41 — the last message plus a
   fingerprint into `aire_gateway_blob` — because a stateless API means the caller
   re-sends the whole conversation on every turn, and storing it again beside the
   rows that already held it made the request half 8x the response half.
   **Every human-facing view — live or stored — lives in [`front/`](front/)**
   (this monorepo's other half, live on Container Apps), which may render the
   daemon's SSE stream however it wants. Do not re-propose SSR-from-the-daemon
   (Art. 7).
0b. **The gateway door is auth-pass-through EXCEPT for an invited key** (2026-08-11,
   backlog #32). A caller carrying their own Anthropic credential is relayed and
   AIRE spends nothing on them. An invited key has no credential by construction —
   that is what being invited means — so for those callers AIRE lends its OWN
   (`aire/lending.py`) and prices the turn from tokens (`aire/pricing.py` +
   `prices.json`), because Anthropic reports tokens and a ceiling needs dollars.
   **The lent credential has its own named slot, and it is the METERED key**
   (`AIRE_LEND_API_KEY`) since 2026-08-22 — verified on the box with a real
   invited turn that relayed and banked $0.00005 against its own ceiling.
   `AIRE_LEND_OAUTH_TOKEN` remains as a fallback in code that provisioning no
   longer fills. Until that day AIRE lent the engine's own OAuth, so an invited
   key burning the weekly pool **starved the engine too**; a metered key has no
   pool to burn and is revocable without touching the subscription. It is its
   OWN key, not the rotor's slot 3 — they shared one for a few hours, until the
   evening that key had to be revoked and revoking it would have disarmed the
   failover too. Two facts to keep before touching this: the slot is what makes the
   value *chosen* — lending switches off by clearing one variable while the
   engine keeps dispatching — and an OAuth token, if one is ever lent again, is
   refused by `/v1/messages` unless `anthropic-beta: oauth-2025-04-20` rides
   with it, appended to whatever betas the caller sent.
2. **One database, one `project_key` per project.** The SDK's `SessionKey` already
   carries `project_key`; its docstring says *"Multi-tenant deployments should set this."*
3. **The memory (transcript) goes to Postgres. The work does NOT go to git — AIRE
   doesn't touch git.** Not yet: AIRE is not defined as a code agent. EC-GPS never
   used git either — artifacts were downloaded by hand for analysis, and **at this
   level that is the design, not a gap.** If git ever enters, it enters as a **tool
   configured FROM OUTSIDE, at the user layer** — an MCP wired in via the API with the
   *user's own account* (personal or work), never as an identity baked into the server.
4. **The container stores nothing.** `CLAUDE_CONFIG_DIR=/tmp`.
5. **The `server/` half is WRITE-ONLY toward the database.** Every read —
   rendering, analytics, dashboards, session browsing — lives in
   [`front/`](front/) (the PHP of EC-GPS, Next.js SSR,
   [live](https://aire.bernarduriza.com);
   backlog #15, merged here by #20). Its `/claude` view is the one Bernard
   asked for: a link per folder → its sessions → the transcript rendered as
   Claude Code reads. The sanctioned exceptions here are the SDK's
   `session_store.load()` for resume (the agent reading its own memory) and the
   device roster the socket must enforce. Full law:
   [`.claude/rules/write-only-daemon.md`](.claude/rules/write-only-daemon.md).
   **The one thing the front makes THIS repo's problem:** the reader (`aire_reader`,
   `GRANT SELECT` only) sees *future* tables through
   `ALTER DEFAULT PRIVILEGES FOR ROLE aire`. So the engine must create
   `claude_session_store` **as `aire`** — as any other role, and the console goes
   blind to it. (The console itself is now behind HTTP Basic and connects with a
   credential that cannot write; the daemon keeps the pen alone.)

## Reuse, don't rewrite

- **The Postgres store**: copied from the SDK's official
  `examples/session_stores/postgres_session_store.py` → [`aire/store.py`](server/aire/store.py)
  (two marked adaptations: uuid-dedup in `append()`, lazy-asyncpg factory).
  **Conformance suite green** (2026-07-13): all contracts of
  `claude_agent_sdk.testing.run_session_store_conformance` passed against local
  Postgres.
- **The HTTP server pattern**: `claude_agent_sdk/hosting/` in
  [claude-cookbooks](https://github.com/anthropics/claude-cookbooks) is the reference
  (FastAPI + SSE + Bearer auth). AIRE opens the axis the cookbook
  lacks — `POST /projects/{project}/sessions/{session}/messages`, which lives in
  [`aire/messages.py`](server/aire/messages.py); `server.py` is only the wiring —
  (the cookbook hardcodes one project, `cwd="/app"`). Names map to SDK UUIDs via
  `uuid5` ([`aire/keys.py`](server/aire/keys.py)) — no mapping table.

## Verified SDK facts (don't re-discover them)

- **`session_id` CAN be set.** `subprocess_cli.py:355` → `cmd.extend(["--session-id", ...])`.
  **No mapping table needed** from external id to SDK id.
- **`session_store` and `enable_file_checkpointing` are INCOMPATIBLE.** The SDK raises
  `ValueError` (`session_store_validation.py`): *"checkpoints are local-disk only and
  would diverge from the mirrored transcript."* → **No `rewind_files()`. The workdir is
  scratch; artifacts worth keeping are fetched by hand (decision #3).** The day git
  exists as a user-layer MCP, branches would take that role — not yet.
- **`session_store` is a mirror, not a replacement.** The subprocess keeps writing the
  JSONL to disk; the adapter receives **a secondary copy**. On resume, the SDK loads
  from the store and materializes it into a temp dir with `CLAUDE_CONFIG_DIR`.
- **`session_store_flush='eager'`** writes each entry immediately → no loss window if
  the container dies. `'batched'` is faster but can lose.
- **`continue_conversation` + `session_store` requires `list_sessions()`** implemented.
- **Only `append()` and `load()` are mandatory** in the Protocol; the other four are
  optional and the SDK probes them at runtime.
- **There are two distinct memories**: `SessionStore` (raw transcript) and the
  **Memory Tool** (`memory_20250818`, distilled facts, client-side → your same database).
- **`SandboxSettings` confines ONLY bash, NOT `Read`/`Grep`/`Write`** — verified in
  the SDK source 2026-07-20, correcting the earlier claim here. Its own docstring:
  *"Filesystem read restrictions: Use Read deny rules … not these sandbox settings."*
  The real filesystem cage for an agent is the **`can_use_tool`** callback (a
  per-tool allow/deny gate) or permission deny rules — wired in `engine/cage.py`,
  scoping every file tool to the session's casita.
- **`Stop` hook** → where end-of-job actions go. (The old `git commit && push` idea is
  parked until git exists as a user-layer MCP — see backlog #12; today: nothing.)
- **`max_budget_usd` caps the CLIENT, NOT the query** — measured 2026-07-20 on the
  droplet, contradicting the obvious reading. A pooled `ClaudeSDKClient` that reaches
  the ceiling is **poisoned**: every later turn dies instantly with an EMPTY `result`
  (0 output tokens, no tool calls, the same cost echoed back) and **no error event**,
  so a cut turn is indistinguishable from success. Dropping the pool revives it.
  Backlog #23. **Since 2026-09-03 only a METERED client is born with the cap**
  (`slot.metered` at `_client_for`): an OAuth client's dollars are nominal,
  and cutting it at $1 every ~3 crisis turns only bought a cache-creation per
  rebirth. The ledger's recognition of the cut is metered-only too — both ends.
- **`permission_mode="bypassPermissions"` is REFUSED when the process runs as root**
  (the same guard as the CLI's `--dangerously-skip-permissions`), and the daemon runs
  as root: it made every `mode=agent` turn die with `ProcessError` exit 1 while
  `mode=complete` stayed green — a defect invisible to `/health`. `acceptEdits` is the
  mode that works, and it honours `allowed_tools`, which bypass left decorative.
- **A session name that is already a UUID must be honoured verbatim** (`keys.py`), and a
  project may name an EXISTING casita (128-char allowlist). That is what lets the AIRE
  door continue a session the CLI started: same `cwd` → same `project_key` → the store
  finds the memory. **One memory, two doors** — verified live 2026-07-20.
- **Claude Code is a first-class gateway client** (verified 2026-08-07 against the
  published [gateway protocol](https://code.claude.com/docs/en/llm-gateway-protocol)):
  `ANTHROPIC_BASE_URL` points it at any Anthropic-format endpoint; only
  `POST /v1/messages` is required; `anthropic-beta` must be forwarded verbatim
  (never allowlisted); error bodies must relay unwrapped (the CLI pattern-matches
  their wording to auto-retry); a 300s byte watchdog counts SSE pings, so a proxy
  that buffers or swallows them aborts streams mid-thinking. That contract is what
  the **gateway door** (`aire/gateway.py`, backlog #30) implements — a third door,
  auth-pass-through, mirrored to `aire_gateway_log` (created as `aire`, so the
  reader sees it). The SDK spawns the CLI with an env inherited from `os.environ`
  (`subprocess_cli.py:431`), so `engine/options.py` pins every spawned CLI's
  `ANTHROPIC_BASE_URL` to `api.anthropic.com` — the gateway can never recurse.
- **A burned weekly pool returns a LYING SUCCESS, not an error** — measured live
  2026-08-07: result text "You've hit your weekly limit · resets …", usage all
  zeros, `total_cost_usd: 0`. Same family as the #23 budget lie. The engine's
  credential rotor (`engine/credentials.py` + `turn.py`, backlog #31) detects it
  (phrase AND zero usage, both required), logs `CREDENTIAL-EXHAUSTED`, rotates
  `primary → backup → metered API key` with a 1h cooldown, and emits a real
  `credentials_exhausted` error when all slots are dry. The API-key slot works
  headless: `ANTHROPIC_API_KEY` set + `CLAUDE_CODE_OAUTH_TOKEN=""` dispatches
  with no interactive approval. Backup slots activate the moment their env vars
  appear in `/etc/aire/env`; two OAuth tokens from the SAME account share one
  pool — a same-account backup is a placebo.

- **Guards are observational, and their detectors are VENDORED** (2026-08-22,
  backlog #42). A turn may name a vetted guard (`{"guards":["antidrift"]}`) and
  gets a `guards` SSE event after `result`. AIRE streams `text` as it arrives, so
  a guard's `text_override`/`retry` cannot act on bytes the caller already read:
  they are REPORTED under `unenforced`, never applied — a net whose findings
  vanish is worse than no net. Guards are built at the DOOR before a dollar is
  spent, are NOT part of `TurnSpec` (which binds the pooled client — a guard does
  not touch the SDK), and `background` + `guards` is a 422 (a detached turn has
  no stream to carry findings). The persona detectors are copied, not imported
  (`engine/guards/detect.py`), for decision #1's reason: fi-core is not on PyPI and
  the droplet must not depend on a repo another agent edits. Their patterns live
  in `prompts/drift-patterns.json` as content, hot-reloaded by mtime.

- **A second backend rides the `agent_sdk` frontier without the engine learning
  its name** (2026-09-17, backlog #49). `TurnSpec.provider` is `"claude"` or a
  name from `AIRE_ACP_AGENTS`; `backend_for(provider).build_options(Birth)` and
  `SDKClient(provider, …)` are the whole seam. The ACP backend (`agent_sdk/acp.py`)
  speaks Agent Client Protocol over stdio to any registered agent and feeds
  `drain.py` classes with the SDK's names — drain never changed. Three facts
  measured against the real thing: ACP has NO session store (AIRE mirrors every
  update itself, `acp_mirror.py`, and maps AIRE's `uuid5` session to the id the
  agent minted — the one mapping table the native path never needed); ACP has NO
  system prompt (the agent reads its own context files from the casita `cwd`);
  and `claude-code-acp` reports `usage: None`, so an ACP turn banks $0 unless the
  agent sends a `usage_update` with a cost. Memory survives a rebind on a warm box
  (`session/load`, verified); on a cold box the agent has nothing to load and a
  fresh session opens LOUDLY (`ACP-RESUME-LOST`) — re-priming from the mirror is
  #49's next step. Not deployed as a consumer: the droplet has no node and 162 MB
  free; `claude-code-acp` costs ~90 MB of node beside the `claude` it spawns.

- **A third backend, Codex on the ChatGPT plan** (2026-10-26, backlog #52).
  `provider: "codex"` exists only where `AIRE_CODEX_COMMAND` names the binary;
  `agent_sdk/codex.py` runs ONE `codex exec --json` process per turn
  (`exec resume <thread>` after the first, `-m` on every call because a resume
  without it falls back to the plan's default weights and says so), mirrors every
  event through `acp_mirror` and maps the AIRE session to the Codex thread there.
  Measured facts: the ACP adapter (`codex-acp` 0.16.0, codex-core 0.137) is too old
  for `gpt-6-astra` — the backend refuses it — while `codex exec` 0.164 answers,
  and that is the road the official `@openai/codex-sdk` drives underneath; a
  cold resume says `no rollout found` on stderr with exit 1 and no stdout, so the
  backend reopens fresh LOUDLY (`CODEX-RESUME-LOST`); the message arrives whole
  (`item.completed`), never as deltas. **The box is the droplet, and the CLI is
  never used directly** — Bernard, 2026-10-28: *"AIRE SOLO VIVE EN EL DROPLET"*
  (it ran on his Mac as a launchd agent for two days; that door is gone). The
  binary is the native `linux-x64` build at `/opt/aire-codex` (no node on a 512 MB
  box), laid down by `remote-bootstrap.sh install_codex`; the plan seat is
  `/root/.codex/auth.json`, copied from a `codex login` done on the Mac (#52).
  **The casita persona reaches Codex as `AGENTS.md`**: Claude reads the casita's
  `CLAUDE.md`, Codex does not, so `agent_sdk/codex_persona.py` materializes
  `casita_prompt(cwd)` into `<casita>/AGENTS.md` before every turn (rewritten only
  when it changed, removed when the casita has no prompt) and the process runs with
  `project_doc_max_bytes=1 MiB` so a long persona is never truncated at Codex's
  32 KiB default. A persona that only ever lived in `CLAUDE.md` was silently
  ignored by the Codex backend until 2026-10-28 (og118's Astra element found it).

- **Credentials are `provider × access_mode`, one rotor for both providers**
  (2026-10-27, backlog #53). Every backend names the chain it rides
  (`CREDENTIALS = "claude" | "codex"`); a slot is `provider/access_mode/label`
  (`claude/oauth/primary`, `codex/apikey/fallback`) and `slot.metered` is the
  only money question (`apikey` bills the card, `oauth` is a plan seat). Codex's
  rows are armed by `CODEX_HOME` (the plan seat, `/root/.codex` in `/etc/aire/env`),
  `CODEX_HOME_BACKUP` and `CODEX_API_KEY_FALLBACK`. Measured against codex-cli
  0.164.0 with a bogus key: `codex exec` IGNORES `OPENAI_API_KEY` (no bearer
  sent) and honours `CODEX_API_KEY`, which wins over the plan's `auth.json` in
  the same `CODEX_HOME` — so a failover keeps the thread. A Codex limit is not a
  lying success: it is `turn.failed`, whose message rides `TurnResult.error`
  (never text) and burns the slot through the same `limit_hit`. Codex reports
  tokens only, so the backend prices them at OpenAI list (`pricing.openai_usd`;
  `prices.json` carries the gpt-6 family, the dearest row for a model it lacks;
  cumulative like the SDK's `total_cost_usd`): a plan turn now leaves an `aire_spend` row with
  `metered=false`, a fallback turn a real one. `/health` reports
  `credential_failover_<provider>` for each provider the box arms.

- **A turn has two clocks, and a turn that leaves dirty takes its client with it**
  (2026-12-05, `engine/deadline.py`). Silence, never duration: `bounded` gives the
  backend `AIRE_TURN_IDLE_S` (900) between two messages, so a book that runs an
  hour is untouched and a hung `claude` or `codex` process ends as a real
  `turn_stalled` error instead of holding its session lock and one of the two RAM
  slots until the next restart. Birth gets `AIRE_SPAWN_TIMEOUT_S` (120), because
  the client spawns under the pool's guard. Any turn that exits between `query`
  and its result (a stall, an exception, a caller that hung up) retires its
  client under a cancel shield: the pool is a cache, and a client still speaking
  the previous turn would hand that answer to the next one. The gated `/health`
  reports `slots_busy` and `oldest_turn_s`.

- **A deploy waits for the turns in flight, and a stop names the ones it cuts**
  (2026-12-05). `scripts/drain.sh` runs on the box before the restart and polls
  `slots_busy` for up to `AIRE_DRAIN_WAIT_S` (180). The unit stops with
  `--timeout-graceful-shutdown 20` so the app's shutdown actually runs
  (`deps.shut_down`): it appends `TURN-CUT <project>/<session>` for every
  background turn still running and closes the pool so each client flushes its
  transcript. A background turn's `status` reads `running: false` after a
  restart whether it finished or was cut; the log line is what tells them apart.

- **The rotor reads the provider's label before its wording** (2026-12-05,
  `engine/envelope.py`). The SDK names a failure itself: `AssistantMessage.error`
  (`authentication_failed`, `billing_error`, `rate_limit`, `invalid_request`,
  `server_error`, `unknown`), `ResultMessage.api_error_status`, and a
  `RateLimitEvent` whose `rejected` status carries `resets_at`. Verified present
  in the box's SDK 0.2.123 (bundled CLI 2.1.215). A labelled error message never
  streams as `text`: its sentence rides `TurnResult.error` and the labels ride
  `TurnResult.fault`. A credential label on a turn that spent nothing cools the
  slot (until `resets_at` when the provider said) and retries on the next one;
  any other labelled failure reaches the caller as a `provider_error` frame
  after the result. `LIMIT_PHRASE` stays as the fallback. Not yet observed
  live: which label each real limit carries.

- **Armed is not alive** (2026-12-05, `aire/probe.py`). `/health` lists the rotor
  slots whose env var is set; `POST /credentials/probe` (owner token only) asks
  each one of its provider and answers `alive`, `limited` (429, a pool that
  refills), `dead`, `unreachable` or `unprobed`. A Claude slot sends a one-token
  message, since a key with no credit only fails there; a Codex key lists
  models; a Codex plan seat has no cheap HTTP probe and says so. It reports and
  never moves the rotor. Costwatch runs it nightly and goes red on any `dead`.

## Discarded routes (don't re-propose them)

- **Ephemeral VM with SSH** (the original `air-lite`): the Agent SDK reinvented with
  `boto3` + `paramiko`. Dead.
- **Persistent VM ("never terminate")**: reinvents git as storage and pays 24/7 rent
  for a disk that is a single point of failure. Dead.
- **Managed Agents** (Anthropic's hosted offering): the memory lives on their side, no
  `session_store`, not ZDR-eligible, charges $0.08/session-hour on top of tokens. Dead
  for this use case.
- **Adopting Agno**: its `ClaudeAgent` doesn't pass `session_store` (verified: 0
  occurrences) and maps sessions in an in-RAM `Dict` → loses `resume` on restart.
- **Adopting ArcReel**: AGPL-3.0 (viral) and its `DbSessionStore` is an internal lib,
  not a callable service.
- **Azure for the droplet**: the whole burstable B-series was blocked at subscription
  level (28 attempts, 7 regions). The daemon lives on DigitalOcean — budget law in
  [`.claude/rules/do-budget.md`](.claude/rules/do-budget.md).

## How to work here

- **English only.** Every byte committed to this repo is written in English — see
  [`.claude/rules/english-only.md`](.claude/rules/english-only.md).
- **The log is the truth.** Touching memory or rendering? Read
  [`.claude/rules/log-is-the-truth.md`](.claude/rules/log-is-the-truth.md) first.
- **The device verbs (MKDIR/ALLOW/REVOKE) and the whitelist** are a frozen
  contract with a persistence model — see
  [`.claude/rules/device-verb-protocol.md`](.claude/rules/device-verb-protocol.md).
- **No `.py`/`.sh`/`.yml` file over 30 lines** — the thirty-line law, specific to
  this repo: [`.claude/rules/thirty-line-law.md`](.claude/rules/thirty-line-law.md).
- **NEVER drive the daemon by SSH — reaching for it means an endpoint is
  missing, so build the endpoint and use it.** SSH may operate the body (and it
  is Bernard's own terminal door); it is never how an agent talks to the brain:
  [`.claude/rules/ssh-is-a-missing-endpoint.md`](.claude/rules/ssh-is-a-missing-endpoint.md).
- **Verify against the code, not the docs and not your memory.** This repo already
  produced three false claims that only source code disproved.
- **Bernard distinguishes learning from building.** When he is understanding something,
  don't rush ahead writing code: you would be stealing it from him. The droplet is
  deliberately his Linux curriculum — show the raw surface (SSH, `systemctl`,
  `journalctl`), don't wrap it away. Ask if it isn't obvious which mode is active.
- **What's built vs what's next**: the honest status table is in the
  [README](README.md#status--honest); the roadmap is
  [`.claude/backlog/`](.claude/backlog/README.md).

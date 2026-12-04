# FRAMEWORK-CENTRALIZE-1: diez funcionalidades que hoy viven en los consumidores y deberían subir al framework

Status: Done (2026-12-04). Las diez están en su destino; ver «Resultado» al final.
Proposed: 2026-12-03 por Claude, a pedido de Bernard («o incluso fi-calendar»)

## Método

Cuatro investigadores leyeron en paralelo el framework (fi-core, fi-runner, `@free-intelligence/core`,
`fi-glass/calendar`, fi-php) y tres grupos de consumidores:

- og118, server-bot y aire-server;
- FERCEA;
- Ferboli y aurity.

Después Claude volvió a abrir, el 3-dic entre 22:02 y 22:04, la evidencia de cada fila marcada ✅. Lo
marcado *H* es hipótesis: lo reportó un investigador pero aquí no se releyó.

**Quién consume el framework de verdad:**

| Consumidor | Qué usa del framework |
|---|---|
| og118 (server y web) | fi_runner, fi_core, fi-glass, core |
| server-bot | fi_core, fi_runner |
| FERCEA | fi-glass 1.16.4, core 1.16.4, fi-php 0.5.0 |
| aurity | fi-glass y core por `workspace:*` (verificado en `aurity/package.json`) |
| aire-server | **nada, por decisión**: `aire-server/CLAUDE.md:199` dice que el droplet no depende de un repo que otro agente edita. Lo de aire cuenta como evidencia de la necesidad, pero no se migra hasta que fi-core se instale como paquete publicado |
| Ferboli Móvil y ferboli-catalogo | **nada** (verificado: 0 coincidencias en `package.json` y 0 imports). Sirven como evidencia de la necesidad; para migrarlos primero habría que adoptar el framework |

Rutas relativas a `apps/`. Abreviaturas: `FC` = `clientes/fercea-sitio/plugin/fercea`, `core` =
`packages/free-intelligence-core/src`.

## Tabla priorizada

| # | Funcionalidad y comportamiento común | Consumidores y evidencia | Qué existe hoy en el framework | Destino y por qué | Contrato mínimo | Qué duplicación desaparece | Complejidad y riesgo | Migración y verificación |
|---|---|---|---|---|---|---|---|---|
| 1 | **Verificar un bearer fijo.** Comparación en tiempo constante del header `Authorization` contra uno o varios tokens; qué pasa si no hay token configurado | ✅ og118 `server/deps.py:_bearer_dep`, `server/mcp_background.py:_authorized` · ✅ server-bot `persona_runner/api/mcp_http.py:_authorized` (idéntico línea por línea al de og118), `persona_runner/core/auth.py:check_auth`, `persona_gateway/invite_server.py:278` · ✅ aire `server/aire/bearer.py:accepted` (bloqueado) | Parcial: `fi_runner/auth` trae `Auth0Validator`, `make_auth_dependency` y `legacy_principal`, pero no un bearer fijo | **fi_runner.auth**: la autenticación del borde ya vive ahí y depende de FastAPI como extra | `bearer_matches(header, tokens) -> bool`, que compara **bytes**; `static_bearer_dependency(tokens, when_unset="open"\|"refuse") -> Depends[Principal]` | 6 copias en 2 consumidores, más la de aire. Corrige un bug latente: `compare_digest` sobre `str` lanza `TypeError` con un token no-ASCII y responde 500 en vez de 401 (aire lo documentó en `bearer.py:46`; og118 y server-bot siguen comparando `str`) | Baja. Riesgo: cambiar el código de respuesta cuando falta el token. Por eso `when_unset` es parámetro: og118 deja pasar en local y persona_runner responde 503 | Tests de tabla para header ausente, prefijo incorrecto, token incorrecto, no-ASCII → 401 (no 500) y varios tokens. Los tests actuales de og118 y server-bot pasan sin tocarse. `grep -rn "compare_digest" og118/server server-bot` queda solo en el helper |
| 2 | **Motor de disponibilidad en PHP.** Aritmética de horas, intervalos, resolver un día, generar slots, validar el horario | ✅ FERCEA `FC/src/Scheduling/Mirror/{validation,day,slots}.php`: 43 funciones `fercea_*`, una por cada función homónima de `core/availability/*.ts` · ✅ 157 casos de paridad en `fercea-sitio/scripts/parity/` (33 + 88 de disponibilidad, 36 de membresía) · ✅ `FC/src/Memberships/Domain/Membership.php` copia `core/membership/term.ts` · lado TS: FERCEA y aurity (`components/admin/clinics/DoctorDetailModal.tsx` usa `AvailabilityEditor`) | Completo en TS (`core/availability`, `core/membership`). En PHP no existe: fi-php solo trae Csv, Form, Html, Mail y Persistence | **fi-php `FreeIntelligence\Availability` y `FreeIntelligence\Membership`**: es la misma regla en otro lenguaje, y fi-php es el framework PHP de los sitios WordPress | Espejo con **los nombres de core** (`generateSlots`, `resolveDay`, `validateAvailability`, `membershipTerm`…). Los vectores de paridad los publica core (p. ej. `contracts/availability-vectors/`) y los lee fi-php | Desaparecen 43 funciones y una clase de dominio del cliente. La paridad deja de ser un trabajo de FERCEA y pasa a ser contrato del framework, gratis para el próximo sitio clínico en WordPress | Media. Hoy hay un solo consumidor PHP: se justifica porque la regla es del framework y FERCEA ya paga la paridad a mano. Riesgo: que la versión de fi-php (0.x) quede detrás del lockstep 1.16 de core; los vectores llevan la versión de core | Ver candidata desarrollada A |
| 3 | **Servidor MCP por HTTP sin estado.** JSON-RPC con `initialize`, `tools/list`, `tools/call`, `ping`; una notificación responde 202 | ✅ og118 `server/mcp_background.py` (`_rpc_result`, `_rpc_error`, `mcp_endpoint`), `server/mcp_files.py:mcp_endpoint` · ✅ server-bot `persona_runner/api/mcp_http.py` (`_rpc_result`, `_rpc_error`, `_serve`, `mcp_endpoint`) · *H* los envoltorios `_text`/`_error` se repiten también en `persona_runner/mcp_tools/shared.py` y en aire `engine/memory_tool.py` | No existe. fi_runner solo tiene el lado cliente (`MCPServerSpec`); los MCP de fi_core usan FastMCP por stdio | **fi_runner** (`fi_runner.mcp_http`): fi_runner es la frontera del turno y ya define cómo se montan los MCP | `McpTool(name, description, input_schema, handler)`, `handle_jsonrpc(body, tools, server_info) -> dict \| None`, `text_result`/`error_result`, `mcp_route(resolve_tools, authorize)` para FastAPI | 3 implementaciones del protocolo en 2 consumidores, más los envoltorios de resultado | Media. Riesgo: la versión del protocolo MCP y los códigos JSON-RPC; se cubre con vectores. La lista de tools y cómo se identifica al llamador (cápsula firmada en og118, casita en server-bot) se quedan en cada consumidor | Ver candidata desarrollada B |
| 4 | **Recortar el historial que manda el cliente antes de reproducirlo** (roles permitidos, presupuesto empezando por lo más nuevo, salida cronológica) | ✅ og118 `server/external_engine.py:90 cap_history`, cuyo docstring dice que imita `sanitize_history` · ✅ server-bot `persona_runner/engine/framing.py:42 fold_history` | **Completo**: `fi_runner/conversation.py:142 sanitize_history` + `render_transcript` | **Adoptarlo**; no hay nada que extraer | El existente | 2 copias. Además el texto envoltorio `<conversation_so_far>` es un prompt inline y debe ir a un archivo `.md` | Baja. Riesgo: que el presupuesto sea distinto; se compara con la misma entrada | Test de caracterización con 3 historiales reales: misma salida antes y después; luego borrar `cap_history` y `fold_history` |
| 5 | **Tokens firmados con HMAC, caducidad y propósito** (base64url, comparación en tiempo constante) | ✅ FERCEA `FC/src/Scheduling/WordPress/functions-link.php` (`fercea_b64url`, `fercea_appointment_token`) y `FC/src/Account/Domain/Seal.php` (`sign`, `read` y su propio `base64` privado): **dos veces dentro del mismo cliente** · ✅ og118 `server/background_jobs.py:130 sign_capsule`, `:150 verify_capsule` · ✅ aire `server/aire/access.py:45 _sign`, `:51 _valid` (bloqueado) · *H* Ferboli Móvil firma con JWT (`app/api/share-link/route.ts`) | No existe. `fi_core/audit.py` usa HMAC solo para seudónimos | **fi_core** (Python, sin dependencias) y **fi-php `FreeIntelligence\Security\SignedToken`** (PHP), con el mismo formato en los dos | `sign(payload: dict, key, expires_at, purpose) -> str`; `verify(token, key, purpose, now) -> dict \| None` | 2 en PHP y 1 en Python (2 con aire) | Baja-media. Riesgo: cambiar el formato invalida los links ya enviados (las citas de FERCEA). Hay que aceptar el formato viejo hasta que caduque el último link | Vectores compartidos firma ↔ verificación entre PHP y Python; un link de cita emitido antes de la migración sigue abriendo |
| 6 | **Cliente de los turn jobs de persona-runner** (`POST /v1/turn/jobs`, seguir `/events`, long-poll del resultado, deduplicar por `job_id`) | ✅ og118 `server/external_engine.py` (`_submit`, `_tail_events`, `_poll_result`) · *H* server-bot `persona_core/runner/agent_client.py:AgentRunnerClient` (`chat`, `_await_turn_job`) | No existe (fi_runner solo tiene `AIREBackend`) | **fi_runner**: es un backend más del Runner | `TurnJobClient(base_url, token).run(turn) -> AsyncIterator[AgentStreamEvent]` | 2 clientes del mismo protocolo | Media-alta. El `deferred` de og118 y el failover `RunnerDownError` del gateway se quedan en cada consumidor | Contra un persona-runner de prueba: mismos eventos y mismo resultado; probar con un turno real en app.og118.ai |
| 7 | **Limitador por ventana o cubeta** que responde 429 con `Retry-After` | ✅ FERCEA `FC/src/Shared/Access/rate-limit.php:6 fercea_account_rate_limit_allows`, `FC/src/Scheduling/WordPress/rest.php:337 fercea_rate_limit_allows`, `FC/src/Shared/Http/request.php:9 fercea_client_ip` · ✅ ferboli-catalogo `includes/quote-rest.php:223 ferboli_client_ip`, `:229 ferboli_rate_limit_allows` (mismo mecanismo: transient con llave md5 y reset por «generación»; **no consume fi-php**) · *H* og118 `server/voice_quota.py`; aire `listen/guards.py:Bucket` | No existe. fi-php tiene `RowMutex` pero no un limitador | **fi-php `RateLimit`** sobre una interfaz de almacén, con adaptador de transients de WordPress. En Python, *H* `fi_core.ratelimit` | `WindowCounter(store, clock).allows(key, max, window) -> bool`; `clientIp()` solo con REMOTE_ADDR | 2 en FERCEA (más el lockout de login) y 1 en ferboli-catalogo, si lo adopta | Baja. Riesgo: ninguno de comportamiento si la llave y la ventana se conservan | Prueba con `FixedClock`; smoke de FERCEA (reserva → la sexta reserva da 429) |
| 8 | **Parser SSE en Python** (separar frames, `data:` en varias líneas) | ✅ og118 `server/external_engine.py:_sse_blocks` · ✅ `packages/fi-runner/fi_runner/backends/aire.py:346` (dentro del propio framework) · *H* aire: 3 copias, más `front/apps/aire.ts:parseSse`, que se rompería con un `data:` partido | Solo en TS: `core/agent/sse.ts:takeSseFrames`, con fixtures | **fi_runner** (`fi_runner.sse.iter_frames`): es el dueño del contrato de stream | `iter_frames(chunks) -> Iterator[SseFrame]`, validado con **los mismos fixtures** que ya usan core y Swift | 2 copias activas (y 4 bloqueadas en aire) | Baja | Correr los fixtures de `core` contra el parser Python; los tests de og118 pasan |
| 9 | **Zona de la clínica y fechas en es-MX** (leer y mostrar en la hora de la clínica, mes capitalizado, fecha larga) | ✅ FERCEA TS `FC/app/booking/dates.ts`, `FC/app/account/format.ts`, `FC/app/front-desk/format.ts`; PHP `FC/src/Shared/Time/time.php` · ✅ aurity `lib/temporal.ts:31 getClinicTimeZone` · *H* unos 75 lugares con locale `es` en aurity · *H* Ferboli Móvil `formatDateHandler` | Parcial: `core/availability/time.ts:calendarDateIn` y `fi-glass/calendar` (`wallClock`, `fromWallClock`). No hay formateador ni resolvedor de la zona de la clínica | **`@free-intelligence/core`**: funciones puras sin React, junto a `calendarDateIn` (la familia de fi-calendar). Lo visual que use `FiCalendar` se queda en fi-glass | `clinicZone(value?) -> string` (valida IANA, default `America/Mexico_City`); `formatClinicDate(instant, zone, style)` con estilos `long`/`short`/`month`/`time` | 4 módulos de formato en FERCEA, 1 resolvedor y muchos formatos sueltos en aurity | Baja-media. Riesgo: cambiar el texto visible; se cubre con snapshots de las cadenas | Snapshots de las cadenas antes y después; `test:zones` de FERCEA en tres zonas |
| 10 | **Ciclo de vida de la cita** (transiciones permitidas entre pending, confirmed, completed, cancelled, no_show y deshacer inasistencia) | ✅ FERCEA PHP `FC/src/Scheduling/Domain/AppointmentStatus.php:14 allowsTransitionTo`; la misma regla otra vez en TS: `FC/app/front-desk/AppointmentActions.tsx:12,23,24,29` (`alreadyPassed`, qué botón ve cada estado) y etiquetas en `FC/app/front-desk/types.ts:STATUSES` · *H* aurity `components/appointments/StatusLegend.tsx` | No existe: core no tiene módulo de citas | **`@free-intelligence/core/appointment`** (tabla de transiciones pura) con espejo en **fi-php** | `APPOINTMENT_TRANSITIONS`, `canTransition(from, to)`, `availableActions(status, start, now)` | Las dos copias PHP/TS de FERCEA dejan de poder divergir | Media. **Falta evidencia**: no se verificó que aurity tenga los mismos estados. Hasta confirmarlo, el beneficio es contra la deriva dentro de un solo cliente | Vectores de transición compartidos PHP/TS; los botones del front desk no cambian (prueba de componente por estado) |

### Verificadas pero más chicas (fuera del top 10)

- **Escritura atómica de archivos** (temporal + `os.replace`): 14 apariciones entre og118, server-bot y aire.
  Destino: `fi_core` (`atomic_write`). Es barata, pero el beneficio es menor.
- **`env_int` / `env_float`**: `fi_core/env.py` solo trae `env_flag`. *H* hay unas 40 llamadas sueltas a
  `int(os.getenv(...))`.
- **Reintento con backoff**: `fi_core/retry.py` existe y nadie lo importa (*H*). Falta un `retry_async(fn,
  is_transient, budget)`.
- **CSV de citas de FERCEA**: `fercea_csv_cell` (`admin-front-desk.php:51`) y el BOM escrito a mano
  (`:102`) reimplementan `FreeIntelligence\Csv\Csv`, que el mismo cliente ya usa en otros dos exports.
  Solo falta adoptarlo.
- **`estimatedEnd`** (`FC/app/account/format.ts:16`) repite `membershipTerm(...).end` de core. Solo falta
  adoptarlo.

## Las tres mejores, desarrolladas

### A · Bearer fijo en `fi_runner.auth` (#1)

**Por qué primero:** son seis copias, una de ellas idéntica línea por línea entre og118 y server-bot, y
hay un bug real de 500 contra 401. Es el cambio más chico del lote y deja lista la autorización que va a
usar la candidata B.

**Cambios en el framework (fi-runner):**

1. `fi_runner/auth/bearer.py`:
   - `bearer_matches(authorization: str | None, tokens: Iterable[str]) -> bool`. Exige el prefijo
     `Bearer `, compara en **bytes UTF-8** con `hmac.compare_digest` y acepta cualquiera de los tokens.
   - `static_bearer_dependency(tokens: Callable[[], list[str]], *, when_unset: Literal["open", "refuse"],
     principal: Callable[[], Principal] = legacy_principal)`. Responde 401 si el token no coincide; si no
     hay tokens, 503 con `refuse` y deja pasar con `open`.
2. Exportarlo desde `fi_runner/auth/__init__.py`.
3. Tests de tabla en `fi-runner/tests`.
4. Entrada en el CHANGELOG y release menor (0.28.0).

**Cambios en los consumidores:**

- og118:
  - `deps.py:_bearer_dep` pasa a `static_bearer_dependency(..., when_unset="open")`.
  - `mcp_background.py:_authorized` pasa a `bearer_matches`.
- server-bot:
  - `core/auth.py:check_auth` pasa a `when_unset="refuse"` (conserva su 503).
  - `api/mcp_http.py:_authorized` y `invite_server.py:278` pasan a `bearer_matches`.
- aire: no se toca mientras siga la política de no depender de fi-core.

**Orden:**

1. fi-runner, con sus tests.
2. og118: es el canario y su deploy se verifica en app.og118.ai.
3. server-bot.

**Criterios de aceptación:**

- Un token con `é` responde 401, no 500, en og118 y en server-bot. Se prueba con `curl` contra el
  servicio local.
- Las suites de og118 y de server-bot pasan sin modificar sus tests.
- `grep -rn "compare_digest" apps/og118/server apps/server-bot` da 0 fuera del helper, salvo las firmas
  HMAC (#5).
- En app.og118.ai el login sigue entrando con Auth0, y el modo bearer en local sigue abierto sin token.

### B · Disponibilidad y membresía en fi-php (#2), la familia de fi-calendar en PHP

**Por qué:** es la duplicación más grande del ecosistema: 43 funciones y una clase de dominio, con la
misma regla escrita en dos lenguajes. Hoy el costo de mantenerla lo paga un cliente: FERCEA regenera
`expected.json` con `generate-expected.mts` y corre `AvailabilityParityWithCoreTest` y
`DayParityWithCoreTest`. En el framework, cada cambio de `core/availability` rompería la paridad en el
mismo PR que lo causa, no semanas después dentro de un cliente.

**Cambios en el framework:**

1. **core** publica los vectores. Se mueven `cases.json`, `day-cases.json` y `membership-cases.json` y su
   generador a `free-intelligence-core/contracts/availability-vectors/`. El `expected.json` se regenera
   desde `src/` en CI. Hay que extender `scripts/dist-matches-src.mjs` para que también falle si los
   vectores esperados no son la salida de `src`.
2. **fi-php**:
   - Agrega `src/Availability/{Time,Intervals,Day,Slots,Validation}.php` y `src/Membership/Term.php`, con
     los nombres de core como métodos estáticos (regla de espejo: mismos nombres, ningún mapa de
     traducción).
   - El código sale de `FC/src/Scheduling/Mirror/*` y de `Membership.php`; se cambia el prefijo
     `fercea_`, no la lógica.
   - Un test de PHPUnit lee los vectores de core.
   - PHPStan max (ya corre en CI).
   - Release fi-php 0.6.0 con la etiqueta `fi-php-v0.6.0`.

**Cambios en FERCEA:**

- `composer.json`: fi-php `0.6.0`.
- Los llamadores de `fercea_generate_slots`, `fercea_resolve_day`, `fercea_validate_availability`, etc.
  pasan a `FreeIntelligence\Availability\*`.
- **Se borran** `src/Scheduling/Mirror/`, los dos tests de paridad, `scripts/parity/` y la parte de
  `Membership.php` que copia `term.ts`. Las reglas de planes y chequeos (`Resources/plans.json`) se
  quedan.
- Se queda en el cliente: `fercea_availability_normalize` (lee el post-meta `working_hours`, con errores
  en español), los holds de 20 minutos y los correos.

**Orden:**

1. Vectores en core, con su check en CI.
2. fi-php 0.6.0, con PHPUnit contra los vectores.
3. FERCEA: el repoint y el borrado en el mismo commit.

**Criterios de aceptación:**

- fi-php pasa los 157 vectores.
- En FERCEA, `grep -rn "fercea_generate_slots\|fercea_resolve_day\|Mirror/" plugin` da 0.
- `npm test` (estructura y PHPUnit), `npm run smoke` y `npm run test:zones` pasan.
- Para la semana sembrada con `seed:demo`, la respuesta de slots de la API de reserva es idéntica byte a
  byte antes y después. Se captura antes de migrar.

### C · Servidor MCP por HTTP en `fi_runner.mcp_http` (#3)

**Por qué:** hay tres implementaciones del mismo protocolo y el framework ya es dueño del lado cliente
(`MCPServerSpec`). Cada consumidor nuevo que exponga herramientas a la puerta tendría que escribir la
cuarta.

**Cambios en el framework (fi-runner):**

1. `fi_runner/mcp_http.py`, **sin estado ni sesiones**, con la misma forma que las tres copias:
   - `McpTool` (dataclass con `name`, `description`, `input_schema` y `handler: async (args, ctx) ->
     ToolResult`);
   - `text_result(str)`, `json_result(obj)` y `error_result(msg)`;
   - `async handle_jsonrpc(body, tools, *, server_info, ctx) -> dict | None`, que devuelve `None` para
     las notificaciones;
   - `-32601` para métodos desconocidos y `-32602` para argumentos inválidos.
2. `fi_runner/mcp_http_fastapi.py`, para el extra de FastAPI:
   `mcp_route(resolve: Callable[[Request, str], tuple[list[McpTool], ctx] | None], authorize=bearer_matches)`.
   Con `None` responde 404 y con una notificación responde 202. La autorización viene de la candidata A.
3. Vectores JSON-RPC en `fi-runner/contracts/mcp-http-vectors.json`, con tests propios.

**Cambios en los consumidores:**

- og118:
  - `mcp_background.py` y `mcp_files.py` dejan de tener protocolo: queda la lista de tools y la resolución
    de la cápsula (`verify_capsule`).
  - Se borran `_rpc_result`, `_rpc_error` y los `_text` locales.
- server-bot: `persona_runner/api/mcp_http.py` se queda con la resolución de la casita y sus tools; se
  borran `_serve`, `_rpc_result` y `_rpc_error`.

**Orden:** después de A, en el mismo ciclo de release de fi-runner.

1. og118: mcp_files, luego mcp_background.
2. server-bot.

**Criterios de aceptación:**

- Los vectores pasan en fi-runner. Cubren `initialize`, `tools/list`, `tools/call` (ok y error), `ping`,
  notificación → 202, método desconocido → -32601, cápsula inválida → 404 y token inválido → 401.
- Las suites de og118 y de server-bot pasan sin cambios.
- `grep -rn "_rpc_result\|_rpc_error" apps/og118 apps/server-bot` da 0.
- Prueba viva: en app.og118.ai, un turno que adjunta un archivo y uno que lanza un trabajo de fondo usan
  sus tools MCP y terminan.

## Qué decide Bernard

- **aire-server**: ¿se sostiene la política de no depender de fi-core? Mientras se sostenga, aire queda
  fuera de #1, #3, #5, #8 y de las chicas, y sus copias siguen vivas a propósito.
- **Ferboli Móvil y ferboli-catalogo**: ¿adoptan el framework? Sin eso, #5, #7 y #9 tienen un solo
  consumidor real en su lenguaje.
- **#10**: antes de construirla hay que verificar los estados de cita de aurity.

## Resultado (2026-12-04)

| # | Destino | Dónde entró | Consumidores repuntados (copia borrada) |
|---|---|---|---|
| 1 | `fi_runner.bearer` | #751, fi-runner 0.28.0 | og118 (#751), server-bot `check_auth`, invite, MCP (#755) |
| 2 | core `contracts/*.vectors.json` + fi-php `Availability`, `Membership\Term` | #754, #757, fi-php 0.6.0 | FERCEA `4c6336b`: `Mirror/`, paridad y `scripts/parity` borrados |
| 3 | `fi_runner.mcp_http` | #752 | og118 `mcp_background`, `mcp_files`; server-bot `api/mcp_http` (#755) |
| 4 | `fi_runner.sanitize_history` (existía) | #752, #755 | og118 `cap_history`; server-bot `fold_history`, texto a `prompts_md/conversation_so_far.md` |
| 5 | `fi_core.signed_token` + fi-php `Security\SignedToken` (mismos vectores) | #753, #757 | og118 cápsula (bytes idénticos); FERCEA links de cita y sesión, `Seal.php` borrado |
| 6 | `fi_runner.turn_jobs` | #752 | og118 `external_engine`; server-bot `agent_client` (#755) |
| 7 | fi-php `RateLimit` | #757 | FERCEA: dos limitadores y `fercea_client_ip` |
| 8 | `fi_runner.sse` | #752 | `backends/aire.py`; og118 `_sse_blocks` |
| 9 | core `clinicZone`, `formatCalendarDate`, `formatClinicDateTime` | #754, core 1.17.0 | FERCEA `6d48264` (`front-desk/format.ts` borrado); aurity (#756) |
| 10 | core `appointment` + fi-php `Appointment\Status` | #754, #757 | FERCEA `AppointmentActions` (`deskTransitions`) y `AppointmentStatus.php` borrado. aurity no es consumidor: su leyenda tiene 7 estados y ninguna regla de transición |

Fuera, como decía la tarjeta: aire-server (su política), Ferboli Móvil y ferboli-catalogo. También
server-bot `persona_mcp/server.py`: es un servidor stdio solo con stdlib lanzado con `python3 -I`, no
puede importar fi_runner. Los links viejos de FERCEA no se aceptan: el sitio no está en producción.

Verificado: grep en cero de `_rpc_result`, `_sse_blocks`, `cap_history`, `_HISTORY_ROLES`,
`validateTimeZone` en og118/server-bot/aurity y de los símbolos viejos en FERCEA; `/slots` de FERCEA
idéntico byte a byte a la captura previa en los 12 médicos; smoke de FERCEA 341/0 en Playground limpio.

## Status / next step

Propuesta entregada el 2026-12-03; implementada el 2026-12-04. Nada pendiente.

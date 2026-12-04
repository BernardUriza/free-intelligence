# FIGLASS-MODEL-CATALOG-BACKEND-1 — `fi-glass/model-catalog` no tiene backend vivo ni consumidor

Status: **Done** — decisión de Bernard, 2026-12-04: se queda como forma canónica, sin backend
Proposed: 2026-10-28 by Claude (hallazgo #2 del /cruel-critic de #611)

## What it is

`fi-glass/model-catalog` (registro de LLMs, catálogo Ollama/HF/GPT4All con descarga, recursos del
sistema) salió de aurity en #611. La UI es real y está probada, pero sólo contra un `ModelCatalogStore`
falso:

- El único servidor que contestaba sus rutas (`/admin/catalog`, `/admin/models`) era
  `backend/infrastructure/model_catalog/api/public/catalog_admin.py`. `backend/` se borró el
  2026-11-03 (PR purge-legacy-backend); el módulo sigue en el historial:
  `git show 70b60570:backend/infrastructure/model_catalog/api/public/catalog_admin.py`.
- aurity, el único consumidor (`apps/aurity/services/model-catalog.ts`), no tiene infraestructura
  desde julio de 2026.
- og118 no lo monta: sus motores son AIRE (`ELEMENT_ENGINE_OPTIONS`), no modelos locales.

Mientras siga así, nada demuestra que la forma del store coincida con un servidor real.
Ver [[both-ends-of-the-data-path]].

## Canonical path to reuse (Art. 6)

- El contrato ya existe: `ModelCatalogStore` en `apps/packages/fi-glass/src/model-catalog/types.ts`.
  Un backend nuevo lo implementa; la UI no se toca.
- El adaptador HTTP de referencia es `apps/aurity/services/model-catalog.ts` +
  `apps/aurity/lib/api/catalog.ts` (`installModelWithProgress` con SSE).
- Si revive en fi-runner/og118-api, la lógica de `catalog_admin.py` se porta desde ese commit
  (ya no hay copia viva que borrar).

## The decision that's the owner's

Lo decide Bernard:

1. Darle un consumidor vivo. Por ejemplo, og118 con modelos locales vía Ollama en el droplet de AIRE,
   lo que gasta CPU y RAM del droplet.
2. Revivir el endpoint en un servicio desplegado, que cuesta infraestructura.
3. Dejarlo como forma canónica sin backend, igual que aurity: se lee y no se ejecuta.

## Status / next step

**Cerrada el 2026-12-04 por decisión de Bernard: opción 3.** `fi-glass/model-catalog` se queda en fi-glass
como forma canónica del catálogo de modelos locales, probado contra el store falso (`ModelCatalog.test.tsx`).
No se levanta Ollama ni se revive `/admin/catalog`. Se reabre sólo si aparece un consumidor con modelos
locales: en ese caso, el contrato `ModelCatalogStore` completo (instalar, correr, recursos) se implementa por
los dos extremos ([[both-ends-of-the-data-path]]); exponer sólo `listModels` sobre motores AIRE no cuenta.

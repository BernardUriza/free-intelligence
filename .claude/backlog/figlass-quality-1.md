# FIGLASS-QUALITY-1 — lo que la investigación de calidad encontró en fi-glass, y lo que entró

Status: **Done** 2026-12-04 — los ocho pasos en main; lo que quedó fuera espera decisión de Bernard
Proposed: 2026-12-04 by Bernard («¿cómo mejorar más el código de fi-glass en particular?»)

## Qué es

Cuatro investigaciones con fuentes oficiales más mediciones locales (2026-12-04) dieron cinco arreglos
concretos, y una ronda de modernización después sumó el sexto, para `apps/packages/fi-glass`. Cada uno fue su propio PR, con el `dist/` reconstruido.

## Entregado

| Paso | Qué | PR |
|---|---|---|
| Un solo inyector de estilos | `ensureStyleSheet` en vez de 14 copias de `ensureXStyle`/`useXStyle`. Sin `@layer`: og118 usa Tailwind 3.4, cuyo preflight no va en capas y le ganaría a todo fi-glass | #764 |
| Lint de hooks | `eslint-plugin-react-hooks` 7.1.1, 52 hallazgos a cero, `set-state-in-effect` en `warn`, 8 disables con su razón, paso en el PR gate | #767 |
| publint + attw | `scripts/check-packages.sh` sobre los tarballs de core y fi-glass, en el PR gate; `tailwind.d.cts` | #766 |
| El composer no deja una actualización por tecla | `AutoResizeTextarea` guardaba sus filas en estado desde un efecto; más de 50 teclas en una tarea lanzaban React #185. Medido en app.og118.ai con `36c43a4`: 120 eventos, 120 caracteres, cero errores | #773 |
| tsconfig estricto | `noUncheckedIndexedAccess`, `noImplicitOverride`, `noUnusedLocals`: 104 errores a cero sin `!` ni casts nuevos | #774 |
| ES2023 y menos supresiones | `target` ES2022 y `lib` ES2023 (`.at(-1)`, `toSorted`); `recordrtc` con tipos y un solo cargador en vez de tres `any`; tres `exhaustive-deps` menos arreglando la causa; `useResonanceCallLoop` llamaba al `onEvent` del montaje y no al del último render | #775 |
| Piso de React 19 | peer `react >=19.2`; `ref` como prop en vez de tres `forwardRef`; `useEffectEvent` en cinco efectos, con dos `exhaustive-deps` menos. core y fi-glass pasan a 2.0.0 en el repo; en npm sigue 1.17.0 hasta que se empuje la etiqueta `fi-ts-v2.0.0` | #777 |
| tsup → tsdown | Un archivo por módulo (`unbundle`): los 116 `'use client'` sobreviven, el `dist` es determinista y `dist-matches-src.mjs` compara archivo por archivo. Tipos en ~1.5 s en vez de ~23 s. El gate y el deploy pasan de Node 20 a 24 | #778 |

El reducer puro de `useAgentConversation` ya existía: el hook usa `applyConversationEvent` de core desde
2026-10-19. Ese paso del plan no pedía trabajo.

## Fuera, a propósito

- **CSS a archivos `dist/*.css`.** Arregla de raíz el SSR sin estilos y el CSP con nonce, pero cambia la API
  de los consumidores.
- **React Compiler en la librería.** Ya no lo impide el build (tsdown corre Rolldown y acepta el plugin de Babel);
  falta medir si gana algo sobre los `useMemo`/`useCallback` que ya hay.
- **`exactOptionalPropertyTypes`.** 83 errores contra `@types/react`, poco retorno.
- **`useConversationLibrary` a un reducer.** Ocho hallazgos del lint salieron de ahí; ya están arreglados uno
  por uno, la reescritura no se hizo.
- **`@layer fi-glass`.** Se reevalúa cuando og118 pase a Tailwind v4.

## La decisión que es de Bernard

Si alguno de los cinco puntos de arriba se vuelve tarjeta propia. El primero es el que más cambia: el CSS en archivos toca a todo consumidor.

## Status / next step

Nada pendiente en esta tarjeta. Cada punto de «Fuera, a propósito» que se apruebe nace como tarjeta propia.

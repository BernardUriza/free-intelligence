# B3-FIGLASS-CALENDAR-ZONE-1 — el calendario de fi-glass en la zona de la clínica y con encabezado de mes limpio

Status: **Proposed**
Proposed: 2026-11-30 by Claude (hallazgo al verificar la recepción de FERCEA)

## What it is

Dos defectos de `fi-glass/calendar` 1.14.0, vistos en la recepción de FERCEA
(`apps/clientes/fercea-sitio/plugin/fercea/app/front-desk`):

1. **Encabezado de la vista de mes.** `dayHeaderFormat` es
   `{ weekday, day, month }` para todas las vistas. En `dayGridMonth` FullCalendar
   no tiene una fecha por columna, así que pinta «lun, 5 ene», «dom, 4 ene» sobre
   un mes que dice «diciembre de 2026». Captura del 2026-11-30:
   `~/Desktop/fercea-historial-recepcion.png`. Debe decir sólo el día de la semana.
2. **Zona horaria.** `FiCalendar` corre en `timeZone: 'local'`. Las citas llegan
   con el desfase de la clínica y se pintan en la hora del navegador. Con el
   personal en México no se nota; desde otra zona las horas salen corridas. FERCEA
   ya pide el rango con un día de margen para no perder citas (commit del
   2026-11-30), pero la hora mostrada sigue siendo la del navegador.

## Canonical path to reuse

- Encabezado: `views: { dayGridMonth: { dayHeaderFormat: { weekday: 'short' } } }`
  en las opciones por omisión de `FiCalendar`.
- Zona: FullCalendar 6 sólo calcula una zona con nombre con `@fullcalendar/luxon3`
  o moment-timezone; sin plugin coacciona a UTC e ignora el desfase
  (https://legacy.fullcalendar.io/v6/timeZone.md). Un prop `timeZone` en
  `FiCalendar` que cargue el plugin cuando se le pasa una zona con nombre.

## The decision that's the owner's

Si la zona con nombre vale los ~70 KB de luxon en un bundle que ya pesa 286 KB,
o si basta con dejarlo documentado mientras el personal esté en México.

## Status / next step

El encabezado es un arreglo de una línea en fi-glass más subir la versión en
FERCEA. La zona espera la decisión de arriba.

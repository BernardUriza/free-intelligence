# B3-FIGLASS-CALENDAR-ZONE-1 — el calendario de fi-glass en la zona de la clínica

Status: **Done** — encabezado de mes en fi-glass 1.14.1 (PR #733); zona de la clínica en fi-glass 1.15.0 (prop `zone`, 2026-11-30)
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

- **Encabezado de mes: Done.** `views.dayGridMonth.dayHeaderFormat = { weekday: 'short' }`
  en `CALENDAR_DEFAULTS`, con prueba que falla sin el arreglo. Publicado como
  `fi-glass@1.14.1` (etiqueta `fi-ts-v1.14.1`) y consumido por FERCEA.
- **Zona horaria: Done.** `FiCalendar` acepta `zone` (una zona IANA): corre en reloj de pared
  (`timeZone: 'UTC'`), fija `now` con la hora de la zona y mueve a esa hora los eventos que
  traen desfase, vengan en lista o en función. `wallClock(instant, zone)` se exporta desde
  `fi-glass/calendar`. Sin luxon: `Intl.DateTimeFormat`. La decisión del peso del bundle
  quedó sin objeto. Prueba: la misma cita sale 10:00 en `America/Mexico_City` y 11:00 en
  `America/Bogota`. La 1.15.0 pedía las citas en bucle (función de eventos nueva en cada render); corregido en `fi-glass@1.15.1`, que es la que consume la recepción de FERCEA.
- **Toda fuente: Done (fi-glass 1.16.1, 2026-12-03).** La 1.15 sólo envolvía `events`: un evento que llegaba por `eventSources` o con `date` se pintaba en UTC (prueba roja: 16:00 en vez de 11:00 en Bogotá). Ahora la zona va como `eventDataTransform` y corre después del que pase el consumidor; `eventsInZone` se borró.
- **Editor de disponibilidad: Done (fi-glass 1.16.2, 2026-12-03).** `AvailabilityEditor` acepta `zone`: el «hoy» de Excepciones (mínimo de fecha y marca de pasado) y la vista previa siguen el reloj de la clínica, no el del navegador (prueba roja: a las 23:00 de México en Kiritimati ya es mañana). La vista previa leía el inicio de semana con hora local y en una zona al oeste de UTC perdía el domingo (mutante rojo con `TZ=America/Mexico_City`). Una excepción sin horas, que los espacios tratan como cerrada, ahora se pinta cerrada en vez de vacía. FERCEA pasa `fercea_zone()` al editor.

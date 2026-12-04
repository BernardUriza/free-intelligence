// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCallback, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { emptyAvailability, type DoctorAvailability } from '@free-intelligence/core/availability';
import '../test-utils/fullCalendarInJsdom';
import { AvailabilityEditor, FiCalendar, useAvailabilityForm, wallClock, type AvailabilityForm } from './index';

let form: AvailabilityForm;

function Editor({ initial, zone }: { initial?: DoctorAvailability; zone?: string }) {
  form = useAvailabilityForm(initial);
  return <AvailabilityEditor form={form} zone={zone} />;
}

const mondays = (start: string, end: string): DoctorAvailability => ({
  ...emptyAvailability(),
  weeklySchedule: [{ day: 1, start, end }],
});
const openTab = (name: string) => userEvent.click(screen.getByRole('tab', { name }));

describe('AvailabilityEditor', () => {
  it('keeps the focused field mounted across edits', () => {
    render(<Editor initial={mondays('09:00', '13:00')} />);
    const start = screen.getByLabelText('Lunes, horario 1, inicio');
    start.focus();
    fireEvent.change(start, { target: { value: '' } });
    fireEvent.change(start, { target: { value: '10:30' } });
    expect(document.activeElement).toBe(start);
    expect(form.availability.weeklySchedule).toEqual([{ day: 1, start: '10:30', end: '13:00' }]);
    expect(form.isDirty).toBe(true);
  });

  it('shows the error on the slot that has it and blocks saving', () => {
    render(<Editor initial={mondays('13:00', '09:00')} />);
    expect(screen.getByRole('alert').textContent).toContain('posterior');
    expect(screen.getByLabelText('Lunes, horario 1, inicio').getAttribute('aria-invalid')).toBe('true');
    expect(form.isValid).toBe(false);
  });

  it('restores the hours of a day switched off and on', async () => {
    render(<Editor initial={mondays('08:00', '12:00')} />);
    const monday = screen.getByRole('switch', { name: /Lunes/ });
    await userEvent.click(monday);
    expect(form.availability.weeklySchedule).toEqual([]);
    await userEvent.click(monday);
    expect(form.availability.weeklySchedule).toEqual([{ day: 1, start: '08:00', end: '12:00' }]);
  });

  it('stops offering slots when the day has no room', () => {
    render(<Editor initial={mondays('18:00', '23:30')} />);
    const monday = screen.getByLabelText('Lunes, horario 1, inicio').closest('li')!;
    expect(within(monday).getByRole<HTMLButtonElement>('button', { name: 'Agregar horario' }).disabled).toBe(true);
  });

  it('adds an exception once and edits its reason without losing a keystroke', async () => {
    render(<Editor />);
    await openTab('Excepciones');
    fireEvent.change(screen.getByLabelText('Fecha de la excepción'), { target: { value: '2999-12-24' } });
    await userEvent.click(screen.getByRole('button', { name: 'Agregar excepción' }));
    await userEvent.type(screen.getByLabelText('Motivo (opcional)'), 'Vacaciones de mamá');
    expect(form.overrides).toEqual([{ date: '2999-12-24', fullDayClosed: true, reason: 'Vacaciones de mamá' }]);
    fireEvent.change(screen.getByLabelText('Fecha de la excepción'), { target: { value: '2999-12-24' } });
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Agregar excepción' }).disabled).toBe(true);
  });

  it('a template replaces the week and keeps exceptions and rules', async () => {
    const overrides = [{ date: '2999-12-24', fullDayClosed: true }];
    render(<Editor initial={{ ...mondays('09:00', '10:00'), overrides, rules: { minSlotDuration: 45 } }} />);
    await openTab('Plantillas');
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar Doctor de Fin de Semana' }));
    expect(form.availability.weeklySchedule).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Sí, reemplazar' }));
    expect(form.availability).toMatchObject({ overrides, rules: { minSlotDuration: 45 } });
    expect(form.availability.weeklySchedule.map(({ day }) => day)).toEqual([0, 6]);
  });

  it('moves between tabs with the arrows and previews the week', async () => {
    const { container } = render(<Editor initial={mondays('09:00', '13:00')} />);
    screen.getByRole('tab', { name: 'Semanal' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Vista previa' }).getAttribute('aria-selected')).toBe('true');
    expect(container.querySelectorAll('.fi-calendar-event--available')).toHaveLength(1);
    expect(screen.getByText('4 h por semana en 1 día.')).toBeTruthy();
    const nav = screen.getByRole('button', { name: 'Anterior' }).parentElement;
    expect(nav?.classList.contains('fi-availability-nav')).toBe(true);
    expect([...(nav?.children ?? [])].map((b) => b.textContent)).toEqual(['Anterior', 'Hoy', 'Siguiente']);
  });

  it('counts today and past exceptions by the clock of its zone', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-01T05:00:00Z'), toFake: ['Date'] });
    try {
      const minIn = async (zone: string) => {
        const { unmount } = render(<Editor initial={{ ...emptyAvailability(), overrides: [{ date: '2026-11-30', fullDayClosed: true }] }} zone={zone} />);
        await openTab('Excepciones');
        const min = screen.getByLabelText<HTMLInputElement>('Fecha de la excepción').min;
        const past = Boolean(screen.queryByText(/\(pasado\)/));
        unmount();
        return `${min} ${past}`;
      };
      expect(await minIn('America/Mexico_City')).toBe('2026-11-30 false');
      expect(await minIn('Pacific/Kiritimati')).toBe('2026-12-01 true');
    } finally {
      vi.useRealTimers();
    }
  });

  it('previews a weekly slot on its own weekday and hour in a zoned editor', async () => {
    // The week's Sunday only went missing in a browser west of UTC, so the test sits there whatever the CI's zone.
    const processZone = process.env.TZ;
    process.env.TZ = 'America/Mexico_City';
    try {
      const sundays = { ...emptyAvailability(), weeklySchedule: [{ day: 0, start: '09:00', end: '13:00' }] };
      const { container } = render(<Editor initial={sundays} zone="Pacific/Kiritimati" />);
      await openTab('Vista previa');
      const block = container.querySelector('.fi-calendar-event--available');
      const date = block?.closest<HTMLElement>('.fc-timegrid-col')?.dataset.date ?? '';
      expect(new Date(`${date}T12:00:00Z`).getUTCDay()).toBe(0);
      expect(block?.querySelector('.fc-event-time')?.textContent).toMatch(/^09:00/);
    } finally {
      if (processZone === undefined) delete process.env.TZ;
      else process.env.TZ = processZone;
    }
  });

  it('reset returns to what was loaded', () => {
    render(<Editor initial={mondays('09:00', '13:00')} />);
    fireEvent.change(screen.getByLabelText('Lunes, horario 1, inicio'), { target: { value: '10:00' } });
    act(() => form.reset());
    expect(form.isDirty).toBe(false);
    expect(form.availability.weeklySchedule).toEqual([{ day: 1, start: '09:00', end: '13:00' }]);
  });
});

describe('FiCalendar', () => {
  it('renders events, reports clicks and lets options win over the defaults', async () => {
    const onEventClick = vi.fn();
    const { container } = render(
      <FiCalendar
        initialDate="2026-11-25"
        hours="clinic"
        theme="light"
        events={[{ id: 'a', title: 'Ana', start: '2026-11-25T10:00:00', end: '2026-11-25T11:00:00' }]}
        eventClick={({ event }) => onEventClick(event.id)}
        headerToolbar={{ left: 'today', center: '', right: '' }}
      />,
    );
    expect(container.querySelector('.fi-calendar')?.getAttribute('data-theme')).toBe('light');
    expect(container.querySelector('[data-time="06:00:00"]')).toBeNull();
    expect(screen.getByRole('button', { name: /hoy/i })).toBeTruthy();
    await userEvent.click(screen.getByText('Ana'));
    expect(onEventClick).toHaveBeenCalledWith('a');
  });

  it('heads a week column with its date and a month column with the weekday alone', () => {
    const headers = (view: string) => {
      const { container, unmount } = render(<FiCalendar initialDate="2026-12-14" initialView={view} firstDay={1} />);
      const texts = [...container.querySelectorAll('.fc-col-header-cell')].map((cell) => cell.textContent ?? '');
      unmount();
      return texts;
    };
    const week = headers('timeGridWeek');
    const month = headers('dayGridMonth');
    expect(week).toHaveLength(7);
    expect(week.every((text) => /\d/.test(text))).toBe(true);
    expect(month).toHaveLength(7);
    expect(month.filter((text) => /\d/.test(text))).toEqual([]);
    expect(month[0]).toMatch(/^lun/i);
  });

  it('places an event by the clock of its zone, whatever the browser\'s', async () => {
    const shownAt = async (zone: string | undefined, events: unknown) => {
      const { container, unmount } = render(
        <FiCalendar initialDate="2026-11-25" initialView="timeGridDay" hours="extended" zone={zone} events={events as never} />,
      );
      const time = (await screen.findByText('Ana')).closest('.fc-event')?.querySelector('.fc-event-time')?.textContent;
      const day = container.querySelector('.fc-col-header-cell')?.getAttribute('data-date');
      unmount();
      return `${day} ${time}`;
    };
    const instant = [{ id: 'a', title: 'Ana', start: '2026-11-25T16:00:00Z', end: '2026-11-25T17:00:00Z' }];
    expect(await shownAt('America/Mexico_City', instant)).toBe('2026-11-25 10:00');
    expect(await shownAt('America/Bogota', instant)).toBe('2026-11-25 11:00');
    const loaded = (_info: unknown, ok: (events: unknown[]) => void) => ok([{ id: 'a', title: 'Ana', start: '2026-11-25T10:00:00-06:00' }]);
    expect(await shownAt('America/Bogota', loaded)).toBe('2026-11-25 11:00');
    const onTheWall = [{ id: 'a', title: 'Ana', start: '2026-11-25T09:30:00' }];
    expect(await shownAt('America/Bogota', onTheWall)).toBe('2026-11-25 09:30');
  });

  it('places events from every source by the clock of its zone', async () => {
    const shownAt = async (props: Record<string, unknown>) => {
      const { unmount } = render(
        <FiCalendar initialDate="2026-11-25" initialView="timeGridDay" hours="extended" zone="America/Bogota" {...props} />,
      );
      const time = (await screen.findByText('Ana')).closest('.fc-event')?.querySelector('.fc-event-time')?.textContent;
      unmount();
      return time;
    };
    const ana = { id: 'a', title: 'Ana', start: '2026-11-25T16:00:00Z' };
    expect(await shownAt({ eventSources: [{ events: [ana], color: 'red' }] })).toBe('11:00');
    expect(await shownAt({ eventSources: [(_info: unknown, ok: (events: unknown[]) => void) => ok([ana])] })).toBe('11:00');
    expect(await shownAt({ events: [{ id: 'a', title: 'Ana', date: '2026-11-25T16:00:00Z' }] })).toBe('11:00');
    const custom = { eventDataTransform: (raw: { who: string; at: string }) => ({ title: raw.who, start: raw.at }) };
    expect(await shownAt({ ...custom, events: [{ who: 'Ana', at: '2026-11-25T16:00:00Z' }] })).toBe('11:00');
  });

  it('loads once when the parent renders again with the same loader', async () => {
    const calls = vi.fn();
    function Desk() {
      const [, setLoaded] = useState(0);
      const load = useCallback((_info: unknown, ok: (events: unknown[]) => void) => {
        calls();
        setLoaded((n) => n + 1);
        ok([{ id: 'a', title: 'Ana', start: '2026-11-25T16:00:00Z' }]);
      }, []);
      return <FiCalendar initialDate="2026-11-25" initialView="timeGridDay" zone="America/Mexico_City" events={load as never} />;
    }
    render(<Desk />);
    await screen.findByText('Ana');
    await new Promise((done) => setTimeout(done, 300));
    expect(calls).toHaveBeenCalledTimes(1);
  });

  it('reads the wall clock of a zone at an instant', () => {
    expect(wallClock('2026-12-01T05:30:00Z', 'America/Mexico_City')).toBe('2026-11-30T23:30:00');
    expect(wallClock(new Date('2026-07-01T12:00:00Z'), 'Europe/Madrid')).toBe('2026-07-01T14:00:00');
    expect(() => wallClock('not a time', 'UTC')).toThrow(RangeError);
  });
});

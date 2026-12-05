// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AdminAlert, AdminButton, AdminSheet } from './controls';
import { ensureAdminKitStyle } from './adminKitStyle';
import { ensurePersonaAdminStyle } from '../persona-admin/personaAdminStyle';
import { ensureModelCatalogStyle } from '../model-catalog/modelCatalogStyle';

function rules(css: string) {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = '', body = '']) => ({ selector: selector.trim(), body }));
}

describe('admin-kit stylesheets', () => {
  ensureAdminKitStyle();
  ensurePersonaAdminStyle();
  ensureModelCatalogStyle();
  const sheets = ['fi-admin-kit-style', 'fi-persona-admin-style', 'fi-model-catalog-style'].map(
    (id) => [id, document.getElementById(id)?.textContent ?? ''] as const,
  );

  it.each(sheets)('%s is injected with balanced braces', (_id, css) => {
    expect(css.length).toBeGreaterThan(0);
    expect(css.split('{').length).toBe(css.split('}').length);
  });

  it('each module feeds the shared sheet widths from its own overridable vars', () => {
    const css = sheets.map(([, text]) => text).join('');
    expect(css).toContain('--fi-admin-sheet-width: var(--fi-persona-sheet-width, 42rem)');
    expect(css).toContain('--fi-admin-sheet-width: var(--fi-mc-sheet-width, 36rem)');
  });

  it.each(sheets)('%s never hides a form field', (_id, css) => {
    const hiding = rules(css).filter((r) => /display:\s*none/.test(r.body) && /-input\b/.test(r.selector));
    expect(hiding).toEqual([]);
  });
});

describe('admin-kit controls', () => {
  it('a sheet dismisses on Escape and on the backdrop, and carries the module class', () => {
    const onDismiss = vi.fn();
    const { container } = render(
      <AdminSheet onDismiss={onDismiss} labelledBy="t" className="fi-model-catalog" header={<h2 id="t">Hola</h2>}>
        cuerpo
      </AdminSheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Hola' })).toBeTruthy();
    expect(container.querySelector('.fi-admin-overlay.fi-model-catalog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(container.querySelector('.fi-admin-backdrop')!);
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it('Escape calls the onDismiss of the latest render, though the listener was registered once', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = render(<AdminSheet onDismiss={first} labelledBy="t" header={<h2 id="t">Hola</h2>}>cuerpo</AdminSheet>);
    rerender(<AdminSheet onDismiss={latest} labelledBy="t" header={<h2 id="t">Hola</h2>}>cuerpo</AdminSheet>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(latest).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('Escape dismisses only the sheet on top of the stack', () => {
    const under = vi.fn();
    const over = vi.fn();
    const { rerender } = render(
      <>
        <AdminSheet onDismiss={under} labelledBy="a" header={<h2 id="a">Lista</h2>}>lista</AdminSheet>
        <AdminSheet onDismiss={over} labelledBy="b" header={<h2 id="b">Editor</h2>}>editor</AdminSheet>
      </>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(over).toHaveBeenCalledTimes(1);
    expect(under).not.toHaveBeenCalled();
    rerender(<AdminSheet onDismiss={under} labelledBy="a" header={<h2 id="a">Lista</h2>}>lista</AdminSheet>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(under).toHaveBeenCalledTimes(1);
  });

  it('a sheet takes focus, keeps Tab inside, and hands focus back to its opener', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { unmount } = render(
      <AdminSheet onDismiss={vi.fn()} labelledBy="f" header={<h2 id="f">Foco</h2>} footer={<button type="button">Guardar</button>}>
        <input aria-label="Nombre" />
      </AdminSheet>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Foco' });
    expect(document.activeElement).toBe(dialog);
    const save = screen.getByRole('button', { name: 'Guardar' });
    const name = screen.getByLabelText('Nombre');
    save.focus();
    fireEvent.keyDown(save, { key: 'Tab' });
    expect(document.activeElement).toBe(name);
    fireEvent.keyDown(name, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(save);
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('a field that autofocuses keeps the focus the sheet would take', () => {
    render(
      <AdminSheet onDismiss={vi.fn()} labelledBy="g" header={<h2 id="g">Buscar</h2>}>
        <input aria-label="Buscar" autoFocus />
      </AdminSheet>,
    );
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Buscar' }));
  });

  it('a button is a touch target that shows a spinner while loading', () => {
    render(<AdminButton loading>Guardar</AdminButton>);
    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button.className).toContain('fi-touch-target');
    expect(button.querySelector('.fi-admin-spin')).toBeTruthy();
  });

  it('an alert announces itself and keeps its action', () => {
    render(<AdminAlert action={<button type="button">Reintentar</button>}>Falló</AdminAlert>);
    expect(screen.getByRole('alert').textContent).toContain('Falló');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });
});

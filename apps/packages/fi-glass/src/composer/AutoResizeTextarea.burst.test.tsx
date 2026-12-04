// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { useState } from 'react';
import { AutoResizeTextarea } from './AutoResizeTextarea';

function Controlled() {
  const [text, setText] = useState('');
  return <AutoResizeTextarea aria-label="composer" value={text} onChange={(e) => setText(e.target.value)} />;
}

const setNativeValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;

describe('AutoResizeTextarea under a burst of input', () => {
  afterEach(cleanup);

  it('keeps every character when 120 input events land in one task', () => {
    const { container } = render(<Controlled />);
    const textarea = container.querySelector('textarea')!;
    const errors: unknown[] = [];
    const onError = (e: ErrorEvent) => {
      errors.push(e.error ?? e.message);
      e.preventDefault();
    };
    window.addEventListener('error', onError);
    for (let i = 0; i < 120; i++) {
      setNativeValue.call(textarea, textarea.value + 'x');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    window.removeEventListener('error', onError);
    expect(errors).toEqual([]);
    expect(textarea.value).toHaveLength(120);
  });
});

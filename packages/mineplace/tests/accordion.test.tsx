/** @jsxImportSource @qwik.dev/core */
import { renderToString } from '@qwik.dev/core/server';
import { expect, it, vi } from 'vite-plus/test';
import Accordion from '../src/components/Accordion';

vi.hoisted(() => {
  vi.stubGlobal('qRuntimeQrl', true);
  vi.stubGlobal('__QWIK_MANIFEST__', { mapping: {} });
});

it('connects each rule button to its own initially inert content', async () => {
  const { html } = await renderToString(
    <>
      <Accordion>
        <span q:slot="label">First rule</span>
        <p>First explanation</p>
      </Accordion>
      <Accordion>
        <span q:slot="label">Second rule</span>
        <p>Second explanation</p>
      </Accordion>
    </>,
    {
      containerTagName: 'div',
      symbolMapper: (name) => [name, 'test.js'],
      snapshot: false,
    }
  );
  const buttons = html.match(/<button\b[^>]*>/g) ?? [];
  expect(buttons).toHaveLength(2);
  const panels = html.match(/<div\b[^>]* inert\b[^>]*>/g) ?? [];
  expect(panels).toHaveLength(2);
  const ids = buttons.map((button, i) => {
    expect(button).toContain('aria-expanded="false"');
    expect(button).not.toContain('aria-haspopup="true"');
    const id = button.match(/aria-controls="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(panels[i]).toContain(`id="${id}"`);
    return id;
  });
  expect(new Set(ids).size).toBe(2);
});

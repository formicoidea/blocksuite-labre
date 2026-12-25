/**
 * The title of a date group speaks the host's language, months included: a
 * French editor said "Aujourd’hui" beside "Dec 2026".
 */
import { stdContext } from '@labre/std';
import { ContextProvider } from '@lit/context';
import { signal } from '@preact/signals-core';
import { expect, it } from 'vitest';

import { dateGroupByConfigs } from '../core/group-by/define.js';
import { DateGroupView } from '../core/group-by/renderer/date-group.js';
import { Group } from '../core/group-by/trait.js';
import { t } from '../core/logical/type-presets.js';

const TAG = 'test-date-group-title';
if (!customElements.get(TAG)) customElements.define(TAG, DateGroupView);

it('names the month in the language of the editor', async () => {
  const host = document.createElement('div');
  const std = {
    getOptional: () => ({ language: 'fr-FR', t: () => undefined }),
  };
  new ContextProvider(host, {
    context: stdContext,
    initialValue: std as never,
  });
  const at = new Date(2020, 7, 1).getTime();
  const type = t.date.instance();
  const el = document.createElement(TAG) as DateGroupView;
  el.group = new Group(
    `${at}`,
    at,
    {
      config: dateGroupByConfigs.find(config => config.name === 'date-month')!,
      tType: type,
      property: { dataType$: signal(type), name$: signal('Due') },
    } as never,
    {} as never
  );
  host.append(el);
  document.body.append(host);
  await el.updateComplete;
  expect(el.textContent?.trim()).toBe('août 2020');
  host.remove();
});

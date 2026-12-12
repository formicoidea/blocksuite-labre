/**
 * The title of a tag group reads the tags the column's TYPE offers, not only
 * its stored `data.options` (ADR 0062).
 *
 * What it would have caught: a table or a kanban grouped by a relation
 * titling every group "Ungrouped", because a relation's tags are computed
 * from its target's rows and no `data.options` holds them; and a click on a
 * computed tag writing an `options` list into the relation's data.
 */
import { signal } from '@preact/signals-core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { t } from '../core/logical/type-presets.js';
import { SelectGroupView } from '../core/group-by/renderer/select-group.js';

const TAG = 'test-select-group-title';
if (!customElements.get(TAG)) customElements.define(TAG, SelectGroupView);

const mounted: HTMLElement[] = [];
afterEach(() => {
  mounted.splice(0).forEach(el => el.remove());
});

async function title(
  value: string,
  type: ReturnType<typeof t.array.instance> | ReturnType<typeof t.tag.instance>,
  data: Record<string, unknown>
) {
  const updateData = vi.fn();
  const el = document.createElement(TAG) as SelectGroupView;
  el.group = {
    value,
    tType: type,
    rows: [],
    property: { data$: signal(data) },
    manager: { updateData },
  } as unknown as SelectGroupView['group'];
  el.readonly = false;
  document.body.append(el);
  mounted.push(el);
  await el.updateComplete;
  return { el, updateData };
}

describe('a tag group title', () => {
  it('names a relation group by its page title', async () => {
    const pages = [
      { id: 'd1', value: 'Alpha', color: 'grey' },
      { id: 'd2', value: 'Beta', color: 'grey' },
    ];
    const { el, updateData } = await title(
      'd2',
      t.array.instance(t.tag.instance(pages)),
      {}
    );
    expect(el.textContent?.trim()).toBe('Beta');
    // A computed tag has nothing to rename: no menu, no write.
    el
      .querySelector<HTMLElement>('.data-view-group-title-select-view')
      ?.click();
    expect(updateData).not.toHaveBeenCalled();
  });

  it('still names a select group from its stored options', async () => {
    const options = [{ id: 'o1', value: 'Doing', color: 'blue' }];
    const { el } = await title('o1', t.tag.instance(options), { options });
    expect(el.textContent?.trim()).toBe('Doing');
  });

  it('reads the ungrouped wording for a value no tag names', async () => {
    const { el } = await title(
      'gone',
      t.array.instance(t.tag.instance([])),
      {}
    );
    expect(el.textContent?.trim()).toBe('Ungroups');
  });
});

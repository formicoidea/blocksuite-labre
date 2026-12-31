/**
 * A page's card out of a template is a plain link, whatever the frame it was
 * saved from says (ADR 0071); another block gets no `origin`. A saved frame that
 * kept its mark would make an original in every page it is inserted in.
 */
import { Subject } from 'rxjs';
import { expect, test } from 'vitest';

import type { TemplateJob } from '../services/template.js';
import { replaceIdMiddleware } from '../services/template-middlewares.js';

test.each([
  ['affine:embed-linked-doc', { origin: true }, { origin: false }],
  ['affine:embed-synced-doc', {}, { origin: false }],
  ['affine:bookmark', {}, {}],
])('%s', (flavour, props, expected) => {
  const job = {
    slots: { beforeInsert: new Subject() },
    model: { store: { workspace: { idGenerator: () => 'new' } } },
  };
  replaceIdMiddleware(job as unknown as TemplateJob);
  const blockJson = { type: 'block', id: 'old', flavour, props, children: [] };
  job.slots.beforeInsert.next({ type: 'block', data: { blockJson } });
  expect(blockJson.props).toEqual(expected);
});

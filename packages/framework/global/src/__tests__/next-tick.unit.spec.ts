import { expectTypeOf, test } from 'vitest';

import { nextTick } from '../utils/function.js';

test('callers can still await nextTick as a void promise', () => {
  expectTypeOf(nextTick).returns.toExtend<Promise<void>>();
});

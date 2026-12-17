import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';

import {
  decorators,
  vanillaExtractOptions,
} from '../../scripts/vite-decorators.mjs';

/**
 * Real pointer input, a step at a time. `userEvent.dragAndDrop` presses, moves
 * and releases in one call, so nothing can be observed mid-gesture — the ghost
 * of a dragged row, the line at the hovered gap. These drive Playwright's
 * mouse in the test frame instead: `pointerMoveTo` moves it over the element
 * `selector` matches (open shadow roots are pierced) at a fraction of its box,
 * in `steps` intermediate moves; `pointerDown` / `pointerUp` press and release
 * where it is. Typed for the specs in `src/__tests__/utils/pointer.ts`.
 */
const pointerMoveTo: BrowserCommand<
  [selector: string, fx: number, fy: number, steps?: number]
> = async (ctx, selector, fx, fy, steps = 5) => {
  const box = await ctx.iframe.locator(selector).first().boundingBox();
  if (!box) throw new Error(`pointerMoveTo: nothing at ${selector}`);
  await ctx.page.mouse.move(box.x + box.width * fx, box.y + box.height * fy, {
    steps,
  });
};

const pointerDown: BrowserCommand<[]> = async ctx => {
  await ctx.page.mouse.down();
};

const pointerUp: BrowserCommand<[]> = async ctx => {
  await ctx.page.mouse.up();
};

/**
 * A real copy then paste: Chromium denies `navigator.clipboard.write` (what
 * the edgeless copy calls) to a page without the permission, and a trusted
 * paste then carries nothing. `granted: false` takes it back, so the rest of
 * the session, which shares one page (`isolate: false`), runs without it.
 */
const systemClipboard: BrowserCommand<[granted: boolean]> = async (
  ctx,
  granted
) => {
  if (granted) {
    await ctx.context.grantPermissions(['clipboard-read', 'clipboard-write']);
  } else {
    await ctx.context.clearPermissions();
  }
};

/**
 * The page's JS heap, for a spec that asserts the editor's teardown frees
 * what it mounted (`editor-teardown.spec.ts`). Through the DevTools protocol,
 * so no launch flag is needed: `collectGarbage` runs a full collection of the
 * page's isolate (the test iframe shares it, same origin), `heapUsage`
 * answers its exact used size in bytes (`performance.memory` is bucketed and
 * cached without `--enable-precise-memory-info`).
 */
const collectGarbage: BrowserCommand<[]> = async ctx => {
  const cdp = await ctx.page.context().newCDPSession(ctx.page);
  try {
    await cdp.send('HeapProfiler.collectGarbage');
  } finally {
    await cdp.detach();
  }
};

const heapUsage: BrowserCommand<[]> = async ctx => {
  const cdp = await ctx.page.context().newCDPSession(ctx.page);
  try {
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    return usedSize;
  } finally {
    await cdp.detach();
  }
};

export default defineConfig(_configEnv =>
  defineConfig({
    oxc: { target: 'es2018' },
    optimizeDeps: {
      // Loading the editor discovers the chart entry points. Optimize
      // them up front so Vite never reloads a running browser suite.
      include: [
        'echarts/core',
        'echarts/charts',
        'echarts/components',
        'echarts/renderers',
        'echarts/features',
      ],
      rolldownOptions: {
        // Browser dependencies use top-level await.
        transform: { target: 'es2022' },
      },
    },
    plugins: [decorators, vanillaExtractPlugin(vanillaExtractOptions)],
    test: {
      include: ['src/__tests__/**/*.spec.ts'],
      retry: process.env.CI === 'true' ? 3 : 0,
      isolate: false,
      browser: {
        enabled: true,
        headless: process.env.CI === 'true',
        instances: [{ browser: 'chromium' }],
        provider: playwright(),
        commands: {
          pointerMoveTo,
          pointerDown,
          pointerUp,
          systemClipboard,
          collectGarbage,
          heapUsage,
        },
        viewport: {
          width: 1024,
          height: 768,
        },
      },
      coverage: {
        provider: 'istanbul', // or 'c8'
        reporter: ['lcov'],
        reportsDirectory: '../../.coverage/integration-test',
      },
    },
  })
);

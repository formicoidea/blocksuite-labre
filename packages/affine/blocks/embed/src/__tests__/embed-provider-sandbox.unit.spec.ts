/// <reference types="vite/client" />
import { ThemeProvider } from '@labre/affine-shared/services';
import { render, type TemplateResult } from 'lit';
import { beforeAll, describe, expect, test } from 'vitest';

import {
  PROVIDER_PLAYER_REFERRER_POLICY,
  PROVIDER_PLAYER_SANDBOX,
} from '../common/iframe-sandbox.js';
import { EmbedFigmaBlockComponent } from '../embed-figma-block/embed-figma-block.js';
import { EmbedLoomBlockComponent } from '../embed-loom-block/embed-loom-block.js';
import { EmbedYoutubeBlockComponent } from '../embed-youtube-block/embed-youtube-block.js';

beforeAll(() => {
  // `effects()` registers the real tags, but they need a whole editor: register
  // the classes under test tags so they can simply be constructed here.
  customElements.define('test-embed-youtube-block', EmbedYoutubeBlockComponent);
  customElements.define('test-embed-figma-block', EmbedFigmaBlockComponent);
  customElements.define('test-embed-loom-block', EmbedLoomBlockComponent);
});

/**
 * Renders the block template of a dedicated player without building an editor:
 * `renderEmbed` is short-circuited to its content, and the handful of services
 * the template reads are stubbed.
 */
function renderPlayer(
  Ctor: new () => {
    renderBlock: () => unknown;
  },
  props: Record<string, unknown>
) {
  const block = new Ctor();
  Object.defineProperty(block, 'model', { value: { id: 'test', props } });
  Object.defineProperty(block, 'std', {
    value: {
      selection: { value: [] },
      get: (identifier: unknown) =>
        identifier === ThemeProvider ? { theme: 'light' } : {},
    },
  });
  Object.defineProperty(block, 'store', {
    value: { get: () => ({ buildUrl: (url: string) => url }) },
  });
  Object.defineProperty(block, 'renderEmbed', {
    value: (content: () => TemplateResult) => content(),
  });

  const container = document.createElement('div');
  render(block.renderBlock() as TemplateResult, container);
  return container;
}

/**
 * The rendered players carry the provider sandbox (#389). YouTube alone also
 * carries the referrer policy (#873): without it the player inherits the
 * host's `Referrer-Policy`, and under `no-referrer` YouTube receives no
 * Referer and refuses to play (Error 153). Loom and Figma play without one, so
 * they set none and follow the host's policy, never telling the provider more
 * than the host allows.
 */
describe('a dedicated provider player is sandboxed', () => {
  test('the youtube player carries the provider sandbox and referrer policy', () => {
    const iframe = renderPlayer(EmbedYoutubeBlockComponent, {
      url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      videoId: 'aqz-KE-bpKQ',
      title: 'Big Buck Bunny',
    }).querySelector('iframe');

    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('sandbox')).toBe(PROVIDER_PLAYER_SANDBOX);
    expect(iframe?.getAttribute('referrerpolicy')).toBe(
      PROVIDER_PLAYER_REFERRER_POLICY
    );
  });

  test('the figma player carries the provider sandbox and follows the host referrer policy', () => {
    const iframe = renderPlayer(EmbedFigmaBlockComponent, {
      url: 'https://www.figma.com/file/abc/Board',
      title: 'Board',
    }).querySelector('iframe');

    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('sandbox')).toBe(PROVIDER_PLAYER_SANDBOX);
    expect(iframe?.hasAttribute('referrerpolicy')).toBe(false);
  });

  test('the loom player carries the provider sandbox and follows the host referrer policy', () => {
    const iframe = renderPlayer(EmbedLoomBlockComponent, {
      url: 'https://www.loom.com/share/abc',
      videoId: 'abc',
      title: 'Walkthrough',
    }).querySelector('iframe');

    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('sandbox')).toBe(PROVIDER_PLAYER_SANDBOX);
    expect(iframe?.hasAttribute('referrerpolicy')).toBe(false);
  });

  test('the three players keep `allow-same-origin`', () => {
    // Without it the youtube player cannot reach its cache storage and paints
    // a black frame: the sandbox must never be tightened past this point
    // without re-testing the three players in a browser with network.
    expect(PROVIDER_PLAYER_SANDBOX.split(' ')).toContain('allow-same-origin');
  });

  test('the referrer policy sends the origin and never the path', () => {
    // YouTube's Required Minimum Functionality terms require a Referer and
    // recommend this value; it is also the browser default, so a host with no
    // policy sees no change. A stricter value brings Error 153 back (#873); a
    // laxer one sends the document path to the provider.
    expect(PROVIDER_PLAYER_REFERRER_POLICY).toBe(
      'strict-origin-when-cross-origin'
    );
  });
});

/**
 * Guard. Would have caught #389: the dedicated youtube / figma / loom players
 * shipped their `<iframe>` with no `sandbox` at all, because the policy lived
 * inside `embed-iframe-block/` and nothing checked the other templates.
 *
 * Every `<iframe>` this package renders points at a third party, so every one
 * of them must carry a sandbox. A new embed block is covered for free.
 *
 * Would also have caught #873: the YouTube player set no `referrerpolicy`,
 * inherited a strict host policy and sent no Referer, which YouTube answers
 * with Error 153. The library never overrides the host's policy otherwise: a
 * frame sets no `referrerpolicy`, or exactly the provider player one, and
 * only where its provider refuses to work without a Referer.
 */
describe('every iframe rendered by this package is sandboxed', () => {
  const sources = import.meta.glob<string>('../**/*.ts', {
    query: '?raw',
    import: 'default',
    eager: true,
  });

  const openingTags = Object.entries(sources)
    .filter(([path]) => !path.includes('__tests__'))
    .flatMap(([path, source]) =>
      // block comments are blanked out, offsets kept (they mention iframes in
      // prose); an opening tag is only real when an attribute follows the name
      [
        ...source
          .replace(/\/\*[\s\S]*?\*\//g, comment =>
            comment.replace(/[^\n]/g, ' ')
          )
          .matchAll(/<iframe\s[^>]*>/g),
      ].map(match => ({
        path,
        tag: match[0],
        line: source.slice(0, match.index).split('\n').length,
      }))
    );

  test('the sweep actually found the shipped iframes', () => {
    // A silent zero would turn the guard below into a no-op.
    // The html block's frame moved to the shared component, swept beside it
    // (`components/src/__tests__/html-frame.unit.spec.ts`, ADR 0048).
    expect(openingTags.length).toBeGreaterThanOrEqual(4);
  });

  test.each(
    openingTags.map(
      found => [`${found.path}:${found.line}`, found.tag] as const
    )
  )('%s carries a non-empty sandbox', (_where, tag) => {
    const sandbox = /\bsandbox=(?:"([^"]*)"|\$\{([^}]+)\})/.exec(tag);

    expect(sandbox).not.toBeNull();
    expect((sandbox?.[1] ?? sandbox?.[2] ?? '').trim()).not.toBe('');
  });

  test('the youtube player carries the provider referrer policy', () => {
    // Positive check: without it the sweep below could pass on no policy at all.
    const youtube = openingTags.filter(found =>
      found.path.includes('embed-youtube-block')
    );

    expect(youtube.length).toBe(1);
    expect(youtube[0]?.tag).toContain(
      'referrerpolicy=${PROVIDER_PLAYER_REFERRER_POLICY}'
    );
  });

  test.each(
    openingTags.map(
      found => [`${found.path}:${found.line}`, found.tag] as const
    )
  )('%s sets no referrer policy or the provider player one', (_where, tag) => {
    const policy = /\breferrerpolicy=(?:"([^"]*)"|\$\{([^}]+)\})/.exec(tag);
    if (policy === null) return;
    const value = policy[1] ?? policy[2];
    // The embed-iframe block forwards the option of its provider config,
    // held against the registered configs in embed-iframe-sandbox (#877).
    if (value === 'ifDefined(referrerpolicy)') return;
    expect(value).toBe('PROVIDER_PLAYER_REFERRER_POLICY');
  });
});

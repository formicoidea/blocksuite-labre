/**
 * The iframe an embed block renders: its sandbox, and its provider style.
 *
 * What it would catch:
 * - a provider embed, or an arbitrary url, given a sandbox wider than its own;
 * - a `javascript:` url reaching `src`;
 * - a provider style bound as a `style` text again: a host page without
 *   `style-src-attr` (the read-only viewer, #668) drops such a text whole,
 *   so the rounded corners went; through `styleMap` each property is set
 *   by the CSSOM, from a style object or from a host config's string;
 * - a provider config whose `referrerpolicy` sends the path of the host page
 *   cross-origin: the generic provider shipped `no-referrer-when-downgrade`,
 *   which hands any embedded site the full url of the page (workspace and
 *   document ids) and overrides a stricter host policy (#877). It now sets
 *   none and follows the host. The configs are read as registered, not as
 *   source text, so a new provider is covered.
 *
 * The class is constructed here only: a constructor registers once per page
 * and the browser project shares one page (`isolate: false`).
 */
import { Container } from '@labre/global/di';
import type {
  EmbedIframeConfig,
  IframeOptions,
} from '@labre/affine-shared/services';
import { render } from 'lit';
import { beforeAll, describe, expect, test } from 'vitest';

import {
  TRUSTED_SANDBOX,
  UNTRUSTED_SANDBOX,
} from '../common/iframe-sandbox.js';
import { EmbedIframeConfigExtensions } from '../embed-iframe-block/configs/providers/index.js';
import { EmbedIframeBlockComponent } from '../embed-iframe-block/embed-iframe-block.js';
import { iframeStyleInfo } from '../embed-iframe-block/iframe-style.js';

beforeAll(() => {
  // `effects()` registers the real tag, but it needs a whole editor: register
  // the class under a test tag so it can simply be constructed here.
  customElements.define('test-embed-iframe-block', EmbedIframeBlockComponent);
});

/**
 * Renders the iframe of a block whose document props and matched provider are
 * given, without building an editor: only `_renderIframe` is exercised.
 */
function renderIframe(props: {
  iframeUrl?: string;
  configName?: string;
  options?: Partial<IframeOptions>;
}) {
  const block = new EmbedIframeBlockComponent();
  const stub = block as unknown as {
    iframeOptions: Partial<IframeOptions> | undefined;
    currentConfigName: string | undefined;
    _renderIframe: () => unknown;
  };
  Object.defineProperty(block, 'model', {
    value: {
      props: { iframeUrl: props.iframeUrl, url: 'https://provider.test/watch' },
    },
  });
  Object.defineProperty(block, 'std', { value: {} });
  Object.defineProperty(block, 'inSurface', { value: false });
  stub.iframeOptions = props.options;
  stub.currentConfigName = props.configName;

  const container = document.createElement('div');
  render(stub._renderIframe(), container);
  return container;
}

describe('an embed iframe is sandboxed', () => {
  test('a provider embed gets the trusted sandbox', () => {
    const iframe = renderIframe({
      iframeUrl: 'https://provider.test/embed/1',
      configName: 'spotify',
    }).querySelector('iframe');

    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('sandbox')).toBe(TRUSTED_SANDBOX);
  });

  test('an arbitrary url gets the untrusted sandbox', () => {
    const iframe = renderIframe({
      iframeUrl: 'https://anything.test/embed/1',
      configName: 'generic',
    }).querySelector('iframe');

    expect(iframe?.getAttribute('sandbox')).toBe(UNTRUSTED_SANDBOX);
  });

  test('a provider can override the sandbox', () => {
    const iframe = renderIframe({
      iframeUrl: 'https://provider.test/embed/1',
      configName: 'spotify',
      options: { sandbox: 'allow-scripts allow-popups' },
    }).querySelector('iframe');

    expect(iframe?.getAttribute('sandbox')).toBe('allow-scripts allow-popups');
  });

  test('a javascript: url renders no iframe at all', () => {
    const container = renderIframe({
      iframeUrl: 'javascript:alert(document.cookie)',
      configName: 'generic',
    });

    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('embed-iframe-error-card')).not.toBeNull();
  });
});

describe('an embed iframe keeps its provider style', () => {
  test('a style object is set property by property', () => {
    const iframe = renderIframe({
      iframeUrl: 'https://provider.test/embed/1',
      configName: 'generic',
      options: { style: { border: 'none', borderRadius: '8px' } },
    }).querySelector('iframe');

    expect(iframe?.style.borderRadius).toBe('8px');
    expect(iframe?.style.borderStyle).toBe('none');
  });

  test('a host config string is split into its declarations', () => {
    const iframe = renderIframe({
      iframeUrl: 'https://provider.test/embed/1',
      configName: 'generic',
      options: { style: 'border: none; border-radius: 12px;' },
    }).querySelector('iframe');

    expect(iframe?.style.borderRadius).toBe('12px');
    expect(iframe?.style.borderStyle).toBe('none');
  });

  test('no style leaves no style attribute', () => {
    const iframe = renderIframe({
      iframeUrl: 'https://provider.test/embed/1',
      configName: 'generic',
    }).querySelector('iframe');

    expect(iframe?.hasAttribute('style')).toBe(false);
  });

  test('a string keeps one value per property, malformed parts skipped', () => {
    expect(
      iframeStyleInfo('border-radius: 8px;; nonsense ; color:; : red')
    ).toEqual({ 'border-radius': '8px' });
    expect(iframeStyleInfo(undefined)).toEqual({});
  });
});

/** Every provider config of this package, resolved the way the store resolves it. */
function registeredConfigs(): EmbedIframeConfig[] {
  const container = new Container();
  EmbedIframeConfigExtensions.forEach(extension => extension.setup(container));
  const provider = container.provider();
  return EmbedIframeConfigExtensions.map(extension =>
    provider.get(extension.identifier)
  );
}

describe('an embed iframe never sends the page path as referrer', () => {
  // Policies that send at most the origin cross-origin. The others
  // (`no-referrer-when-downgrade`, `unsafe-url`, `origin-when-cross-origin`)
  // send the full url of the host page, ids included, to the embedded site.
  const ORIGIN_AT_MOST = new Set([
    'no-referrer',
    'same-origin',
    'origin',
    'strict-origin',
    'strict-origin-when-cross-origin',
  ]);
  const configs = registeredConfigs();

  test('the registry holds the shipped providers, generic included', () => {
    // A silent zero would turn the guard below into a no-op.
    expect(configs.length).toBeGreaterThanOrEqual(6);
    expect(configs.map(config => config.name)).toContain('generic');
  });

  test.each(configs.map(config => [config.name, config] as const))(
    'the %s provider sets no referrer policy or one that sends the origin at most',
    (_name, config) => {
      // No value inherits the host policy: never more than the host allows.
      const policy = config.options?.referrerpolicy;
      if (policy === undefined) return;
      expect(ORIGIN_AT_MOST).toContain(policy);
    }
  );

  test('a generic embed renders with no policy and follows the host', () => {
    const generic = configs.find(config => config.name === 'generic');
    const iframe = renderIframe({
      iframeUrl: 'https://anything.test/embed/1',
      configName: 'generic',
      options: generic?.options,
    }).querySelector('iframe');

    expect(generic).toBeDefined();
    expect(iframe?.hasAttribute('referrerpolicy')).toBe(false);
  });
});

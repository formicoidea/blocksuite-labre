/**
 * Why this spec exists (#795, follow-up of #787): a copied @-mention wrote a
 * blank in `text/plain` and `text/html`, and the markdown export dropped it.
 * Two causes, both held here:
 *
 * 1. `@labre/affine-inline-mention` had no adapter at all, so a mention wrote
 *    the single space its embed stores. Its store extension now registers a
 *    plain-text, a markdown and an HTML matcher writing the chip's own words:
 *    `@Name`, the inactive-member wording for a removed member, the
 *    unknown-member wording with no `UserProvider` or an unknown id.
 * 2. The clipboard built every adapter with `std.store.provider`, which never
 *    sees a service registered on the editor side (the host's
 *    `UserServiceExtension`, its `TranslationExtension`). The naive fix,
 *    `std.provider`, is a trap: `getAll` on that child provider does not fall
 *    back to the store (`Container.getFactoryAll` always returns a Map), so
 *    every store-registered matcher would vanish. The clipboard now hands a
 *    `ClipboardAdapterProvider`: services from the editor, lists from the
 *    store. The last group copies a latex atom AND a mention through that
 *    provider, so a lost matcher or a lost service both show.
 *
 * 3. A dated mention (ADR 0061) writes its day after the name, ISO and with
 *    no wording, `@Ana (2026-12-25)`, in all three formats; its mode is not
 *    written.
 *
 * A deliberate side effect of 2, pinned in the last test: every editor-side
 * service now reaches a copy, so the host's `ThemeProvider` makes a copied
 * highlight write its colour into `text/html` (`<mark style=…>`), where it
 * used to write a bare `<span>`.
 */
import {
  HtmlAdapter,
  MarkdownAdapter,
  MixTextAdapter,
} from '@labre/affine-shared/adapters';
import {
  type AffineUserInfo,
  ThemeProvider,
  TranslationExtension,
  UserServiceExtension,
} from '@labre/affine-shared/services';
import { Container, type ServiceProvider } from '@labre/global/di';
import { Clipboard } from '@labre/std';
import type { BlockSnapshot, ExtensionType, Slice } from '@labre/store';
import { signal } from '@preact/signals-core';
import { describe, expect, test } from 'vitest';

import { createJob } from '../utils/create-job.js';
import { testStoreExtensions } from '../utils/store.js';

const USERS: Record<string, AffineUserInfo> = {
  u1: { id: 'u1', name: 'Ana' },
  gone: { id: 'gone', removed: true },
};

const users = UserServiceExtension({
  userInfo$: id => signal(USERS[id] ?? null),
  isLoading$: () => signal(false),
  error$: () => signal(null),
  revalidateUserInfo: () => {},
});

/** One provider holding the store matchers plus the given host services. */
function provider(...host: ExtensionType[]): ServiceProvider {
  const container = new Container();
  testStoreExtensions.forEach(ext => ext.setup(container));
  host.forEach(ext => ext.setup(container));
  return container.provider();
}

function sliceOf(delta: object[]) {
  return {
    type: 'slice' as const,
    workspaceId: 'w',
    pageId: 'p',
    content: [
      {
        type: 'block',
        id: 'p1',
        flavour: 'affine:paragraph',
        props: {
          type: 'text',
          text: { '$blocksuite:internal:text$': true, delta },
        },
        children: [],
      } satisfies BlockSnapshot,
    ],
  };
}

const mention = (member: string, dated: object = {}) => ({
  insert: ' ',
  attributes: { mention: { member, ...dated } },
});

async function writeAll(member: string, p: ServiceProvider, dated?: object) {
  const snapshot = sliceOf([{ insert: 'Ping ' }, mention(member, dated)]);
  const plain = await new MixTextAdapter(createJob(), p).fromSliceSnapshot({
    snapshot,
  });
  const markdown = await new MarkdownAdapter(createJob(), p).fromSliceSnapshot({
    snapshot,
  });
  const html = await new HtmlAdapter(createJob(), p).fromSliceSnapshot({
    snapshot,
  });
  return {
    plain: plain.file,
    markdown: markdown.file.trim(),
    html: html.file,
  };
}

describe('#795 a mention writes the words its chip shows', () => {
  test('a resolved member writes @Name in plain text, markdown and html', async () => {
    const out = await writeAll('u1', provider(users));
    expect(out.plain).toBe('Ping @Ana');
    expect(out.markdown).toBe('Ping @Ana');
    expect(out.html).toContain('<span>@Ana</span>');
  });

  test('a removed member writes the inactive-member wording', async () => {
    const out = await writeAll('gone', provider(users));
    expect(out.plain).toBe('Ping @Inactive Member');
    expect(out.markdown).toBe('Ping @Inactive Member');
    expect(out.html).toContain('@Inactive Member');
  });

  test('an unknown id writes the unknown-member wording', async () => {
    const out = await writeAll('nobody', provider(users));
    expect(out.plain).toBe('Ping @Unknown Member');
  });

  test('no UserProvider writes the unknown-member wording, never a blank', async () => {
    const out = await writeAll('u1', provider());
    expect(out.plain).toBe('Ping @Unknown Member');
    expect(out.markdown).toBe('Ping @Unknown Member');
    expect(out.html).toContain('@Unknown Member');
  });

  test('a dated mention writes its day in ISO after the name, mode or not', async () => {
    const date = Date.UTC(2026, 11, 25);
    const out = await writeAll('u1', provider(users), {
      date,
      dateMode: 'due',
    });
    expect(out.plain).toBe('Ping @Ana (2026-12-25)');
    expect(out.markdown).toBe('Ping @Ana (2026-12-25)');
    expect(out.html).toContain('<span>@Ana (2026-12-25)</span>');
    const bare = await writeAll('nobody', provider(users), { date });
    expect(bare.plain).toBe('Ping @Unknown Member (2026-12-25)');
  });

  test('a date out of the Date range (hostile document) exports the name alone, without throwing', async () => {
    const out = await writeAll('u1', provider(users), { date: 1e20 });
    expect(out.plain).toBe('Ping @Ana');
    expect(out.markdown).toBe('Ping @Ana');
    expect(out.html).toContain('<span>@Ana</span>');
  });

  test('the wording goes through the host catalogue', async () => {
    const french = TranslationExtension({
      t: key =>
        key === 'com.labre.mention.unknown-member' ? '@Membre inconnu' : '',
      language: 'fr',
    });
    const out = await writeAll('u1', provider(french));
    expect(out.plain).toBe('Ping @Membre inconnu');
  });
});

describe('#795 the clipboard hands adapters both sides', () => {
  /**
   * The provider the real `Clipboard` hands an adapter, over a store
   * container (parent) and an editor container (child) built the way
   * `BlockStdScope` builds them, the host's services on the editor side.
   */
  async function clipboardProvider(
    ...host: ExtensionType[]
  ): Promise<ServiceProvider> {
    const store = new Container();
    testStoreExtensions.forEach(ext => ext.setup(store));
    const storeProvider = store.provider();
    const view = new Container();
    host.forEach(ext => ext.setup(view));
    const viewProvider = view.provider(undefined, storeProvider);

    let received: ServiceProvider | undefined;
    class Spy {
      constructor(_job: unknown, given: ServiceProvider) {
        received = given;
      }
      fromSlice() {
        return null;
      }
    }
    const std = {
      provider: viewProvider,
      getOptional: () => ({ adapter: Spy, mimeType: 'text/plain' }),
      store: { provider: storeProvider, getTransformer: () => createJob() },
    };
    const clipboard = new Clipboard(std as never) as unknown as {
      _getClipboardItem(slice: Slice, type: string): Promise<unknown>;
    };
    await clipboard._getClipboardItem({} as Slice, 'text/plain');
    expect(received).toBeDefined();
    return received!;
  }

  test('a latex atom and a mention copy through the real provider', async () => {
    const french = TranslationExtension({
      t: key => (key === 'com.labre.mention.inactive-member' ? '@Ancien' : ''),
      language: 'fr',
    });
    const p = await clipboardProvider(users, french);
    const snapshot = sliceOf([
      { insert: ' ', attributes: { latex: 'E=mc^2' } },
      { insert: ' ' },
      mention('u1'),
      { insert: ' ' },
      mention('gone'),
    ]);
    const { file } = await new MixTextAdapter(createJob(), p).fromSliceSnapshot(
      { snapshot }
    );
    // The latex matcher comes from the store, the member's name and the
    // host's wording from the editor side.
    expect(file).toBe('E=mc^2 @Ana @Ancien');
  });

  test("a copied highlight writes the host theme's colour in text/html", async () => {
    // What the theme service does: a `--` name is looked up.
    const theme: ExtensionType = {
      setup: di => {
        di.addImpl(
          ThemeProvider,
          () =>
            ({
              getCssVariableColor: (name: string) =>
                name.startsWith('--') ? '#123456' : name,
            }) as never
        );
      },
    };
    const p = await clipboardProvider(theme);
    const snapshot = sliceOf([
      {
        insert: 'hot',
        attributes: { background: 'var(--affine-text-highlight-red)' },
      },
    ]);
    const { file } = await new HtmlAdapter(createJob(), p).fromSliceSnapshot({
      snapshot,
    });
    expect(file).toContain(
      '<mark style="background-color: #123456;">hot</mark>'
    );
  });
});

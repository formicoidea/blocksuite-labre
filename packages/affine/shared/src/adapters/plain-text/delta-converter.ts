import {
  createIdentifier,
  type ServiceIdentifier,
  type ServiceProvider,
} from '@labre/global/di';
import type { DeltaInsert, ExtensionType } from '@labre/store';

import type { AffineTextAttributes } from '../../types/index.js';
import type { TextBuffer } from '../types/adapter.js';
import {
  type ASTToDeltaMatcher,
  DeltaASTConverter,
  type InlineDeltaMatcher,
} from '../types/delta-converter.js';

export type InlineDeltaToPlainTextAdapterMatcher =
  InlineDeltaMatcher<TextBuffer>;

export const InlineDeltaToPlainTextAdapterMatcherIdentifier =
  createIdentifier<InlineDeltaToPlainTextAdapterMatcher>(
    'InlineDeltaToPlainTextAdapterMatcher'
  );

export function InlineDeltaToPlainTextAdapterExtension(
  matcher: InlineDeltaToPlainTextAdapterMatcher
): ExtensionType & {
  identifier: ServiceIdentifier<InlineDeltaToPlainTextAdapterMatcher>;
} {
  const identifier = InlineDeltaToPlainTextAdapterMatcherIdentifier(
    matcher.name
  );
  return {
    setup: di => {
      di.addImpl(identifier, () => matcher);
    },
    identifier,
  };
}

export type PlainTextASTToDeltaMatcher = ASTToDeltaMatcher<string>;

export class PlainTextDeltaConverter extends DeltaASTConverter<
  AffineTextAttributes,
  string
> {
  constructor(
    readonly configs: Map<string, string>,
    readonly inlineDeltaMatchers: InlineDeltaToPlainTextAdapterMatcher[],
    readonly plainTextASTToDeltaMatchers: PlainTextASTToDeltaMatcher[],
    // Handed to each inline matcher as `toAST`'s third argument, as the HTML
    // converter does: a matcher that reads a service (a host atom's
    // value) finds it there, and degrades when it is absent.
    readonly provider?: ServiceProvider
  ) {
    super();
  }

  astToDelta(ast: string) {
    const context = {
      configs: this.configs,
      options: Object.create(null),
      toDelta: (ast: string) => this.astToDelta(ast),
    };
    for (const matcher of this.plainTextASTToDeltaMatchers) {
      if (matcher.match(ast)) {
        return matcher.toDelta(ast, context);
      }
    }
    return [];
  }

  deltaToAST(deltas: DeltaInsert<AffineTextAttributes>[]): string[] {
    return deltas.map(delta => {
      const context = {
        configs: this.configs,
        current: { content: delta.insert },
      };
      for (const matcher of this.inlineDeltaMatchers) {
        if (matcher.match(delta)) {
          context.current = matcher.toAST(delta, context, this.provider);
        }
      }
      return context.current.content;
    });
  }
}

/**
 * The plain-text converter every `text/plain` writer builds from the same
 * provider: the `PlainTextAdapter`, the `MixTextAdapter` behind the
 * clipboard, a table's cell-range copy. Built once per writer, so an inline
 * atom (latex, reference, a host's own via
 * `InlineDeltaToPlainTextAdapterExtension`) copies as the same words
 * whichever path wrote it (issue #787); a delta no matcher claims keeps its
 * stored characters. `exclude` names matchers this writer skips.
 */
export function createPlainTextDeltaConverter(
  provider: ServiceProvider,
  configs: Map<string, string> = new Map(),
  exclude: readonly string[] = []
): PlainTextDeltaConverter {
  return new PlainTextDeltaConverter(
    configs,
    Array.from(
      provider.getAll(InlineDeltaToPlainTextAdapterMatcherIdentifier).values()
    ).filter(matcher => !exclude.includes(matcher.name)),
    [],
    provider
  );
}

/**
 * Inline matchers the clipboard's `text/plain` skips. A link keeps its text
 * alone: the export writes "text: url", which made an auto-linked URL copy
 * as "https://x: https://x"; the copy's `text/html` carries the link.
 */
const CLIPBOARD_SKIPPED_INLINE_MATCHERS: readonly string[] = ['link'];

/**
 * The converter the clipboard's `text/plain` writes with: the plain-text one
 * without {@link CLIPBOARD_SKIPPED_INLINE_MATCHERS}. `configs` carries what
 * the copy's middlewares set, `title:<docId>` for a doc reference among them
 * (`titleMiddleware`); without it a reference writes nothing.
 */
export function createClipboardDeltaConverter(
  provider: ServiceProvider,
  configs: Map<string, string>
): PlainTextDeltaConverter {
  return createPlainTextDeltaConverter(
    provider,
    configs,
    CLIPBOARD_SKIPPED_INLINE_MATCHERS
  );
}

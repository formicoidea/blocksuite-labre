import {
  type ResolveOptions,
  type ServiceIdentifierValue,
  ServiceProvider,
  type ServiceVariant,
} from '@labre/global/di';

/**
 * The provider the clipboard hands every adapter it builds (#795).
 *
 * An adapter reads two kinds of thing from its provider: LISTS of matchers
 * (`getAll`: block and inline-delta matchers, registered by the store
 * extensions) and single SERVICES (`get` / `getOptional`: the host's
 * `UserProvider`, `TranslationProvider`… registered on the editor side). No
 * single provider answers both:
 *
 * - `std.store.provider` lists the matchers but never sees an editor-side
 *   service, so a copied mention could not name its member;
 * - `std.provider` (the editor's, child of the store's) resolves a single
 *   service through its parent, but its `getAll` does NOT fall back: the
 *   container answers every `getFactoryAll` with a Map, empty or not
 *   (`global/src/di/container.ts`), so the parent branch of
 *   `ServiceResolver.getAllRaw` never runs and every matcher disappears.
 *
 * Hence this split, rather than a change to the DI core's semantics: lists
 * from the store, single services from the editor.
 */
export class ClipboardAdapterProvider extends ServiceProvider {
  readonly container = this.lists.container;

  constructor(
    private readonly services: ServiceProvider,
    private readonly lists: ServiceProvider
  ) {
    super();
  }

  getRaw(
    identifier: ServiceIdentifierValue,
    options?: ResolveOptions
  ): unknown {
    return this.services.getRaw(identifier, options);
  }

  getAllRaw(
    identifier: ServiceIdentifierValue,
    options?: ResolveOptions
  ): Map<ServiceVariant, unknown> {
    return this.lists.getAllRaw(identifier, options);
  }
}

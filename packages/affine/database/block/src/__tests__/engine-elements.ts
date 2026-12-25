import { effects } from '@labre/affine-database-engine/effects';

/**
 * The one way a spec of this package registers the engine's elements.
 *
 * The specs share one page (`isolate: false`) and their order changes from one
 * run to the next. A spec that defined a single engine element itself made
 * `effects()` throw « already been used with this registry » in whichever spec
 * came after it on that page, whatever element that spec's guard looked at.
 * So never define an engine element in a spec, not even one: call this.
 */
export function registerEngineElements() {
  if (!customElements.get('affine-data-view-renderer')) effects();
}

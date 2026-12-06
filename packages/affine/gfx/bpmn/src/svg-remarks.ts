/**
 * The BPMN SVG import's own remarks, as `[key, English]` pairs — the same
 * shape, and the same reason, as `BPMN_IMPORT_REMARKS`: a reader is a pure
 * function with no `std`, so it hands the key over and
 * `reportInterchangeImport` resolves it. `{{count}}` is filled from
 * `messageParams`; plural wording stays neutral, the host pluralises.
 *
 * Contributed to the manifest by `./translations.ts`.
 */
export const BPMN_SVG_IMPORT_REMARKS = {
  sketchedRemainder: [
    'com.labre.bpmn.import.svg.remark.sketched-remainder',
    '{{count}} shape(s) were not recognised as BPMN and arrive as a sketch.',
  ],
  throughEvents: [
    'com.labre.bpmn.import.svg.remark.through-events',
    '{{count}} circle(s) are both reached and left by a flow. Labre has no intermediate event yet, so they and their flows arrive as a sketch.',
  ],
  untitled: [
    'com.labre.bpmn.import.svg.remark.untitled',
    'This SVG has no title, so its pool arrives unnamed.',
  ],
} as const satisfies Record<string, readonly [key: string, english: string]>;

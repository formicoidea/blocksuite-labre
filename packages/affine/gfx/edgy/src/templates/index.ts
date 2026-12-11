import {
  type TemplateCategory,
  templateFromCommand,
} from '@labre/affine-gfx-template';
import { NOTATION_NEUTRALS } from '@labre/affine-shared/consts';
import type { CommandDescriptor } from '@labre/std';

import { edgyCommands } from '../commands.js';
import { NODE_STROKE } from '../node/consts.js';
import {
  ATTRS,
  edgyComposedTemplateCategory,
  edgyCustomerJourneyTemplate,
  edgyFacetsOverviewTemplate,
  edgyOrganisationChartTemplate,
  edgyServiceBlueprintTemplate,
} from './composed.js';
import { edgyDynamicTemplate } from './dynamic.js';

/**
 * The EDGY palette — DERIVED from the toolbox, one template per command.
 *
 * Every single-artefact entry below is what its command actually draws, run
 * once against a recording surface. They used to be hand-written restatements
 * and had drifted exactly as far as a copy drifts (audit of 2026-09-09): the
 * four base elements carried no `role` at all, so `edgy.overlapping-artefacts`
 * never saw them, the auto legend never legended them and the info panel would
 * not open on them; "People" arrived as two loose elements where the button
 * groups the glyph with its name; the texts were English literals outside the
 * translation seam; the label box was 16/24/+70 against the toolbox's
 * 18/26/+72; and `1.5` was spelled out a second time instead of
 * `FACETS_SCALE`. Derived, none of that can happen again — and
 * `templates-parity.unit.spec.ts` re-runs each command and compares.
 *
 * The COMPOSITIONS stay hand-written: a customer journey or an org chart is
 * an arrangement of a dozen artefacts, which no single command draws. They
 * are built on the same presets, and the same test checks their composition.
 * The four scenes live in `./composed.ts`, editor-free, so a host with no
 * editor reads the same objects (ADR 0045, amendment of 2026-12-11).
 */

/** The command a derived template is the picture of. Throws rather than skips. */
function byId(id: string): CommandDescriptor {
  const command = edgyCommands.find(entry => entry.id === id);
  if (!command) throw new Error(`[edgy] templates: no command "${id}"`);
  return command;
}

/**
 * The metamodel itself — the 12 elements and the 24 relations — lives in
 * `../metamodel.ts`, and the template that draws it in `./dynamic.ts`.
 * Re-exported here under the names they have always had: nothing that reads
 * them had to change.
 */
export {
  EDGY_DYNAMIC_NODES,
  EDGY_DYNAMIC_RELATIONS,
  type EdgyElementName,
} from '../metamodel';
export { DYN_SCALE, dynToModel, edgyDynamicTemplate } from './dynamic';

export const edgyTemplateCategory: TemplateCategory = {
  // The headless tab's identity, so `templateId` agrees in both.
  name: edgyComposedTemplateCategory.name,
  nameKey: edgyComposedTemplateCategory.nameKey,
  templates: [
    edgyFacetsOverviewTemplate,
    edgyCustomerJourneyTemplate,
    edgyServiceBlueprintTemplate,
    edgyOrganisationChartTemplate,
    // Kept: `addFacets`'s own label is "Enterprise Design facets" (the senior
    // sub-menu's wording), and this tile's tooltip has always said the
    // shorter "Facets diagram". `resolveTemplateName` still resolves it
    // through the command's `labelKey`, with THIS literal (not the command's)
    // as the fallback, so the tile keeps its own English wording with no
    // catalogue.
    templateFromCommand(
      byId('edgy.addFacets'),
      `<svg ${ATTRS}><circle cx="55" cy="34" r="18" fill="#00ea4e" opacity="0.9"/><circle cx="80" cy="34" r="18" fill="#034cee" opacity="0.9"/><circle cx="67" cy="54" r="18" fill="#ff0056" opacity="0.9"/></svg>`,
      'Facets diagram'
    ),
    edgyDynamicTemplate,
    // The blank board had no template at all until the palette was derived —
    // the coverage test is what said so.
    //
    // Kept, same reason as `addFacets` above: `addBoard`'s own label spells
    // out "(hover spotlight)", which this tile's tooltip never has.
    templateFromCommand(
      byId('edgy.addBoard'),
      `<svg ${ATTRS} fill="none"><rect x="8" y="9" width="119" height="62" rx="8" fill="${NOTATION_NEUTRALS.cardFill}" stroke="${NOTATION_NEUTRALS.cardBorder}" stroke-width="2"/><path d="M52 30 H84 M53 31 L66 58 M83 31 L70 58" stroke="${NODE_STROKE}" stroke-width="1.4"/><rect x="48" y="26" width="9" height="9" fill="#00ea4e"/><circle cx="84" cy="30" r="4.5" fill="#034cee"/><path d="M61 54 h8 l4 4 -4 4 h-8 z" fill="#ff0056"/></svg>`,
      'EDGY board'
    ),
    templateFromCommand(
      byId('edgy.addPeople'),
      `<svg ${ATTRS} fill="${NODE_STROKE}"><circle cx="67" cy="32" r="9" fill="none" stroke="${NODE_STROKE}" stroke-width="2.4"/><path d="M50 60 a17 17 0 0 1 34 0" fill="none" stroke="${NODE_STROKE}" stroke-width="2.4"/></svg>`
    ),
    templateFromCommand(
      byId('edgy.addOutcome'),
      `<svg ${ATTRS} fill="none"><rect x="20" y="24" width="95" height="34" rx="6" stroke="${NODE_STROKE}" stroke-width="2"/></svg>`
    ),
    templateFromCommand(
      byId('edgy.addObject'),
      `<svg ${ATTRS} fill="none"><rect x="20" y="24" width="95" height="34" stroke="${NODE_STROKE}" stroke-width="2"/></svg>`
    ),
    templateFromCommand(
      byId('edgy.addActivity'),
      `<svg ${ATTRS} fill="none"><path d="M20 24 H98 L116 41 H116 L98 58 H20 Z" stroke="${NODE_STROKE}" stroke-width="2" stroke-linejoin="round"/></svg>`
    ),
  ],
};

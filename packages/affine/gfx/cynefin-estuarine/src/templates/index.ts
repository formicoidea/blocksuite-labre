import {
  type TemplateCategory,
  templateFromCommand,
} from '@labre/affine-gfx-template';
import { NOTATION_NEUTRALS } from '@labre/affine-shared/consts';
import type { CommandDescriptor } from '@labre/std';

import { cynefinEstuarineCommands } from '../commands.js';
import {
  ATTRS,
  cynefinComposedTemplateCategory,
  cynefinDecisionSortingTemplate,
  estuarineComposedTemplateCategory,
  estuarineConstraintMapTemplate,
} from './composed.js';

/**
 * The Cynefin / Estuarine palettes — DERIVED from the toolbox, one template per
 * command.
 *
 * Every single-artefact entry below is what its command actually draws, run
 * once against a recording surface. Hand-written, they had drifted exactly as
 * far as a copy drifts: the hexagons had lost the `textFitMode` #52 gave them,
 * and the estuarine background was drawn at scale 1 where the button draws it
 * at `MAP_SCALE`. Derived, neither can happen again — and
 * `templates-parity.unit.spec.ts` re-runs each command and compares.
 *
 * The two COMPOSITIONS stay hand-written: a sorting board and a constraint map
 * are arrangements no single command draws. They are built on the same presets,
 * and the same test checks their composition. They live in `./composed.ts`,
 * editor-free, so a host with no editor reads the same objects (ADR 0045,
 * amendment of 2026-12-11).
 */

/** The command a derived template is the picture of. Throws rather than skips. */
function byId(id: string): CommandDescriptor {
  const command = cynefinEstuarineCommands.find(entry => entry.id === id);
  if (!command) throw new Error(`[cynefin-estuarine] templates: no "${id}"`);
  return command;
}

export const cynefinTemplateCategory: TemplateCategory = {
  // The headless tab's identity, so `templateId` agrees in both.
  name: cynefinComposedTemplateCategory.name,
  nameKey: cynefinComposedTemplateCategory.nameKey,
  templates: [
    cynefinDecisionSortingTemplate,
    // No name override: it would only restate `addCynefin`'s own
    // `labelFallback` as a second literal the panel could not translate — see
    // `resolveTemplateName`, which now reads the command's `labelKey` instead.
    templateFromCommand(
      byId('cynefin-estuarine.addCynefin'),
      `<svg ${ATTRS} fill="none"><rect x="14" y="12" width="107" height="56" rx="4" stroke="#2a9d99" stroke-width="1.6"/><path d="M67 12 V68 M14 40 H121" stroke="${NOTATION_NEUTRALS.divider}"/></svg>`
    ),
  ],
};

export const estuarineTemplateCategory: TemplateCategory = {
  name: estuarineComposedTemplateCategory.name,
  nameKey: estuarineComposedTemplateCategory.nameKey,
  templates: [
    estuarineConstraintMapTemplate,
    // No name override: same reason as `addCynefin` above.
    templateFromCommand(
      byId('cynefin-estuarine.addEstuarineMap'),
      `<svg ${ATTRS} fill="none"><path d="M24 10 V70 M24 70 H120" stroke="#941253" stroke-width="2.4"/><path d="M30 52 q40 -30 84 -34" stroke="#5ecc44" stroke-width="2" fill="none"/></svg>`
    ),
    // Kept, unlike the two overrides above: `addConstraintHexagon`'s own
    // label is "Hexagon node" (the generic node-picker's wording), and this
    // tile is specifically the CONSTRAINT preset of it — a name of its own,
    // not a restatement. `resolveTemplateName` still resolves it through the
    // command's `labelKey`, with THIS literal (not the command's) as the
    // fallback, so the tile keeps its own English wording with no catalogue.
    templateFromCommand(
      byId('cynefin-estuarine.addConstraintHexagon'),
      `<svg ${ATTRS} fill="none"><path d="M67 24 l18 11 l0 22 l-18 11 l-18 -11 l0 -22 z" fill="#34c724" stroke="#1f1f1f" stroke-width="2"/></svg>`,
      'Hexagon constraint'
    ),
  ],
};

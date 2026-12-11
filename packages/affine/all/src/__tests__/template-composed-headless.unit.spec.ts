/**
 * The frameworks' hand-composed templates as a host with no editor reads them
 * (ADR 0045, amendment of 2026-12-11 on composed templates), held to the
 * Templates panel of a real editor.
 *
 * The product decision: a host with no editor places what the toolbar draws
 * through the framework's toolbox (`<FRAMEWORK>_TOOLBOX` on `./interchange`),
 * and reads from the catalogue only what the toolbar does NOT draw — the
 * worked scenes and example maps. So each framework's `./interchange` entry
 * ships one `…ComposedTemplateCategory` per panel tab that has a composed
 * template, holding those templates only, under the tab's own `name` and
 * `nameKey`. Every other card of a framework tab is derived from a command
 * (`commandId`), or is the swatch of a tool-arming command listed below.
 *
 * What it would catch:
 * - a new hand-composed template (no `commandId`) added to a framework tab and
 *   forgotten in its headless category: a host with no editor would silently
 *   lack it. Every card of a framework tab is composed (and headless), derived
 *   (`commandId`), or a listed tool swatch — nothing else passes;
 * - a headless category that copies rather than shares the panel's objects,
 *   or carries another `name` / `nameKey` (its `templateId`s would stop
 *   matching the editor's);
 * - a headless category holding a derived card, which a host would place a
 *   second way beside the toolbox;
 * - a tool swatch whose command is gone or no longer arms a tool, or a stale
 *   entry in the swatch list.
 */
import { ViewExtensionManager } from '@labre/affine-ext-loader';
import { bpmnComposedTemplateCategory } from '@labre/affine-gfx-bpmn/interchange';
import {
  cynefinComposedTemplateCategory,
  estuarineComposedTemplateCategory,
} from '@labre/affine-gfx-cynefin-estuarine/interchange';
import { edgyComposedTemplateCategory } from '@labre/affine-gfx-edgy/interchange';
import { TemplateCategoryIdentifier } from '@labre/affine-gfx-template';
import {
  loadTemplates,
  type TemplateCategory,
  templateId,
} from '@labre/affine-gfx-template/catalogue';
import { wardleyComposedTemplateCategory } from '@labre/affine-gfx-wardley/interchange';
import { Container } from '@labre/global/di';
import type { FrameworkId } from '@labre/std';
import { describe, expect, test } from 'vitest';

import { getCommands } from '../commands.js';
import { getInternalViewExtensions } from '../extensions/view.js';
import { type BlockFlags, OPTIONAL_BLOCKS } from '../flags.js';
import { FRAMEWORK_DESCRIPTORS } from '../frameworks.js';

/**
 * Each framework's headless composed categories. Typed by `FrameworkId`, so a
 * new framework is a compile error here until it says what it ships; an empty
 * list means every card of its tabs is derived from the toolbar.
 */
const COMPOSED: Record<FrameworkId, readonly TemplateCategory[]> = {
  wardley: [wardleyComposedTemplateCategory],
  edgy: [edgyComposedTemplateCategory],
  'cynefin-estuarine': [
    cynefinComposedTemplateCategory,
    estuarineComposedTemplateCategory,
  ],
  bpmn: [bpmnComposedTemplateCategory],
  'ddd-event-storming': [],
  c4: [],
  'ddd-core-domain': [],
  'ddd-context-map': [],
  uml: [],
};

/**
 * The hand-written cards that stand for a toolbar command which ARMS A TOOL
 * rather than drawing anything, so no snapshot can be recorded from it (the
 * reason they carry no `commandId`): a host places those through the
 * toolbox's builders, like every derived card.
 */
const TOOL_SWATCHES: Record<string, string> = {
  'Wardley/Link': 'wardley.linkTool',
  'Wardley/Evolution arrow': 'wardley.evolutionArrow',
  'Wardley/Area (polygon)': 'wardley.addAreaPolygon',
  'BPMN/Sequence flow': 'bpmn.sequenceFlowTool',
};

const ALL_OFF = Object.fromEntries(
  OPTIONAL_BLOCKS.map(block => [block, false])
) as BlockFlags;

/** The categories the view extensions of an edgeless editor register. */
function contributed(flags: BlockFlags): TemplateCategory[] {
  const manager = new ViewExtensionManager(getInternalViewExtensions(flags));
  const container = new Container();
  manager.get('edgeless').forEach(ext => ext.setup(container));
  return [...container.provider().getAll(TemplateCategoryIdentifier).values()];
}

/** The panel tabs one framework's flag adds to an editor with every flag off. */
function tabsOf(id: FrameworkId): TemplateCategory[] {
  const ungated = new Set(contributed(ALL_OFF));
  return contributed({ ...ALL_OFF, [id]: true }).filter(
    category => !ungated.has(category)
  );
}

describe('the composed templates a host with no editor reads', () => {
  test.each(FRAMEWORK_DESCRIPTORS.map(d => d.id))(
    '%s: every card is composed (headless), derived or a tool swatch',
    async id => {
      const tabs = tabsOf(id);
      expect(tabs.length, 'a framework contributes a tab').toBeGreaterThan(0);
      const composed = COMPOSED[id];

      // Every headless category is one of the framework's tabs, by identity
      // of name and label.
      for (const headless of composed) {
        const tab = tabs.find(t => t.name === headless.name);
        expect(tab, `a panel tab named "${headless.name}"`).toBeDefined();
        expect(headless.nameKey).toBe(tab!.nameKey);
      }

      for (const tab of tabs) {
        const panel = await loadTemplates(tab);
        const headless = composed.find(c => c.name === tab.name);
        const shared = headless ? await loadTemplates(headless) : [];

        // The headless templates are the panel's own objects, and composed.
        if (headless) expect(shared.length, tab.name).toBeGreaterThan(0);
        for (const template of shared) {
          expect(panel, templateId(tab, template)).toContain(template);
          expect(template.commandId, templateId(tab, template)).toBeUndefined();
        }

        // Every panel card is shared, derived, or a listed tool swatch: a
        // composed card missing from its headless category (or a tab with
        // composed cards and no headless category at all) shows here.
        const unaccounted = panel
          .filter(
            template =>
              !shared.includes(template) &&
              template.commandId === undefined &&
              TOOL_SWATCHES[templateId(tab, template)] === undefined
          )
          .map(template => templateId(tab, template));
        expect(unaccounted).toEqual([]);
      }
    },
    60_000
  );

  test('every tool swatch is a panel card standing for a tool command', async () => {
    const tabs = contributed({});
    const commands = new Map(
      getCommands().map(command => [command.id, command])
    );
    for (const [tid, commandId] of Object.entries(TOOL_SWATCHES)) {
      const [categoryName, name] = tid.split('/');
      const tab = tabs.find(t => t.name === categoryName);
      expect(tab, tid).toBeDefined();
      const card = (await loadTemplates(tab!)).find(t => t.name === name);
      expect(card, `${tid} is still a panel card`).toBeDefined();
      expect(card!.commandId, tid).toBeUndefined();
      expect(commands.get(commandId)?.kind, `${commandId} arms a tool`).toBe(
        'tool'
      );
    }
  });
});

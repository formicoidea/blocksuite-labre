/**
 * GUARD — the database's slash entries speak the host's language (#572,
 * labre recette of 1.1).
 *
 * « Table View » and « Kanban View » hard-coded their name, description and
 * tooltip caption in English: a French host showed them in English right
 * beside « Vue liée d'une base », which was keyed.
 *
 * What it would have caught: an entry whose name, description or caption
 * has no wording, or a wording whose fallback is not the English the entry
 * is matched by (`name` stays the entry's English identity for search and
 * tests), or a word drawn in the entry's picture and never keyed (labre
 * recette of 2026-12-30: a table in English beside a French entry).
 */
import {
  VIEW_NAME_KANBAN,
  VIEW_NAME_TABLE,
} from '@labre/affine-database-engine/translations';
import { TranslationProvider } from '@labre/affine-shared/services';
import {
  resolveSlashTooltipFigure,
  type SlashMenuActionItem,
} from '@labre/affine-widget-slash-menu';
import type { BlockStdScope } from '@labre/std';
import { render, type TemplateResult } from 'lit';
import { describe, expect, test } from 'vitest';

import { databaseSlashMenuConfig } from '../configs/slash-menu.js';

const items = databaseSlashMenuConfig.items as SlashMenuActionItem[];

describe('the database slash entries', () => {
  test.each([
    ['Table View', VIEW_NAME_TABLE],
    ['Kanban View', VIEW_NAME_KANBAN],
  ] as const)('%s: name, description and caption are keyed', (name, word) => {
    const item = items.find(entry => entry.name === name);
    expect(item, name).toBeDefined();
    expect(item!.nameWording).toBe(word);
    expect(item!.tooltip?.captionWording).toBe(word);
    expect(item!.descriptionWording?.[0]).toMatch(/^com\.labre\.database\./);
    expect(item!.descriptionWording?.[1]).toBe(item!.description);
  });

  test.each(['Table View', 'Kanban View'])(
    '%s: every word of its picture is keyed',
    name => {
      const { tooltip } = items.find(entry => entry.name === name)!;
      const std = {
        getOptional: (key: unknown) =>
          key === TranslationProvider ? { t: () => 'FR' } : null,
      } as unknown as BlockStdScope;
      const box = document.createElement('div');
      render(resolveSlashTooltipFigure(std, tooltip!), box);
      const words = [...box.querySelectorAll('tspan')]
        .map(({ textContent }) => textContent)
        .filter(text => !/^\d+$/.test(text ?? ''));
      expect(words.length).toBeGreaterThan(5);
      expect(new Set(words)).toEqual(new Set(['FR']));
    }
  );

  // A host that draws a tooltip itself reads `figure` as the picture it has
  // always been: the type as much as the value is the contract.
  test.each(['Table View', 'Kanban View'])(
    '%s: its figure is still a picture, in English',
    name => {
      const { tooltip } = items.find(entry => entry.name === name)!;
      const figure: TemplateResult = tooltip!.figure;
      const box = document.createElement('div');
      render(figure, box);
      expect(box.querySelector('svg')).not.toBeNull();
      expect(box.textContent).toContain('Untitled');
    }
  );
});

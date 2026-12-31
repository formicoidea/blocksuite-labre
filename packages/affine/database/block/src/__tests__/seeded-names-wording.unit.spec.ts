/**
 * GUARD: what a database writes or shows of its own is said in the host's
 * language (labre recette of 2026-12-30). A French base had « Column »
 * properties and a « Title » column in English.
 *
 * What it would have caught:
 * - the seed of a new property's name, or its number, left in English;
 * - the fixed title column, or "Block Type", named in English;
 * - a stored name translated afterwards: a seed is said once, at creation;
 * - an English host, or a data source without an editor, that says anything
 *   but the names of 6.0.
 */
import {
  type DatabaseBlockModel,
  DatabaseBlockSchemaExtension,
  NoteBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  FeatureFlagService,
  TranslationProvider,
} from '@labre/affine-shared/services';
import { EditorHostKey } from '@labre/affine-database-engine';
import type { EditorHost } from '@labre/std';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { describe, expect, test } from 'vitest';

import { DatabaseBlockDataSource } from '../data-source.js';
import {
  DATABASE_PROPERTY_BLOCK_TYPE,
  DATABASE_PROPERTY_DEFAULT_NAME,
  DATABASE_TYPE_TITLE,
} from '../translations.js';

const FRENCH: Record<string, string> = {
  [DATABASE_PROPERTY_DEFAULT_NAME[0]]: 'Colonne',
  [DATABASE_PROPERTY_BLOCK_TYPE[0]]: 'Type de bloc',
  [DATABASE_TYPE_TITLE[0]]: 'Titre',
};

function database() {
  const workspace = new TestWorkspace({ id: 'seeded-names' });
  workspace.meta.initialize();
  const store = workspace.createDoc('doc0').getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      DatabaseBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  store.load();
  const rootId = store.addBlock('affine:page', { title: new Text('page') });
  const noteId = store.addBlock('affine:note', {}, rootId);
  const id = store.addBlock('affine:database', { columns: [] }, noteId);
  const model = store.getBlock(id)!.model as DatabaseBlockModel;
  /** A data source under a host whose catalogue is \`words\`. */
  const sourceUnder = (words?: Record<string, string>) => {
    const source = new DatabaseBlockDataSource(model);
    const std = {
      getOptional: (key: unknown) =>
        key === TranslationProvider ? { t: (id: string) => words?.[id] } : null,
    };
    source.serviceSet(EditorHostKey, { std } as unknown as EditorHost);
    return source;
  };
  return { model, sourceUnder };
}

describe('the names a database gives by itself', () => {
  test('are the reader’s, and a seed keeps the words of its author', () => {
    const { model, sourceUnder } = database();
    const french = sourceUnder(FRENCH);
    french.propertyAdd('end');
    french.propertyAdd('end');
    const names = () => model.props.columns.map(column => column.name);
    expect(names()).toEqual(['Colonne', 'Colonne 2']);
    expect(french.propertyNameGet('title')).toBe('Titre');
    expect(french.propertyNameGet('type')).toBe('Type de bloc');

    const english = sourceUnder();
    expect(
      model.props.columns.map(({ id }) => english.propertyNameGet(id))
    ).toEqual(['Colonne', 'Colonne 2']);
    english.propertyAdd('end');
    expect(names()).toEqual(['Colonne', 'Colonne 2', 'Column']);
  });

  test('are the English of 6.0 without an editor', () => {
    const { model } = database();
    const source = new DatabaseBlockDataSource(model);
    source.propertyAdd('end');
    source.propertyAdd('end');
    expect(model.props.columns.map(column => column.name)).toEqual([
      'Column',
      'Column 2',
    ]);
    expect(source.propertyNameGet('title')).toBe('Title');
    expect(source.propertyNameGet('type')).toBe('Block Type');
  });
});

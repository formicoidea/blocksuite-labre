/**
 * The stored half of connector line jumps — `ConnectorElementModel.crossing`,
 * a RED ZONE field (ADR 0060).
 *
 * Why it exists: `packages/affine/model` is the file format, and the field is
 * only migration-free if Flat — the behaviour of every connector before it —
 * is the ABSENT key, both when a connector is created and when a user picks
 * Flat again after Bump or Gap. And the values are persisted, so the list is
 * append-only: a rename here would turn every stored hop flat on the next
 * client.
 */
import { describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { CONNECTOR_CROSSINGS, ConnectorElementModel } from '../index.js';

function connector() {
  const doc = new Y.Doc();
  const yMap = new Y.Map<unknown>();
  doc.getMap<Y.Map<unknown>>('elements').set('connector-1', yMap);
  const surface = {
    _decoratorState: { creating: false, deriving: false, skipField: false },
    getElementById: () => null,
    store: {
      readonly: false,
      transact: (fn: () => void) => doc.transact(fn),
      getBlock: () => undefined,
    },
  };
  const model = new ConnectorElementModel({
    id: 'connector-1',
    yMap,
    model: surface as never,
    stashedStore: new Map(),
    onChange: () => {},
  });
  return { model, yMap };
}

describe('ConnectorElementModel.crossing', () => {
  test('a new connector is flat and stores no `crossing` key', () => {
    const { model, yMap } = connector();

    expect(model.crossing).toBeUndefined();
    expect(yMap.has('crossing')).toBe(false);
  });

  test('bump and gap are stored as their string', () => {
    const { model, yMap } = connector();

    model.crossing = 'bump';
    expect(yMap.get('crossing')).toBe('bump');
    model.crossing = 'gap';
    expect(model.crossing).toBe('gap');
  });

  test('back to flat clears the key: the map is the one before ADR 0060', () => {
    const { model, yMap } = connector();
    const before = Array.from(yMap.keys()).sort();

    model.crossing = 'bump';
    model.clearField('crossing');

    expect(yMap.has('crossing')).toBe(false);
    expect(Array.from(yMap.keys()).sort()).toEqual(before);
    expect(model.crossing).toBeUndefined();
  });

  test('the persisted values, in menu order, append-only', () => {
    expect(CONNECTOR_CROSSINGS).toEqual(['bump', 'gap']);
  });
});

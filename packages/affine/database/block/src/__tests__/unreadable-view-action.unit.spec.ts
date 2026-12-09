/**
 * GUARD — the host's actions under a view whose source cannot be read (issue
 * #758): `DataSourcePickerService.unreadableViewAction`, asked by the
 * database block the way `noViewAction` (#707) is (`hostNoViewAction`).
 *
 * The Labre product owner decided (2026-11-25) that a view whose source was
 * deleted invites to pick another source or to create one. Until #758 the
 * host could act only on a missing source under `requireSource` (the
 * creation popover, whose "New empty source" creates a new DATABASE), and
 * `'trashed'` offered nothing at all.
 *
 * What it would have caught:
 * - the host asked for a block that is not one of its databases (no
 *   `externalSourceId`), without the method, or for `'loading'` (a spinner,
 *   transient: no gesture belongs there);
 * - the view named by the block's database when it reads a source of
 *   another one (`crossDatabaseViews`: the view's stored `databaseId`), or
 *   without its `sourceId`, `viewId`, document and block;
 * - a resolver's `null` not reaching the host as `'missing'`;
 * - a signal read in the host's body subscribing the render that asks it
 *   (asked inside `untracked`, as `noViewAction` is asked outside one);
 * - a host that throws breaking the notice instead of keeping the
 *   library's state (`null`, the error logged once);
 * - more than two buttons drawn (product owner, 2026-12-09), a warning on
 *   every render, or an action the library cannot honour drawn.
 *
 * The block around it (read-only, the live region, a signal flip, "Connect
 * a source" replaced, the click reaching `run` and the creation menu) is
 * held in a real editor by
 * `integration-test/…/page/database-unreadable-view-actions.spec.ts`.
 */
import type { DatabaseBlockModel } from '@labre/affine-model';
import type { DataSourcePickerService } from '@labre/affine-shared/services';
import { effect, signal } from '@preact/signals-core';
import { describe, expect, test, vi } from 'vitest';

import {
  drawnUnreadableActions,
  hostUnreadableViewAction,
} from '../unreadable-view-action.js';

function model(
  externalSourceId: string | undefined,
  views: readonly object[] = [{ id: 'v1', mode: 'table', sourceId: 's-1' }]
): DatabaseBlockModel {
  return {
    id: 'block-1',
    store: { id: 'doc-1' },
    props: { externalSourceId, views },
  } as unknown as DatabaseBlockModel;
}

const picker = (
  unreadableViewAction?: DataSourcePickerService['unreadableViewAction']
): DataSourcePickerService => ({
  list: () => signal([]),
  unreadableViewAction,
});

describe('the host is asked for the actions of an unreadable view (#758)', () => {
  test('names the view, its source, its database, the document and the block', () => {
    const answer = signal(null);
    const ask = vi.fn(() => answer);
    const result = hostUnreadableViewAction(
      picker(ask),
      model('host:plan'),
      'v1',
      'trashed'
    );
    expect(result).toBe(answer);
    expect(ask).toHaveBeenCalledWith({
      databaseId: 'host:plan',
      sourceId: 's-1',
      viewId: 'v1',
      docId: 'doc-1',
      blockId: 'block-1',
      reason: 'trashed',
    });
  });

  test("a view reading another database's source names that database", () => {
    const ask = vi.fn(() => signal(null));
    hostUnreadableViewAction(
      picker(ask),
      model('host:plan', [
        { id: 'v2', mode: 'table', sourceId: 's-3', databaseId: 'host:people' },
      ]),
      'v2',
      'unshared'
    );
    expect(ask).toHaveBeenCalledWith(
      expect.objectContaining({
        databaseId: 'host:people',
        sourceId: 's-3',
        viewId: 'v2',
        reason: 'unshared',
      })
    );
  });

  test("a resolver's null reaches the host as 'missing'", () => {
    const ask = vi.fn(() => signal(null));
    hostUnreadableViewAction(picker(ask), model('host:plan'), 'v1', 'missing');
    expect(ask).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'missing' })
    );
  });

  test('is never asked without the method, for a native block, or while loading', () => {
    const ask = vi.fn(() => signal(null));
    expect(
      hostUnreadableViewAction(picker(), model('host:plan'), 'v1', 'trashed')
    ).toBe(null);
    expect(
      hostUnreadableViewAction(null, model('host:plan'), 'v1', 'trashed')
    ).toBe(null);
    expect(
      hostUnreadableViewAction(picker(ask), model(undefined), 'v1', 'missing')
    ).toBe(null);
    expect(
      hostUnreadableViewAction(picker(ask), model('host:plan'), 'v1', 'loading')
    ).toBe(null);
    expect(
      hostUnreadableViewAction(picker(ask), model('host:plan'), 'v1', 'unknown')
    ).toBe(null);
    expect(ask).not.toHaveBeenCalled();
  });

  test('a signal the host reads in its body does not subscribe the caller', () => {
    const tracked = signal(0);
    const answer = signal(null);
    let runs = 0;
    const dispose = effect(() => {
      runs++;
      hostUnreadableViewAction(
        picker(() => (tracked.value, answer)),
        model('db-plan'),
        'v1',
        'trashed'
      );
    });
    tracked.value = 1;
    dispose();
    expect(runs).toBe(1);
  });

  test("a host that throws keeps the library's state", () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = hostUnreadableViewAction(
      picker(() => {
        throw new Error('host');
      }),
      model('host:plan'),
      'v1',
      'trashed'
    );
    expect(result).toBe(null);
    expect(error).toHaveBeenCalledTimes(1);
  });
});

describe('the actions drawn (#758)', () => {
  const run = { kind: 'run', label: 'Restaurer', run: () => {} } as const;
  const pick = { kind: 'pick', label: 'Choisir' } as const;
  const create = { kind: 'create', label: 'Créer' } as const;

  test("at most two, in the host's order, the rest ignored with one warning", () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const answer = { actions: [pick, create, run] };
    expect(drawnUnreadableActions(answer, () => true)).toEqual([pick, create]);
    expect(drawnUnreadableActions(answer, () => true)).toEqual([pick, create]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test('none the library cannot honour', () => {
    expect(
      drawnUnreadableActions(
        { actions: [pick, run] },
        action => action.kind === 'run'
      )
    ).toEqual([run]);
  });
});

/**
 * "Reset route" on the connector toolbar (ADR 0059, PO decision of
 * 2026-12-09): shown only for an ELBOWED connector whose route was moved by
 * hand, never on a read-only board, and it REMOVES the stored key — in one
 * undo step, on those connectors and on nothing else of the selection.
 *
 * Driven through the registered toolbar entry with a stand-in context, like
 * `end-label-editor.unit.spec.ts`: what can go wrong here is the predicate and
 * the write, not the toolbar's plumbing.
 *
 * @vitest-environment happy-dom
 */
import type { ConnectorElementModel } from '@labre/affine-model';
import { ConnectorMode } from '@labre/affine-model';
import type {
  ToolbarAction,
  ToolbarContext,
} from '@labre/affine-shared/services';
import { describe, expect, test } from 'vitest';

import { connectorToolbarConfig } from '../toolbar/config.js';
import { CONNECTOR_RESET_ROUTE, CONNECTOR_WORDINGS } from '../translations.js';

const action = connectorToolbarConfig.actions.find(
  candidate => candidate.id === 'e.reset-route'
) as ToolbarAction;

function connector(mode: ConnectorMode, routed: boolean) {
  const cleared: string[] = [];
  const model = {
    mode,
    orthogonalRoute: routed ? [[10, 10]] : undefined,
    clearField: (field: string) => cleared.push(field),
  } as unknown as ConnectorElementModel;
  return { model, cleared };
}

function context(models: ConnectorElementModel[], readonly = false) {
  let captures = 0;
  const ctx = {
    store: { readonly, captureSync: () => captures++ },
    getSurfaceModelsByType: () => models,
  } as unknown as ToolbarContext;
  return { ctx, captures: () => captures };
}

const shown = (ctx: ToolbarContext) => {
  const { when } = action;
  if (typeof when !== 'function') throw new Error('missing `when`');
  return when(ctx);
};

describe('the Reset route entry', () => {
  test('says its word through the catalogue', () => {
    expect(action.tooltipWording).toEqual(CONNECTOR_RESET_ROUTE);
    expect(CONNECTOR_RESET_ROUTE[0]).toBe(
      'com.labre.connector.toolbar.reset-route'
    );
    expect(CONNECTOR_WORDINGS).toContainEqual(CONNECTOR_RESET_ROUTE);
  });

  test('is shown only for an elbowed connector with a custom route', () => {
    const routed = connector(ConnectorMode.Orthogonal, true).model;
    const automatic = connector(ConnectorMode.Orthogonal, false).model;
    // A route left behind under another mode (an older client) is not
    // drawn, so there is nothing to reset from this connector's point of view.
    const curved = connector(ConnectorMode.Curve, true).model;

    expect(shown(context([routed]).ctx)).toBe(true);
    expect(shown(context([automatic]).ctx)).toBe(false);
    expect(shown(context([curved]).ctx)).toBe(false);
    expect(shown(context([automatic, routed]).ctx)).toBe(true);
    expect(shown(context([routed], true).ctx)).toBe(false);

    // A stored value the router cannot draw is no custom route either.
    const malformed = connector(ConnectorMode.Orthogonal, true).model;
    (malformed as unknown as { orthogonalRoute: unknown }).orthogonalRoute =
      'x';
    expect(shown(context([malformed]).ctx)).toBe(false);
  });

  test('removes the key on the re-routed connectors only, in one undo step', () => {
    const routed = connector(ConnectorMode.Orthogonal, true);
    const automatic = connector(ConnectorMode.Orthogonal, false);
    const { ctx, captures } = context([routed.model, automatic.model]);

    action.run?.(ctx);

    expect(routed.cleared).toEqual(['orthogonalRoute']);
    expect(automatic.cleared).toEqual([]);
    expect(captures()).toBe(1);
  });

  test('writes nothing on a read-only board', () => {
    const routed = connector(ConnectorMode.Orthogonal, true);
    const { ctx, captures } = context([routed.model], true);

    action.run?.(ctx);

    expect(routed.cleared).toEqual([]);
    expect(captures()).toBe(0);
  });
});

import { EdgelessCRUDIdentifier } from '@labre/affine-block-surface';
import {
  frameworkPaletteGroups,
  packColor,
  type PickColorEvent,
} from '@labre/affine-components/color-picker';
import type { LineDetailType } from '@labre/affine-components/edgeless-line-styles-panel';
import { createTextActions, normalizeTextBound } from '@labre/affine-gfx-text';
import {
  type ConnectorCrossing,
  ConnectorElementModel,
  type ConnectorElementProps,
  type ConnectorLabelProps,
  ConnectorMode,
  DEFAULT_FRONT_ENDPOINT_STYLE,
  DEFAULT_REAR_ENDPOINT_STYLE,
  DefaultTheme,
  LineWidth,
  PointStyle,
  resolveColor,
  StrokeStyle,
} from '@labre/affine-model';
import {
  CONNECTOR_SOURCE_LABEL,
  CONNECTOR_TARGET_LABEL,
  MENU_ARIA_STYLE,
  type ToolbarContext,
  type ToolbarGenericAction,
  type ToolbarModuleConfig,
  ToolbarModuleExtension,
  translateKey,
} from '@labre/affine-shared/services';
import {
  getMostCommonResolvedValue,
  getMostCommonValue,
} from '@labre/affine-shared/utils';
import type { MenuItem } from '@labre/affine-widget-edgeless-toolbar';
import {
  getRootBlock,
  LINE_STYLE_LIST,
  renderMenu,
} from '@labre/affine-widget-edgeless-toolbar';
import { Bound } from '@labre/global/gfx';
import {
  AddTextIcon,
  ConnectorCIcon,
  ConnectorEIcon,
  ConnectorLIcon,
  EndPointArrowIcon,
  EndPointCircleIcon,
  EndPointDiamondIcon,
  EndPointTriangleIcon,
  FlipDirectionIcon,
  ResetIcon,
  StartPointArrowIcon,
  StartPointCircleIcon,
  StartPointDiamondIcon,
  StartPointIcon,
  StartPointTriangleIcon,
} from '@blocksuite/icons/lit';
import {
  BlockFlavourIdentifier,
  getRegisteredCommands,
  runCommand,
} from '@labre/std';
import { html } from 'lit';
import { styleMap } from '@labre/global/lit';

import { isConnectorWithLabel } from '../connector-manager';
import { readOrthogonalRoute } from '../orthogonal-route.js';
import {
  INVERT_EDGE_DIRECTION,
  invertEdgeDirection,
} from '../direction/invert-direction';
import {
  asTypedEdge,
  edgeIsBound,
  roleVocabularies,
} from '../direction/typed-edge';
import { crossingModeOf } from '../element-renderer/crossings-below.js';
import { mountConnectorLabelEditor } from '../text';
import {
  CrossingBumpIcon,
  CrossingFlatIcon,
  CrossingGapIcon,
} from './crossing-icons.js';
import {
  EndPointDiamondHollowIcon,
  EndPointTriangleHollowIcon,
  StartPointDiamondHollowIcon,
  StartPointTriangleHollowIcon,
} from './hollow-endpoint-icons.js';
import {
  CONNECTOR_ADD_TEXT,
  CONNECTOR_CROSSING_BUMP,
  CONNECTOR_CROSSING_FLAT,
  CONNECTOR_CROSSING_GAP,
  CONNECTOR_CROSSING_MENU_ARIA,
  CONNECTOR_END_POINT_STYLE_MENU_ARIA,
  CONNECTOR_LABEL_CROSSING,
  CONNECTOR_LABEL_END_POINT_STYLE,
  CONNECTOR_LABEL_SHAPE,
  CONNECTOR_LABEL_START_POINT_STYLE,
  CONNECTOR_LABEL_STROKE_STYLE,
  CONNECTOR_LABEL_STYLE,
  CONNECTOR_MODE_WORDING,
  CONNECTOR_RESET_ROUTE,
  CONNECTOR_SHAPE_MENU_ARIA,
  CONNECTOR_START_POINT_STYLE_MENU_ARIA,
  CONNECTOR_TOOLTIP_CONNECTOR_SHAPE,
  CONNECTOR_TOOLTIP_FLIP_DIRECTION,
} from '../translations';

/**
 * Every `PointStyle` must appear in BOTH lists.
 *
 * `renderMenu` paints the menu's trigger with
 * `renderCurrentMenuItemWith(items, currentValue, 'icon')`, which returns
 * `undefined` for a value the list does not carry — an unlisted style gives a
 * blank button, so a connector created by a framework (or imported) with that
 * head shows an empty endpoint control. There is no test that can catch a
 * forgotten entry at the type level; `endpoint-style.unit.spec.ts` asserts the
 * coverage instead.
 */
export const FRONT_ENDPOINT_STYLE_LIST = [
  {
    value: PointStyle.None,
    icon: StartPointIcon(),
  },
  {
    value: PointStyle.Arrow,
    icon: StartPointArrowIcon(),
  },
  {
    value: PointStyle.Triangle,
    icon: StartPointTriangleIcon(),
  },
  {
    value: PointStyle.TriangleHollow,
    icon: StartPointTriangleHollowIcon(),
  },
  {
    value: PointStyle.Circle,
    icon: StartPointCircleIcon(),
  },
  {
    value: PointStyle.Diamond,
    icon: StartPointDiamondIcon(),
  },
  {
    value: PointStyle.DiamondHollow,
    icon: StartPointDiamondHollowIcon(),
  },
] as const satisfies MenuItem<PointStyle>[];

export const REAR_ENDPOINT_STYLE_LIST = [
  {
    value: PointStyle.Diamond,
    icon: EndPointDiamondIcon(),
  },
  {
    value: PointStyle.DiamondHollow,
    icon: EndPointDiamondHollowIcon(),
  },
  {
    value: PointStyle.Circle,
    icon: EndPointCircleIcon(),
  },
  {
    value: PointStyle.Triangle,
    icon: EndPointTriangleIcon(),
  },
  {
    value: PointStyle.TriangleHollow,
    icon: EndPointTriangleHollowIcon(),
  },
  {
    value: PointStyle.Arrow,
    icon: EndPointArrowIcon(),
  },
  {
    value: PointStyle.None,
    icon: StartPointIcon(),
  },
] as const satisfies MenuItem<PointStyle>[];

const CONNECTOR_MODE_LIST = [
  {
    key: 'Curve',
    value: ConnectorMode.Curve,
    icon: ConnectorCIcon(),
  },
  {
    key: 'Elbowed',
    value: ConnectorMode.Orthogonal,
    icon: ConnectorEIcon(),
  },
  {
    key: 'Straight',
    value: ConnectorMode.Straight,
    icon: ConnectorLIcon(),
  },
] as const satisfies MenuItem<ConnectorMode>[];

/**
 * What the "Crossings" menu offers (ADR 0060). `flat` is a menu value only:
 * the stored field has no such member, Flat is the ABSENT key.
 */
type CrossingChoice = 'flat' | ConnectorCrossing;

const CROSSING_FLAT: CrossingChoice = 'flat';

const CONNECTOR_CROSSING_LIST = [
  {
    key: CONNECTOR_CROSSING_FLAT[1],
    keyWording: CONNECTOR_CROSSING_FLAT,
    value: CROSSING_FLAT,
    icon: CrossingFlatIcon(),
  },
  {
    key: CONNECTOR_CROSSING_BUMP[1],
    keyWording: CONNECTOR_CROSSING_BUMP,
    value: 'bump',
    icon: CrossingBumpIcon(),
  },
  {
    key: CONNECTOR_CROSSING_GAP[1],
    keyWording: CONNECTOR_CROSSING_GAP,
    value: 'gap',
    icon: CrossingGapIcon(),
  },
] as const satisfies MenuItem<CrossingChoice>[];

/** The menu value of a connector: a value this build does not know is flat. */
function crossingChoiceOf(model: ConnectorElementModel): CrossingChoice {
  return crossingModeOf(model) ?? CROSSING_FLAT;
}

/**
 * Sets the crossing mode of every selected connector in ONE undo step, typed
 * edges of the frameworks included. Flat clears the key rather than storing a
 * value, so a connector set back to Flat stores what it did before ADR 0060.
 * Not a remembered style: `EditPropsStore`'s connector schema has no
 * `crossing` and drops it, so the next connector is flat (ADR 0060).
 */
function setCrossing(
  ctx: ToolbarContext,
  models: ConnectorElementModel[],
  choice: CrossingChoice
) {
  if (ctx.store.readonly) return;
  const changed = models.filter(model => crossingChoiceOf(model) !== choice);
  if (changed.length === 0) return;

  const crud = ctx.std.get(EdgelessCRUDIdentifier);
  ctx.store.captureSync();
  ctx.store.transact(() => {
    changed.forEach(model => {
      if (choice === CROSSING_FLAT) {
        model.clearField('crossing');
        return;
      }
      crud.updateElement(model.id, { crossing: choice });
    });
  });
}

export const connectorToolbarConfig = {
  actions: [
    {
      id: 'a.stroke-color',
      content(ctx) {
        const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
        if (!models.length) return null;

        const enableCustomColor = ctx.features.getFlag('enable_color_picker');
        const theme = ctx.theme.edgeless$.value;

        const field = 'stroke';
        const firstModel = models[0];
        const strokeWidth =
          getMostCommonValue(models, 'strokeWidth') ?? LineWidth.Four;
        const strokeStyle =
          getMostCommonValue(models, 'strokeStyle') ?? StrokeStyle.Solid;
        const stroke =
          getMostCommonResolvedValue(models, field, stroke =>
            resolveColor(stroke, theme)
          ) ?? resolveColor(DefaultTheme.connectorColor, theme);

        const onPickColor = (e: PickColorEvent) => {
          switch (e.type) {
            case 'pick':
              {
                const color = e.detail.value;
                const props = packColor(field, color);
                const crud = ctx.std.get(EdgelessCRUDIdentifier);
                models.forEach(model => {
                  crud.updateElement(model.id, props);
                });
              }
              break;
            case 'start':
              ctx.store.captureSync();
              models.forEach(model => {
                model.stash(field);
              });
              break;
            case 'end':
              ctx.store.transact(() => {
                models.forEach(model => {
                  model.pop(field);
                });
              });
              break;
          }
        };

        const onPickStrokeStyle = (e: CustomEvent<LineDetailType>) => {
          e.stopPropagation();

          const { type, value } = e.detail;

          if (type === 'size') {
            updateModelsWith(ctx, models, 'strokeWidth', value);
            return;
          }

          updateModelsWith(ctx, models, 'strokeStyle', value);
        };

        // A link belongs to what it links: the carousel opens on the framework
        // of its endpoints, else of the board it crosses (`docs/adr/0027`).
        const carousel = frameworkPaletteGroups(
          ctx.std,
          models,
          DefaultTheme.Palettes
        );

        return html`
          <edgeless-color-picker-button
            class="stroke-color"
            .label="${translateKey(ctx.std, ...CONNECTOR_LABEL_STROKE_STYLE)}"
            .pick=${onPickColor}
            .color=${stroke}
            .theme=${theme}
            .hollowCircle=${true}
            .originalColor=${firstModel.stroke}
            .enableCustomColor=${enableCustomColor}
            .paletteGroups=${carousel.groups}
            .activeGroupKey=${carousel.activeKey}
            .std=${ctx.std}
          >
            <edgeless-line-styles-panel
              slot="other"
              style=${styleMap({
                display: 'flex',
                alignSelf: 'stretch',
                gap: '8px',
              })}
              @select=${onPickStrokeStyle}
              .lineSize=${strokeWidth}
              .lineStyle=${strokeStyle}
            ></edgeless-line-styles-panel>
            <editor-toolbar-separator
              slot="separator"
              data-orientation="horizontal"
            ></editor-toolbar-separator>
          </edgeless-color-picker-button>
        `;
      },
    },
    {
      id: 'b.style',
      when: ctx => ctx.features.getFlag('enable_edgeless_scribbled_style'),
      content(ctx) {
        const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
        if (!models.length) return null;

        const field = 'rough';
        const rough = getMostCommonValue(models, field) ?? false;
        const onPick = (value: boolean) => {
          updateModelsWith(ctx, models, field, value);
        };

        return renderMenu({
          // `label` stays the ENGLISH literal and `labelWording` carries the
          // key: `renderMenu` resolves it, and the menu shell's accessible
          // name no longer has to be sewn onto a translated word (#390).
          label: CONNECTOR_LABEL_STYLE[1],
          labelWording: CONNECTOR_LABEL_STYLE,
          menuAriaWording: MENU_ARIA_STYLE,
          items: LINE_STYLE_LIST,
          currentValue: rough,
          onPick,
          std: ctx.std,
        });
      },
    },
    {
      id: 'c.endpoint-style',
      actions: [
        {
          id: 'a.start-point-style',
          content(ctx) {
            const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
            if (!models.length) return null;

            const field = 'frontEndpointStyle';
            const pointStyle =
              getMostCommonValue(models, field) ?? DEFAULT_FRONT_ENDPOINT_STYLE;
            const onPick = (value: PointStyle) => {
              updateModelsWith(ctx, models, field, value);
            };

            return renderMenu({
              label: CONNECTOR_LABEL_START_POINT_STYLE[1],
              labelWording: CONNECTOR_LABEL_START_POINT_STYLE,
              menuAriaWording: CONNECTOR_START_POINT_STYLE_MENU_ARIA,
              items: FRONT_ENDPOINT_STYLE_LIST,
              currentValue: pointStyle,
              onPick,
              std: ctx.std,
            });
          },
        },
        {
          id: 'b.flip-direction',
          icon: FlipDirectionIcon(),
          tooltip: 'Flip direction',
          tooltipWording: CONNECTOR_TOOLTIP_FLIP_DIRECTION,
          /**
           * Hidden for a TYPED EDGE (`docs/adr/0010` M3).
           *
           * This entry swaps the two endpoint STYLES and does not touch
           * `source`/`target`. On a generalist connector that is honest — it is
           * an arrowhead menu. On an edge whose persisted direction is the
           * relation's orientation it would move the only visible sign of that
           * relation while leaving the relation intact: the picture and the
           * data would then disagree. Such an edge gets `d.invert-direction`
           * instead, which moves both.
           *
           * Not gated on any framework flag: the vocabulary that answers "is
           * this a typed edge" is registered by the always-on render extension,
           * so a Wardley link stays protected on a board whose Wardley tooling
           * is switched off.
           *
           * `some`, so a MIXED selection hides it too: one swap applied to
           * every selected connector would still lie about the typed one, and
           * `b.invert-direction` appears in its place and acts on that half.
           * A typed edge with a free end also keeps it hidden — the entry is
           * hidden by what the element IS, never by what it happens to bind.
           */
          when: ctx =>
            !ctx
              .getSurfaceModelsByType(ConnectorElementModel)
              .some(model => asTypedEdge(roleVocabularies(ctx.std), model)),
          run(ctx) {
            const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
            if (!models.length) return;

            const frontEndpointStyle =
              getMostCommonValue(models, 'frontEndpointStyle') ??
              DEFAULT_FRONT_ENDPOINT_STYLE;
            const rearEndpointStyle =
              getMostCommonValue(models, 'rearEndpointStyle') ??
              DEFAULT_REAR_ENDPOINT_STYLE;

            if (frontEndpointStyle === rearEndpointStyle) return;

            for (const model of models) {
              ctx.std.get(EdgelessCRUDIdentifier).updateElement(model.id, {
                frontEndpointStyle: rearEndpointStyle,
                rearEndpointStyle: frontEndpointStyle,
              });
            }
          },
        },
        {
          id: 'c.end-point-style',
          content(ctx) {
            const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
            if (!models.length) return null;

            const field = 'rearEndpointStyle';
            const pointStyle =
              getMostCommonValue(models, field) ?? DEFAULT_REAR_ENDPOINT_STYLE;
            const onPick = (value: PointStyle) => {
              updateModelsWith(ctx, models, field, value);
            };

            return renderMenu({
              label: CONNECTOR_LABEL_END_POINT_STYLE[1],
              labelWording: CONNECTOR_LABEL_END_POINT_STYLE,
              menuAriaWording: CONNECTOR_END_POINT_STYLE_MENU_ARIA,
              items: REAR_ENDPOINT_STYLE_LIST,
              currentValue: pointStyle,
              onPick,
              std: ctx.std,
            });
          },
        },
        {
          /**
           * **Reverse direction** — M3 of `docs/adr/0010`, and the only
           * supported inversion of a typed edge.
           *
           * It sits where `b.flip-direction` would have been, appears only when
           * every selected connector is a typed edge, and runs the registered
           * command rather than a private copy of it — so the contextual
           * toolbar, the palette, Settings › Shortcuts and the agent all reach
           * the same behaviour and the same single telemetry emission.
           */
          id: 'b.invert-direction',
          icon: FlipDirectionIcon(),
          tooltip: invertEdgeDirection.labelFallback,
          // Reuses the registered command's own key/fallback — no restated
          // literal (see `direction/invert-direction.ts`).
          tooltipWording: [
            invertEdgeDirection.labelKey,
            invertEdgeDirection.labelFallback!,
          ],
          /**
           * Shown as soon as the selection holds ONE reversible typed edge, and
           * it then acts on the typed edges of that selection and on nothing
           * else — `invertibleEdges` is the same filter on both sides.
           *
           * `some`, not `every`, on purpose: a selection mixing a Wardley link
           * with a plain arrow used to show NEITHER this entry (not every model
           * is typed) nor `b.flip-direction` (some model is), so lassoing two
           * connectors silently took the direction affordance away. A partial
           * gesture that says what it did beats a menu that vanishes.
           */
          when: ctx =>
            ctx
              .getSurfaceModelsByType(ConnectorElementModel)
              .some(
                model =>
                  asTypedEdge(roleVocabularies(ctx.std), model) !== null &&
                  edgeIsBound(model)
              ),
          run(ctx) {
            const command = getRegisteredCommands(ctx.std).find(
              candidate => candidate.id === INVERT_EDGE_DIRECTION
            );
            if (!command) return;
            runCommand(ctx.std, command, {
              surface: 'contextual-toolbar',
              source: 'toolbar:general',
            });
          },
        },
        {
          id: 'd.connector-shape',
          content(ctx) {
            const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
            if (!models.length) return null;

            const field = 'mode';
            const mode =
              getMostCommonValue(models, field) ?? ConnectorMode.Orthogonal;
            const onPick = (value: ConnectorMode) => {
              updateModelsWith(ctx, models, field, value);
            };

            const items = CONNECTOR_MODE_LIST.map(item => ({
              ...item,
              key: translateKey(ctx.std, ...CONNECTOR_MODE_WORDING[item.value]),
            }));

            return renderMenu({
              label: CONNECTOR_LABEL_SHAPE[1],
              labelWording: CONNECTOR_LABEL_SHAPE,
              menuAriaWording: CONNECTOR_SHAPE_MENU_ARIA,
              tooltip: CONNECTOR_TOOLTIP_CONNECTOR_SHAPE[1],
              tooltipWording: CONNECTOR_TOOLTIP_CONNECTOR_SHAPE,
              items,
              currentValue: mode,
              onPick,
              std: ctx.std,
            });
          },
        },
        {
          id: 'e.connector-crossing',
          content(ctx) {
            const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
            if (!models.length) return null;

            const choice =
              getMostCommonValue(
                models.map(model => ({ crossing: crossingChoiceOf(model) })),
                'crossing'
              ) ?? CROSSING_FLAT;

            return renderMenu({
              label: CONNECTOR_LABEL_CROSSING[1],
              labelWording: CONNECTOR_LABEL_CROSSING,
              menuAriaWording: CONNECTOR_CROSSING_MENU_ARIA,
              items: CONNECTOR_CROSSING_LIST,
              currentValue: choice,
              onPick: value => setCrossing(ctx, models, value),
              std: ctx.std,
            });
          },
        },
      ],
    },
    {
      /**
       * **Reset route** — gives an elbowed connector whose segments were moved
       * by hand its automatic route back (ADR 0059). Shown only when the
       * selection holds such a connector, and it acts on those alone. The key
       * is REMOVED, so the connector stores what it stored before the gesture.
       */
      id: 'e.reset-route',
      icon: ResetIcon(),
      tooltip: CONNECTOR_RESET_ROUTE[1],
      tooltipWording: CONNECTOR_RESET_ROUTE,
      when: ctx =>
        !ctx.store.readonly &&
        ctx.getSurfaceModelsByType(ConnectorElementModel).some(hasCustomRoute),
      run(ctx) {
        if (ctx.store.readonly) return;
        const models = ctx
          .getSurfaceModelsByType(ConnectorElementModel)
          .filter(hasCustomRoute);
        if (!models.length) return;

        ctx.store.captureSync();
        for (const model of models) model.clearField('orthogonalRoute');
      },
    },
    {
      id: 'g.text',
      tooltip: 'Add text',
      tooltipWording: CONNECTOR_ADD_TEXT,
      icon: AddTextIcon(),
      when(ctx) {
        const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
        return models.length === 1 && !models[0].text;
      },
      run(ctx) {
        const model = ctx.getCurrentModelByType(ConnectorElementModel);
        if (!model) return;

        const rootModel = ctx.store.root;
        if (!rootModel) return;

        const rootBlock = getRootBlock(ctx);
        if (!rootBlock) return;

        mountConnectorLabelEditor(model, rootBlock);
      },
    },
    /**
     * The two END labels (`docs/adr/0018` phase 2).
     *
     * After the caption and its style controls, because that is the order the
     * notation itself has: an association is named in the middle and adorned at
     * its ends. Each entry appears only while its own end is bare — an end
     * label that exists is edited by double-clicking it, exactly as the caption
     * is, and `g.text` has always hidden itself on the same rule.
     *
     * Wordings, not literals: the row is a host's UI, and a hard-coded "Source
     * label" is the one word a translated editor cannot translate (#183).
     */
    ...(['source', 'target'] as const).map<ToolbarGenericAction>(end => ({
      id: end === 'source' ? 'h.source-label' : 'h.target-label',
      tooltipWording:
        end === 'source' ? CONNECTOR_SOURCE_LABEL : CONNECTOR_TARGET_LABEL,
      labelWording:
        end === 'source' ? CONNECTOR_SOURCE_LABEL : CONNECTOR_TARGET_LABEL,
      icon: AddTextIcon(),
      when(ctx: ToolbarContext) {
        const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
        if (models.length !== 1) return false;
        return end === 'source'
          ? !models[0].sourceLabel
          : !models[0].targetLabel;
      },
      run(ctx: ToolbarContext) {
        const model = ctx.getCurrentModelByType(ConnectorElementModel);
        if (!model) return;

        const rootBlock = getRootBlock(ctx);
        if (!rootBlock) return;

        mountConnectorLabelEditor(model, rootBlock, undefined, { which: end });
      },
    })),
    // id: `g.text`
    ...createTextActions(
      ConnectorElementModel,
      'connector',
      (ctx, model, props) => {
        if (!isConnectorWithLabel(model)) return;

        const labelStyle = { ...model.labelStyle, ...props };

        // No need to adjust element bounds
        if (props['textAlign'] || props['textDecoration']) {
          ctx.std
            .get(EdgelessCRUDIdentifier)
            .updateElement(model.id, { labelStyle });
          return;
        }

        const { fontFamily, fontStyle, fontSize, fontWeight } = labelStyle;
        const {
          text,
          labelXYWH,
          labelConstraints: { hasMaxWidth, maxWidth },
        } = model;
        const prevBounds = Bound.fromXYWH(labelXYWH || [0, 0, 16, 16]);
        const center = prevBounds.center;
        const bounds = normalizeTextBound(
          {
            yText: text!,
            fontFamily,
            fontStyle,
            fontSize,
            fontWeight,
            hasMaxWidth,
            maxWidth,
          },
          prevBounds
        );
        bounds.center = center;

        ctx.std.get(EdgelessCRUDIdentifier).updateElement(model.id, {
          labelStyle,
          labelXYWH: bounds.toXYWH(),
        });
      },
      model => model.labelStyle,
      (model, type, _) => model[type]('labelStyle')
    ).map<ToolbarGenericAction>(action => ({
      ...action,
      id: `g.text-${action.id}`,
      when(ctx) {
        const models = ctx.getSurfaceModelsByType(ConnectorElementModel);
        return models.length > 0 && models.every(model => model.hasLabel());
      },
    })),
  ],

  when: ctx => ctx.getSurfaceModelsByType(ConnectorElementModel).length > 0,
} as const satisfies ToolbarModuleConfig;

/** A route the router actually draws: elbowed, and a readable stored value. */
function hasCustomRoute(model: ConnectorElementModel) {
  return (
    model.mode === ConnectorMode.Orthogonal &&
    readOrthogonalRoute(model) !== null
  );
}

function updateModelsWith<
  T extends keyof Omit<ConnectorElementProps, keyof ConnectorLabelProps>,
>(
  ctx: ToolbarContext,
  models: ConnectorElementModel[],
  field: T,
  value: ConnectorElementProps[T]
) {
  ctx.store.captureSync();

  for (const model of models) {
    ctx.std
      .get(EdgelessCRUDIdentifier)
      .updateElement(model.id, { [field]: value });
  }
}

export const connectorToolbarExtension = ToolbarModuleExtension({
  id: BlockFlavourIdentifier('affine:surface:connector'),
  config: connectorToolbarConfig,
});

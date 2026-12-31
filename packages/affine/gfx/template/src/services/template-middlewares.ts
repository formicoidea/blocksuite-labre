import {
  applyCreationLayer,
  generateElementId,
  sortIndex,
} from '@labre/affine-block-surface';
import {
  type ConnectorElementModel,
  isOrthogonalRoute,
} from '@labre/affine-model';
import { Bound } from '@labre/global/gfx';
import { assertType } from '@labre/global/utils';
import type { BlockStdScope } from '@labre/std';
import { generateKeyBetweenV2 } from '@labre/std/gfx';
import type { BlockSnapshot, SnapshotNode } from '@labre/store';

import type { SlotBlockPayload, TemplateJob } from './template.js';

/**
 * Everything a template inserts lands in the viewer's active layer (ADR 0031
 * §6). The insertion bypasses both stamped paths — its elements are merged
 * straight into the surface's elements map, its blocks go through
 * `store.addBlock` — so the layer is stamped on the snapshot before it is
 * written, with the same rule as every other creation.
 */
export const createActiveLayerMiddleware = (std: BlockStdScope) => {
  return (job: TemplateJob) => {
    job.slots.beforeInsert.subscribe(payload => {
      if (payload.type !== 'block') return;
      const { props, flavour } = payload.data.blockJson;
      if (flavour === 'affine:surface') {
        Object.values(
          props.elements as Record<string, Record<string, unknown>>
        ).forEach(element => applyCreationLayer(std, element));
        return;
      }
      if (typeof props.xywh === 'string') applyCreationLayer(std, props);
    });
  };
};

export const replaceIdMiddleware = (job: TemplateJob) => {
  const regeneratedIdMap = new Map<string, string>();

  job.slots.beforeInsert.subscribe(payload => {
    switch (payload.type) {
      case 'block':
        regenerateBlockId(payload.data);
        break;
    }
  });

  const regenerateBlockId = (data: SlotBlockPayload['data']) => {
    const { blockJson } = data;
    const newId = regeneratedIdMap.has(blockJson.id)
      ? regeneratedIdMap.get(blockJson.id)!
      : job.model.store.workspace.idGenerator();

    if (!regeneratedIdMap.has(blockJson.id)) {
      regeneratedIdMap.set(blockJson.id, newId);
    }

    blockJson.id = newId;

    data.parent = data.parent
      ? (regeneratedIdMap.get(data.parent) ?? data.parent)
      : undefined;

    if (blockJson.flavour === 'affine:surface-ref') {
      assertType<
        SnapshotNode<{
          reference: string;
        }>
      >(blockJson);

      blockJson.props['reference'] =
        regeneratedIdMap.get(blockJson.props['reference']) ?? '';
    }

    // A card out of a template points at a page that already exists (ADR 0071).
    if (
      blockJson.flavour === 'affine:embed-linked-doc' ||
      blockJson.flavour === 'affine:embed-synced-doc'
    ) {
      blockJson.props['origin'] = false;
    }

    if (blockJson.flavour === 'affine:surface') {
      const elements: Record<string, Record<string, unknown>> = {};
      const defered: string[] = [];

      Object.entries(
        blockJson.props.elements as Record<string, Record<string, unknown>>
      ).forEach(([id, val]) => {
        const newId = generateElementId();

        regeneratedIdMap.set(id, newId);
        val.id = newId;
        elements[newId] = val;
        job.insertedElementIds.push(newId);

        if (['connector', 'group', 'mindmap'].includes(val['type'] as string)) {
          defered.push(newId);
        }
      });

      blockJson.children.forEach(block => {
        regeneratedIdMap.set(block.id, job.model.store.workspace.idGenerator());
      });

      defered.forEach(id => {
        const element = elements[id]!;

        switch (element['type'] as string) {
          case 'group':
            {
              const children = element['children'] as {
                json: Record<string, boolean>;
              };
              const newChildrenJson: Record<string, boolean> = {};

              Object.entries(children.json).forEach(([key, val]) => {
                newChildrenJson[regeneratedIdMap.get(key) ?? key] = val;
              });

              children.json = newChildrenJson;
            }

            break;
          case 'connector':
            {
              const target = element['target'] as { id?: string };

              if (target.id) {
                element['target'] = {
                  ...target,
                  id: regeneratedIdMap.get(target.id),
                };
              }

              const source = element['source'] as { id?: string };

              if (source.id) {
                element['source'] = {
                  ...source,
                  id: regeneratedIdMap.get(source.id),
                };
              }
            }
            break;
          case 'mindmap':
            {
              // A mindmap stores its node-shape ids as the keys (and `parent`
              // back-refs) of its `children` y-map; remap both to the
              // regenerated shape ids. Same wrapped `{ json }` shape as a group.
              type MindmapNodeDetail = {
                index: string;
                parent?: string;
                collapsed?: boolean;
              };
              const children = element['children'] as {
                json: Record<string, MindmapNodeDetail>;
              };
              const newJson: Record<string, MindmapNodeDetail> = {};

              Object.entries(children.json).forEach(([key, val]) => {
                const newVal = { ...val };
                if (newVal.parent) {
                  newVal.parent =
                    regeneratedIdMap.get(newVal.parent) ?? newVal.parent;
                }
                newJson[regeneratedIdMap.get(key) ?? key] = newVal;
              });

              children.json = newJson;
            }
            break;
        }
      });

      blockJson.props.elements = elements;
    }

    // remap childElementIds of frame
    if (blockJson.flavour === 'affine:frame') {
      assertType<Record<string, boolean>>(blockJson.props.childElementIds);
      const newChildElementIds: Record<string, boolean> = {};
      Object.entries(blockJson.props.childElementIds).forEach(([key, val]) => {
        newChildElementIds[regeneratedIdMap.get(key) ?? key] = val;
      });
      blockJson.props.childElementIds = newChildElementIds;
    }
  };
};

/**
 * Every inserted frame takes a fresh `presentationIndex` AFTER the last frame
 * of the document, the template's frames keeping their relative order. A
 * saved frame's snapshot carries its source's key, so without this the copy
 * shared the source's slideshow position, and so did every further insertion;
 * the clipboard has always minted fresh keys on paste
 * (`EdgelessClipboardFrameConfig`, `newPresentationIndexes`).
 *
 * Keyed by the snapshot OBJECT, not its id, so it works on either side of
 * `replaceIdMiddleware` (`template-presentation-index.unit.spec.ts`).
 */
export const createPresentationIndexMiddleware = (job: TemplateJob) => {
  const fresh = new Map<BlockSnapshot, string>();
  const keyOf = (props: Record<string, unknown>) =>
    typeof props.presentationIndex === 'string' ? props.presentationIndex : '';

  job.slots.beforeInsert.subscribe(payload => {
    if (payload.type === 'template') {
      const inserted: BlockSnapshot[] = [];
      job.walk(block => {
        if (block.flavour === 'affine:frame') inserted.push(block);
      });
      if (!inserted.length) return;

      // The document's frames are all still the existing ones here.
      let last: string | null = null;
      for (const model of job.model.store.getModelsByFlavour('affine:frame')) {
        const key = keyOf(model.props as Record<string, unknown>);
        if (key && (last === null || key > last)) last = key;
      }

      inserted
        .sort((a, b) => {
          const ka = keyOf(a.props);
          const kb = keyOf(b.props);
          return ka < kb ? -1 : ka > kb ? 1 : 0;
        })
        .forEach(block => {
          last = generateKeyBetweenV2(last, null);
          fresh.set(block, last);
        });
      return;
    }

    const key = fresh.get(payload.data.blockJson);
    if (key) payload.data.blockJson.props.presentationIndex = key;
  });
};

export const createInsertPlaceMiddleware = (targetPlace: Bound) => {
  return (job: TemplateJob) => {
    if (job.type !== 'template') return;

    let templateBound: Bound | null = null;
    let offset: {
      x: number;
      y: number;
    };

    job.slots.beforeInsert.subscribe(blockData => {
      if (blockData.type === 'template') {
        templateBound = blockData.bound;

        if (templateBound) {
          offset = {
            x: targetPlace.x - templateBound.x,
            y: targetPlace.y - templateBound.y,
          };

          templateBound.x = targetPlace.x;
          templateBound.y = targetPlace.y;
        }
      } else {
        if (templateBound && offset) changePosition(blockData.data.blockJson);
      }
    });

    const ignoreType = new Set(['group', 'connector']);
    const changePosition = (blockJson: BlockSnapshot) => {
      if (blockJson.props.xywh) {
        const bound = Bound.deserialize(blockJson.props['xywh'] as string);

        blockJson.props['xywh'] = new Bound(
          bound.x + offset.x,
          bound.y + offset.y,
          bound.w,
          bound.h
        ).serialize();
      }

      if (blockJson.flavour === 'affine:surface') {
        Object.entries(
          blockJson.props.elements as Record<string, Record<string, unknown>>
        ).forEach(([_, val]) => {
          const type = val['type'] as string;

          if (ignoreType.has(type) && val['xywh']) {
            delete val['xywh'];
          }

          if (val['xywh']) {
            const bound = Bound.deserialize(val['xywh'] as string);

            val['xywh'] = new Bound(
              bound.x + offset.x,
              bound.y + offset.y,
              bound.w,
              bound.h
            ).serialize();
          }

          if (type === 'connector') {
            (['target', 'source'] as const).forEach(prop => {
              const propVal = val[prop];
              assertType<ConnectorElementModel['target']>(propVal);

              if (propVal['id'] || !propVal['position']) return;
              const pos = propVal['position'];

              propVal['position'] = [pos[0] + offset.x, pos[1] + offset.y];
            });

            // The two absolute points a connector may also store travel with
            // the template like a free end; a malformed route is left as it
            // is (ADR 0059).
            const route = val['orthogonalRoute'];
            if (isOrthogonalRoute(route)) {
              val['orthogonalRoute'] = route.map(([x, y]) => [
                x + offset.x,
                y + offset.y,
              ]);
            }
            const control = val['curveControlPoint'];
            if (isOrthogonalRoute([control])) {
              const [x, y] = control as [number, number];
              val['curveControlPoint'] = [x + offset.x, y + offset.y];
            }
          }
        });
      }
    };
  };
};

export const createStickerMiddleware = (
  center: {
    x: number;
    y: number;
  },
  getIndex: () => string
) => {
  return (job: TemplateJob) => {
    job.slots.beforeInsert.subscribe(blockData => {
      if (blockData.type === 'block') {
        changeInserPosition(blockData.data.blockJson);
      }
    });

    const changeInserPosition = (blockJson: BlockSnapshot) => {
      if (blockJson.flavour === 'affine:image' && blockJson.props.xywh) {
        const bound = Bound.deserialize(blockJson.props['xywh'] as string);

        blockJson.props['xywh'] = new Bound(
          center.x - bound.w / 2,
          center.y - bound.h / 2,
          bound.w,
          bound.h
        ).serialize();

        blockJson.props.index = getIndex();
      }
    };
  };
};

export const createRegenerateIndexMiddleware = (
  generateIndex: () => string
) => {
  return (job: TemplateJob) => {
    job.slots.beforeInsert.subscribe(blockData => {
      if (blockData.type === 'template') {
        generateIndexMap();
      }

      if (blockData.type === 'block') {
        resetIndex(blockData.data.blockJson);
      }
    });

    const indexMap = new Map<string, string>();

    const generateIndexMap = () => {
      const indexList: {
        id: string;
        index: string;
        flavour: string;
        element?: boolean;
      }[] = [];
      const frameList: {
        id: string;
        index: string;
      }[] = [];
      const groupIndexMap = new Map<
        string,
        {
          index: string;
          id: string;
        }
      >();

      job.walk(block => {
        if (block.props.index) {
          if (block.flavour === 'affine:frame') {
            frameList.push({
              id: block.id,
              index: block.props.index as string,
            });
          } else {
            indexList.push({
              id: block.id,
              index: block.props.index as string,
              flavour: block.flavour,
            });
          }
        }

        if (block.flavour === 'affine:surface') {
          Object.entries(
            block.props.elements as Record<string, Record<string, unknown>>
          ).forEach(([_, element]) => {
            indexList.push({
              index: element['index'] as string,
              flavour: element['type'] as string,
              id: element['id'] as string,
              element: true,
            });

            if (element['type'] === 'group') {
              const children = element['children'] as {
                json: Record<string, boolean>;
              };
              const groupIndex = {
                index: element['index'] as string,
                id: element['id'] as string,
              };

              Object.keys(children.json).forEach(key => {
                groupIndexMap.set(key, groupIndex);
              });
            }
          });
        }
      });

      indexList.sort((a, b) => sortIndex(a, b, groupIndexMap));
      frameList.sort((a, b) => sortIndex(a, b, groupIndexMap));

      frameList.forEach(index => {
        indexMap.set(index.id, generateIndex());
      });

      indexList.forEach(index => {
        indexMap.set(index.id, generateIndex());
      });
    };
    const resetIndex = (blockJson: BlockSnapshot) => {
      if (blockJson.props.index) {
        blockJson.props.index =
          indexMap.get(blockJson.id) ?? blockJson.props.index;
      }

      if (blockJson.flavour === 'affine:surface') {
        Object.entries(
          blockJson.props.elements as Record<string, Record<string, unknown>>
        ).forEach(([_, element]) => {
          if (element['index']) {
            element['index'] = indexMap.get(element['id'] as string);
          }
        });
      }
    };
  };
};

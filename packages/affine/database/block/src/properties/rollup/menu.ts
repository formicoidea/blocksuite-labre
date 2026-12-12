import { menu, type MenuConfig } from '@labre/affine-components/context-menu';
import type { Property, Wording } from '@labre/affine-database-engine';
import { DATA_VIEW_STATS_CALCULATE } from '@labre/affine-database-engine/translations';

import {
  DATABASE_RELATION_NOT_SET,
  DATABASE_RELATION_UNAVAILABLE,
  DATABASE_ROLLUP_CALCULATION_WORDINGS,
  DATABASE_ROLLUP_NO_RELATION,
  DATABASE_ROLLUP_PROPERTY,
  DATABASE_TYPE_RELATION,
} from '../../translations.js';
import {
  type RelationHost,
  relationHostOfView,
  type RelationPropertyData,
  relationTargetOf,
} from '../relation/host.js';
import { settingsInfo, settingsPostfix } from '../relation/menu.js';
import {
  readRollupCalculation,
  type RollupCalculation,
  rollupCalculationsFor,
} from './calculations.js';
import type { RollupPropertyData } from './define.js';

type RelationColumn = { id: string; name: string; sourceId?: string };

/** The relation columns of the rollup's own source, in their order. */
const relationColumns = (property: Property): RelationColumn[] => {
  const source = property.view.manager.dataSource;
  return source.properties$.value
    .filter(id => source.propertyTypeGet(id) === 'relation')
    .map(id => ({
      id,
      name: source.propertyNameGet(id),
      // A mirror targets its forward column's source.
      sourceId: relationTargetOf(
        source.propertyDataGet(id) as RelationPropertyData
      ),
    }));
};

const targetColumns = (host: RelationHost, sourceId: string | undefined) =>
  sourceId
    ? host
        .properties$(sourceId)
        .value.filter(column => column.type !== 'rollup')
    : [];

/**
 * The settings of a `rollup` column (ADR 0062, D8), drawn by the property
 * menu through `PropertyConfig.menu`: "Relation" (a relation column of this
 * source), "Property" (a column of its target, never a rollup) and
 * "Calculate" (what `rollupCalculationsFor` offers for that column's type).
 * A choice that makes a later one meaningless resets it at the gesture:
 * another relation forgets the property and the calculation, a property
 * whose type does not offer the calculation forgets the calculation. The
 * library computes nothing: the host does.
 */
export const rollupSettings = ({
  property,
  wording,
}: {
  property: Property;
  wording: Wording;
}): MenuConfig[] => {
  const host = relationHostOfView(property.view);
  if (!host) {
    return [
      settingsInfo(
        wording(DATABASE_RELATION_UNAVAILABLE),
        'dv-rollup-unavailable'
      ),
    ];
  }
  const data = () => property.data$.value as RollupPropertyData;
  const relation = () =>
    relationColumns(property).find(
      column => column.id === data().relationPropertyId
    );
  const target = () =>
    targetColumns(host, relation()?.sourceId).find(
      column => column.id === data().targetPropertyId
    );
  const notSet = wording(DATABASE_RELATION_NOT_SET);

  const relationMenu = menu.subMenu({
    name: wording(DATABASE_TYPE_RELATION),
    testId: 'dv-rollup-relation',
    postfix: settingsPostfix(relation()?.name ?? notSet),
    options: {
      title: { text: wording(DATABASE_TYPE_RELATION) },
      items: [
        menu.dynamic(() => {
          const columns = relationColumns(property);
          if (columns.length === 0) {
            return [settingsInfo(wording(DATABASE_ROLLUP_NO_RELATION))];
          }
          return columns.map(column =>
            menu.action({
              name: column.name,
              isSelected: column.id === data().relationPropertyId,
              testId: 'dv-rollup-relation-option',
              // Configuring is one flow: the menu stays open on a choice.
              closeOnSelect: false,
              select: () => {
                if (column.id === data().relationPropertyId) return;
                property.dataUpdate(() => ({
                  relationPropertyId: column.id,
                  targetPropertyId: undefined,
                  calculation: undefined,
                }));
              },
            })
          );
        }),
      ],
    },
  });

  const propertyMenu = menu.subMenu({
    name: wording(DATABASE_ROLLUP_PROPERTY),
    testId: 'dv-rollup-property',
    hide: () => !relation()?.sourceId,
    postfix: settingsPostfix(target()?.name ?? notSet),
    options: {
      title: { text: wording(DATABASE_ROLLUP_PROPERTY) },
      items: [
        menu.dynamic(() =>
          targetColumns(host, relation()?.sourceId).map(column =>
            menu.action({
              name: column.name,
              isSelected: column.id === data().targetPropertyId,
              testId: 'dv-rollup-property-option',
              closeOnSelect: false,
              select: () => {
                if (column.id === data().targetPropertyId) return;
                const kept = rollupCalculationsFor(column.type).includes(
                  readRollupCalculation(data().calculation)
                );
                property.dataUpdate(() => ({
                  targetPropertyId: column.id,
                  ...(kept ? {} : { calculation: undefined }),
                }));
              },
            })
          )
        ),
      ],
    },
  });

  const nameOf = (id: RollupCalculation) =>
    wording(DATABASE_ROLLUP_CALCULATION_WORDINGS[id]);
  const calculationMenu = menu.subMenu({
    name: wording(DATA_VIEW_STATS_CALCULATE),
    testId: 'dv-rollup-calculate',
    hide: () => !target(),
    postfix: settingsPostfix(nameOf(readRollupCalculation(data().calculation))),
    options: {
      title: { text: wording(DATA_VIEW_STATS_CALCULATE) },
      items: [
        menu.dynamic(() => {
          const current = readRollupCalculation(data().calculation);
          return rollupCalculationsFor(target()?.type ?? '').map(id =>
            menu.action({
              name: nameOf(id),
              isSelected: id === current,
              testId: `dv-rollup-calculation-${id}`,
              closeOnSelect: false,
              select: () => {
                if (id === current) return;
                // `show-original` is the absence of the key.
                property.dataUpdate(() => ({
                  calculation: id === 'show-original' ? undefined : id,
                }));
              },
            })
          );
        }),
      ],
    },
  });

  return [relationMenu, propertyMenu, calculationMenu];
};

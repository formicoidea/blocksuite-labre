import { menu } from '@labre/affine-components/context-menu';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { CheckBoxCheckSolidIcon, CheckBoxUnIcon } from '@blocksuite/icons/lit';
import { html } from 'lit';

import { getColorByColor } from '../../component/tags/colors.js';
import { t } from '../../logical/type-presets.js';
import { conditionDay } from '../condition-day.js';
import { createLiteral } from './create.js';
import type { LiteralItemsConfig } from './types.js';
import { DATA_VIEW_FILTER_VALUE_PLACEHOLDER } from '../../../translations.js';
import { englishWording } from '../../utils/wording.js';

export const allLiteralConfig: LiteralItemsConfig[] = [
  createLiteral({
    type: t.date.instance(),
    getItems: (_type, value, onChange) => {
      return [
        () => {
          return html` <date-picker
            .padding="${8}"
            .value="${value.value && conditionDay(value.value)}"
            .onChange="${(date: Date) => {
              onChange(date.getTime());
            }}"
          ></date-picker>`;
        },
      ];
    },
  }),
  createLiteral({
    type: t.boolean.instance(),
    getItems: (_type, _value, _onChange) => {
      return [
        // menu.action({
        //   name: 'Unchecked',
        //   isSelected: !value.value,
        //   select: () => {
        //     onChange(false);
        //     return false;
        //   },
        // }),
        // menu.action({
        //   name: 'Checked',
        //   isSelected: !!value.value,
        //   select: () => {
        //     onChange(true);
        //     return false;
        //   },
        // }),
      ];
    },
  }),
  createLiteral({
    type: t.string.instance(),
    getItems: (_type, value, onChange, wording = englishWording) => {
      return [
        menu.input({
          initialValue: value.value ?? '',
          onChange: onChange,
          placeholder: wording(DATA_VIEW_FILTER_VALUE_PLACEHOLDER),
        }),
      ];
    },
  }),
  createLiteral({
    type: t.number.instance(),
    getItems: (
      _type,
      value,
      onChange,
      wording = englishWording,
      numberText
    ) => {
      const number = value.value;
      return [
        menu.input({
          initialValue:
            number == null
              ? ''
              : (numberText?.show(number) ?? number.toString(10)),
          placeholder: wording(DATA_VIEW_FILTER_VALUE_PLACEHOLDER),
          onChange: text => {
            const typed = numberText
              ? numberText.read(text)
              : Number.parseFloat(text);
            if (typed == null || Number.isNaN(typed)) {
              return;
            }
            onChange(typed);
          },
        }),
      ];
    },
  }),
  createLiteral({
    type: t.array.instance(t.tag.instance()),
    getItems: (type, value, onChange) => {
      const set = new Set(value.value);
      return [
        menu.group({
          items:
            type.element.data?.map(tag => {
              const selected = set.has(tag.id);
              const prefix = selected
                ? CheckBoxCheckSolidIcon({
                    style: `color:var(--affine-primary-color)`,
                  })
                : CheckBoxUnIcon();
              return menu.action({
                name: tag.value,
                prefix,
                label: () =>
                  html`<span
                    style="
             background-color: ${getColorByColor(tag.color)};
             padding:0 8px;
             border-radius:4px;
             font-size: 14px;
             line-height: 22px;
             border:1px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
"
                    >${tag.value}</span
                  >`,
                select: () => {
                  if (selected) {
                    set.delete(tag.id);
                  } else {
                    set.add(tag.id);
                  }
                  onChange([...set]);
                  return false;
                },
              });
            }) ?? [],
        }),
      ];
    },
  }),
  createLiteral({
    type: t.tag.instance(),
    getItems: (type, value, onChange) => {
      return [
        menu.group({
          items:
            type.data?.map(tag => {
              return menu.action({
                name: tag.value,
                label: () =>
                  html`<span
                    style="
             background-color: ${getColorByColor(tag.color)};
             padding:0 8px;
             border-radius:4px;
             font-size: 14px;
             line-height: 22px;
             border:1px solid ${unsafeCSSVarV2('layer/insideBorder/border')};
"
                    >${tag.value}</span
                  >`,
                isSelected: value.value === tag.id,
                select: () => {
                  onChange(tag.id);
                  return false;
                },
              });
            }) ?? [],
        }),
      ];
    },
  }),
];

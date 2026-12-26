import {
  menu,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';

import { renderUniLit } from '../utils/index.js';
import type { SortUtils } from './utils.js';
import { DATA_VIEW_SORT_NEW } from '../../translations.js';
import { variableLabel, wordingFrom } from '../utils/wording.js';

export const popCreateSort = (
  target: PopupTarget,
  props: {
    sortUtils: SortUtils;
    onClose?: () => void;
    onBack?: () => void;
  }
) => {
  popMenu(target, {
    options: {
      onClose: props.onClose,
      title: {
        text: wordingFrom(target.element)(DATA_VIEW_SORT_NEW),
        onBack: props.onBack,
      },
      items: [
        menu.group({
          items: [
            menu.dynamic(() =>
              props.sortUtils.vars$.value
                .filter(
                  v =>
                    !props.sortUtils.sortList$.value.some(
                      sort => sort.ref.name === v.id
                    )
                )
                .map(v =>
                  menu.action({
                    name: variableLabel(v, wordingFrom(target.element)),
                    prefix: renderUniLit(v.icon, {}),
                    select: () => {
                      if (
                        !props.sortUtils.vars$
                          .peek()
                          .some(current => current.id === v.id)
                      )
                        return;
                      props.sortUtils.add({
                        ref: {
                          type: 'ref',
                          name: v.id,
                        },
                        desc: false,
                      });
                    },
                  })
                )
            ),
          ],
        }),
      ],
    },
  });
};

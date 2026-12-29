import type { DataSource } from '../data-source/index.js';
import type { TypeInstance, ValueTypeOf } from '../logical/type.js';
import type { ChromeWording } from '@labre/affine-shared/services';
import type { Wording } from '../utils/say.js';

export type StatisticsConfig<T extends TypeInstance = TypeInstance> = {
  group: string;
  /** {@link group}, {@link menuName}, {@link displayName} as keys (#572). */
  groupWording?: ChromeWording;
  type: string;
  dataType: T;
  menuName?: string;
  menuWording?: ChromeWording;
  displayName?: string;
  displayWording?: ChromeWording;
  impl?: (
    data: ReadonlyArray<ValueTypeOf<T> | undefined>,
    info: {
      /** The one rule a statistic asks of the column's property type. */
      meta: {
        config: {
          jsonValue: {
            isEmpty: (config: { value: unknown; dataSource: any }) => boolean;
          };
        };
      };
      dataSource?: DataSource;
      /** The footer's words; absent, English. */
      wording?: Wording;
      /**
       * Writes a statistic in the column's own number format, from its
       * unrounded value; absent, a bare number. A count never calls it.
       */
      format?: (value: number) => string;
    }
  ) => string;
};

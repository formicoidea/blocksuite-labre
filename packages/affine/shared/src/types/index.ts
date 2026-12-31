import type { FootNote, ReferenceInfo } from '@labre/affine-model';
import type { InlineEditor } from '@labre/std/inline';
import type { BlockModel } from '@labre/store';

import type { DateMode } from '../utils/date-mode.js';
export * from './uni-component';

export type NoteChildrenFlavour =
  | 'affine:paragraph'
  | 'affine:list'
  | 'affine:code'
  | 'affine:divider'
  | 'affine:database'
  | 'affine:data-view'
  | 'affine:image'
  | 'affine:bookmark'
  | 'affine:attachment'
  | 'affine:surface-ref'
  | 'affine:table';

export interface Viewport {
  left: number;
  top: number;
  scrollLeft: number;
  scrollTop: number;
  scrollWidth: number;
  scrollHeight: number;
  clientWidth: number;
  clientHeight: number;
}

export type ExtendedModel = BlockModel & Record<string, any>;

export type IndentContext = {
  blockId: string;
  inlineIndex: number;
  flavour: string;
  type: 'indent' | 'dedent';
};

export type AffineTextStyleAttributes = {
  bold?: true | null;
  italic?: true | null;
  underline?: true | null;
  /**
   * Declared at the affine level only, like `color`: the store's base
   * attributes do not know it (ADR 0030 §5), and the editor schema is the
   * intersection of those and every inline spec.
   */
  overline?: true | null;
  strike?: true | null;
  code?: true | null;
  color?: string | null;
  background?: string | null;
};

export type AffineTextAttributes = AffineTextStyleAttributes & {
  link?: string | null;
  reference?:
    | ({
        type: 'Subpage' | 'LinkedPage';
      } & ReferenceInfo)
    | null;
  latex?: string | null;
  footnote?: FootNote | null;
  mention?: {
    member: string;
    notification?: string;
    /**
     * A calendar day the mention carries, as its UTC midnight (ADR 0061),
     * absent unless set from the chip's popover. Written with `dateMode` or
     * alone.
     */
    date?: number;
    /** What `date` means; absent is no mode. Append-only (`DATE_MODES`). */
    dateMode?: DateMode;
  } | null;
  [key: `comment-${string}`]: boolean | null;
  /**
   * Attributes of host inline specs (`HostInlineSpecExtension`): the host
   * owns their shape; the library only carries them through.
   */
  [key: `host-${string}`]: unknown;
};

export type AffineInlineEditor = InlineEditor<AffineTextAttributes>;

export type SelectedRect = {
  left: number;
  top: number;
  width: number;
  height: number;
  borderWidth: number;
  borderStyle: string;
  rotate: number;
};

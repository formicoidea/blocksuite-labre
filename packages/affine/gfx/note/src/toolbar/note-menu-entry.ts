import type { ChromeWording } from '@labre/affine-shared/services';
import { createIdentifier } from '@labre/global/di';
import type { IVec } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import type { GfxController } from '@labre/std/gfx';
import type { ExtensionType } from '@labre/store';
import type { TemplateResult } from 'lit';

export type NoteMenuEntryContext = {
  std: BlockStdScope;
  gfx: GfxController;
  /** The centre of the viewport when the entry was pressed, in model coordinates. */
  point: IVec;
};

/** An entry the host adds to the "add to edgeless" row of the canvas note menu. */
export type NoteMenuEntry = {
  /** Translation key and English fallback. */
  wording: ChromeWording;
  icon: TemplateResult;
  /** Read each time the menu renders. Never asked on a read-only document. */
  when?: (std: BlockStdScope) => boolean;
  /**
   * Picks what to place and resolves to the function that writes it, or to
   * nothing when the user gives up. The writing is handed back rather than done
   * here so that the menu can refuse it once the document has been locked or
   * its editor closed, even for a moment, and make it a single undo step.
   *
   * Not called again until it has settled.
   */
  action: (ctx: NoteMenuEntryContext) => Promise<(() => void) | undefined>;
};

export const NoteMenuEntryIdentifier = createIdentifier<NoteMenuEntry>(
  'edgeless-note-menu-entry'
);

/** `id` is the entry's stable identity. Entries are shown in registration order. */
export function NoteMenuEntryExtension(
  id: string,
  entry: NoteMenuEntry
): ExtensionType {
  return {
    setup: di => {
      di.addImpl(NoteMenuEntryIdentifier(id), entry);
    },
  };
}

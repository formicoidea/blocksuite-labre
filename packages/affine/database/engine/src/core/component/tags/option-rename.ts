import { menu, type MenuConfig } from '@labre/affine-components/context-menu';

/**
 * The name field of an option's menu. The name is written once, when the
 * field is left (Enter, a click elsewhere): written at each letter, a
 * half-typed name reached every reader of the base, one entry of the history
 * per letter, and Escape could not take it back.
 *
 * `commit` goes to the menu's `onClose`: a menu closed with the focus still in
 * its field gives that field no `blur`.
 */
export function optionRename(config: {
  name: string;
  placeholder: string;
  write: (name: string) => void;
}): { field: MenuConfig; commit: () => void } {
  let draft = config.name;
  // Against what this field last wrote, not the option's current name: a menu
  // closed untouched must not undo a rename made meanwhile by someone else.
  let written = config.name;
  const commit = () => {
    if (draft === written) return;
    written = draft;
    config.write(draft);
  };
  return {
    field: menu.input({
      initialValue: config.name,
      placeholder: config.placeholder,
      cancelOnEscape: true,
      onChange: text => {
        draft = text;
      },
      onBlur: commit,
    }),
    commit,
  };
}

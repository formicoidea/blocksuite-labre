import type { SingleView } from '../core/view-manager/single-view.js';

// A mini app can carry a whole HTML file. Commit the final name once, even
// when typing pauses exceed the undo timeout. Closing can precede blur.
export function viewNameInput(view: SingleView) {
  let pending: string | undefined;
  const commit = () => {
    if (pending === undefined) return;
    const name = pending;
    pending = undefined;
    view.nameSet(name);
  };
  return {
    onChange(text: string) {
      if (view.type === 'mini-app') pending = text;
      else view.nameSet(text);
    },
    commit,
  };
}

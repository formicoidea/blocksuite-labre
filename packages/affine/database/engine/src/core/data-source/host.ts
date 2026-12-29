import { createIdentifier } from '@labre/global/di';
import type { EditorHost } from '@labre/std';

/** The editor a base is drawn in, answered by its data source. */
export const EditorHostKey = createIdentifier<EditorHost>('editor-host');

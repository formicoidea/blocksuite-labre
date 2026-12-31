import { OpenDocDropdownMenu } from './dropdown-menu';

export * from './dropdown-menu';
export * from './open-doc-menu';

export function effects() {
  customElements.define('affine-open-doc-dropdown-menu', OpenDocDropdownMenu);
}

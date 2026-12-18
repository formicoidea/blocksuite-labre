import {
  AFFINE_FEATURED_MARKS_WIDGET,
  FeaturedMarksWidget,
} from './featured-widget.js';
import { AFFINE_THREAD_MARKS_WIDGET, ThreadMarksWidget } from './widget.js';

export function effects() {
  customElements.define(AFFINE_THREAD_MARKS_WIDGET, ThreadMarksWidget);
  customElements.define(AFFINE_FEATURED_MARKS_WIDGET, FeaturedMarksWidget);
}

import { css } from '@labre/affine-shared/styles';
import { cssVarV2 } from '@labre/affine-shared/theme';

export const relationCellStyle = css({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '4px',
  width: '100%',
  minHeight: '22px',
  fontSize: 'var(--data-view-cell-text-size)',
  lineHeight: 'var(--data-view-cell-text-line-height)',
});

/** A rollup number sits on the right, as a Number cell's does. */
export const rollupNumberStyle = css({
  justifyContent: 'flex-end',
});

export const relationChipStyle = css({
  display: 'inline-flex',
  alignItems: 'center',
  maxWidth: '100%',
  height: '22px',
  padding: '0 6px',
  borderRadius: '4px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: cssVarV2.text.primary,
  textDecoration: 'underline',
  textDecorationColor: cssVarV2.layer.insideBorder.border,
  textUnderlineOffset: '3px',
  cursor: 'pointer',
  outline: 'none',
  '&:hover': {
    background: cssVarV2.layer.background.hoverOverlay,
  },
  '&:focus-visible': {
    boxShadow: `0 0 0 2px ${cssVarV2.button.primary}`,
  },
});

/** A page the reader cannot open: neutral, not a link. */
export const relationChipMutedStyle = css({
  color: cssVarV2.text.secondary,
  textDecoration: 'none',
  cursor: 'default',
});

export const relationPickerInfoStyle = css({
  padding: '4px 8px',
  fontSize: '14px',
  lineHeight: '22px',
  color: cssVarV2.text.secondary,
});

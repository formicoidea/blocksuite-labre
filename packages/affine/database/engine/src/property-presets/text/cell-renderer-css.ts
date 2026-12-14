import { css } from '@labre/affine-shared/styles';
import { baseTheme } from '@toeverything/theme';

export const rowIconStyle = css({
  display: 'inline-flex',
  flex: '0 0 22px',
  alignItems: 'center',
  justifyContent: 'center',
  height: '22px',
  marginRight: '4px',
  padding: 0,
  border: 'none',
  borderRadius: '4px',
  background: 'transparent',
  color: 'var(--affine-text-secondary-color)',
  fontSize: '18px',
  '&:enabled': { cursor: 'pointer' },
  '&:enabled:hover': { background: 'var(--affine-hover-color)' },
  '&:focus-visible': {
    outline:
      '2px solid var(--affine-focus-ring-color, var(--affine-primary-color))',
  },
});

export const textStyle = css({
  display: 'flex',
  alignItems: 'center',
  height: '100%',
  width: '100%',
  padding: '0',
  border: 'none',
  fontFamily: baseTheme.fontSansFamily,
  fontSize: 'var(--affine-font-base)',
  lineHeight: 'var(--affine-line-height)',
  color: 'var(--affine-text-primary-color)',
  fontWeight: '400',
  backgroundColor: 'transparent',
});

/**
 * The text itself, inside the centring flex box: an ellipsis is drawn only
 * by a block box, never by a flex container, so the flex box cut the text
 * mid-letter (labre recette of the 4.5.0). A table column set to wrap lifts
 * the one-line rule (`cellWrapStyles`).
 */
export const textValueStyle = css({
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const textInputStyle = css({
  display: 'flex',
  alignItems: 'center',
  height: '100%',
  width: '100%',
  padding: '0',
  border: 'none',
  fontFamily: baseTheme.fontSansFamily,
  fontSize: 'var(--affine-font-base)',
  lineHeight: 'var(--affine-line-height)',
  color: 'var(--affine-text-primary-color)',
  fontWeight: '400',
  backgroundColor: 'transparent',
  cursor: 'text',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  ':focus': {
    outline: 'none',
  },
});

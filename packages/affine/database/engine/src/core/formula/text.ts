import { fail } from './errors.js';
import type { FormulaText, FormulaValue as Value } from './types.js';
import { integer, MAX_TEXT, numeric, text } from './value.js';

const stylePattern =
  /^(?:[buics]|(?:gray|brown|orange|yellow|green|blue|purple|pink|red)(?:_background)?)$/;
export function checkStyle(value: string) {
  if (!stylePattern.test(value)) fail('invalid-style');
}
export function checkUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail('invalid-link');
  }
  if (!['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol))
    fail('invalid-link');
}

// The same evaluator runs in UI and server processes. Keep patterns to
// literals, classes, anchors and one repetition; reject grouping, lookaround,
// backreferences and nested or ambiguous repetitions before dispatch.
function regexp(input: string, pattern: string, global: boolean) {
  if (input.length > 4096 || pattern.length > 128) fail('limit');
  let inClass = false;
  let quantified = false;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]!;
    if (c === '\\') {
      const next = pattern[++i];
      if (!next || /\d|k/.test(next)) fail('invalid-pattern');
    } else if (inClass) {
      if (c === ']') inClass = false;
    } else if (c === '[') inClass = true;
    else if ('(){}|'.includes(c)) fail('invalid-pattern');
    else if ('*+?'.includes(c)) {
      if (quantified) fail('invalid-pattern');
      quantified = true;
    }
  }
  try {
    return new RegExp(pattern, global ? 'gu' : 'u');
  } catch {
    return fail('invalid-pattern');
  }
}

function decorate(name: string, args: Value[]): Value {
  const v = args[0]!;
  const value: FormulaText =
    typeof v === 'string'
      ? { kind: 'text', text: v }
      : v && typeof v === 'object' && !Array.isArray(v) && v.kind === 'text'
        ? { ...v }
        : fail('type');
  if (name === 'link') {
    value.url = text(args[1]!);
    checkUrl(value.url);
  } else {
    const styles = args.slice(1).map(text);
    styles.forEach(checkStyle);
    const old = value.styles ?? [];
    value.styles =
      name === 'style'
        ? [...new Set([...old, ...styles])]
        : styles.length
          ? old.filter(s => !styles.includes(s))
          : [];
    if (!value.styles.length) delete value.styles;
  }
  return value.styles || value.url ? value : value.text;
}

export function textCall(
  name: string,
  args: Value[],
  locale: string,
  format: (value: Value) => string
): Value {
  const a = args[0]!,
    b = args[1]!,
    c = args[2]!;
  if (name === 'format') return format(a);
  if (name === 'length')
    return Array.isArray(a) ? a.length : Array.from(text(a)).length;
  if (name === 'link' || name === 'style' || name === 'unstyle')
    return decorate(name, args);
  if (name === 'formatNumber') {
    const mode = b === undefined ? 'number' : text(b).toLowerCase();
    const decimals = c === undefined ? undefined : integer(c);
    if (decimals !== undefined && (decimals < 0 || decimals > 20))
      fail('invalid-number');
    const style =
      mode === 'number'
        ? 'decimal'
        : mode === 'percent'
          ? 'percent'
          : 'currency';
    const options: Intl.NumberFormatOptions = {
      style,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    };
    if (style === 'currency') options.currency = mode.toUpperCase();
    const number = numeric(a);
    try {
      return new Intl.NumberFormat(locale, options).format(number);
    } catch {
      return fail('invalid-number');
    }
  }
  const s = text(a);
  switch (name) {
    case 'substring':
      return Array.from(s)
        .slice(
          Math.max(0, integer(b)),
          c === undefined ? undefined : Math.max(0, integer(c))
        )
        .join('');
    case 'contains':
      return s.includes(text(b));
    case 'test':
      return regexp(s, text(b), false).test(s);
    case 'match':
      return s.match(regexp(s, text(b), true)) ?? [];
    case 'replace':
    case 'replaceAll': {
      const replace = text(c);
      const re = regexp(s, text(b), name === 'replaceAll');
      let length = s.length;
      return s.replace(re, hit => {
        length += replace.length - hit.length;
        return length <= MAX_TEXT ? replace : fail('limit');
      });
    }
    case 'lower':
      return s.toLowerCase();
    case 'upper':
      return s.toUpperCase();
    case 'repeat': {
      const count = integer(b);
      if (count < 0) fail('invalid-number');
      if (count > MAX_TEXT || s.length * count > MAX_TEXT) fail('limit');
      return s.repeat(count);
    }
    case 'trim':
      return s.trim();
    default:
      return fail('unknown-function');
  }
}

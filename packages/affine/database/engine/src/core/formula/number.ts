import { fail } from './errors.js';
import type { FormulaValue as Value } from './types.js';
import { date, integer, isText, numeric, text } from './value.js';

function aggregate(name: string, args: Value[]) {
  const numbers: number[] = [];
  for (const a of args) {
    if (Array.isArray(a)) {
      for (const v of a) if (v !== null) numbers.push(numeric(v));
    } else if (a !== null) numbers.push(numeric(a));
  }
  if (!numbers.length) return null;
  switch (name) {
    case 'min':
      return numbers.reduce((a, b) => Math.min(a, b));
    case 'max':
      return numbers.reduce((a, b) => Math.max(a, b));
    case 'median': {
      numbers.sort((a, b) => a - b);
      const i = Math.floor(numbers.length / 2);
      return numbers.length % 2
        ? numbers[i]!
        : (numbers[i - 1]! + numbers[i]!) / 2;
    }
    default: {
      const total = numbers.reduce((a, b) => a + b, 0);
      return name === 'sum' ? total : total / numbers.length;
    }
  }
}

export function numberCall(name: string, args: Value[]): Value {
  if (name === 'pi') return Math.PI;
  if (name === 'e') return Math.E;
  if (['min', 'max', 'mean', 'sum', 'median'].includes(name))
    return aggregate(name, args);
  const a = args[0]!,
    b = args[1]!;
  if (name === 'toNumber') {
    if (a === null) return null;
    if (typeof a === 'number' || typeof a === 'boolean') return +a;
    if (!isText(a)) return date(a).start;
    const raw = text(a).trim();
    if (!raw) return null;
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw))
      fail('invalid-number');
    return Number(raw);
  }
  if (args.includes(null)) return null;
  const n = numeric(a);
  switch (name) {
    case 'unary+':
      return n;
    case 'unary-':
      return -n;
    case 'add':
    case '+':
      return n + numeric(b);
    case 'subtract':
    case '-':
      return n - numeric(b);
    case 'multiply':
    case '*':
      return n * numeric(b);
    case 'divide':
    case '/':
    case 'mod':
    case '%': {
      const denominator = numeric(b);
      if (denominator === 0) fail('division-by-zero');
      return name === 'divide' || name === '/'
        ? n / denominator
        : n % denominator;
    }
    case 'pow':
    case '^':
      return n ** numeric(b);
    case 'abs':
      return Math.abs(n);
    case 'round': {
      const places = b === undefined ? 0 : integer(b);
      if (Math.abs(places) > 100) fail('invalid-number');
      // Shift the decimal exponent instead of multiplying 1.005 by 100.
      const shift = (v: number, by: number) => {
        const [digits, power] = String(v).split('e');
        return Number(digits + 'e' + (Number(power ?? 0) + by));
      };
      return shift(Math.round(shift(n, places)), -places);
    }
    case 'floor':
      return Math.floor(n);
    case 'ceil':
      return Math.ceil(n);
    case 'sqrt':
      return Math.sqrt(n);
    case 'cbrt':
      return Math.cbrt(n);
    case 'ln':
      return Math.log(n);
    case 'log2':
      return Math.log2(n);
    case 'log10':
      return Math.log10(n);
    case 'exp':
      return Math.exp(n);
    case 'sign':
      return Math.sign(n);
    default:
      return fail('unknown-function');
  }
}

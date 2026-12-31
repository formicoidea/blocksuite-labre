import { describe, expect, it } from 'vitest';

import { numberPropertyModelConfig } from '../property-presets/number/define.js';
import { parseNumber } from '../property-presets/number/utils/formatter.js';

const fromString = (value: string, format?: string) =>
  numberPropertyModelConfig.config.rawValue.fromString({
    value,
    data: format && { format },
  } as never).value;

describe('number property fromString', () => {
  it('accepts a grouped number pasted from a spreadsheet', () => {
    expect(fromString('11,451.4')).toBe(11451.4);
  });

  it('accepts a number carrying its currency symbol', () => {
    expect(fromString('$1,200')).toBe(1200);
  });

  it('keeps plain decimal parsing', () => {
    expect(fromString('123.45')).toBe(123.45);
    expect(fromString('-7')).toBe(-7);
  });

  it('still refuses text that holds no number', () => {
    expect(fromString('hello')).toBeNull();
    expect(fromString('')).toBeNull();
  });

  // A French reader under an app in English: the comma was stripped, 15 stored.
  it.each([
    ['1,5', 1.5],
    ['-0,25', -0.25],
    ['1,5e3', 1500],
    ['1,5 €', 1.5],
    ['1 234,50 €', 1234.5],
    ['1,2345', 1.2345],
    ['0,125', 0.125],
    [',125', 0.125],
    ['1 234,567', 1234.567],
  ])('reads a lone comma as the decimal mark: %s', (text, value) => {
    expect(parseNumber(text, '.')).toBe(value);
  });

  it.each([
    ['11,451.4', 11451.4],
    ['1,234,567', 1234567],
    ['1.234.567', 1234567],
    ['1.234,56', 1234.56],
    ['-12.345.678,90 €', -12345678.9],
    ['12,34,567.5', 1234567.5],
  ])('recognises pasted groups in either locale: %s', (text, value) => {
    expect(parseNumber(text, ',')).toBe(value);
    expect(parseNumber(text, '.')).toBe(value);
  });

  it.each([
    ['1,500', 1500],
    ['$1,200', 1200],
    ['1, 500', 1500],
    ['1,234,567', 1234567],
    ['1,234.5', 1234.5],
    ['12,34,567.5', 1234567.5],
  ])('keeps a comma that groups thousands: %s', (text, value) => {
    expect(parseNumber(text, '.')).toBe(value);
  });

  // 1.125 is also what a cell holding it copies, in any language.
  it.each([
    ['1.5', 1.5],
    ['1.5 €', 1.5],
    ['1.125', 1.125],
    ['1 234,5', 1234.5],
  ])(
    'reads a point under a language that writes a comma: %s',
    (text, value) => {
      expect(parseNumber(text, ',')).toBe(value);
    }
  );

  // "12 %" stored 12, which the column then showed as 1200 %.
  it.each([
    ['12 %', 0.12],
    ['12%', 0.12],
    ['12\u00a0%', 0.12],
    ['12.3 %', 0.123],
    ['12,3 %', 0.123],
    ['-7.1%', -0.071],
    ['\u221212,3 %', -0.123],
    ['1,200 %', 12],
    ['0 %', 0],
    // What one number holds past 15 digits, small or large, and no dust.
    ['12.345678901234567 %', 0.12345678901234567],
    ['1234567890123456 %', 12345678901234.56],
    ['0.0000001 %', 1e-9],
    ['1e-7 %', 1e-9],
    ['1e21 %', 1e19],
    ['0.07 %', 0.0007],
    ['0.12', 0.12],
    ['12', 12],
    ['%', null],
    ['%12', null],
    ['12%3', null],
    ['12 %%', null],
  ])('divides an explicit %% by 100 in a percent column: %s', (text, value) => {
    expect(fromString(text, 'percent')).toBe(value);
  });

  it.each(['number', 'numberWithCommas', 'currencyEUR', undefined])(
    'keeps the number written before a %% in a column formatted as %s',
    format => {
      expect(fromString('12 %', format)).toBe(12);
    }
  );

  it('reads the typographic minus, whatever the format', () => {
    expect(fromString('\u221212,3')).toBe(-12.3);
    expect(fromString('\u22121 234,5 €', 'currencyEUR')).toBe(-1234.5);
  });

  it.each(['1e309', '-1e309', '1e309 %'])(
    'refuses a number too large to store: %s',
    text => {
      expect(fromString(text)).toBeNull();
      expect(fromString(text, 'percent')).toBeNull();
    }
  );

  it('parses the same way the cell renders and reads back', () => {
    expect(fromString('11,451.4')).toBe(parseNumber('11,451.4'));
  });
});

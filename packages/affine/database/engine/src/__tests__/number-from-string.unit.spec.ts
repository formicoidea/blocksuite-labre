import { describe, expect, it } from 'vitest';

import { numberPropertyModelConfig } from '../property-presets/number/define.js';
import { parseNumber } from '../property-presets/number/utils/formatter.js';

const fromString = (value: string) =>
  numberPropertyModelConfig.config.rawValue.fromString({
    value,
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

  it('parses the same way the cell renders and reads back', () => {
    expect(fromString('11,451.4')).toBe(parseNumber('11,451.4'));
  });
});

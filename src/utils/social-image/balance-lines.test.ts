// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { balanceLines } from './balance-lines.ts';

const measure = (line: string): number => line.length;

describe('balanceLines', () => {
  it('keeps a short text on one line', () => {
    expect(balanceLines('one two', 10, measure)).toEqual({
      lines: ['one two'],
      width: 7,
    });
  });

  it('leaves no single word on the last line', () => {
    const { lines } = balanceLines('aaaa bbbb cccc dddd', 15, measure);
    expect(lines).toEqual(['aaaa bbbb', 'cccc dddd']);
  });

  it('starts a new line at a line break', () => {
    const { lines } = balanceLines('one\ntwo three', 20, measure);
    expect(lines).toEqual(['one', 'two three']);
  });

  it('reports the width of a word that is longer than the box', () => {
    expect(balanceLines('extraordinary', 5, measure).width).toBe(13);
  });
});

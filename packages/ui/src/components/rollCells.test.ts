import { describe, expect, it } from '@jest/globals';
import { rollCells } from './rollCells';

function keyOfEach(text: string) {
  return rollCells(text).map(({ key, char }) => [char, key]);
}

describe('rollCells', () => {
  it('keeps the columns of the low digits when the number grows', () => {
    const before = keyOfEach('12.70');
    const after = keyOfEach('1,012.70');

    expect(after.slice(-before.length)).toEqual(before);
  });

  it('gives every cell its own key', () => {
    const keys = rollCells('1,234,567.89').map(({ key }) => key);

    expect(new Set(keys).size).toBe(keys.length);
  });
});

import { describe, expect, it } from '@jest/globals';
import { softLook } from '../looks/soft';
import { inter, textStyleIn, tracking } from './typography';

describe('tracking', () => {
  it('stays near zero at caption size and tightens as the size grows', () => {
    expect(tracking(12)).toBe(0.01);
    expect(tracking(17)).toBe(-0.22);
    expect(tracking(65)).toBe(-1.45);
  });
});

describe('textStyleIn', () => {
  it('lets a caller override the variant weight', () => {
    expect(textStyleIn(inter, 'body')).toEqual({
      fontSize: 17,
      lineHeight: 22,
      letterSpacing: -0.22,
      fontFamily: 'Inter_400Regular',
    });
    expect(textStyleIn(inter, 'body', 'bold').fontFamily).toBe('Inter_700Bold');
  });

  it('draws the same variant in the family of another look', () => {
    expect(textStyleIn(softLook.typeface, 'title')).toMatchObject({
      fontSize: 28,
      fontFamily: 'GoogleSans_700Bold',
    });
  });
});

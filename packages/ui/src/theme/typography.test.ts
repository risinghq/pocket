import { describe, expect, it } from '@jest/globals';
import { quietLook } from '../looks/quiet';
import { softLook } from '../looks/soft';
import { textStyleIn } from './typography';

describe('textStyleIn', () => {
  it('lets a caller override the variant weight', () => {
    expect(textStyleIn(quietLook.typeface, 'body')).toEqual({
      fontSize: 17,
      lineHeight: 22,
      letterSpacing: -0.22,
      fontFamily: 'Inter_400Regular',
    });
    expect(textStyleIn(quietLook.typeface, 'body', 'bold').fontFamily).toBe('Inter_700Bold');
  });

  it('tightens Inter as the size grows', () => {
    expect(textStyleIn(quietLook.typeface, 'caption').letterSpacing).toBe(0.01);
    expect(textStyleIn(quietLook.typeface, 'hero').letterSpacing).toBe(-1.45);
  });

  it('draws the same variant in the family of another look', () => {
    expect(textStyleIn(softLook.typeface, 'title')).toMatchObject({
      fontSize: 28,
      fontFamily: 'GoogleSans_700Bold',
    });
  });
});

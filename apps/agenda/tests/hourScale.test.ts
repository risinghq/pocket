import { describe, expect, it } from '@jest/globals';
import { hourScale } from '../src/components/hourScale';
import { hourHeight, quietHourHeight } from '../src/layout';

const lunch = { from: 13 * 60, to: 14 * 60 };

describe('the heights of the hours', () => {
  it('shrinks long empty stretches and keeps an hour on each side of an event', () => {
    const { yAt } = hourScale([lunch], null);

    expect(yAt(12 * 60)).toBe(12 * quietHourHeight);
    expect(yAt(15 * 60) - yAt(12 * 60)).toBe(3 * hourHeight);
  });

  it('keeps a short gap and the current hour whole', () => {
    const { yAt } = hourScale([lunch, { from: 18 * 60, to: 19 * 60 }], 6);

    expect(yAt(17 * 60) - yAt(14 * 60)).toBe(3 * hourHeight);
    expect(yAt(7 * 60) - yAt(6 * 60)).toBe(hourHeight);
  });

  it('finds the minute drawn at each height', () => {
    const { yAt, minuteAt } = hourScale([lunch], null);

    for (const minute of [0, 95, 12 * 60, 13 * 60 + 30, 20 * 60 + 15, 24 * 60]) {
      expect(minuteAt(yAt(minute))).toBeCloseTo(minute);
    }
  });
});

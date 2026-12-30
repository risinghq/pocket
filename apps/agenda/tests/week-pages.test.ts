import { describe, expect, it } from '@jest/globals';
import { dayOf } from '../src/calendar/dates';
import { pageBeside, weekPage } from '../src/calendar/weekPages';
import { at } from './samples';

const fiveDays = { weekStart: 1, fullWeek: false } as const;
const sevenDays = { weekStart: 0, fullWeek: true } as const;

const august = (date: number) => dayOf(at(date, 0));
const datesOf = (page: readonly number[]) => page.map((day) => new Date(day).getDate());

const always = () => true;
const never = () => false;

describe('the pages of a week', () => {
  it('are Monday to Friday, then the weekend', () => {
    expect(datesOf(weekPage(august(26), fiveDays))).toEqual([24, 25, 26, 27, 28]);
    expect(datesOf(weekPage(august(30), fiveDays))).toEqual([29, 30]);
  });

  it('are one page when the seven days are wanted', () => {
    expect(datesOf(weekPage(august(26), sevenDays))).toEqual([23, 24, 25, 26, 27, 28, 29]);
  });

  it('pass over a weekend that holds nothing, in both directions', () => {
    const page = weekPage(august(19), fiveDays);

    expect(datesOf(pageBeside(page, 1, fiveDays, always))).toEqual([22, 23]);
    expect(datesOf(pageBeside(page, 1, fiveDays, never))).toEqual([24, 25, 26, 27, 28]);
    expect(datesOf(pageBeside(page, -1, fiveDays, always))).toEqual([15, 16]);
    expect(datesOf(pageBeside(page, -1, fiveDays, never))).toEqual([10, 11, 12, 13, 14]);
  });

  it('never pass over a full week', () => {
    const page = weekPage(august(19), sevenDays);

    expect(datesOf(pageBeside(page, 1, sevenDays, never))).toEqual([23, 24, 25, 26, 27, 28, 29]);
  });
});

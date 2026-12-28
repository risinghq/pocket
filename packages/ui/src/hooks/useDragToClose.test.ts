import { describe, expect, it } from '@jest/globals';
import { closesPanel } from './useDragToClose';

describe('closesPanel', () => {
  it('closes after a long drag or a short flick down', () => {
    expect(closesPanel({ dy: 120, vy: 0 })).toBe(true);
    expect(closesPanel({ dy: 20, vy: 1.2 })).toBe(true);
  });

  it('stays after a short drag, or a long one that turns back up', () => {
    expect(closesPanel({ dy: 40, vy: 0.1 })).toBe(false);
    expect(closesPanel({ dy: 200, vy: -0.8 })).toBe(false);
  });
});

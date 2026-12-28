export type RollCell = {
  /**
   * Counted from the right, so a digit's column keeps its identity, and rolls,
   * when the value gains or loses digits on the left.
   */
  key: string;
  char: string;
  /** Set on a digit, whose column rolls to it. */
  digit?: number;
};

/** Splits a formatted number into the cells a RollingNumber draws. */
export function rollCells(text: string): RollCell[] {
  const cells: RollCell[] = [];
  let place = 0;

  for (let at = text.length - 1; at >= 0; at -= 1) {
    const char = text.charAt(at);

    if (/^\d$/.test(char)) {
      cells.unshift({ key: `d${place}`, char, digit: Number(char) });
      place += 1;
    } else {
      cells.unshift({ key: `c${place}${char}`, char });
    }
  }

  return cells;
}

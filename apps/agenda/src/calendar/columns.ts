import { hour } from './dates';
import type { Occurrence } from './occurrences';

/** Where an occurrence sits among those at the same time: column `column` of `columns`. */
export interface Placed {
  occurrence: Occurrence;
  column: number;
  columns: number;
}

// A short event is drawn this long, so it must keep this much room to itself.
const shortestDrawn = hour / 2;

function drawnEnd({ start, end }: Occurrence): number {
  return Math.max(end, start + shortestDrawn);
}

/**
 * Puts a day's occurrences side by side where they overlap. Occurrences linked
 * by overlaps share one column count, so their widths line up.
 */
export function placeInColumns(sorted: readonly Occurrence[]): Placed[] {
  const placed: Placed[] = [];
  let group: Placed[] = [];
  let columnEnds: number[] = [];

  const closeGroup = () => {
    for (const item of group) item.columns = columnEnds.length;
    placed.push(...group);
    group = [];
    columnEnds = [];
  };

  for (const occurrence of sorted) {
    if (columnEnds.every((end) => end <= occurrence.start)) closeGroup();

    const free = columnEnds.findIndex((end) => end <= occurrence.start);
    const column = free === -1 ? columnEnds.length : free;

    columnEnds[column] = drawnEnd(occurrence);
    group.push({ occurrence, column, columns: 1 });
  }

  closeGroup();
  return placed;
}

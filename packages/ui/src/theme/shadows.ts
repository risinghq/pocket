/** `boxShadow` values, since the `shadow*` styles draw nothing on Android. */
export const shadows = {
  /** A part that rests on its track, such as the pill of a segmented control. */
  low: '0px 1px 4px rgba(0, 0, 0, 0.08)',
  /** A part the finger moves, such as the knob of a toggle. */
  medium: '0px 2px 3px rgba(0, 0, 0, 0.15)',
} as const;

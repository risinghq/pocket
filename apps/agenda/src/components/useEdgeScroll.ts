import { useEffect, useMemo, useRef } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';
import { useAnimatedRef, useScrollOffset, useSharedValue } from 'react-native-reanimated';

/** How near an edge the finger has to be. */
const reach = 64;
/** Points a frame when the finger is on the edge itself. */
const fastest = 10;

export type EdgeScrollOptions = {
  /** Where the content starts out scrolled to. */
  opening: number;
  contentHeight: number;
  /** The height at the bottom that something floats over. */
  covered: number;
};

/** Scrolls a view while a dragging finger rests near its top or bottom edge. */
export function useEdgeScroll({ opening, contentHeight, covered }: EdgeScrollOptions) {
  const scroller = useAnimatedRef<ScrollViewInstance>();
  const scroll = useScrollOffset(scroller, useSharedValue(opening));
  const sizes = useRef({ contentHeight, covered });

  useEffect(() => {
    sizes.current = { contentHeight, covered };
  }, [contentHeight, covered]);

  const edge = useMemo(() => {
    let offset = opening;
    let top = 0;
    let height = 0;
    let speed = 0;
    let frame: number | null = null;
    let touched = false;

    function clamped(y: number): number {
      return Math.min(Math.max(y, 0), Math.max(0, sizes.current.contentHeight - height));
    }

    function speedAt(pageY: number): number {
      const above = top + reach - pageY;
      const below = pageY - (top + height - sizes.current.covered - reach);

      if (above > 0) return -fastest * Math.min(1, above / reach);
      return below > 0 ? fastest * Math.min(1, below / reach) : 0;
    }

    function stop() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    }

    function run(onScrolled: () => void) {
      const next = clamped(offset + speed);
      if (next === offset) return stop();

      offset = next;
      scroller.current?.scrollTo({ y: offset, animated: false });
      onScrolled();
      frame = requestAnimationFrame(() => run(onScrolled));
    }

    return {
      offset: () => clamped(offset),
      /** Whether the person has scrolled the view or taken something in it. */
      touched: () => touched,
      onTouch() {
        touched = true;
      },
      jump(y: number) {
        offset = clamped(y);
        scroller.current?.scrollTo({ y: offset, animated: false });
      },
      start() {
        offset = clamped(offset);
        scroller.current?.measureInWindow((_x, y) => {
          top = y;
        });
      },
      /** Tells where the finger is. `onScrolled` runs after each scroll it causes. */
      follow(pageY: number, onScrolled: () => void) {
        speed = speedAt(pageY);
        if (speed === 0) stop();
        else if (frame === null) run(onScrolled);
      },
      stop,
      onLayout({ nativeEvent }: LayoutChangeEvent) {
        ({ height } = nativeEvent.layout);
        // Android holds an opening past the end at the end, and sends no scroll event for it.
        offset = clamped(offset);
        scroll.set(offset);
      },
      onScroll({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
        // The view reports late, so its own scrolls would pull the offset back.
        if (frame === null) offset = nativeEvent.contentOffset.y;
      },
    };
  }, [opening, scroller, scroll, sizes]);

  useEffect(() => edge.stop, [edge]);

  return { scroller, scroll, edge };
}

export type EdgeScroll = ReturnType<typeof useEdgeScroll>['edge'];

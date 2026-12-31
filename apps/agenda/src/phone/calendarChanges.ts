import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class CalendarChanges extends NativeModule<{ onChange: () => void }> {
  watch(): Promise<void>;
}

// The native module in modules/calendar-changes exists only in Android builds.
const native = requireOptionalNativeModule<CalendarChanges>('CalendarChanges');

let watching = false;

/** Whether the system tells of every change, so a return to the app needs to read nothing. */
export function hearsChanges(): boolean {
  return watching;
}

/** Starts to listen. Call it once the calendars may be read, and before reading them. */
export async function watchCalendars(): Promise<void> {
  if (!native || watching) return;

  await native.watch();
  watching = true;
}

/** Calls `listener` when the phone's calendars change, or on the return to the app after that. */
export function onCalendarsChange(listener: () => void): () => void {
  const subscription = native?.addListener('onChange', listener);
  return () => subscription?.remove();
}

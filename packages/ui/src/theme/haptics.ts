import * as Haptics from 'expo-haptics';

/** `lift` tells a finger that holds something that it can now drag it. */
export type HapticKind =
  | 'selection'
  | 'light'
  | 'medium'
  | 'lift'
  | 'success'
  | 'warning'
  | 'error';

/** None, only a lift and the outcome of an action, or also every switch and press. */
export type HapticLevel = 'off' | 'essential' | 'all';

const essential: ReadonlySet<HapticKind> = new Set(['lift', 'success', 'warning', 'error']);

function play(kind: HapticKind): Promise<void> {
  switch (kind) {
    case 'selection':
      return Haptics.selectionAsync();
    case 'light':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    case 'medium':
    case 'lift':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    case 'success':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    case 'warning':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    case 'error':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }
}

let level: HapticLevel = 'essential';

/** Sets which haptics play; the app sets it from the user's setting. */
export function setHapticLevel(next: HapticLevel): void {
  level = next;
}

function plays(kind: HapticKind): boolean {
  if (level === 'all') return true;

  return level === 'essential' && essential.has(kind);
}

/**
 * Plays a haptic the level allows and never throws: a device without a haptic
 * engine feels nothing.
 */
export function haptic(kind: HapticKind = 'light'): void {
  if (!plays(kind)) return;

  play(kind).catch(() => {});
}

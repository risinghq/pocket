import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { dayLabel, whenLabel } from '../calendar/format';
import type { StoredAgenda } from '../calendar/model';
import { upcomingReminders, type Reminder } from '../calendar/occurrences';

// iOS keeps at most 64 pending notifications per app. Android allows 500 alarms.
const windowSize = Platform.OS === 'ios' ? 60 : 144;

/** Registers the channel and the foreground handler. Call once at start. */
export async function prepareReminders(): Promise<void> {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  // A channel's sound and vibration are fixed once created; only its name can change.
  await Notifications.setNotificationChannelAsync('reminder', {
    name: 'Recordatorios',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function notificationsAllowed(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Asks for notifications unless they are allowed. Resolves to whether they are. */
export async function allowNotifications(): Promise<boolean> {
  return (await notificationsAllowed()) || (await Notifications.requestPermissionsAsync()).granted;
}

/** Asks once more, or opens the phone's settings when the system no longer shows the question. */
export async function turnOnNotifications(): Promise<boolean> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted) return true;
  if (canAskAgain) return (await Notifications.requestPermissionsAsync()).granted;

  await Linking.openSettings();
  return false;
}

/** Whether Android holds back exact alarms, which keep a reminder on its minute. */
export async function lacksExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return !(await Notifications.getExactAlarmPermissionsAsync()).granted;
}

/** Opens Android's screen for exact alarms. Android never says that the person refused. */
export async function askExactAlarms(): Promise<void> {
  await Notifications.requestExactAlarmPermissionsAsync();
  // Those already set stay inexact, so the return to the app sets them again.
  pending = null;
}

type Alarm = { at: number; title: string; body: string };

function alarmOf({ at, occurrence }: Reminder): Alarm {
  const { event, start } = occurrence;
  const when = `${dayLabel(start, at)}, ${whenLabel(occurrence)}`;

  return {
    at,
    title: event.kind === 'birthday' ? `Cumpleaños de ${event.title}` : event.title,
    body: event.location ? `${when}\n${event.location}` : when,
  };
}

function schedule({ at, title, body }: Alarm): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: 'reminder',
    },
  });
}

/**
 * The alarms the system holds, as the id it gave each. Null until this process
 * has set them all: Android drops them when a person stops the app by force,
 * and still lists them.
 */
let pending: Map<string, string> | null = null;

/** Two events can ask for the same words at the same time, so each alarm says which it is. */
function keyOf(alarm: Alarm, { occurrence }: Reminder): string {
  return JSON.stringify([occurrence.key, alarm]);
}

async function bringUpToDate(agenda: StoredAgenda, now: number): Promise<void> {
  const before = pending;
  // A failure part way leaves it unknown, so the next call sets them all again.
  pending = null;
  if (!before) await Notifications.cancelAllScheduledNotificationsAsync();

  const old = new Map(before);
  const next = new Map<string, string>();

  /* oxlint-disable no-await-in-loop -- the native scheduler takes one request at a time. */
  for (const reminder of upcomingReminders(agenda, now, windowSize)) {
    const alarm = alarmOf(reminder);
    const key = keyOf(alarm, reminder);

    next.set(key, old.get(key) ?? (await schedule(alarm)));
    old.delete(key);
  }

  // One that has sounded is gone already, and canceling it does nothing.
  for (const id of old.values()) await Notifications.cancelScheduledNotificationAsync(id);
  /* oxlint-enable no-await-in-loop */

  pending = next;
}

let last: Promise<void> = Promise.resolve();

/**
 * Makes the pending reminders the next window of them, and leaves alone those
 * that are right already. Calls run one after another, since each starts from
 * what the last one left.
 */
export function scheduleReminders(agenda: StoredAgenda, now: number): Promise<void> {
  last = last.catch(() => {}).then(() => bringUpToDate(agenda, now));
  return last;
}

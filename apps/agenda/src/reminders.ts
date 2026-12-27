import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { dayLabel, whenLabel } from './calendar/format';
import type { StoredAgenda } from './calendar/model';
import { upcomingReminders, type Reminder } from './calendar/occurrences';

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

/** Asks for notifications unless they are allowed. Resolves to whether they are. */
export async function allowNotifications(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  return current.granted || (await Notifications.requestPermissionsAsync()).granted;
}

/** Whether Android holds back exact alarms, which keep a reminder on its minute. */
export async function lacksExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return !(await Notifications.getExactAlarmPermissionsAsync()).granted;
}

/** Opens Android's screen for exact alarms. Android never says that the person refused. */
export async function askExactAlarms(): Promise<void> {
  await Notifications.requestExactAlarmPermissionsAsync();
}

async function schedule({ at, occurrence }: Reminder): Promise<void> {
  const { event, start } = occurrence;
  const when = `${dayLabel(start, at)}, ${whenLabel(occurrence)}`;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: event.kind === 'birthday' ? `Cumpleaños de ${event.title}` : event.title,
      body: event.location ? `${when}\n${event.location}` : when,
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: 'reminder',
    },
  });
}

async function replaceAll(agenda: StoredAgenda, now: number): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const reminder of upcomingReminders(agenda, now, windowSize)) {
    // oxlint-disable-next-line no-await-in-loop -- the native scheduler takes one request at a time.
    await schedule(reminder);
  }
}

let last: Promise<void> = Promise.resolve();

/**
 * Replaces every pending reminder with the next window of them. Calls run one
 * after another: two at once would each cancel, then both schedule.
 */
export function scheduleReminders(agenda: StoredAgenda, now: number): Promise<void> {
  last = last.catch(() => {}).then(() => replaceAll(agenda, now));
  return last;
}

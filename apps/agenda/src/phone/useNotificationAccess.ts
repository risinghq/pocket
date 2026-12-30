import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { notificationsAllowed, turnOnNotifications } from './reminders';

/** Whether the phone lets agenda notify, read again when the person comes back from its settings. */
export function useNotificationAccess() {
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    // Unknown stays as allowed, since a wrong alarm is worse than a late one.
    const read = () => void notificationsAllowed().then(setAllowed, () => {});
    read();

    const returning = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    return () => returning.remove();
  }, []);

  return { allowed, turnOn: () => void turnOnNotifications().then(setAllowed, () => {}) };
}

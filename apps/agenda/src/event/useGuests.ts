import { useEffect, useState } from 'react';
import type { CalendarEvent } from '../calendar/model';
import { readGuests } from '../phone/phoneCalendars';

/** Who comes to an event. Null while the phone has not told, or when it could not. */
export function useGuests({ guests, phone }: CalendarEvent): readonly string[] | null {
  const [invited, setInvited] = useState<readonly string[] | null>(null);
  const phoneId = phone?.id;

  useEffect(() => {
    if (!phoneId) return undefined;
    let current = true;

    readGuests(phoneId).then(
      (names) => {
        if (current) setInvited(names);
      },
      // Another app may have deleted the event. What agenda read of it still shows.
      () => {}
    );

    return () => {
      current = false;
    };
  }, [phoneId]);

  return phoneId ? invited : guests;
}

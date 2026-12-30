import { Button, FieldRow } from '@rising/ui';

/** Says that the phone keeps agenda's reminders silent, with the way to hear them. */
export function NotificationsOff({ onTurnOn }: { onTurnOn: () => void }) {
  return (
    <FieldRow
      icon="notifications-off-outline"
      title="Avisos apagados"
      subtitle="El teléfono no deja que agenda te avise."
      trailing={<Button label="Encender" variant="secondary" size="small" onPress={onTurnOn} />}
    />
  );
}

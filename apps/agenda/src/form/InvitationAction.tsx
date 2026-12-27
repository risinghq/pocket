import { Alert } from 'react-native';
import { invitationOf } from '../calendar/invitation';
import type { CalendarEvent } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { shareInvitation } from '../files/shareInvitation';
import { FieldAction } from './FieldAction';

export type InvitationActionProps = {
  /** The event as it is saved. */
  event: CalendarEvent;
  /** Whether the form holds changes the invitation would leave out. */
  changed: boolean;
};

/** Sends the event, with every day it repeats, through an app the person picks. */
export function InvitationAction({ event, changed }: InvitationActionProps) {
  const { agenda, now } = useAgenda();

  async function send() {
    if (changed) {
      Alert.alert(
        'Guarda los cambios primero',
        'La invitación lleva el evento como está guardado.'
      );
      return;
    }

    try {
      await shareInvitation(event.title, invitationOf(event, agenda.marks, { now: now() }));
    } catch {
      Alert.alert('No se pudo enviar la invitación', 'Inténtalo de nuevo.');
    }
  }

  return (
    <FieldAction icon="paper-plane-outline" label="Enviar invitación" onPress={() => void send()} />
  );
}

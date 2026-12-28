import { FieldGroup, haptic, space, Text } from '@rising/ui';
import { useRef } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import type { StoredAgenda } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { BackupError, type BackupProblem } from '../data/backup';
import { pickBackup, restoreFiles, shareBackup } from '../files/backupFile';
import { ActionRow } from './ActionRow';

const problems: Record<BackupProblem, string> = {
  foreign: 'El archivo no es una copia de agenda.',
  newer: 'La copia es de una versión más nueva. Actualiza agenda y vuelve a intentarlo.',
};

function contentsOf({ events, calendars }: StoredAgenda): string {
  const eventCount = events.length === 1 ? '1 evento' : `${events.length} eventos`;
  const calendarCount = calendars.length === 1 ? '1 calendario' : `${calendars.length} calendarios`;

  return `${eventCount} en ${calendarCount}`;
}

/** Saves everything agenda keeps to a file, and brings it back from one. */
export function BackupSection({ onRestored }: { onRestored: () => void }) {
  const { agenda, now, replaceAll } = useAgenda();
  const busy = useRef(false);

  /** Runs one action at a time, since both use the same files. */
  async function alone(action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;

    try {
      await action();
    } finally {
      busy.current = false;
    }
  }

  async function save() {
    try {
      await shareBackup(agenda, now());
    } catch {
      Alert.alert('No se pudo guardar la copia', 'Inténtalo de nuevo.');
    }
  }

  async function restore(copy: StoredAgenda) {
    try {
      await restoreFiles(copy);
    } catch {
      Alert.alert('No se pudo restaurar la copia', 'Tus eventos siguen como estaban.');
      return;
    }

    if (await replaceAll(copy)) {
      haptic('success');
      onRestored();
    }
  }

  async function choose() {
    try {
      const copy = await pickBackup();
      if (copy) confirm(copy);
    } catch (error) {
      const problem = error instanceof BackupError ? error.problem : 'foreign';
      Alert.alert('No se pudo leer la copia', problems[problem]);
    }
  }

  function confirm(copy: StoredAgenda) {
    Alert.alert(
      '¿Restaurar esta copia?',
      `Tiene ${contentsOf(copy)}. Todo lo que hay ahora en agenda se reemplaza.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: () => void alone(() => restore(copy)),
        },
      ]
    );
  }

  return (
    <View style={styles.section}>
      <View>
        <Text variant="subheadline" weight="medium" color="textMuted">
          Copia de seguridad
        </Text>
        <Text variant="footnote" color="textMuted">
          Un archivo con tus eventos, calendarios y adjuntos. Guárdalo fuera del teléfono.
        </Text>
      </View>

      <FieldGroup>
        <ActionRow
          icon="share-outline"
          label="Guardar una copia"
          onPress={() => void alone(save)}
        />
        <ActionRow
          icon="refresh-outline"
          label="Restaurar una copia"
          onPress={() => void alone(choose)}
        />
      </FieldGroup>
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: space.sm } });

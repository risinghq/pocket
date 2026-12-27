import { space, Text, useSheet } from '@rising/ui';
import { Alert, StyleSheet } from 'react-native';
import type { Occurrence } from '../calendar/occurrences';
import { scopesOf, type Scope } from '../calendar/series';
import { useAgenda } from '../data/AgendaProvider';
import { ScopeSheet } from './ScopeSheet';

export type DeleteButtonProps = {
  occurrence: Occurrence;
  onDeleted: () => void;
};

/** Deletes an event after a confirmation, or as much of a series as the person chooses. */
export function DeleteButton({ occurrence, onDeleted }: DeleteButtonProps) {
  const { deleteEvent } = useAgenda();
  const asking = useSheet();
  const scopes = scopesOf(occurrence);

  function remove(scope: Scope) {
    asking.hide();
    onDeleted();
    void deleteEvent(occurrence, scope);
  }

  function ask() {
    if (scopes.length > 1) {
      asking.show();
      return;
    }

    Alert.alert(`¿Eliminar «${occurrence.event.title}»?`, undefined, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => remove('all') },
    ]);
  }

  return (
    <>
      <Text
        accessibilityRole="button"
        variant="callout"
        weight="semibold"
        color="danger"
        onPress={ask}
        style={styles.button}>
        Eliminar
      </Text>
      <ScopeSheet
        visible={asking.open}
        onClose={asking.hide}
        scopes={scopes}
        onChoose={remove}
        deletes
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: 'center', padding: space.md, marginTop: space.sm },
});

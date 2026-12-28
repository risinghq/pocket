import { Card, Expand, space, ValueTile, Wheel } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Demo } from '../Demo';

const hours = Array.from({ length: 12 }, (_, index) => {
  const hour = String(index + 1);
  return { value: hour, label: hour };
});

/** A tile that opens the wheel which changes it. */
export function TimeDemo() {
  const [editing, setEditing] = useState(false);
  const [hour, setHour] = useState('3');

  return (
    <Demo title="Hora">
      <Card>
        <View style={styles.tiles}>
          <ValueTile
            label="Empieza"
            value={`${hour}:00 p. m.`}
            detail="mar, 12 de agosto"
            selected={editing}
            onPress={() => setEditing(!editing)}
            style={styles.tile}
          />
          <ValueTile
            label="Termina"
            value="4:00 p. m."
            detail="mar, 12 de agosto"
            onPress={() => {}}
            style={styles.tile}
          />
        </View>
        <Expand open={editing} style={styles.wheel}>
          <Wheel label="Hora" options={hours} value={hour} onChange={setHour} />
        </Expand>
      </Card>
    </Demo>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: { flex: 1 },
  wheel: { paddingTop: space.lg },
});

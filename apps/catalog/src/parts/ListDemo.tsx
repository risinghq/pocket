import Ionicons from '@expo/vector-icons/Ionicons';
import {
  IconTile,
  ListRow,
  ListSection,
  tints,
  Toggle,
  type IconName,
  type Tint,
} from '@rising/ui';
import { useState } from 'react';
import { Demo } from '../Demo';

export function ListDemo() {
  const [reminders, setReminders] = useState(true);
  const [cents, setCents] = useState(false);

  return (
    <Demo title="Listas">
      <ListSection title="General">
        <ListRow
          title="Apariencia"
          value="Sistema"
          leading={<Tile icon="color-palette" tint="blue" />}
          onPress={() => {}}
        />
        <ListRow
          title="Recordatorios"
          leading={<Tile icon="notifications" tint="red" />}
          trailing={<Toggle value={reminders} onChange={setReminders} label="Recordatorios" />}
        />
        <ListRow
          title="Mostrar céntimos"
          leading={<Tile icon="calculator" tint="purple" />}
          trailing={<Toggle value={cents} onChange={setCents} label="Mostrar céntimos" />}
        />
      </ListSection>
      <ListSection title="Datos" footer="Borrar los datos no se puede deshacer.">
        <ListRow
          title="Borrar datos"
          destructive
          leading={<Tile icon="trash" tint="grey" />}
          onPress={() => {}}
        />
      </ListSection>
    </Demo>
  );
}

function Tile({ icon, tint }: { icon: IconName; tint: Tint }) {
  return (
    <IconTile
      icon={<Ionicons name={icon} size={17} color="#FFFFFF" />}
      color={tints[tint]}
      size={30}
    />
  );
}

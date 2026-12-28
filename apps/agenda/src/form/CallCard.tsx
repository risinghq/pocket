import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Button,
  Card,
  FieldInput,
  IconTile,
  PressableScale,
  RoundButton,
  space,
  Text,
  toneColors,
  useTheme,
} from '@rising/ui';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { webAddress } from '../calendar/invitation';
import { callName } from './callName';

export type CallCardProps = {
  link: string;
  onChange: (link: string) => void;
};

/** The video call of an event, with the way into it. */
export function CallCard({ link, onChange }: CallCardProps) {
  const { scheme } = useTheme();
  const { wash, ink } = toneColors('green', scheme);
  const [typing, setTyping] = useState(false);

  const written = link.trim();

  function join() {
    Linking.openURL(webAddress(written)).catch(() => {
      Alert.alert('No se pudo abrir el enlace', written);
    });
  }

  if (typing) {
    return (
      <Card style={styles.typing}>
        <FieldInput
          icon="videocam-outline"
          placeholder="Enlace de la videollamada"
          autoFocus
          value={link}
          onChangeText={onChange}
          onBlur={() => setTyping(false)}
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
          returnKeyType="done"
        />
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <PressableScale
          accessibilityLabel={written ? 'Cambiar videollamada' : 'Agregar videollamada'}
          onPress={() => setTyping(true)}
          scaleTo={0.98}
          style={styles.call}>
          <IconTile icon={<Ionicons name="videocam" size={22} color={ink} />} color={wash} />
          <View style={styles.text}>
            <Text variant="callout" weight="medium" color={written ? 'text' : 'textMuted'}>
              {written ? callName(written) : 'Agregar videollamada'}
            </Text>
            {written ? (
              <Text variant="footnote" color="textMuted" numberOfLines={1}>
                {written.replace(/^https?:\/\//i, '')}
              </Text>
            ) : null}
          </View>
        </PressableScale>
        {written ? (
          <RoundButton
            icon="close"
            label="Quitar videollamada"
            fill="sunken"
            size={36}
            onPress={() => onChange('')}
          />
        ) : null}
      </View>
      {written ? <Button label="Unirse" onPress={join} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, padding: space.md },
  typing: { paddingVertical: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  call: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1 },
});

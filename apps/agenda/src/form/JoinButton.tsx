import { Button } from '@rising/ui';
import { Alert, Linking } from 'react-native';
import { webAddress } from '../calendar/invitation';

/** The way into a video call. */
export function JoinButton({ link }: { link: string }) {
  function join() {
    Linking.openURL(webAddress(link)).catch(() => {
      Alert.alert('No se pudo abrir el enlace', link);
    });
  }

  return <Button label="Unirse" onPress={join} />;
}

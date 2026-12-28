import { Button, Card, Expand, space, Text } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Demo } from '../Demo';

export function ExpandDemo() {
  const [open, setOpen] = useState(false);

  return (
    <Demo title="Detalle que se abre">
      <Card>
        <Button
          label={open ? 'Ocultar el detalle' : 'Ver el detalle'}
          size="small"
          onPress={() => setOpen(!open)}
        />
        <Expand open={open} style={styles.detail}>
          <Text variant="callout">El contenido empuja lo que sigue mientras se abre.</Text>
          <Text variant="callout">Si lo cierras a la mitad, vuelve desde donde está.</Text>
        </Expand>
      </Card>
    </Demo>
  );
}

const styles = StyleSheet.create({
  detail: { gap: space.sm, paddingTop: space.md },
});

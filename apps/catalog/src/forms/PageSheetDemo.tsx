import { Button, FieldGroup, FieldInput, PageSheet, useSheet } from '@rising/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Demo } from '../Demo';

export function PageSheetDemo() {
  const insets = useSafeAreaInsets();
  const form = useSheet();

  return (
    <Demo title="Formulario largo">
      <Button label="Abrir formulario" onPress={() => form.show()} />
      <PageSheet
        visible={form.open}
        onClose={form.hide}
        title="Nuevo evento"
        action={<Button label="Guardar" size="small" onPress={form.hide} />}
        topInset={insets.top}
        bottomInset={insets.bottom}>
        <FieldGroup>
          <FieldInput icon="text-outline" placeholder="Título" />
          <FieldInput icon="location-outline" placeholder="Agregar lugar" />
          <FieldInput icon="document-text-outline" placeholder="Agregar nota" multiline />
        </FieldGroup>
      </PageSheet>
    </Demo>
  );
}

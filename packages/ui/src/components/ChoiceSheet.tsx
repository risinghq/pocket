import { StyleSheet } from 'react-native';
import { space } from '../theme/layout';
import { FieldGroup } from './Card';
import { PressableScale } from './PressableScale';
import { Sheet } from './Sheet';
import { Text } from './Text';

export type ChoiceSheetProps<Value extends string> = {
  visible: boolean;
  onClose: () => void;
  /** The question the options answer. */
  title: string;
  options: readonly { value: Value; label: string }[];
  /** Colours the options as something that cannot be undone. */
  destructive?: boolean;
  onChoose: (value: Value) => void;
  bottomInset?: number;
};

/** A question with a few answers. One tap answers it, and closing the sheet cancels. */
export function ChoiceSheet<Value extends string>({
  title,
  options,
  destructive = false,
  onChoose,
  ...sheet
}: ChoiceSheetProps<Value>) {
  return (
    <Sheet title={title} {...sheet}>
      <FieldGroup>
        {options.map(({ value, label }) => (
          <PressableScale
            key={value}
            accessibilityLabel={label}
            scaleTo={0.98}
            onPress={() => onChoose(value)}
            style={styles.option}>
            <Text variant="callout" weight="medium" color={destructive ? 'danger' : 'text'}>
              {label}
            </Text>
          </PressableScale>
        ))}
      </FieldGroup>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  option: { minHeight: 56, alignItems: 'center', justifyContent: 'center', padding: space.sm },
});

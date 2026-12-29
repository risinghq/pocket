import { FieldRow, Toggle } from '@rising/ui';

export type ReferenceFieldProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

/** Whether the events of a calendar wait until the person asks for them. */
export function ReferenceField({ value, onChange, disabled }: ReferenceFieldProps) {
  return (
    <FieldRow
      icon="eye-outline"
      title="De consulta"
      subtitle="Sale en Día y Semana solo cuando lo pides."
      trailing={
        <Toggle label="De consulta" value={value} onChange={onChange} disabled={disabled} />
      }
    />
  );
}

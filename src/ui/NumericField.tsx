import { StyleSheet } from 'react-native';

import { TextField, type TextFieldProps } from './TextField';

export type NumericFieldProps = Omit<TextFieldProps, 'keyboardType' | 'inputMode'> & {
  /** Allow decimals (weights) — decimal-pad; otherwise number-pad (reps). Default true. */
  decimal?: boolean | undefined;
  /** Centre the figure (compact set inputs). */
  centered?: boolean | undefined;
};

/** Numeric TextField: decimal-pad / number-pad, selects its text on focus, tabular figures. */
export const NumericField = ({
  decimal = true,
  centered = false,
  inputStyle,
  ...rest
}: NumericFieldProps): React.JSX.Element => (
  <TextField
    {...rest}
    keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
    inputMode={decimal ? 'decimal' : 'numeric'}
    selectTextOnFocus
    returnKeyType={rest.returnKeyType ?? 'done'}
    inputStyle={[styles.tabular, centered ? styles.centered : null, inputStyle]}
  />
);

const styles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
  centered: { textAlign: 'center' }
});

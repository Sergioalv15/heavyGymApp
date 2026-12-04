import { useState, type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type StyleProp,
  type TargetedEvent,
  type TextInputProps,
  type TextStyle,
  type ViewStyle
} from 'react-native';

import { useTheme } from '@/src/theme';
import { IconButton } from './IconButton';
import { Text } from './Text';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label?: string | undefined;
  /** Error message; also marks the field invalid. */
  error?: string | null | undefined;
  /** Helper text under the field when there is no error. */
  helper?: string | undefined;
  /** Show a clear button while there is text (needs onChangeText). */
  clearable?: boolean | undefined;
  containerStyle?: StyleProp<ViewStyle> | undefined;
  inputStyle?: StyleProp<TextStyle> | undefined;
  ref?: Ref<TextInput> | undefined;
};

/** Labelled text input on a filled surface with accent focus ring, error message and optional clear button. */
export const TextField = ({
  label,
  error,
  helper,
  clearable = false,
  containerStyle,
  inputStyle,
  onFocus,
  onBlur,
  editable = true,
  accessibilityLabel,
  value,
  onChangeText,
  ref,
  ...rest
}: TextFieldProps): React.JSX.Element => {
  const { theme, mode } = useTheme();
  const c = theme.colors;
  const [focused, setFocused] = useState(false);
  const hasError = error != null && error !== '';
  const ringColor = hasError ? c.danger : focused ? c.accent : 'transparent';
  const showClear = clearable && editable && value != null && value !== '' && onChangeText != null;

  return (
    <View style={[{ gap: theme.space.xxs + 2 }, containerStyle]}>
      {label != null ? (
        <Text variant="subhead" tone="secondary">
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.box,
          {
            minHeight: theme.size.rowMin - 2,
            borderRadius: theme.radius.input,
            backgroundColor: c.fill,
            borderColor: ringColor,
            opacity: editable ? 1 : 0.6
          }
        ]}
      >
        <TextInput
          ref={ref}
          {...rest}
          value={value}
          onChangeText={onChangeText}
          editable={editable}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityState={{ disabled: !editable }}
          aria-invalid={hasError}
          placeholderTextColor={c.textTertiary}
          selectionColor={c.accent}
          cursorColor={c.accent}
          keyboardAppearance={mode}
          onFocus={(event: NativeSyntheticEvent<TargetedEvent>) => {
            setFocused(true);
            onFocus?.(event as Parameters<NonNullable<TextInputProps['onFocus']>>[0]);
          }}
          onBlur={(event: NativeSyntheticEvent<TargetedEvent>) => {
            setFocused(false);
            onBlur?.(event as Parameters<NonNullable<TextInputProps['onBlur']>>[0]);
          }}
          style={[theme.text.body, styles.input, { color: c.text, paddingHorizontal: theme.space.sm }, inputStyle]}
        />
        {showClear ? (
          <IconButton
            icon="close-circle"
            size={20}
            color={c.textTertiary}
            accessibilityLabel={label != null ? `Borrar ${label}` : 'Borrar texto'}
            onPress={() => onChangeText('')}
          />
        ) : null}
      </View>
      {hasError ? (
        <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </Text>
      ) : helper != null ? (
        <Text variant="footnote" tone="secondary">
          {helper}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 2 },
  input: { flex: 1, minHeight: 44, paddingVertical: 10 }
});

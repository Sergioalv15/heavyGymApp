import { type PropsWithChildren } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent
} from 'react-native';

import { useTheme } from '@/src/theme';

type ScreenProps = PropsWithChildren<{
  testID?: string;
}>;

type CardProps = PropsWithChildren<{
  title?: string;
}>;

type PrimaryButtonProps = {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  accessibilityHint?: string;
};

type StatItemProps = {
  label: string;
  value: string | number;
};

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export const Screen = ({ children, testID }: ScreenProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <KeyboardAvoidingView style={styles.keyboardAvoider} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        testID={testID}
        style={[styles.screen, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={[styles.screenContent, { padding: theme.spacing.md, paddingBottom: theme.spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

/** A ruled section: a 2px bar rule opens it, the paper steps once. Never a boxed card. */
export const Card = ({ children, title }: CardProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.ruleStrong,
          borderTopWidth: theme.rules.bar,
          borderRadius: theme.radius.sm,
          padding: theme.spacing.md
        }
      ]}
    >
      {title != null ? <Text style={[theme.type.title, { color: theme.colors.text }]}>{title}</Text> : null}
      {children}
    </View>
  );
};

export const PrimaryButton = ({
  label,
  onPress,
  disabled = false,
  accessibilityHint
}: PrimaryButtonProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => [
        styles.button,
        {
          backgroundColor: disabled ? theme.colors.surfaceMuted : theme.colors.primary,
          borderRadius: theme.radius.sm,
          borderColor: focused === true ? theme.colors.focus : pressed ? theme.colors.onPrimary : 'transparent',
          borderWidth: theme.rules.bar
        }
      ]}
    >
      <Text style={[theme.type.button, { color: disabled ? theme.colors.textMuted : theme.colors.onPrimary }]}>
        {label}
      </Text>
    </Pressable>
  );
};

export const StatItem = ({ label, value }: StatItemProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View style={[styles.statItem, { borderLeftColor: theme.colors.rule, borderLeftWidth: theme.rules.hair }]}>
      <Text style={[theme.type.figure, { color: theme.colors.text }]}>{value}</Text>
      <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>{label}</Text>
    </View>
  );
};

export const EmptyState = ({ title, description, actionLabel, onActionPress }: EmptyStateProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Card>
      <Text style={[theme.type.title, { color: theme.colors.text }]}>{title}</Text>
      <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>{description}</Text>
      {actionLabel != null && onActionPress != null ? (
        <View style={styles.emptyActionContainer}>
          <PrimaryButton label={actionLabel} onPress={() => onActionPress()} />
        </View>
      ) : null}
    </Card>
  );
};

export const SectionTitle = ({ children }: PropsWithChildren): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <Text accessibilityRole="header" style={[theme.type.title, styles.sectionTitle, { color: theme.colors.text }]}>
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  keyboardAvoider: {
    flex: 1
  },
  screen: {
    flex: 1
  },
  screenContent: {
    gap: 16
  },
  card: {
    gap: 12
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  statItem: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 4
  },
  emptyActionContainer: {
    marginTop: 8
  },
  sectionTitle: {
    marginTop: 8
  }
});

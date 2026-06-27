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
    <KeyboardAvoidingView
      style={styles.keyboardAvoider}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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

export const Card = ({ children, title }: CardProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      {title != null ? <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{title}</Text> : null}
      {children}
    </View>
  );
};

export const PrimaryButton = ({ label, onPress, disabled = false, accessibilityHint }: PrimaryButtonProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: theme.colors.primary,
          borderRadius: 12,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1
        }
      ]}
    >
      <Text style={[styles.buttonText, { color: theme.colors.onPrimary }]}>{label}</Text>
    </Pressable>
  );
};

export const StatItem = ({ label, value }: StatItemProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color: theme.colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>{label}</Text>
    </View>
  );
};

export const EmptyState = ({ title, description, actionLabel, onActionPress }: EmptyStateProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Card>
      <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>{title}</Text>
      <Text style={[styles.emptyDescription, { color: theme.colors.textMuted }]}>{description}</Text>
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
  return <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{children}</Text>;
};

const styles = StyleSheet.create({
  keyboardAvoider: {
    flex: 1
  },
  screen: {
    flex: 1
  },
  screenContent: {
    gap: 12
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    gap: 10
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700'
  },
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600'
  },
  statItem: {
    flex: 1,
    justifyContent: 'center',
    padding: 12,
    gap: 4
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700'
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500'
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700'
  },
  emptyDescription: {
    fontSize: 14,
    lineHeight: 20
  },
  emptyActionContainer: {
    marginTop: 8
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  }
});

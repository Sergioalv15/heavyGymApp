/**
 * Compatibility layer: the original AppUi exports, re-implemented on src/ui so current screens adopt the
 * premium look. New code imports from '@/src/ui' directly.
 */
import { type PropsWithChildren } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { useTheme } from '@/src/theme';
import { Button, EmptyState as UiEmptyState, Screen as UiScreen, SectionHeader, Surface, Text } from '@/src/ui';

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

/** Scrolling, keyboard-aware, safe-area screen with the 16pt gutter. */
export const Screen = ({ children, testID }: ScreenProps): React.JSX.Element => (
  <UiScreen testID={testID}>{children}</UiScreen>
);

/** Grouped surface (radius 12, no border) with an optional headline. */
export const Card = ({ children, title }: CardProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <Surface style={{ gap: theme.space.sm }}>
      {title != null ? (
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {children}
    </Surface>
  );
};

/** Primary action button (accent). */
export const PrimaryButton = ({
  label,
  onPress,
  disabled = false,
  accessibilityHint
}: PrimaryButtonProps): React.JSX.Element => (
  <Button label={label} onPress={onPress} disabled={disabled} accessibilityHint={accessibilityHint} variant="primary" />
);

/** Figure + caption pair (tabular). */
export const StatItem = ({ label, value }: StatItemProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View style={[styles.statItem, { paddingVertical: theme.space.xs, paddingHorizontal: theme.space.sm }]}>
      <Text variant="title1" tabular numberOfLines={1}>
        {value}
      </Text>
      <Text variant="footnote" tone="secondary">
        {label}
      </Text>
    </View>
  );
};

/** Empty state with an optional primary action. */
export const EmptyState = ({ title, description, actionLabel, onActionPress }: EmptyStateProps): React.JSX.Element => (
  <UiEmptyState title={title} description={description} actionLabel={actionLabel} onAction={onActionPress} />
);

/** Section heading (accessibility header). */
export const SectionTitle = ({ children }: PropsWithChildren): React.JSX.Element => (
  <SectionHeader title={typeof children === 'string' ? children : String(children ?? '')} />
);

const styles = StyleSheet.create({
  statItem: {
    flex: 1,
    justifyContent: 'center',
    gap: 2
  }
});

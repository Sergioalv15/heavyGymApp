import { Ionicons } from '@expo/vector-icons';
import { Children, Fragment, isValidElement, type PropsWithChildren, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';
import { Divider } from './Divider';
import { triggerHaptic } from './haptics';
import { Text } from './Text';

type IconName = keyof typeof Ionicons.glyphMap;

export type ListGroupProps = PropsWithChildren<{
  /** Small label above the group. */
  header?: string | undefined;
  /** Explanatory note below the group. */
  footer?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
  testID?: string | undefined;
}>;

const ICON_BOX = 28;

/** Inset grouped list (radius 12) that draws hairline separators between its rows. */
export const ListGroup = ({ header, footer, children, style, testID }: ListGroupProps): React.JSX.Element => {
  const { theme } = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={[{ gap: theme.space.xs }, style]} testID={testID}>
      {header != null ? (
        <Text
          variant="footnote"
          tone="secondary"
          accessibilityRole="header"
          style={{ paddingHorizontal: theme.space.md }}
        >
          {header}
        </Text>
      ) : null}
      <View style={{ backgroundColor: theme.colors.surface, borderRadius: theme.radius.group, overflow: 'hidden' }}>
        {rows.map((row, index) => {
          const hasIcon = (row.props as { icon?: unknown }).icon != null;
          return (
            <Fragment key={row.key ?? index}>
              {index > 0 ? <Divider inset={theme.space.md + (hasIcon ? ICON_BOX + theme.space.sm : 0)} /> : null}
              {row}
            </Fragment>
          );
        })}
      </View>
      {footer != null ? (
        <Text variant="footnote" tone="secondary" style={{ paddingHorizontal: theme.space.md }}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
};

export type ListRowProps = {
  title: string;
  subtitle?: string | undefined;
  /** Trailing value text (tabular). */
  value?: string | number | undefined;
  icon?: IconName | undefined;
  iconColor?: string | undefined;
  /** Show a trailing chevron (navigation rows). */
  chevron?: boolean | undefined;
  /** Renders a trailing Switch; the whole row toggles it. */
  switchValue?: boolean | undefined;
  onSwitchChange?: ((value: boolean) => void) | undefined;
  destructive?: boolean | undefined;
  onPress?: (() => void) | undefined;
  disabled?: boolean | undefined;
  /** Custom trailing content (replaces value/chevron). */
  trailing?: ReactNode | undefined;
  accessibilityLabel?: string | undefined;
  accessibilityHint?: string | undefined;
  testID?: string | undefined;
};

/** Row for ListGroup: title, subtitle, value, leading icon, chevron, switch or destructive action. */
export const ListRow = ({
  title,
  subtitle,
  value,
  icon,
  iconColor,
  chevron = false,
  switchValue,
  onSwitchChange,
  destructive = false,
  onPress,
  disabled = false,
  trailing,
  accessibilityLabel,
  accessibilityHint,
  testID
}: ListRowProps): React.JSX.Element => {
  const { theme } = useTheme();
  const c = theme.colors;
  const isSwitch = switchValue != null && onSwitchChange != null;
  const toggle = () => {
    if (!isSwitch) return;
    triggerHaptic('selection');
    onSwitchChange(!switchValue);
  };
  const handlePress = isSwitch ? toggle : onPress;
  const interactive = handlePress != null && !disabled;
  const titleColor = disabled ? c.textTertiary : destructive ? c.danger : c.text;
  const label =
    accessibilityLabel ?? [title, subtitle, value != null ? String(value) : undefined].filter(Boolean).join(', ');

  return (
    <Pressable
      accessibilityRole={isSwitch ? 'switch' : interactive ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={isSwitch ? { checked: switchValue, disabled } : { disabled }}
      disabled={!interactive}
      onPress={handlePress}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: theme.size.rowMin,
          paddingHorizontal: theme.space.md,
          paddingVertical: theme.space.xs,
          gap: theme.space.sm,
          backgroundColor: pressed && interactive ? c.fill : 'transparent'
        }
      ]}
    >
      {icon != null ? (
        <View style={[styles.icon, { width: ICON_BOX, height: ICON_BOX }]}>
          <Ionicons
            name={icon}
            size={theme.size.icon.sm}
            color={iconColor ?? (destructive ? c.danger : c.textSecondary)}
          />
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="body" color={titleColor} numberOfLines={2}>
          {title}
        </Text>
        {subtitle != null ? (
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ??
        (isSwitch ? (
          <Switch
            value={switchValue}
            onValueChange={(next) => {
              triggerHaptic('selection');
              onSwitchChange(next);
            }}
            disabled={disabled}
            trackColor={{ true: c.accent, false: c.fill }}
            thumbColor={c.switchThumb}
            ios_backgroundColor={c.fill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        ) : (
          <>
            {value != null ? (
              <Text variant="body" tone="secondary" tabular numberOfLines={1}>
                {value}
              </Text>
            ) : null}
            {chevron ? <Ionicons name="chevron-forward" size={theme.size.icon.sm} color={c.textTertiary} /> : null}
          </>
        ))}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 }
});

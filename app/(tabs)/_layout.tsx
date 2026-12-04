import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { BottomTabBar, type BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs';
import { StyleSheet, View, type ColorValue } from 'react-native';

import { ActiveSessionBar } from '@/src/features/session';
import { useTheme } from '@/src/theme';
import { triggerHaptic } from '@/src/ui';

type IconName = keyof typeof Ionicons.glyphMap;

type TabIconProps = { color: ColorValue; size: number; focused: boolean };

const tabIcon = (active: IconName, inactive: IconName) =>
  function TabIcon({ color, size, focused }: TabIconProps): React.JSX.Element {
    return <Ionicons name={focused ? active : inactive} color={color} size={size} />;
  };

/** The session mini-bar sits in flow above the tab bar, so screens shrink instead of hiding behind it. */
const TabBarWithSessionBar = (props: BottomTabBarProps): React.JSX.Element => (
  <View>
    <ActiveSessionBar refreshKey={props.state.index} />
    <BottomTabBar {...props} />
  </View>
);

const renderTabBar = (props: BottomTabBarProps): React.JSX.Element => <TabBarWithSessionBar {...props} />;

export default function TabsLayout(): React.JSX.Element {
  const { theme } = useTheme();
  const c = theme.colors;

  return (
    <Tabs
      tabBar={renderTabBar}
      screenListeners={{ tabPress: () => triggerHaptic('selection') }}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.background },
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.separator,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0
        },
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.textSecondary,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '500' }
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen name="train" options={{ title: 'Entrenar', tabBarIcon: tabIcon('barbell', 'barbell-outline') }} />
      <Tabs.Screen name="history" options={{ title: 'Historial', tabBarIcon: tabIcon('time', 'time-outline') }} />
      {/* Old tab routes keep resolving and redirect into Entrenar. */}
      <Tabs.Screen name="routines" options={{ href: null }} />
      <Tabs.Screen name="exercises" options={{ href: null }} />
    </Tabs>
  );
}

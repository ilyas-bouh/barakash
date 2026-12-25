import { router, Tabs, useIsFocused } from 'expo-router';
import { View } from 'react-native';
import { haptic, useT } from '@/core/app';
import { HeroGradient, useColors } from '@/ui';
import { TabBar } from '@/ui/TabBar';

const TABS = [['index', 'tabHome', 'home'], ['budget', 'goalsAndBudget', 'goals'], ['report', 'tabReport', 'report'], ['more', 'tabMore', 'more']] as const;
/** Pages that keep the tab bar but are opened from Home and More. */
const HIDDEN = ['activity', 'wealth'];

export default function TabsLayout() {
  const colors = useColors();
  const t = useT();
  const focused = useIsFocused();
  return (
    <View style={{ flex: 1, backgroundColor: colors.hero[1] }}>
      <Tabs
        backBehavior="history"
        screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: 'transparent' } }}
        screenLayout={({ children }) => children}
        layout={({ children, state }) => (
          <>
            <HeroGradient surgeKey={state.routes[state.index].name} active={focused} />
            {children}
          </>
        )}
        tabBar={({ state, navigateToTab }) => (
          <TabBar
            items={TABS.map(([key, label, icon]) => ({ key, icon, label: t(label) }))}
            current={state.routes[state.index].name}
            onSelect={(name) => { haptic('tap'); navigateToTab(state.routes.find((r) => r.name === name)!.key); }}
            addLabel={t('addTransaction')}
            onAdd={() => { haptic('tap'); router.push('/transaction/new'); }}
          />
        )}
      >
        {TABS.map(([name, label]) => <Tabs.Screen key={name} name={name} options={{ title: t(label) }} />)}
        {HIDDEN.map((name) => <Tabs.Screen key={name} name={name} />)}
      </Tabs>
    </View>
  );
}

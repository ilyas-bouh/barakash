import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/core/app';
import { Button, IconButton } from './Button';
import { Icon } from './Icon';
import { Text, type Tone } from './Text';
import { alpha, radius, SHEET_EDGE, space, TAB_SPACE, TITLE_BAR, TOUCH, useColors } from './theme';

/** Title in the middle, back arrow on one side and actions on the other. */
export const TitleBar = ({ title, onBack, children }: { title?: string; onBack?: () => void; children?: ReactNode }) => {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: TITLE_BAR, paddingHorizontal: space.sm }}>
      <View style={{ minWidth: TOUCH }}>{onBack && <IconButton icon="arrow-left" label={t('goBack')} onPress={onBack} />}</View>
      <Text variant="title" center accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>{title}</Text>
      <View style={{ minWidth: TOUCH, flexDirection: 'row', justifyContent: 'flex-end' }}>{children}</View>
    </View>
  );
};

/** Header of every screen above the tabs. It draws the top of the hero; SheetScreen draws the rest. */
export const StackHeader = ({ title, right, onBack }: { title?: string; right?: ReactNode; onBack?: () => void }) => {
  const { hero } = useColors();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[hero[0], hero[1]]} style={{ paddingTop: insets.top }}>
      <TitleBar title={title} onBack={onBack}>{right}</TitleBar>
    </LinearGradient>
  );
};

const useSheet = (): ViewStyle => ({
  marginHorizontal: SHEET_EDGE, backgroundColor: useColors().bg, overflow: 'hidden',
  borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet,
});

const Grabber = () => (
  <View style={{ alignSelf: 'center', width: 32, height: 3, borderRadius: 2, marginTop: 6, backgroundColor: useColors().outline }} />
);

/** The white sheet under a StackHeader, filling the rest of the screen. `clear` shows what is behind it instead. */
export const SheetScreen = ({ children, clear }: { children: ReactNode; clear?: boolean }) => {
  const { hero } = useColors();
  return (
    <LinearGradient colors={clear ? ['transparent', 'transparent'] : [hero[1], hero[3], hero[5]]} style={{ flex: 1 }}>
      <View style={[{ flex: 1 }, useSheet()]}>
        <Grabber />
        {children}
      </View>
    </LinearGradient>
  );
};

/** A scrolling screen inside the stack, with an optional fixed footer for the main action. */
export const Screen = ({ title, children, footer, right }: {
  title?: string; children: ReactNode; footer?: ReactNode; right?: () => ReactNode;
}) => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <SheetScreen>
      {title !== undefined && <Stack.Screen options={{ title, headerRight: right }} />}
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={insets.top + TITLE_BAR} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: footer ? space.xl : insets.bottom + space.xxl }}
        >
          {children}
        </ScrollView>
        {footer && (
          <View style={{
            padding: space.lg, paddingTop: space.md, paddingBottom: insets.bottom + space.md, gap: space.sm,
            borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.bg,
          }}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SheetScreen>
  );
};

/** Lets the end of a tab fade out behind the floating tab bar. */
const Fade = () => {
  const { bg } = useColors();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[alpha(bg, 0), alpha(bg, 0.85), bg]}
      style={{ position: 'absolute', bottom: 0, start: SHEET_EDGE, end: SHEET_EDGE, height: TAB_SPACE }}
    />
  );
};

/** A tab with a title above its sheet. Set `scroll` to false when the content scrolls by itself. */
export const TabScreen = ({ title, onBack, actions, children, scroll = true }: {
  title: string; onBack?: () => void; actions?: ReactNode; children: ReactNode; scroll?: boolean;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <TitleBar title={title} onBack={onBack}>{actions}</TitleBar>
      <View style={[{ flex: 1 }, useSheet()]}>
        <Grabber />
        {scroll
          ? <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + TAB_SPACE, gap: space.xl }}>{children}</ScrollView>
          : children}
      </View>
      <Fade />
    </View>
  );
};

/** A tab whose hero holds content. The sheet slides over the status bar as the page scrolls. */
export const HeroScreen = ({ hero, children }: { hero: ReactNode; children: ReactNode }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top }}>
        {hero}
        <View style={[{ flexGrow: 1, padding: space.lg, paddingTop: 20, paddingBottom: insets.bottom + TAB_SPACE, gap: space.xl }, useSheet()]}>
          {children}
        </View>
      </ScrollView>
      <Fade />
    </View>
  );
};

/** Heading of a group, with a quiet text link or a plus button beside it. */
export const Section = ({ title, action, children }: {
  title?: string; action?: { label: string; icon?: string; onPress: () => void }; children: ReactNode;
}) => (
  <View style={{ gap: space.sm }}>
    {(title || action) && (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, minHeight: 36 }}>
        <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
        {action && (action.icon
          ? <View style={{ marginEnd: -space.md }}><IconButton icon={action.icon} label={action.label} onPress={action.onPress} /></View>
          : (
            <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={12}>
              <Text variant="label" tone="muted" weight="400">{action.label}</Text>
            </Pressable>
          ))}
      </View>
    )}
    {children}
  </View>
);

/** A tinted panel. Without padding it is a plain group whose rows reach the edges of the sheet. */
export const Card = ({ children, padded = true, style }: { children: ReactNode; padded?: boolean; style?: ViewStyle }) => {
  const colors = useColors();
  return (
    <View style={[
      padded ? { padding: space.lg, gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' } : { marginHorizontal: -space.lg },
      style,
    ]}>
      {children}
    </View>
  );
};

export const Divider = () => <View style={{ height: 1, marginHorizontal: space.lg, backgroundColor: useColors().line }} />;

export interface RowProps {
  title: string;
  subtitle?: string;
  subtitleTone?: Tone;
  leading?: ReactNode;
  icon?: string;
  trailing?: ReactNode;
  value?: string;
  valueTone?: Tone;
  onPress?: () => void;
  chevron?: boolean;
}

export const Row = ({ title, subtitle, subtitleTone = 'muted', leading, icon, trailing, value, valueTone = 'ink', onPress, chevron }: RowProps) => {
  const colors = useColors();
  const content = (
    <>
      {leading ?? (icon ? <Icon name={icon} size={24} /> : null)}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text weight="500" numberOfLines={2}>{title}</Text>
        {subtitle ? <Text variant="caption" tone={subtitleTone}>{subtitle}</Text> : null}
      </View>
      {value !== undefined && (
        <Text variant="label" weight="600" tone={valueTone} style={{ fontVariant: ['tabular-nums'], flexShrink: 1, textAlign: 'end' }}>{value}</Text>
      )}
      {trailing}
      {chevron && <Icon name="chevron-right" tone="muted" />}
    </>
  );
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 60 };
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} android_ripple={{ color: colors.sunken }} style={({ pressed }) => [style, pressed && { opacity: 0.8 }]}>
      {content}
    </Pressable>
  );
};

/** Rows separated by hairlines, straight on the sheet. */
export const List = ({ children }: { children: ReactNode[] }) => {
  const items = children.flat().filter(Boolean);
  return (
    <Card padded={false}>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 && <Divider />}
          {child}
        </View>
      ))}
    </Card>
  );
};

export const Empty = ({ icon, title, body, action, onAction }: {
  icon: string; title: string; body: string; action?: string; onAction?: () => void;
}) => {
  const colors = useColors();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} tone="primary" size={28} />
      </View>
      <Text variant="heading" center>{title}</Text>
      <Text tone="muted" center>{body}</Text>
      {action && onAction && <Button label={action} onPress={onAction} kind="soft" />}
    </Card>
  );
};

/** Short message with an icon, so its meaning never depends on color alone. */
export const Notice = ({ tone = 'attention', icon, children, action }: {
  tone?: 'attention' | 'danger' | 'primary'; icon?: string; children: ReactNode; action?: { label: string; onPress: () => void };
}) => {
  const colors = useColors();
  const background = { attention: colors.attentionSoft, danger: colors.dangerSoft, primary: colors.primarySoft }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: background }}>
      <Icon name={icon ?? (tone === 'primary' ? 'information-outline' : 'alert-outline')} tone={tone} />
      <View style={{ flex: 1, gap: space.sm }}>
        <Text variant="label" tone={tone}>{children}</Text>
        {action && (
          <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={12}>
            <Text variant="strong" tone={tone} style={{ textDecorationLine: 'underline' }}>{action.label}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

/** Label on one side, figure on the other. */
export const Line = ({ label, value, tone = 'ink', strong, note }: { label: string; value: string; tone?: Tone; strong?: boolean; note?: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.lg }}>
    <View style={{ flex: 1 }}>
      <Text variant={strong ? 'strong' : 'body'} tone={strong ? 'ink' : 'muted'}>{label}</Text>
      {note ? <Text variant="caption" tone="muted">{note}</Text> : null}
    </View>
    <Text variant={strong ? 'strong' : 'body'} tone={tone} style={{ fontVariant: ['tabular-nums'], textAlign: 'end' }}>{value}</Text>
  </View>
);

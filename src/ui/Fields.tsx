import DateTimePicker from '@react-native-community/datetimepicker';
import { useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, useSettings, useT } from '@/core/app';
import { useUi } from '@/core/store';
import { isISODate, toISODate, toLocalDate, type ISODate } from '@/core/dates/dates';
import { Button, IconButton } from './Button';
import { Icon, PICKER_ICONS } from './Icon';
import { Text } from './Text';
import { alpha, fontFor, radius, space, SWATCHES, TOUCH, type, useColors } from './theme';

const Labelled = ({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: ReactNode }) => (
  <View style={{ gap: 6 }}>
    <Text variant="label">{label}</Text>
    {children}
    {error ? (
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }} accessibilityLiveRegion="polite">
        <Icon name="alert-circle-outline" size={16} tone="danger" />
        <Text variant="caption" tone="danger" style={{ flex: 1 }}>{error}</Text>
      </View>
    ) : hint ? <Text variant="caption" tone="muted">{hint}</Text> : null}
  </View>
);

const useBox = (error?: string | null) => {
  const colors = useColors();
  return {
    minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: error ? colors.danger : colors.outline,
    backgroundColor: colors.surface, paddingHorizontal: space.lg, flexDirection: 'row' as const, alignItems: 'center' as const, gap: space.sm,
  };
};

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label: string;
  hint?: string;
  error?: string | null;
  suffix?: string;
}

export const Input = ({ label, hint, error, suffix, ...rest }: InputProps) => {
  const colors = useColors();
  const arabic = useSettings().language === 'ar';
  return (
    <Labelled label={label} hint={hint} error={error}>
      <View style={useBox(error)}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          style={{ flex: 1, minHeight: TOUCH, color: colors.ink, fontSize: type.body.fontSize, fontFamily: fontFor('400', arabic), textAlign: 'start' }}
          {...rest}
        />
        {suffix ? <Text tone="muted">{suffix}</Text> : null}
      </View>
    </Labelled>
  );
};

/** Money field. Keeps the typed text; parse it with parseAmount when saving. */
export const AmountInput = (props: InputProps) => {
  const { currency } = useApp();
  return <Input keyboardType="decimal-pad" suffix={currency.code} {...props} />;
};

/**
 * A panel over the screen. With `form` it opens from the top, because Android does not tell
 * the app when the keyboard covers a panel at the bottom.
 */
export const Sheet = ({ visible, title, onClose, children, form }: {
  visible: boolean; title: string; onClose: () => void; children: ReactNode; form?: boolean;
}) => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const t = useT();
  // Panels are separate windows, so an open one would cover the lock screen.
  const locked = useUi((s) => s.locked);
  const backdrop = <Pressable accessibilityLabel={t('close')} onPress={onClose} style={{ flex: 1, backgroundColor: colors.scrim }} />;
  return (
    <Modal visible={visible && !locked} transparent animationType={form ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      {!form && backdrop}
      <View style={[{ backgroundColor: colors.bg, overflow: 'hidden' }, form
        ? { maxHeight: '58%', paddingTop: insets.top, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }
        : { maxHeight: '80%', paddingBottom: insets.bottom + space.sm, borderTopLeftRadius: 24, borderTopRightRadius: 24 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingStart: space.lg, paddingEnd: space.xs, borderBottomWidth: 1, borderColor: colors.line }}>
          <Text variant="heading" style={{ flex: 1 }}>{title}</Text>
          <IconButton icon="close" label={t('close')} onPress={onClose} />
        </View>
        {form ? <ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">{children}</ScrollView> : children}
      </View>
      {form && backdrop}
    </Modal>
  );
};

export interface Option<T> {
  value: T;
  label: string;
  note?: string;
  icon?: string;
  color?: string;
}

export function OptionSheet<T extends string | number | null>({ visible, title, options, value, onSelect, onClose }: {
  visible: boolean; title: string; options: Option<T>[]; value?: T; onSelect: (value: T) => void; onClose: () => void;
}) {
  const colors = useColors();
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled">
        {options.map((o) => (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: o.value === value }}
            onPress={() => { onSelect(o.value); onClose(); }}
            android_ripple={{ color: colors.sunken }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg, paddingVertical: space.sm }}
          >
            {o.icon && <Icon name={o.icon} color={o.color} />}
            <View style={{ flex: 1 }}>
              <Text>{o.label}</Text>
              {o.note ? <Text variant="caption" tone="muted">{o.note}</Text> : null}
            </View>
            {o.value === value && <Icon name="check" tone="primary" />}
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}

export function Select<T extends string | number | null>({ label, value, options, onChange, hint, error, placeholder }: {
  label: string; value: T | undefined; options: Option<T>[]; onChange: (value: T) => void; hint?: string; error?: string | null; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const box = useBox(error);
  const t = useT();
  return (
    <Labelled label={label} hint={hint} error={error}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${selected?.label ?? t('notSet')}`} onPress={() => setOpen(true)} style={box}>
        {selected?.icon && <Icon name={selected.icon} color={selected.color} tone="primary" />}
        <Text tone={selected ? 'ink' : 'muted'} style={{ flex: 1 }} numberOfLines={1}>{selected?.label ?? placeholder ?? t('choose')}</Text>
        <Icon name="chevron-down" tone="muted" />
      </Pressable>
      <OptionSheet visible={open} title={label} options={options} value={value} onSelect={onChange} onClose={() => setOpen(false)} />
    </Labelled>
  );
}

/** Opens the system date picker. On web previews it is a plain text field. */
export const DatePicker = ({ value, onPick, onClose, max, min }: { value: ISODate; onPick: (date: ISODate) => void; onClose: () => void; max?: ISODate; min?: ISODate }) => (
  <DateTimePicker
    value={toLocalDate(value)}
    mode="date"
    maximumDate={max ? toLocalDate(max) : undefined}
    minimumDate={min ? toLocalDate(min) : undefined}
    onValueChange={(_event, picked) => { onPick(toISODate(picked)); if (Platform.OS === 'android') onClose(); }}
    onDismiss={onClose}
  />
);

export const DateInput = ({ label, value, onChange, max, min, hint, optional, error }: {
  label: string; value: ISODate | null; onChange: (date: ISODate | null) => void; max?: ISODate; min?: ISODate; hint?: string; optional?: boolean; error?: string | null;
}) => {
  const [open, setOpen] = useState(false);
  const { date, t, today } = useApp();
  const box = useBox(error);
  if (Platform.OS === 'web') {
    return <WebDateInput label={label} value={value} onChange={onChange} hint={hint} />;
  }
  return (
    <Labelled label={label} hint={hint} error={error}>
      <View style={box}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? date(value) : t('notSet')}`} onPress={() => setOpen(!open)} style={{ flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="calendar-blank-outline" tone="muted" />
          <Text tone={value ? 'ink' : 'muted'}>{value ? date(value) : t('notSet')}</Text>
        </Pressable>
        {optional && value && <IconButton icon="close" label={t('clear')} onPress={() => onChange(null)} tone="muted" />}
      </View>
      {open && <DatePicker value={value ?? (min && min > today ? min : today)} onPick={onChange} onClose={() => setOpen(false)} max={max} min={min} />}
    </Labelled>
  );
};

const WebDateInput = ({ label, value, onChange, hint }: { label: string; value: ISODate | null; onChange: (date: ISODate | null) => void; hint?: string }) => {
  const [text, setText] = useState(value ?? '');
  return <Input label={label} hint={hint} value={text} placeholder="YYYY-MM-DD" onChangeText={(v) => { setText(v); if (isISODate(v)) onChange(v); else if (!v) onChange(null); }} />;
};

export const Toggle = ({ label, note, value, onChange, disabled }: { label: string; note?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) => {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={label}
      accessibilityHint={note}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.sm, opacity: disabled ? 0.5 : 1 }}
    >
      <View style={{ flex: 1 }}>
        <Text>{label}</Text>
        {note ? <Text variant="caption" tone="muted">{note}</Text> : null}
      </View>
      <View pointerEvents="none">
        <Switch value={value} disabled={disabled} trackColor={{ true: colors.night[2], false: colors.outline }} thumbColor="#FFFFFF" importantForAccessibility="no" />
      </View>
    </Pressable>
  );
};

export const IconPicker = ({ label, value, color, onChange }: { label: string; value: string; color: string; onChange: (icon: string) => void }) => {
  const [open, setOpen] = useState(false);
  const box = useBox();
  const colors = useColors();
  const t = useT();
  return (
    <Labelled label={label}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={box}>
        <Icon name={value} color={color} />
        <Text style={{ flex: 1 }} tone="muted">{t('change')}</Text>
        <Icon name="chevron-down" tone="muted" />
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', padding: space.sm, justifyContent: 'center' }}>
          {PICKER_ICONS.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="radio"
              accessibilityLabel={name.replace(/-/g, ' ')}
              accessibilityState={{ checked: name === value }}
              onPress={() => { onChange(name); setOpen(false); }}
              style={{ width: 56, height: 56, margin: 2, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: name === value ? alpha(color, 0.25) : 'transparent', borderWidth: name === value ? 2 : 0, borderColor: colors.ink }}
            >
              <Icon name={name} size={28} color={color} />
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </Labelled>
  );
};

export const ColorPicker = ({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) => {
  const colors = useColors();
  const t = useT();
  return (
    <Labelled label={label}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {SWATCHES.map((c, i) => (
          <Pressable
            key={c}
            accessibilityRole="radio"
            accessibilityLabel={t('colorNumber', { n: i + 1 })}
            accessibilityState={{ checked: c === value }}
            onPress={() => onChange(c)}
            style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
          >
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c, alignItems: 'center', justifyContent: 'center', borderWidth: c === value ? 3 : 0, borderColor: colors.ink }}>
              {c === value && <Icon name="check" size={18} color="#FFFFFF" />}
            </View>
          </Pressable>
        ))}
      </View>
    </Labelled>
  );
};

export const SaveBar = ({ onSave, onDelete, label, disabled }: { onSave: () => void; onDelete?: () => void; label?: string; disabled?: boolean }) => {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      {onDelete && <Button kind="danger" icon="trash-can-outline" label={t('delete')} onPress={onDelete} />}
      <Button grow label={label ?? t('save')} onPress={onSave} disabled={disabled} />
    </View>
  );
};

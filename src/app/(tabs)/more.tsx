import Constants from 'expo-constants';
import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { openHawl } from '@/features/zakat/data/zakat';
import { List, Row, Section, TabScreen, Text } from '@/ui';

export default function More() {
  const { t, hijri } = useApp();
  const hawl = useDb(openHawl);
  return (
    <TabScreen title={t('tabMore')} onBack={() => go('/')}>
      <List>
        {[
          <Row key="w" icon="wallet-outline" title={t('tabWealth')} chevron onPress={() => go('/wealth')} />,
          <Row key="a" icon="format-list-bulleted" title={t('tabActivity')} chevron onPress={() => go('/activity')} />,
        ]}
      </List>
      <Section title={t('zakat')}>
        <List>
          {[
            <Row key="c" icon="calculator-variant-outline" title={t('calculateZakat')} chevron onPress={() => go('/zakat/review')} />,
            <Row key="h" icon="calendar-star" title={t('hawlAndHistory')} subtitle={hawl ? t('nextOn', { date: hijri(hawl.dueOn) }) : undefined} chevron onPress={() => go('/zakat')} />,
          ]}
        </List>
      </Section>
      <Section title={t('organize')}>
        <List>
          {[
            <Row key="s" icon="calendar-sync-outline" title={t('subscriptions')} chevron onPress={() => go('/subscriptions')} />,
            <Row key="r" icon="calendar-refresh-outline" title={t('recurring')} chevron onPress={() => go('/recurring')} />,
            <Row key="c" icon="shape-outline" title={t('categories')} chevron onPress={() => go('/category')} />,
            <Row key="p" icon="tag-outline" title={t('prices')} chevron onPress={() => go('/prices')} />,
          ]}
        </List>
      </Section>
      <Section title={t('yourData')}>
        <List>
          {[
            <Row key="e" icon="export-variant" title={t('export')} chevron onPress={() => go('/export')} />,
            <Row key="b" icon="backup-restore" title={t('backup')} chevron onPress={() => go('/backup')} />,
            <Row key="s" icon="cog-outline" title={t('settings')} chevron onPress={() => go('/settings')} />,
          ]}
        </List>
      </Section>
      <Text variant="caption" tone="muted" center>{`Barakash ${Constants.expoConfig?.version ?? ''}\n${t('privacyNote')}`}</Text>
    </TabScreen>
  );
}

import { useApp } from '@/core/app';
import { back, go } from '@/core/routes';
import { ToConfirm } from '@/features/recurring/components/ToConfirm';
import { TransactionBrowser } from '@/features/transactions/components/TransactionBrowser';
import { IconButton, TAB_SPACE, TabScreen } from '@/ui';

export default function Activity() {
  const { t } = useApp();
  return (
    <TabScreen
      title={t('tabActivity')}
      onBack={back}
      scroll={false}
      actions={
        <>
          <IconButton icon="calendar-sync-outline" label={t('recurring')} onPress={() => go('/recurring')} />
          <IconButton icon="tray-arrow-down" label={t('export')} onPress={() => go('/export')} />
        </>
      }
    >
      <TransactionBrowser bottomSpace={TAB_SPACE} header={<ToConfirm />} />
    </TabScreen>
  );
}

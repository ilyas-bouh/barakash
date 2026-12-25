import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { Row, Tile } from '@/ui';
import type { ValuedAsset } from '../data/assets';
import { ASSET_COLOR, ASSET_ICON, OTHER_TYPES, useAssetDescription } from './assetText';

export const AssetRow = ({ asset }: { asset: ValuedAsset }) => {
  const { t, money } = useApp();
  const describe = useAssetDescription();
  const icon = asset.kind === 'other' ? (OTHER_TYPES.find(([k]) => k === asset.otherType)?.[2] ?? ASSET_ICON.other) : ASSET_ICON[asset.kind];
  return (
    <Row
      leading={<Tile size={42} icon={icon} color={ASSET_COLOR[asset.kind]} />}
      title={asset.name}
      subtitle={asset.disposedDate ? t('sold') : asset.source === 'purchase' ? `${describe(asset)} \u00b7 ${t('atPurchasePrice')}` : describe(asset)}
      value={asset.source === 'unknown' ? t('noPrice') : money(asset.minor, { trim: true })}
      valueTone={asset.source === 'unknown' ? 'muted' : 'ink'}
      onPress={() => go(`/asset/${asset.id}`)}
    />
  );
};

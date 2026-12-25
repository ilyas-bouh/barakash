import { useLocalSearchParams } from 'expo-router';
import type { Asset } from '@/core/db/schema';
import { toId } from '@/core/routes';
import { AssetForm } from '@/features/assets/components/AssetForm';

export default function EditAsset() {
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  return <AssetForm id={toId(params.id)} start={params.kind as Asset['kind'] | undefined} />;
}

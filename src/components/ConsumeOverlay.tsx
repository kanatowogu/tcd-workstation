import type { ConsumableItemId, Language } from '../types';
import { FirstPersonConsumeRig, type FirstPersonConsumeProps } from './FirstPersonConsumeRig';

interface ConsumeOverlayProps extends Omit<FirstPersonConsumeProps, 'item' | 'label'> {
  lang: Language;
  item: ConsumableItemId | null;
}

const labels = {
  item_biscuits: { en: 'Bite wafer', zh: '咬一口饼干' },
  item_mints: { en: 'Take a mint', zh: '取一颗薄荷糖' },
  item_coffee: { en: 'Sip coffee', zh: '喝一口咖啡' },
};

export function ConsumeOverlay({ lang, item, ...props }: ConsumeOverlayProps) {
  if (!item) return null;
  return <FirstPersonConsumeRig key={item} item={item} label={labels[item][lang]} {...props} />;
}

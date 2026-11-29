import React from 'react';
import { ActiveChuteOp, ConsumableItemId, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface CommissaryAppProps {
  lang: Language;
  workCredits: number;
  activeChuteOp: ActiveChuteOp;
  onPurchaseItem: (itemId: ConsumableItemId, cost: number) => void;
}

interface CatalogItem {
  id: ConsumableItemId;
  cost: number;
  nameZh: string;
  nameEn: string;
  qtyZh: string;
  qtyEn: string;
  descZh: string;
  descEn: string;
}

const COMMISSARY_CATALOG: CatalogItem[] = [
  {
    id: 'item_biscuits',
    cost: 3,
    nameZh: '小芦苇饼干',
    nameEn: 'Little Reed Biscuits',
    qtyZh: '1 盒（10 块）',
    qtyEn: '1 pack (10 pcs)',
    descZh: '微甜粗粮茶点，防潮蜡纸独立包装。',
    descEn: 'Whole-grain tea biscuits in a waxed paper sleeve.',
  },
  {
    id: 'item_mints',
    cost: 1,
    nameZh: '海风薄荷糖',
    nameEn: 'Sea Breeze Mints',
    qtyZh: '1 排（3 粒）',
    qtyEn: '1 strip (3 pcs)',
    descZh: '铝箔压板装，夜班提神用薄荷硬糖。',
    descEn: 'Foil-sealed peppermint lozenges for late shifts.',
  },
  {
    id: 'item_coffee',
    cost: 1,
    nameZh: '猫咪罐装咖啡',
    nameEn: 'Kitty Canned Coffee',
    qtyZh: '1 罐',
    qtyEn: '1 can',
    descZh: '微甜烘焙黑咖啡，拉环铁罐装。',
    descEn: 'Sweetened dark roast coffee in a steel pull-tab can.',
  },
];

export const CommissaryApp: React.FC<CommissaryAppProps> = ({
  lang,
  workCredits,
  activeChuteOp,
  onPurchaseItem,
}) => {
  const isBusy = activeChuteOp !== null;

  return (
    <div className="os-commissary" data-testid="commissary-app">
      <div className="os-commissary-head">
        <div>
          <div className="os-commissary-title">
            {lang === 'zh'
              ? '市政更正部 · 后勤配给处'
              : 'DEPARTMENT WELFARE COMMISSARY'}
          </div>
          <div className="os-commissary-sub">
            {lang === 'zh'
              ? '签领后经右侧气动管道直达工位'
              : 'Orders arrive via the pneumatic chute in ~2 seconds.'}
          </div>
        </div>
        <div className="os-credits-badge" data-testid="commissary-credits">
          {lang === 'zh' ? (
            <>工作积分：<strong>{workCredits} 点</strong></>
          ) : (
            <>CREDITS: <strong>{workCredits} CR</strong></>
          )}
        </div>
      </div>

      {activeChuteOp?.kind === 'delivery' && (
        <div className="os-commissary-status" data-testid="commissary-delivering">
          {lang === 'zh'
            ? '气动管道正在传输物品，请稍候…'
            : 'Pneumatic chute delivering your order...'}
        </div>
      )}

      <div className="os-commissary-list">
        {COMMISSARY_CATALOG.map((item) => {
          const canAfford = workCredits >= item.cost;
          return (
            <div key={item.id} className="os-commissary-card">
              <div className="os-commissary-info">
                <div className="os-commissary-name">
                  {lang === 'zh' ? item.nameZh : item.nameEn}{' '}
                  <span className="os-commissary-qty">
                    ({lang === 'zh' ? item.qtyZh : item.qtyEn})
                  </span>
                </div>
                <div className="os-commissary-desc">
                  {lang === 'zh' ? item.descZh : item.descEn}
                </div>
              </div>
              <div className="os-commissary-buy">
                <span className="os-commissary-price">
                  {lang === 'zh' ? `${item.cost} 积分` : `${item.cost} CR`}
                </span>
                <button
                  type="button"
                  data-testid={`buy-${item.id}`}
                  className="os-retro-btn os-btn-primary"
                  disabled={!canAfford || isBusy}
                  onClick={() => {
                    soundEngine.playKeyClick();
                    onPurchaseItem(item.id, item.cost);
                  }}
                >
                  {isBusy
                    ? lang === 'zh'
                      ? '配送中'
                      : 'BUSY'
                    : canAfford
                    ? lang === 'zh'
                      ? '兑换签领'
                      : 'ORDER'
                    : lang === 'zh'
                    ? '积分不足'
                    : 'LOW CR'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

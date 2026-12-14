import React from 'react';
import { getCampaignScript } from '../../../data/campaignScript';
import { ActStage, ActiveChuteOp, ConsumableItemId, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface CommissaryAppProps {
  lang: Language;
  actStage: ActStage;
  workCredits: number;
  activeChuteOp: ActiveChuteOp;
  onPurchaseItem: (itemId: ConsumableItemId, cost: number) => void;
}

export const CommissaryContext = React.createContext<{
  route: 'A' | 'B' | null;
  saddleOccupied: boolean;
}>({ route: null, saddleOccupied: false });

const descriptions = {
  item_biscuits: {
    zh: ['牛奶夹心威化，随午茶供应。','本批次压了两道封口，内层标的是昨天。','夹心已经干裂，揭开纸包时请接好碎屑。','刚出炉的那一盒。有人替你捂了一路。'],
    en: ['Milk wafers for the afternoon tea break.','Double seal on this batch. The inner stamp reads yesterday.','The filling has cracked. Open over a plate to catch the crumbs.','Fresh from the oven. Someone kept them warm all the way here.'],
  },
  item_mints: {
    zh: ['海风薄荷糖，饭后含一粒。','本批次净重无误，摇起来却多响一声。','糖衣受潮，粘在铁盒底部。请用勺柄撬开。','含到最后一粒，连呼出的气都是暖甜的。'],
    en: ['Sea Breeze mints. Take one after lunch.','This batch weighs in correctly but rattles once too often.','Damp sugar has set against the tin. Pry loose with a spoon handle.','By the last mint, even your breath will be warm and sweet.'],
  },
  item_coffee: {
    zh: ['罐装黑咖啡，开罐即饮。','本批次已冷藏一夜，罐底仍有余温。','陈咖啡，表面结了一层薄膜。搅散后饮用。','温度刚好，糖也照你的习惯加了。'],
    en: ['Canned black coffee. Ready to drink.','Chilled overnight. The base of each can is still warm.','Stale brew. Stir the skin back in before drinking.','Just warm enough. We remembered how much sugar you take.'],
  },
};

interface CatalogItem {
  id: ConsumableItemId;
  cost: number;
  qtyZh: string;
  qtyEn: string;
}

const COMMISSARY_CATALOG: CatalogItem[] = [
  {
    id: 'item_biscuits',
    cost: 8,
    qtyZh: '1 盒（10 块）',
    qtyEn: '1 pack (10 pcs)',
  },
  {
    id: 'item_mints',
    cost: 10,
    qtyZh: '1 排（3 粒）',
    qtyEn: '1 strip (3 pcs)',
  },
  {
    id: 'item_coffee',
    cost: 6,
    qtyZh: '1 罐',
    qtyEn: '1 can',
  },
];

export const CommissaryApp: React.FC<CommissaryAppProps> = ({
  lang,
  actStage,
  workCredits,
  activeChuteOp,
  onPurchaseItem,
}) => {
  const { route, saddleOccupied } = React.useContext(CommissaryContext);
  const isBusy = activeChuteOp !== null || saddleOccupied || actStage === 4;
  const copyIndex = actStage === 1 ? 0 : actStage === 2 ? 1 : route === 'B' ? 3 : 2;
  const { snacks } = getCampaignScript(lang);

  return (
    <div className="os-commissary" data-testid="commissary-app">
      <div className="os-commissary-head">
        <div>
          <div className="os-commissary-title">
            {lang === 'zh'
              ? '综合档案更正署 · 后勤配给科'
              : 'ARCHIVE CORRECTION BUREAU · COMMISSARY'}
          </div>
          <div className="os-commissary-sub">
            {lang === 'zh'
              ? '请先回收鞍座上的空筒。到货后点按传送筒取货。'
              : 'Return the empty capsule before ordering. Click the arriving capsule to unpack.'}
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
            ? '待传送筒落稳后，点按取货。'
            : 'Click the capsule once it settles on the saddle.'}
        </div>
      )}

      <div className="os-commissary-list">
        {COMMISSARY_CATALOG.map((item) => {
          const canAfford = workCredits >= item.cost;
          return (
            <div key={item.id} className="os-commissary-card">
              <div className="os-commissary-info">
                <div className="os-commissary-name">
                  {snacks[item.id].name}{' '}
                  <span className="os-commissary-qty">
                    ({lang === 'zh' ? item.qtyZh : item.qtyEn})
                  </span>
                </div>
                <div className="os-commissary-desc">
                  {descriptions[item.id][lang][copyIndex]}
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
                      ? '管道占用'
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

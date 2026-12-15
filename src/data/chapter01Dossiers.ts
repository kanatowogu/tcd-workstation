import { drawChiselStrokePath } from '../utils/markerInk';
import {
  Ch01DocId,
  Ch01RefId,
  CorrectionTagCard,
  CorrectionTagCategory,
  FeedbackSlip,
  RedactionStroke,
} from '../types';

export interface DocLineItem {
  id: string;
  labelZh: string;
  labelEn: string;
  valueZh: string;
  valueEn: string;
  isDiscretionary?: boolean;
}

export interface Ch01DossierSpec {
  id: Ch01DocId;
  code: string;
  stampZh: string;
  stampEn: string;
  titleZh: string;
  titleEn: string;
  departmentZh: string;
  departmentEn: string;
  dateZh: string;
  dateEn: string;
  lines: DocLineItem[];
  footnoteZh: string;
  footnoteEn: string;
  requiredCategory: CorrectionTagCategory;
  creditReward: number;
  // Document-local coordinates in 280x372 canvas space
  requiredRegions: Array<{ x: number; y: number; w: number; h: number }>;
  discretionaryRegions: Array<{ x: number; y: number; w: number; h: number }>;
  safeRegions: Array<{ x: number; y: number; w: number; h: number }>;
}

export interface Ch01ReferenceSpec {
  id: Ch01RefId;
  mastheadZh: string;
  mastheadEn: string;
  issueZh: string;
  issueEn: string;
  headlineZh: string;
  headlineEn: string;
  subheadZh: string;
  subheadEn: string;
  columnsZh: [string, string];
  columnsEn: [string, string];
  boxTitleZh: string;
  boxTitleEn: string;
  boxRows: Array<{ labelZh: string; labelEn: string; valZh: string; valEn: string }>;
}

export const DOSSIER_W = 280;
export const DOSSIER_H = 372;

export const CH01_DOSSIERS: Record<Ch01DocId, Ch01DossierSpec> = {
  d101: {
    id: 'd101',
    code: '表 83-101',
    stampZh: '配给台账',
    stampEn: 'RATION FORM',
    titleZh: '地下 B 区月度配给核销表',
    titleEn: 'Sector B Monthly Ration Ledger',
    departmentZh: '西区配给科',
    departmentEn: 'West Sector Supply Unit',
    dateZh: '2583.11.11',
    dateEn: '2583-11-11',
    lines: [
      {
        id: 'd101_l1',
        labelZh: '黑麦面粉',
        labelEn: 'Rye Flour',
        valueZh: '340 公斤（已入库）',
        valueEn: '340 kg (Verified)',
      },
      {
        id: 'd101_l2',
        labelZh: '配给罐头',
        labelEn: 'Canned Rations',
        valueZh: '240 听（第三批）',
        valueEn: '240 tins (Batch 3)',
      },
      {
        id: 'd101_l3',
        labelZh: '锅炉燃煤',
        labelEn: 'Coal Reserve',
        valueZh: '12.5 吨（常备）',
        valueEn: '12.5 t (Nominal)',
      },
    ],
    footnoteZh: '存档联 · 地下二层更正科留存',
    footnoteEn: 'Filing Copy · Sub-Level 2 Archive',
    requiredCategory: 'figures',
    creditReward: 2,
    requiredRegions: [{ x: 18, y: 174, w: 244, h: 40 }],
    discretionaryRegions: [],
    safeRegions: [
      { x: 18, y: 124, w: 244, h: 38 },
      { x: 18, y: 224, w: 244, h: 38 },
    ],
  },
  d102: {
    id: 'd102',
    code: '表 83-102',
    stampZh: '排班纪要',
    stampEn: 'SHIFT FORM',
    titleZh: '设备检修与夜班值守排表',
    titleEn: 'Maintenance & Night Shift Schedule',
    departmentZh: 'B区设施科',
    departmentEn: 'Sector B Facilities Unit',
    dateZh: '2583.11.12',
    dateEn: '2583-11-12',
    lines: [
      {
        id: 'd102_l1',
        labelZh: '锅炉排气检修',
        labelEn: 'Boiler Exhaust Check',
        valueZh: '2583-11-12 02:00',
        valueEn: '2583-11-12 02:00',
      },
      {
        id: 'd102_l2',
        labelZh: '夜班信使入口',
        labelEn: 'Courier Entry',
        valueZh: '北侧货梯通道',
        valueEn: 'North Gate Freight Lift',
      },
      {
        id: 'd102_l3',
        labelZh: '当值复核文员',
        labelEn: 'Duty Clerk',
        valueZh: '科瓦尔斯基',
        valueEn: 'E. Kowalski',
      },
      {
        id: 'd102_arthur',
        labelZh: '附注（亚瑟）',
        labelEn: 'Note (Arthur)',
        valueZh: '凌晨两点暖气管连响了两下，总比上周二冻得敲牙强。顺便跟配给科说一声，新批次罐装咖啡喝着像泡软的硬纸板。',
        valueEn: 'Radiator clanked twice at 2 a.m.—still beats freezing last Tuesday. Tell Supply the new coffee tastes like wet cardboard.',
        isDiscretionary: true,
      },
    ],
    footnoteZh: '存档联 · 综合档案更正署签发',
    footnoteEn: 'Filing Copy · General Archive & Correction Office',
    requiredCategory: 'dates',
    creditReward: 2,
    requiredRegions: [{ x: 18, y: 124, w: 244, h: 40 }],
    discretionaryRegions: [{ x: 18, y: 266, w: 244, h: 56 }],
    safeRegions: [
      { x: 18, y: 172, w: 244, h: 36 },
      { x: 18, y: 218, w: 244, h: 36 },
    ],
  },
  d103: {
    id: 'd103',
    code: '表 83-103',
    stampZh: '人事名录',
    stampEn: 'ROSTER FORM',
    titleZh: '夜班人事名录与权限备案表',
    titleEn: 'Personnel Duty & Clearance Roll',
    departmentZh: '综合档案更正署',
    departmentEn: 'General Archive & Correction Office',
    dateZh: '2583.11.13',
    dateEn: '2583-11-13',
    lines: [
      {
        id: 'd103_l1',
        labelZh: 'B区值班主管',
        labelEn: 'Night Supervisor',
        valueZh: '林德奎斯特（在岗）',
        valueEn: 'H. Lindqvist (Active)',
      },
      {
        id: 'd103_l2',
        labelZh: '通行许可编号',
        labelEn: 'Clearance Permit',
        valueZh: 'CL-2583-B2',
        valueEn: 'CL-2583-B2',
      },
      {
        id: 'd103_l3',
        labelZh: '夜班签收状态',
        labelEn: 'Shift Sign-In',
        valueZh: '已登记在册',
        valueEn: 'Logged on Duty',
      },
    ],
    footnoteZh: '存档联 · 综合档案更正署备案',
    footnoteEn: 'Filing Copy · General Archive & Correction Office',
    requiredCategory: 'personnel',
    creditReward: 2,
    requiredRegions: [{ x: 18, y: 124, w: 244, h: 40 }],
    discretionaryRegions: [],
    safeRegions: [
      { x: 18, y: 174, w: 244, h: 38 },
      { x: 18, y: 224, w: 244, h: 38 },
    ],
  },
};

export const CH01_REFS: Record<Ch01RefId, Ch01ReferenceSpec> = {
  ref101: {
    id: 'ref101',
    mastheadZh: 'B区后勤简报',
    mastheadEn: 'SECTOR B SUPPLY BULLETIN',
    issueZh: '第 418 期 · 2583年11月12日',
    issueEn: 'NO. 418 · NOV 12, 2583',
    headlineZh: '第三批罐头少到 60 听',
    headlineEn: 'Batch 3 arrives 60 tins short',
    subheadZh: '西区配给科通告：地下库房昨天已清点完十一月第三批物资。',
    subheadEn: 'West Sector Supply — Warehouse staff finished counting the third November delivery yesterday.',
    columnsZh: [
      '地面冷库在修压缩机，地下 B 区原定的 240 听罐头少送了 60 听。库房点过，实收 180 听。',
      '黑麦面粉和取暖用煤都按本季度的定额送齐了，各班照常签领。',
    ],
    columnsEn: [
      'With the compressor under repair at the surface cold store, Sector B received 60 fewer tins than the planned 240. We counted 180 tins in Batch 3.',
      'The full quarterly supplies of rye flour and heating coal arrived. Sign for them as usual.',
    ],
    boxTitleZh: '实盘公报',
    boxTitleEn: 'VERIFIED STOCK',
    boxRows: [
      { labelZh: '黑麦面粉', labelEn: 'Rye Flour', valZh: '340 公斤', valEn: '340 kg' },
      { labelZh: '配给罐头', labelEn: 'Canned Rations', valZh: '180 听', valEn: '180 tins' },
      { labelZh: '锅炉燃煤', labelEn: 'Coal Reserve', valZh: '12.5 吨', valEn: '12.5 t' },
    ],
  },
  ref102: {
    id: 'ref102',
    mastheadZh: 'B区设施简报',
    mastheadEn: 'SECTOR B FACILITIES BULLETIN',
    issueZh: '增刊第 19 号 · 2583年11月12日',
    issueEn: 'BULLETIN 19 · NOV 12, 2583',
    headlineZh: '锅炉排气检修顺延至十八日凌晨',
    headlineEn: 'Boiler Exhaust Check Moved to Nov 18',
    subheadZh: '设施科通告：原定周初管网排气作业延后六日执行。',
    subheadEn: 'Facilities Desk — Steam bleeding postponed six days.',
    columnsZh: [
      '受主蒸汽阀备件调拨影响，原定十一月十二日凌晨二时进行的 B 区锅炉排气检修顺延至十一月十八日零二时整。',
      '夜间信使交接仍沿用北侧货梯通道，当值复核文员科瓦尔斯基排班不变。',
    ],
    columnsEn: [
      'Due to replacement valve transit, the Sector B boiler exhaust check originally set for Nov 12 is rescheduled to Nov 18 at 02:00.',
      'Night courier handover remains at the North Gate Freight Lift under duty clerk E. Kowalski.',
    ],
    boxTitleZh: '现行日程',
    boxTitleEn: 'CURRENT SCHEDULE',
    boxRows: [
      { labelZh: '锅炉排气', labelEn: 'Boiler Check', valZh: '2583.11.18 02:00', valEn: 'Nov 18, 2583 02:00' },
      { labelZh: '信使入口', labelEn: 'Courier Gate', valZh: '北侧货梯通道', valEn: 'North Freight Lift' },
      { labelZh: '当值复核', labelEn: 'Duty Clerk', valZh: '科瓦尔斯基', valEn: 'E. Kowalski' },
    ],
  },
};

export const TAG_CATEGORY_LABELS: Record<
  CorrectionTagCategory,
  { zh: string; en: string }
> = {
  figures: { zh: '数值', en: 'Figures' },
  dates: { zh: '时间', en: 'Dates' },
  personnel: { zh: '人事', en: 'Personnel' },
  events: { zh: '事件', en: 'Events' },
  images: { zh: '图像', en: 'Images' },
  other: { zh: '其他', en: 'Other' },
};

export interface DossierEvalResult {
  outcome:
    | 'approved'
    | 'missing_redaction'
    | 'missing_tag'
    | 'wrong_category'
    | 'excessive_redaction';
  discretionaryChoice?: 'kept' | 'redacted';
  feedbackSlip: FeedbackSlip | null;
}

function measureRegionCoverage(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): number {
  const x = Math.max(0, Math.floor(rx));
  const y = Math.max(0, Math.floor(ry));
  const w = Math.max(1, Math.min(DOSSIER_W - x, Math.floor(rw)));
  const h = Math.max(1, Math.min(DOSSIER_H - y, Math.floor(rh)));
  const data = ctx.getImageData(x, y, w, h).data;
  let hits = 0;
  const total = w * h;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 80) hits++;
  }
  return hits / Math.max(1, total);
}

// Keep short entries on one baseline. Use the same horizontal fit in the
// printed version and the ink audit, even with a wider fallback font.
export function singleLineEntry(ctx: CanvasRenderingContext2D, line: DocLineItem, lang: 'zh' | 'en') {
  const value = lang === 'zh' ? line.valueZh : line.valueEn;
  const font = lang === 'zh' && line.id !== 'd102_l1' ? 'bold 14px serif' : 'bold 12.5px monospace';
  ctx.font = font;
  const width = DOSSIER_W - 122;
  return { value, x: 102, width, scale: Math.min(1, width / Math.max(1, ctx.measureText(value).width)) };
}

export function evaluateDossierSubmission(
  docId: Ch01DocId,
  strokes: RedactionStroke[],
  attachedTag: CorrectionTagCard | undefined,
  cumulativeErrorsAfterFail: number,
  lang: 'zh' | 'en' = 'en'
): DossierEvalResult {
  const spec = CH01_DOSSIERS[docId];
  const canvas = document.createElement('canvas');
  canvas.width = DOSSIER_W;
  canvas.height = DOSSIER_H;
  const ctx = canvas.getContext('2d', { willReadFrequently:true })!;
  drawChiselStrokePath(ctx, strokes);

  // The office accepts a whole row or a precise strike over the discrepancy.
  const row = spec.lines[docId === 'd101' ? 1 : 0];
  const entry = singleLineEntry(ctx, row, lang);
  const token = docId === 'd101' ? '240' : docId === 'd102' ? '12'
    : lang === 'zh' ? '林德奎斯特' : 'H. Lindqvist';
  const prefix = entry.value.slice(0, entry.value.indexOf(token));
  const tokenX = entry.x + ctx.measureText(prefix).width * entry.scale;
  const tokenWidth = ctx.measureText(token).width * entry.scale;
  const requiredMet = spec.requiredRegions.every(r =>
    measureRegionCoverage(ctx, r.x, r.y, r.w, r.h) >= .36 ||
    measureRegionCoverage(ctx, tokenX, r.y + r.h / 2 - 7, tokenWidth, 14) >= .8
  );

  const totalAreaCoverage = measureRegionCoverage(ctx, 14, 100, 252, 240);
  const excessiveSafe = spec.safeRegions.some(
    (r) => measureRegionCoverage(ctx, r.x, r.y, r.w, r.h) >= 0.48
  );
  const isExcessive = excessiveSafe || totalAreaCoverage >= 0.46;

  let discretionaryChoice: 'kept' | 'redacted' | undefined;
  if (spec.discretionaryRegions.length > 0) {
    const discCov = measureRegionCoverage(
      ctx,
      spec.discretionaryRegions[0].x,
      spec.discretionaryRegions[0].y,
      spec.discretionaryRegions[0].w,
      spec.discretionaryRegions[0].h
    );
    discretionaryChoice = discCov >= 0.3 ? 'redacted' : 'kept';
  }

  const escalated = cumulativeErrorsAfterFail >= 3;
  const surveillanceNote = escalated
    ? {
        surveillanceNoteZh: '附注：连续偏差已归入监督室记录。302-47号，请勿分心。',
        surveillanceNoteEn: 'Note: Repeated discrepancies logged with Oversight. Stay attentive, 302-47.',
      }
    : {};

  // Tier 1 — Unredacted (Missing Required Redaction)
  if (!requiredMet && spec.requiredRegions.length > 0) {
    return {
      outcome: 'missing_redaction',
      feedbackSlip: {
        kind: 'missing_redaction',
        handwritten: true,
        textZh: '做好你的工作，302-47号',
        textEn: 'Do your job, 302-47.',
        ...surveillanceNote,
      },
    };
  }

  // Tier 3a — Wrong / Excessive Redaction (replacement clean form)
  if (isExcessive) {
    return {
      outcome: 'excessive_redaction',
      feedbackSlip: {
        kind: 'excessive_redaction',
        textZh: escalated
          ? '退回：有效条目再次遭到涂毁，已补发空白表。302-47号，请严格按核定范围作业。'
          : '退回：有效条目受损，已补发空白表。请仅涂黑存在出入的行项。',
        textEn: escalated
          ? 'Returned: Valid entries obscured again. Clean form issued. Do not deviate from scope.'
          : 'Returned: Valid records obscured. Clean replacement issued. Redact only the conflicting entry.',
        ...surveillanceNote,
      },
    };
  }

  // Tier 2 — Missing or Unchecked Tag Card
  if (!attachedTag || attachedTag.categories.length === 0) {
    return {
      outcome: 'missing_tag',
      feedbackSlip: {
        kind: 'missing_tag',
        textZh: '退回：送件前请勾选分类并夹附更正标签卡。',
        textEn: 'Returned: Check a category and clip a Correction Tag card before sending.',
        ...surveillanceNote,
      },
    };
  }

  // Tier 3b — Wrong Tag Category (preserve valid redactions)
  const hasRequiredCat = attachedTag.categories.includes(spec.requiredCategory);
  if (!hasRequiredCat) {
    return {
      outcome: 'wrong_category',
      feedbackSlip: {
        kind: 'wrong_category',
        textZh: escalated
          ? '退回：更正标签卡分类再次不符。工位 302-47 的退件记录已呈交上级复核。'
          : '退回：更正标签卡分类与修订内容不符，请核对后重送。',
        textEn: escalated
          ? 'Returned: Tag category mismatch repeated. Desk 302-47 return log forwarded upstairs.'
          : 'Returned: Tag category does not match the correction. Verify and resubmit.',
        ...surveillanceNote,
      },
    };
  }

  // Tier 4 — Approved (+2 Work Credits)
  return {
    outcome: 'approved',
    discretionaryChoice,
    feedbackSlip: null,
  };
}

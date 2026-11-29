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
    code: '表 84-101',
    stampZh: '配给台账',
    stampEn: 'RATION FORM',
    titleZh: '地下 B 区月度配给核销表',
    titleEn: 'Sector B Monthly Ration Ledger',
    departmentZh: '市政配给与仓储科',
    departmentEn: 'Municipal Supply & Storage',
    dateZh: '1984.11.11',
    dateEn: '1984-11-11',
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
        labelZh: '军用罐头',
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
    requiredRegions: [{ x: 24, y: 136, w: 236, h: 38 }],
    discretionaryRegions: [],
    safeRegions: [
      { x: 24, y: 96, w: 236, h: 36 },
      { x: 24, y: 176, w: 236, h: 36 },
    ],
  },
  d102: {
    id: 'd102',
    code: '表 84-102',
    stampZh: '排班纪要',
    stampEn: 'SHIFT FORM',
    titleZh: '设备检修与夜班值守排表',
    titleEn: 'Maintenance & Night Shift Schedule',
    departmentZh: '后勤工程与排班处',
    departmentEn: 'Facilities & Scheduling',
    dateZh: '1984.11.12',
    dateEn: '1984-11-12',
    lines: [
      {
        id: 'd102_l1',
        labelZh: '锅炉排气检修',
        labelEn: 'Boiler Exhaust Check',
        valueZh: '1984年11月12日 02:00',
        valueEn: 'Nov 12, 1984 02:00',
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
        valueZh: 'E. Kowalski',
        valueEn: 'E. Kowalski',
      },
      {
        id: 'd102_arthur',
        labelZh: '附注（Arthur）',
        labelEn: 'Note (Arthur)',
        valueZh: '暖气管昨晚又响了一夜，像楼上有人来回走，可上面早就空了。',
        valueEn: 'Pipes knocked all night like pacing upstairs, though that floor is empty.',
        isDiscretionary: true,
      },
    ],
    footnoteZh: '存档联 · 市政档案处签发',
    footnoteEn: 'Filing Copy · Municipal Archives',
    requiredCategory: 'dates',
    creditReward: 2,
    requiredRegions: [{ x: 24, y: 96, w: 236, h: 38 }],
    discretionaryRegions: [{ x: 24, y: 216, w: 236, h: 56 }],
    safeRegions: [
      { x: 24, y: 136, w: 236, h: 36 },
      { x: 24, y: 176, w: 236, h: 36 },
    ],
  },
  d103: {
    id: 'd103',
    code: '表 84-103',
    stampZh: '人事名录',
    stampEn: 'ROSTER FORM',
    titleZh: '夜班人事名录与权限备案表',
    titleEn: 'Personnel Duty & Clearance Roll',
    departmentZh: '市政人事与档案总署',
    departmentEn: 'Personnel & Archive Directorate',
    dateZh: '1984.11.13',
    dateEn: '1984-11-13',
    lines: [
      {
        id: 'd103_l1',
        labelZh: 'B 区值班主管',
        labelEn: 'Night Supervisor',
        valueZh: 'H. Lindqvist（在岗）',
        valueEn: 'H. Lindqvist (Active)',
      },
      {
        id: 'd103_l2',
        labelZh: '通行许可编号',
        labelEn: 'Clearance Permit',
        valueZh: 'CL-1984-B2',
        valueEn: 'CL-1984-B2',
      },
      {
        id: 'd103_l3',
        labelZh: '夜班签收状态',
        labelEn: 'Shift Sign-In',
        valueZh: '已登记在册',
        valueEn: 'Logged on Duty',
      },
    ],
    footnoteZh: '存档联 · 人事总署备案',
    footnoteEn: 'Filing Copy · Personnel Registry',
    requiredCategory: 'personnel',
    creditReward: 2,
    requiredRegions: [{ x: 24, y: 96, w: 236, h: 38 }],
    discretionaryRegions: [],
    safeRegions: [
      { x: 24, y: 136, w: 236, h: 36 },
      { x: 24, y: 176, w: 236, h: 36 },
    ],
  },
};

export const CH01_REFS: Record<Ch01RefId, Ch01ReferenceSpec> = {
  ref101: {
    id: 'ref101',
    mastheadZh: '市政后勤简报',
    mastheadEn: 'MUNICIPAL SUPPLY GAZETTE',
    issueZh: '第 418 期 · 1984年11月12日',
    issueEn: 'NO. 418 · NOV 12, 1984',
    headlineZh: '冷库检修完成，地下库房实盘核定',
    headlineEn: 'Cold Storage Audit Finalizes B2 Stock',
    subheadZh: '本报讯（仓储组）十一月第三批物资已于昨日入库清点完毕。',
    subheadEn: 'Warehouse Desk — Batch 3 subterranean inventory closed yesterday.',
    columnsZh: [
      '因地面冷库压缩机例行检修，地下 B 区本月第三批军用罐头实调量由原计划核减六十听，实存一百八十听。',
      '黑麦面粉与供暖燃煤均按季度定额足额入库，各班组照常签领。',
    ],
    columnsEn: [
      'Following ground compressor maintenance, Batch 3 canned rations for Sector B were reduced by 60 tins to 180 tins.',
      'Rye flour and heating coal arrived at full quarterly quota without further adjustment.',
    ],
    boxTitleZh: '实盘公报',
    boxTitleEn: 'VERIFIED STOCK',
    boxRows: [
      { labelZh: '黑麦面粉', labelEn: 'Rye Flour', valZh: '340 公斤', valEn: '340 kg' },
      { labelZh: '军用罐头', labelEn: 'Canned Rations', valZh: '180 听', valEn: '180 tins' },
      { labelZh: '锅炉燃煤', labelEn: 'Coal Reserve', valZh: '12.5 吨', valEn: '12.5 t' },
    ],
  },
  ref102: {
    id: 'ref102',
    mastheadZh: '地下设施公报',
    mastheadEn: 'FACILITIES DISPATCH',
    issueZh: '增刊第 19 号 · 1984年11月12日',
    issueEn: 'BULLETIN 19 · NOV 12, 1984',
    headlineZh: '锅炉排气检修顺延至十八日凌晨',
    headlineEn: 'Boiler Exhaust Check Moved to Nov 18',
    subheadZh: '工程科通告：原定周初管网排气作业延后六日执行。',
    subheadEn: 'Engineering Desk — Steam bleeding postponed six days.',
    columnsZh: [
      '受主蒸汽阀备件调拨影响，原定十一月十二日凌晨二时进行的 B 区锅炉排气检修顺延至十一月十八日零二时整。',
      '夜间信使交接仍沿用北侧货梯通道，当值复核文员 E. Kowalski 排班不变。',
    ],
    columnsEn: [
      'Due to replacement valve transit, the Sector B boiler exhaust check originally set for Nov 12 is rescheduled to Nov 18 at 02:00.',
      'Night courier handover remains at the North Gate Freight Lift under duty clerk E. Kowalski.',
    ],
    boxTitleZh: '现行日程',
    boxTitleEn: 'CURRENT SCHEDULE',
    boxRows: [
      { labelZh: '锅炉排气', labelEn: 'Boiler Check', valZh: '1984.11.18 02:00', valEn: 'Nov 18, 1984 02:00' },
      { labelZh: '信使入口', labelEn: 'Courier Gate', valZh: '北侧货梯通道', valEn: 'North Freight Lift' },
      { labelZh: '当值复核', labelEn: 'Duty Clerk', valZh: 'E. Kowalski', valEn: 'E. Kowalski' },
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

export function evaluateDossierSubmission(
  docId: Ch01DocId,
  strokes: RedactionStroke[],
  attachedTag: CorrectionTagCard | undefined,
  cumulativeErrorsAfterFail: number
): DossierEvalResult {
  const spec = CH01_DOSSIERS[docId];
  const canvas = document.createElement('canvas');
  canvas.width = DOSSIER_W;
  canvas.height = DOSSIER_H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, DOSSIER_W, DOSSIER_H);
  ctx.strokeStyle = '#000000';
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';

  for (const s of strokes) {
    if (s.points.length === 0) continue;
    ctx.lineWidth = Math.max(12, s.width);
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    if (s.points.length === 1) {
      ctx.lineTo(s.points[0].x + 1, s.points[0].y);
    } else {
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
    }
    ctx.stroke();
  }

  const requiredMet =
    spec.requiredRegions.length === 0 ||
    spec.requiredRegions.every(
      (r) => measureRegionCoverage(ctx, r.x, r.y, r.w, r.h) >= 0.28
    );

  const totalAreaCoverage = measureRegionCoverage(ctx, 20, 92, 244, 190);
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

  const surveillanceNote =
    cumulativeErrorsAfterFail >= 3
      ? {
          surveillanceNoteZh: '附注：连续偏差已归入监督室记录。',
          surveillanceNoteEn: 'Note: Repeated discrepancies logged with Oversight.',
        }
      : {};

  // Outcome A — Required Redaction Missing
  if (!requiredMet && spec.requiredRegions.length > 0) {
    return {
      outcome: 'missing_redaction',
      feedbackSlip: {
        kind: 'missing_redaction',
        handwritten: true,
        textZh: '干活，#302-47。',
        textEn: 'Do your job, #302-47.',
        ...surveillanceNote,
      },
    };
  }

  // Outcome C (Excessive Redaction) — replacement clean dossier
  if (isExcessive) {
    return {
      outcome: 'excessive_redaction',
      feedbackSlip: {
        kind: 'excessive_redaction',
        textZh: '有效条目受损，已补发空白表。',
        textEn: 'Valid records obscured. Clean replacement issued.',
        ...surveillanceNote,
      },
    };
  }

  // Outcome B — Missing or Incomplete Tag
  if (!attachedTag || attachedTag.categories.length === 0) {
    return {
      outcome: 'missing_tag',
      feedbackSlip: {
        kind: 'missing_tag',
        textZh: '退回：请附已勾选分类的更正标签卡。',
        textEn: 'Returned: Attach a completed Correction Tag card.',
        ...surveillanceNote,
      },
    };
  }

  // Outcome C (Wrong Classification) — preserve valid redactions
  const hasRequiredCat = attachedTag.categories.includes(spec.requiredCategory);
  if (!hasRequiredCat) {
    return {
      outcome: 'wrong_category',
      feedbackSlip: {
        kind: 'wrong_category',
        textZh: '退回：更正标签卡分类与修订内容不符。',
        textEn: 'Returned: Tag category does not match the correction.',
        ...surveillanceNote,
      },
    };
  }

  // Outcome D — Approved
  return {
    outcome: 'approved',
    discretionaryChoice,
    feedbackSlip: null,
  };
}

import { getCampaignScript } from '../data/campaignScript';
import { CH01_DOSSIERS, CH01_REFS } from '../data/chapter01Dossiers';
import type { CampaignDossier } from '../data/campaignScript';
import type { Ch01DossierSpec, Ch01ReferenceSpec, DossierEvalResult } from '../data/chapter01Dossiers';
import type { ActStage, Ch01DocId, Ch01RefId, CorrectionTagCard, FeedbackSlip, Language, RedactionStroke } from '../types';

export function inkSpread(stage: ActStage, now: number) {
  return stage < 2 ? 0 : (0.5 + 0.5 * Math.sin(now / 1700)) * (stage === 2 ? 0.65 : 1);
}

export function campaignDossierAt(stage: ActStage, slot: Ch01DocId, lang: Language, route?: 'A' | 'B' | null) {
  const script = getCampaignScript(lang);
  if (stage === 2) return slot === 'd101' ? script.stage2Dossiers.d201 : slot === 'd102' ? script.stage2Dossiers.d202 : undefined;
  if (stage === 3) {
    const files = route === 'B' ? script.v4.stage3B.dossiers : route === 'A' ? script.v4.stage3A.dossiers : script.stage3Dossiers;
    return slot === 'd101' ? files.d301 : slot === 'd102' ? files.d302 : undefined;
  }
  return undefined;
}

export type DeskDossierSpec = Ch01DossierSpec & {
  campaignRows?: Array<{ y: number; h: number }>;
};

export function getDeskDossier(stage: ActStage, slot: Ch01DocId, lang: Language, route?: 'A' | 'B' | null): DeskDossierSpec {
  const doc = campaignDossierAt(stage, slot, lang, route);
  if (!doc) {
    const form = CH01_DOSSIERS[slot];
    return lang === 'en' ? { ...form, code: form.code.replace(/^表\s*/, 'FORM ') } : form;
  }
  const requiredRegions = [];
  const discretionaryRegions = [];
  const safeRegions = [];
  const rowPitch = 218 / Math.max(1, doc.lines.length);
  const campaignRows = doc.lines.map((_, index) => ({
    y: Math.round(114 + index * rowPitch),
    h: Math.floor(rowPitch - 5),
  }));
  for (const [index, line] of doc.lines.entries()) {
    const row = campaignRows[index];
    const region = { x: 102, y: Math.round(row.y + row.h / 2 - 10), w: 154, h: 20 };
    if (line.isRequiredRedaction) requiredRegions.push(region);
    else if (line.isDiscretionary) discretionaryRegions.push({ ...region, x: 26, w: 222 });
    else safeRegions.push(region);
  }
  return {
    id: slot, code: doc.code,
    stampZh: doc.stamp, stampEn: doc.stamp,
    titleZh: doc.title, titleEn: doc.title,
    departmentZh: doc.department, departmentEn: doc.department,
    dateZh: doc.date, dateEn: doc.date,
    lines: doc.lines.map((line) => ({
      id: line.id, labelZh: line.label, labelEn: line.label,
      valueZh: line.value, valueEn: line.value, isDiscretionary: line.isDiscretionary,
    })),
    footnoteZh: doc.footnote, footnoteEn: doc.footnote,
    requiredCategory: doc.requiredCategory, creditReward: doc.creditReward,
    requiredRegions, discretionaryRegions, safeRegions,
    campaignRows,
  };
}

export function getDeskReference(stage: ActStage, slot: Ch01RefId, lang: Language): Ch01ReferenceSpec {
  if (stage !== 2) return CH01_REFS[slot];
  const script = getCampaignScript(lang);
  const sheet = slot === 'ref101' ? script.stage2Bulletins.ref201 : script.stage2Bulletins.ref202;
  return {
    id: slot, mastheadZh: sheet.masthead, mastheadEn: sheet.masthead,
    issueZh: sheet.issue, issueEn: sheet.issue,
    headlineZh: sheet.headline, headlineEn: sheet.headline,
    subheadZh: sheet.subhead, subheadEn: sheet.subhead,
    columnsZh: sheet.columns, columnsEn: sheet.columns,
    boxTitleZh: sheet.boxTitle, boxTitleEn: sheet.boxTitle,
    boxRows: sheet.boxRows.map(({ label, value }) => ({ labelZh: label, labelEn: label, valZh: value, valEn: value })),
  };
}

export function evaluateCampaignInk(spec: Ch01DossierSpec, strokes: RedactionStroke[]) {
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 372;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    if (!stroke.points.length) continue;
    ctx.lineWidth = stroke.width;
    ctx.beginPath();
    const [first, ...rest] = stroke.points;
    ctx.moveTo(first.x, first.y);
    if (!rest.length) ctx.lineTo(first.x + 1, first.y);
    for (const point of rest) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  const coverage = ({ x, y, w, h }: Ch01DossierSpec['requiredRegions'][number]) => {
    const { data } = ctx.getImageData(x, y, w, h);
    let opaque = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 80) opaque++;
    return opaque / (w * h);
  };
  return {
    untouched: strokes.length === 0,
    required: spec.requiredRegions.every((region) => coverage(region) >= 0.45),
    excessive: spec.safeRegions.some((region) => coverage(region) >= 0.48)
      || coverage({ x: 14, y: 100, w: 252, h: 240 }) >= 0.46,
    discretionary: spec.discretionaryRegions.length
      ? spec.discretionaryRegions.some((region) => coverage(region) >= 0.3) ? 'redacted' as const : 'kept' as const
      : undefined,
  };
}

export function evaluateCampaignSubmission(stage: ActStage, doc: CampaignDossier, ink: ReturnType<typeof evaluateCampaignInk>, tag: CorrectionTagCard | undefined): DossierEvalResult {
  const retained = stage === 3 && doc.allowRetention && ink.untouched;
  const outcome = !ink.required && !retained ? 'missing_redaction'
    : ink.excessive ? 'excessive_redaction'
    : !tag?.categories.length ? 'missing_tag'
    : !tag.categories.includes(doc.requiredCategory) ? 'wrong_category'
    : 'approved';
  return {
    outcome,
    discretionaryChoice: outcome === 'approved' ? ink.discretionary : undefined,
    feedbackSlip: campaignReceipt(stage, outcome),
  };
}

export function campaignReceipt(stage: ActStage, kind: FeedbackSlip['kind']): FeedbackSlip {
  const zh = getCampaignScript('zh').pneumaticSlips[kind];
  const en = getCampaignScript('en').pneumaticSlips[kind];
  const key = stage <= 1 ? 'stage1Text' : stage === 2 ? 'stage2AbnormalText' : 'stage3ColdText';
  return { kind, handwritten: zh.handwritten, textZh: zh[key], textEn: en[key] };
}

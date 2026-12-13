import { campaignDossierAt } from '../../utils/campaignDesk';
import { getCampaignScript } from '../../data/campaignScript';
import type { ActStage, Language } from '../../types';

export function getMyDocuments(stage: ActStage, lang: Language, route?: 'A' | 'B' | null) {
  const script = getCampaignScript(lang);
  const manual = script.stage1.operatingManual;
  const files = [{ id: 'manual', title: manual.title, date: manual.edition,
    lines: [manual.creed, ...manual.sections.flatMap(({ heading, body }) => ['', heading, body]), '', manual.footer], sensitive: false }];
  if (stage === 2) {
    const prescription = script.drawer2Evidences.find((entry) => entry.id === 'ev_rx_receipt');
    if (prescription) files.push({ id: prescription.id, title: prescription.title, date: prescription.date,
      lines: [prescription.issuer, '', ...prescription.body], sensitive: true });
  }
  if (stage >= 3) {
    const dossier = campaignDossierAt(3, 'd101', lang, route)!;
    files.push({ id: dossier.id, title: dossier.title, date: dossier.date,
      lines: [dossier.department, '', ...dossier.lines.map((line) => `${line.label} · ${line.value}`)], sensitive: true });
  }
  return files;
}

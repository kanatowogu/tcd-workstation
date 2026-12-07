import { getCampaignScript } from '../../../data/campaignScript';
import type { Language } from '../../../types';

export function Audit302App({ lang }: { lang: Language }) {
  const dossier = getCampaignScript(lang).stage3Dossiers.d302;
  return <article className="os-doc-pre">
    <h2>{dossier.title}</h2>
    <p>{dossier.code} · {dossier.department} · {dossier.date}</p>
    <dl>{dossier.lines.map((line) => <div key={line.id}><dt>{line.label}</dt><dd>{line.value}</dd></div>)}</dl>
    <p>{dossier.footnote}</p>
  </article>;
}

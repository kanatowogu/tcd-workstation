import { getCampaignScript } from '../../../data/campaignScript';
import type { ActStage, Language } from '../../../types';

export function IntranetApp({ lang, actStage }: { lang: Language; actStage: ActStage }) {
  const script = getCampaignScript(lang);
  const { operatingManual: manual } = script.stage1;
  const bulletin = actStage >= 2 ? script.stage2Bulletins.ref201 : null;
  return <article className="os-doc-pre campaign-intranet">
    <h2>{bulletin?.masthead ?? manual.title}</h2>
    <p>{bulletin?.issue ?? manual.edition}</p>
    <h3>{bulletin?.headline ?? manual.creed}</h3>
    {bulletin ? <><p>{bulletin.subhead}</p>{bulletin.columns.map((column) => <p key={column}>{column}</p>)}</>
      : manual.sections.map((section) => <section key={section.heading}><strong>{section.heading}</strong><p>{section.body}</p></section>)}
  </article>;
}

import { getCampaignScript } from '../../../data/campaignScript';
import type { ActStage, Language, RouteChoiceKey } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

export function IntranetApp({
  lang,
  actStage,
  routeDecisions,
  onRecordRouteChoice,
}: {
  lang: Language;
  actStage: ActStage;
  routeDecisions?: Partial<Record<RouteChoiceKey, 'A' | 'B'>>;
  onRecordRouteChoice?: (key: RouteChoiceKey, side: 'A' | 'B', weight: number, feedback: string) => void;
}) {
  const script = getCampaignScript(lang);
  const { operatingManual: manual } = script.stage1;
  const bulletin = actStage >= 2 ? script.stage2Bulletins.ref201 : null;
  const choice = actStage === 2 ? script.v4.pcChoices.pc_choice_intranet_s2 : null;
  const picked = routeDecisions?.pc_choice_intranet_s2;

  return (
    <article className="os-doc-pre campaign-intranet">
      <h2>{bulletin?.masthead ?? manual.title}</h2>
      <p>{bulletin?.issue ?? manual.edition}</p>
      <h3>{bulletin?.headline ?? manual.creed}</h3>
      {bulletin ? (
        <>
          <p>{bulletin.subhead}</p>
          {bulletin.columns.map((column) => (
            <p key={column}>{column}</p>
          ))}
        </>
      ) : (
        manual.sections.map((section) => (
          <section key={section.heading}>
            <strong>{section.heading}</strong>
            <p>{section.body}</p>
          </section>
        ))
      )}
      {choice && onRecordRouteChoice && (
        <section className="os-v4-choice-box" data-testid="pc-choice-intranet-s2">
          <strong>{choice.promptTitle}</strong>
          <p>{choice.promptBody}</p>
          <div className="os-v4-choice-actions">
            <button
              type="button"
              className={`os-retro-btn ${picked === 'A' ? 'active' : ''}`}
              disabled={Boolean(picked)}
              onClick={() => {
                soundEngine.playKeyClick();
                onRecordRouteChoice(choice.id, 'A', choice.weight, choice.optionAFeedback);
              }}
            >
              {choice.optionALabel}
            </button>
            <button
              type="button"
              className={`os-retro-btn ${picked === 'B' ? 'active' : ''}`}
              disabled={Boolean(picked)}
              onClick={() => {
                soundEngine.playKeyClick();
                onRecordRouteChoice(choice.id, 'B', choice.weight, choice.optionBFeedback);
              }}
            >
              {choice.optionBLabel}
            </button>
          </div>
          {picked && (
            <p className="os-v4-choice-feedback">
              {picked === 'A' ? choice.optionAFeedback : choice.optionBFeedback}
            </p>
          )}
        </section>
      )}
    </article>
  );
}

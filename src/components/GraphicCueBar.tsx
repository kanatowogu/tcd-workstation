import { useEffect, useState } from 'react';
import type { FocusTarget } from '../types';
import { createPortal } from 'react-dom';
import './graphicCueBar.css';

// Each unit is a two-pixel cut in the printing plate.
const cuts = {
  inspect: 'M2 1h5v1H2zM1 2h1v5H1zM7 2h1v5H7zM2 7h5v1H2zM7 7h2v2H7zM9 9h2v2H9z',
  grid: 'M1 1h4v4H1zM7 1h4v4H7zM1 7h4v4H1zM7 7h4v4H7z',
  drag: 'M5 0h2v2h2v1H7v2h2V3h1v2h2v2h-2v2H9V7H7v2h2v1H7v2H5v-2H3V9h2V7H3v2H2V7H0V5h2V3h1v2h2V3H3V2h2z',
  ink: 'M8 0h2v1h1v2h-1v1H9v1H8v1H7v1H6V6H5V5H4V4h1V3h1V2h1V1h1zM3 5h1v1h1v1h1v1H4v1H2V7h1zM1 10h10v2H1z',
  capsule: 'M2 1h3v1H2zM1 2h5v3H1zM1 6h5v4H1zM2 10h3v1H2zM8 2h2v5h2v1h-1v1h-1v1H8V9H7V8H6V7h2z',
  back: 'M4 1h1v3h5v1h1v5H6V8h3V6H5v3H4V8H3V7H2V6H1V4h1V3h1V2h1z',
};
export type ActionCue = Exclude<keyof typeof cuts, 'back'>;

function Pair({ action, escape = false, wheel = false }: { action: keyof typeof cuts; escape?: boolean; wheel?: boolean }) {
  const back = action === 'back';
  return <span>
    {escape ? <svg width="24" height="16" viewBox="0 0 24 16" fill="currentColor">
      <path fillRule="evenodd" d="M0 0h24v16H0zM1 1v14h22V1z"/>
      <path d="M3 4h5v2H5v1h3v2H5v1h3v2H3zM9 4h5v2h-3v1h3v5H9v-2h3V9H9zM16 4h5v2h-3v4h3v2h-5z"/>
    </svg> : <svg width="16" height="24" viewBox="0 0 8 12" fill="currentColor">
      <path fillRule="evenodd" d="M2 0h4v1h1v1h1v8H7v1H6v1H2v-1H1v-1H0V2h1V1h1zM1 6v4h1v1h4v-1h1V6zM1 5h2V1H2v1H1zM5 1v4h2V2H6V1z"/>
      {wheel ? <path fill="#e4cd93" d="M3 1h2v4H3z"/> :
        <path fill="#e4cd93" transform={back ? 'translate(8 0) scale(-1 1)' : undefined} d="M0 2h1V1h1V0h1v5H0z"/>}
    </svg>}
    <svg width="24" height="24" viewBox="0 0 12 12" fill="currentColor"><path d={cuts[action]}/></svg>
  </span>;
}

function useLearned(action: string, done: boolean) {
  const key = 'tcd.cue.' + action;
  const [seen, setSeen] = useState(() => {
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  });
  useEffect(() => {
    if (!done || seen) return;
    setSeen(true);
    try { localStorage.setItem(key, '1'); } catch { /* Session only. */ }
  }, [done, seen, key]);
  return seen || done;
}

interface Props {
  hover: ActionCue | null;
  focus: FocusTarget;
  marker: boolean;
  grid: boolean;
  hidden: boolean;
  inked: boolean;
  sent: boolean;
}

export function GraphicCueBar({ hover, focus, marker, grid, hidden, inked, sent }: Props) {
  const focused = focus !== 'none';
  const docs = focus === 'desk_docs';
  const knowsInk = useLearned('ink', inked);
  const knowsTube = useLearned('tube', sent);
  const [zoomed, setZoomed] = useState(false);
  const knowsWheel = useLearned('wheel',zoomed);
  useEffect(()=>{
    if (!docs || knowsWheel) return;
    const learn = (e:WheelEvent) => {
      if (e.target instanceof HTMLCanvasElement && e.defaultPrevented && e.deltaY<0) setZoomed(true);
    };
    window.addEventListener('wheel',learn);
    return ()=>window.removeEventListener('wheel',learn);
  },[docs,knowsWheel]);
  const step = !knowsInk ? 'ink' : !knowsTube ? 'capsule' : null;
  const action = grid ? null : docs && marker ? 'ink' : hover ?? (docs ? step : null);
  if (hidden || (!action && !focused && !grid)) return null;
  return createPortal(<div className="graphic-cues" aria-hidden="true">
    {docs && !knowsWheel && !marker && !grid && hover==='drag' && <Pair action="inspect" wheel/>}
    {action && <Pair action={action}/>}
    {(focused || grid) && <Pair action="back" escape={grid || focus === 'monitor'}/>}
  </div>, document.body);
}

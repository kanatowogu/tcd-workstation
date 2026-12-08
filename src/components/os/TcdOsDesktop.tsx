import { horrorEventEngine } from '../../utils/horrorEventEngine';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getCampaignScript } from '../../data/campaignScript';
import {
  ActStage,
  ActiveChuteOp,
  AuditOptionId,
  ConsumableItemId,
  EndingARedactId,
  Language,
  OsAppId,
  RouteChoiceKey,
} from '../../types';
import { soundEngine } from '../../utils/soundEngine';
import { CalcApp, NotepadApp } from './apps/AccessoriesApps';
import { ArchiveDbApp } from './apps/ArchiveDbApp';
import { CommissaryApp } from './apps/CommissaryApp';
import { IntranetApp } from './apps/IntranetApp';
import { MyDocsApp } from './apps/MyDocsApp';
import { PaintApp } from './apps/PaintApp';
import { PicturesApp } from './apps/PicturesApp';
import { PonyStgApp } from './apps/PonyStgApp';
import { RulePatchApp } from './apps/RulePatchApp';
import { RecycleBinApp, SysMonApp } from './apps/SystemApps';
import { AllegoryRpgEngine } from '../../games/AllegoryRpgEngine';
import { getFable, getFableList, getFableTitle, type FableId } from '../../data/v6NestedGames';
import {
  DesktopIconDef,
  OsWindowState,
  TASKBAR_H,
  VIRTUAL_CRT_H,
  VIRTUAL_CRT_W,
} from './osTypes';
import { PixelAppIcon } from './PixelIcons';
import { RetroWindow } from './RetroWindow';
import './tcdOs.css';

interface TcdOsDesktopProps {
  lang: Language;
  actStage: ActStage;
  isEffectiveLensBroken: boolean;
  shiftNoticeAcknowledged: boolean;
  resignationRejected: boolean;
  complianceScore: number;
  awarenessScore: number;
  drawerLocks: [boolean, boolean, boolean];
  lockedRoute?: 'A' | 'B' | null;
  routeDecisions?: Partial<Record<RouteChoiceKey, 'A' | 'B'>>;
  onRecordRouteChoice?: (key: RouteChoiceKey, side: 'A' | 'B', weight: number, feedback: string) => void;
  endingChoice: 'A' | 'B' | null;
  endingARedacted: EndingARedactId[];
  endingBSelection: 'E' | 'F' | null;
  peelStage: 0 | 1 | 2 | 3;
  isMonitorFocused: boolean;
  isScreenVisible: boolean;
  workCredits: number;
  activeChuteOp: ActiveChuteOp;
  stgCrashedAndRemoved: boolean;
  launchAppRequest?: { appId: OsAppId; fableId?: FableId; nonce: number } | null;
  onPurchaseCommissaryItem: (itemId: ConsumableItemId, cost: number) => void;
  onStgCrashedAndRemoved: () => void;
  onToggleLang: () => void;
  onExitMonitor: () => void;
  onAcknowledgeShift: () => void;
  onResignAttemptPreBroken: (stage: 0 | 1 | 2) => { quote: string; stageLabel: string };
  onLongPressStageHint: (stage: 'pct25' | 'pct55' | 'pct75_rebound') => void;
  onCompleteLongPressResign: () => void;
  onLaunchAudit: () => void;
  onSelectAuditOption: (option: AuditOptionId) => void;
  onConfirmOptionFToBranchB: () => void;
  onRedactEndingA: (id: EndingARedactId) => void;
  onDiscoverAnomaly: (key: string, subtitle?: string) => void;
  onBumpCompliance: (key: string, amount?: number) => void;
  onEmitSubtitle: (text: string, source: string) => void;
  onResetGame: () => void;
}

const ARCHIVE_NOTICES = {
  close: {
    en: 'Archive session active. Please complete review before closing.',
    zh: '归档会话运行中。请完成核验后再关闭。',
  },
  discrepancy: { en: 'Record discrepancy.', zh: '记录不一致。' },
  hijack: { en: 'Consistency restored. Please remain at workstation 302.', zh: '一致性已恢复。请留在 302 号工位。' },
};

const DESKTOP_ICONS: DesktopIconDef[] = [
  {
    id: 'archivedb',
    code: '档案检索',
    labelZh: '档案检索',
    labelEn: 'Archives',
    glyph: '',
  },
  {
    id: 'pictures',
    code: '个人相册',
    labelZh: '个人相册',
    labelEn: 'Photo Album',
    glyph: '',
  },
  {
    id: 'commissary',
    code: '后勤配给',
    labelZh: '后勤配给',
    labelEn: 'Commissary',
    glyph: '',
  },
  {
    id: 'pony',
    code: '天堂征服者',
    labelZh: '天堂征服者',
    labelEn: 'Heaven Conqueror',
    glyph: '',
  },
  {
    id: 'fable',
    code: '寓言磁带',
    labelZh: '寓言磁带',
    labelEn: 'Fable Reel',
    glyph: '',
  },
  {
    id: 'rulepatch',
    code: '规则补丁',
    labelZh: '规则补丁',
    labelEn: 'RULE_PATCH',
    glyph: '',
    actMin: 2,
  },
  {
    id: 'recycle',
    code: '回收站',
    labelZh: '回收站',
    labelEn: 'Recycle Bin',
    glyph: '',
  },
  {
    id: 'calc',
    code: '计算器',
    labelZh: '计算器',
    labelEn: 'Calculator',
    glyph: '',
  },
  {
    id: 'paint',
    code: '画图',
    labelZh: '画图',
    labelEn: 'Paint',
    glyph: '',
  },
];

// Generous default window dimensions in 1024x604 virtual CRT coordinates
function createInitialWindows(): Record<OsAppId, OsWindowState> {
  return {
    archivedb: {
      id: 'archivedb',
      isOpen: false,
      zIndex: 14,
      x: 144,
      y: 30,
      width: 812,
      height: 510,
      minWidth: 440,
      minHeight: 300,
    },
    commissary: {
      id: 'commissary',
      isOpen: false,
      zIndex: 14,
      x: 204,
      y: 52,
      width: 640,
      height: 420,
      minWidth: 420,
      minHeight: 280,
    },
    pony: {
      id: 'pony',
      isOpen: false,
      isMaximized: true,
      restoreRect: {
        x: 112,
        y: 12,
        width: 800,
        height: 540,
      },
      zIndex: 16,
      x: 0,
      y: 0,
      width: VIRTUAL_CRT_W,
      height: VIRTUAL_CRT_H - TASKBAR_H,
      minWidth: 580,
      minHeight: 440,
    },
    fable: {
      id: 'fable',
      isOpen: false,
      isMaximized: true,
      restoreRect: {
        x: 82,
        y: 14,
        width: 860,
        height: 540,
      },
      zIndex: 18,
      x: 0,
      y: 0,
      width: VIRTUAL_CRT_W,
      height: VIRTUAL_CRT_H - TASKBAR_H,
      minWidth: 640,
      minHeight: 440,
    },
    rulepatch: {
      id: 'rulepatch',
      isOpen: false,
      isMaximized: true,
      restoreRect: {
        x: 62,
        y: 12,
        width: 900,
        height: 544,
      },
      zIndex: 18,
      x: 0,
      y: 0,
      width: VIRTUAL_CRT_W,
      height: VIRTUAL_CRT_H - TASKBAR_H,
      minWidth: 680,
      minHeight: 460,
    },
    paint: {
      id: 'paint',
      isOpen: false,
      zIndex: 12,
      x: 240,
      y: 62,
      width: 480,
      height: 368,
      minWidth: 360,
      minHeight: 280,
    },
    intranet: {
      id: 'intranet',
      isOpen: false,
      zIndex: 12,
      x: 174,
      y: 42,
      width: 720,
      height: 454,
      minWidth: 440,
      minHeight: 300,
    },
    mydocs: {
      id: 'mydocs',
      isOpen: false,
      zIndex: 10,
      x: 144,
      y: 38,
      width: 800,
      height: 496,
      minWidth: 440,
      minHeight: 280,
    },
    pictures: {
      id: 'pictures',
      isOpen: false,
      zIndex: 10,
      x: 152,
      y: 38,
      width: 736,
      height: 456,
      minWidth: 460,
      minHeight: 300,
    },
    notepad: {
      id: 'notepad',
      isOpen: false,
      zIndex: 10,
      x: 266,
      y: 70,
      width: 512,
      height: 392,
      minWidth: 320,
      minHeight: 230,
    },
    calc: {
      id: 'calc',
      isOpen: false,
      zIndex: 10,
      x: 312,
      y: 58,
      width: 432,
      height: 424,
      minWidth: 280,
      minHeight: 300,
    },
    recycle: {
      id: 'recycle',
      isOpen: false,
      zIndex: 10,
      x: 180,
      y: 54,
      width: 696,
      height: 436,
      minWidth: 430,
      minHeight: 280,
    },
    sysmon: {
      id: 'sysmon',
      isOpen: false,
      zIndex: 10,
      x: 192,
      y: 56,
      width: 676,
      height: 428,
      minWidth: 420,
      minHeight: 290,
    },
    audit: {
      id: 'audit',
      isOpen: false,
      zIndex: 40,
      x: 142,
      y: 34,
      width: 748,
      height: 472,
      minWidth: 500,
      minHeight: 340,
    },
  };
}

const DesktopWallpaper = React.memo(function DesktopWallpaper({ stage, route }: { stage: ActStage; route?: 'A' | 'B' | null }) {
  const id = React.useId();
  if (stage > 3) return null;
  const theme = stage === 3 && route === 'B' ? 'bloom'
    : stage === 3 && route === 'A' ? 'rot' : stage === 2 ? 'blueprint' : 'archive';

  return (
    <svg className={`os-wallpaper-svg os-wallpaper--${theme}`} viewBox="0 0 1024 570" aria-hidden="true">
      {theme === 'archive' && (
        <g transform="translate(747 287)" className="os-wallpaper-seal" fill="none" stroke="currentColor">
          <circle r="118" strokeWidth="2" /><circle r="105" /><circle r="76" strokeWidth="2" />
          <path d="M-48 42H48M-54 49H54M-45-26L0-53l45 27zM-41-17H41M-36-11V29M-18-11V29M0-11V29M18-11V29M36-11V29M-43 30H43" strokeWidth="4" />
          <path d="M-86 0l7-7 7 7-7 7zM72 0l7-7 7 7-7 7zM-26 91h52M-22-91h44" strokeWidth="2" />
        </g>
      )}
      {theme === 'blueprint' && (
        <>
          <g fill="none" stroke="#719eab" opacity=".23">
            {Array.from({ length: 29 }, (_, i) => {
              const x = i * 38 - 26;
              return <path key={i} d={`M${x} -12Q${x + Math.sin(i) * 28} 236 ${x + 10} 355T${x - 6} 585`} />;
            })}
            {Array.from({ length: 17 }, (_, i) => {
              const y = i * 36 - 10;
              return <path key={i} d={`M-12 ${y}C299 ${y + 8} 625 ${y + Math.cos(i * .7) * 17} 1040 ${y + 3}`} />;
            })}
          </g>
          <g fill="none" stroke="#9cb9b9" opacity=".38">
            <path strokeWidth="3" d="M305 117h566v343H617V319H305zM317 129h541v318H631V306H317zM631 129v33m0 31v113M737 129v318M737 277h121M317 210h177v96M494 210v-81M529 306v-38h102" />
            <path strokeDasharray="5 6" d="M475 81v414m278-414v414M270 227h626m-626 70h626M270 485h626" />
            <path d="M631 193h31a31 31 0 0 0-31-31M733 336a29 29 0 0 0-29 29h29M520 406h88m-88-5v10m88-10v10M341 256h127m-127-5v10m127-10v10" />
            <circle cx="808" cy="350" r="32" /><circle cx="808" cy="350" r="25" />
          </g>
          <path className="os-blueprint-seep" d="M0 0H355C276 23 399 99 343 148c-19 16-34 52-36 91-4 103-72 82-83 139-13 67-86 79-78 192H0zm1024 309c-123 44-112 65-167 79-98 25-53 116-218 182h385z" fill="#080d15" />
        </>
      )}
      {theme === 'rot' && (
        <>
          <defs>
            <radialGradient id={`${id}-iris`}>
              <stop stopColor="#be695e" /><stop offset=".54" stopColor="#6d303c" />
              <stop offset="1" stopColor="#1a121a" />
            </radialGradient>
            <linearGradient id={`${id}-fascia`} x2="100%" y2="100%">
              <stop stopColor="#303440" /><stop offset=".46" stopColor="#79404e" />
              <stop offset="1" stopColor="#291720" />
            </linearGradient>
          </defs>
          {Array.from({ length: 34 }, (_, i) => {
            const y = i * 20 - 29;
            const pull = Math.sin(i * .48) * 28;
            const fibers = `M-28 ${y + 80}C194 ${y + 152} 418 ${y - 99 + pull} 622 ${y - 77}S894 ${y + 12} 1054 ${y - 90}`;
            return (
              <g key={i} fill="none">
                <path d={fibers} stroke="#160f1a" strokeWidth="15" opacity=".7" />
                <path d={fibers} stroke={`url(#${id}-fascia)`} strokeWidth={5 + i % 5} opacity=".75" transform="translate(0 -3)" />
                <path d={fibers} stroke="#d18583" strokeWidth=".65" opacity=".26" transform="translate(0 -6)" />
              </g>
            );
          })}
          {Array.from({ length: 148 }, (_, i) => {
            const x = (i * 113) % 997 + 13;
            const y = (i * i * 29 + i * 83) % 551;
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${i % 91 - 60})`}>
                <ellipse rx={2.2 + i % 4} ry={1.2 + i % 3 * .45} fill="#170e18" opacity=".76" />
                <path d="M-2-1q2-2 4 0" fill="none" stroke="#ba747b" strokeWidth=".75" opacity=".5" />
              </g>
            );
          })}
          <g transform="translate(730 286)">
            <path d="M-149 13Q-97-49-32-42Q56-64 141-13Q93 50 28 43Q-51 57-149 13Z" fill="#23131c" stroke="#714754" strokeWidth="3" opacity=".66" />
            <g className="os-rot-eye">
              <path d="M-110 5C-43-35 40-43 104-9C48 26-36 40-110 5Z" fill={`url(#${id}-iris)`} opacity=".84" />
              <path d="M5-27Q17-6 5 24Q-5 1 5-27Z" fill="#110d14" />
              <path d="M-89 8Q-37 24 7 20" fill="none" stroke="#b97e7c" strokeWidth="1.5" opacity=".38" />
            </g>
            <path d="M-153 16Q-48-30-14-30Q59-47 140-15M-133 28Q1 63 119 11" fill="none" stroke="#a35f68" strokeWidth="2" opacity=".41" />
          </g>
        </>
      )}
      {theme === 'bloom' && (
        <>
          <defs>
            <linearGradient id={`${id}-cloud`} x2="0" y2="100%">
              <stop stopColor="#fff9e9" /><stop offset="1" stopColor="#f2c8d2" />
            </linearGradient>
            <radialGradient id={`${id}-sun`} cx=".4" cy=".35" r=".65">
              <stop stopColor="#fff6b0" /><stop offset="1" stopColor="#eab362" />
            </radialGradient>
            <g id={`${id}-tiny-eye`}>
              <path d="M-8 0Q0-7 8 0Q0 6-8 0Z" fill="#fff4e1" stroke="#c18492" />
              <ellipse rx="1.6" ry="3" fill="#905768" />
            </g>
          </defs>
          <g fill="none" opacity=".74">
            {['#f4aeb4', '#f6c69e', '#fff0af', '#bce3b6', '#a3d8e2', '#c3bfeb'].map((color, i) =>
              <path key={color} d={`M${142 + i * 15} 570a${415 - i * 15} ${367 - i * 15} 0 0 1 ${830 - i * 30} 0`} stroke={color} strokeWidth="16" />)}
          </g>
          <g transform="translate(812 151)">
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 30})`}>
                <path d="M-12-55Q-15-74 1-94Q16-74 12-56Z" fill={i % 2 ? '#f5d984' : '#f4c67b'} stroke="#d39875" />
                <path d="M0-57L1-85m-1 16-6-6m7 1 5-6" fill="none" stroke="#be7078" opacity=".52" />
                {i % 4 === 1 && <g transform="translate(0 -71) scale(.65)">
                  <use href={`#${id}-tiny-eye`} className="os-bloom-eye" style={{ animationDelay: `${i * -.6}s` }} />
                </g>}
              </g>
            ))}
            <circle r="57" fill={`url(#${id}-sun)`} stroke="#d49c66" strokeWidth="2" />
            <path d="M-30-13q9-11 18 0M12-13q9-11 18 0M-21 9q21 26 42 0" fill="none" stroke="#81544e" strokeLinecap="round" strokeWidth="3" />
            <ellipse cx="-31" cy="7" rx="9" ry="4" fill="#eaa293" /><ellipse cx="31" cy="7" rx="9" ry="4" fill="#eaa293" />
          </g>
          {[[210, 102, .9], [436, 69, 1.13], [611, 426, 1.46], [320, 481, 1.04], [948, 330, 1.1]].map(([x, y, scale], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${scale})`} opacity=".89">
              <path d="M-69 15q1-18 24-17Q-30-33-5-21Q22-41 43-12q28-4 35 19q23 15 3 27H-59q-27-2-10-19Z"
                fill={`url(#${id}-cloud)`} stroke="#ddb4c6" />
              <path d="M-59 28Q-22 28 1 11T48-3M1 11l-5-17M20 4l14 9M-26 23l-10-12" fill="none" stroke="#bf7e90" opacity=".5" />
              <g transform="translate(27 18)">
                <use href={`#${id}-tiny-eye`} className="os-bloom-eye" style={{ animationDelay: `${i * -1.7}s` }} />
              </g>
            </g>
          ))}
        </>
      )}
    </svg>
  );
});

export const TcdOsDesktop: React.FC<TcdOsDesktopProps> = React.memo(({
  lang,
  actStage,
  isEffectiveLensBroken,
  shiftNoticeAcknowledged,
  resignationRejected,
  complianceScore,
  awarenessScore,
  drawerLocks,
  lockedRoute = null,
  routeDecisions,
  onRecordRouteChoice,
  endingChoice,
  endingARedacted,
  endingBSelection,
  peelStage,
  isMonitorFocused,
  isScreenVisible,
  workCredits,
  activeChuteOp,
  stgCrashedAndRemoved,
  launchAppRequest,
  onPurchaseCommissaryItem,
  onStgCrashedAndRemoved,
  onToggleLang,
  onExitMonitor,
  onAcknowledgeShift,
  onResignAttemptPreBroken,
  onLongPressStageHint,
  onCompleteLongPressResign,
  onLaunchAudit,
  onSelectAuditOption,
  onConfirmOptionFToBranchB,
  onRedactEndingA,
  onDiscoverAnomaly,
  onBumpCompliance,
  onEmitSubtitle,
  onResetGame,
}) => {
  const desktopRef = useRef<HTMLDivElement>(null);
  const [windows, setWindows] = useState<Record<OsAppId, OsWindowState>>(
    createInitialWindows
  );
  const [, setTopZ] = useState<number>(20);
  const [activeApp, setActiveApp] = useState<OsAppId | null>('intranet');
  const [selectedIcon, setSelectedIcon] = useState<OsAppId | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState<boolean>(false);
  const [stgCrashPhase, setStgCrashPhase] = useState<'none' | 'bsod' | 'reboot'>('none');
  const stgTimers = useRef<number[]>([]);
  const launchSpoken = useRef(false);
  const stgLines = getCampaignScript(lang).stage1.stgReactions;
  useEffect(() => () => stgTimers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);
  const [notice, setNotice] = useState<{ kind: keyof typeof ARCHIVE_NOTICES; stage: ActStage } | null>(null);
  const [clockDrift, setClockDrift] = useState<'23:00' | 'SHIFT 1095' | null>(null);
  const hesitatedStages = useRef(new Set<ActStage>());
  const roomToneTimer = useRef<number | undefined>(undefined);
  // Match the ambient levels applied by App for the current shift.
  const roomToneLevel = actStage === 1 || endingChoice === 'A' ? 0 : actStage === 2 ? 0.022 : 0.036;

  const restoreRoomTone = useCallback(() => {
    if (roomToneTimer.current === undefined) return;
    window.clearTimeout(roomToneTimer.current);
    roomToneTimer.current = undefined;
    soundEngine.setRoomTone(roomToneLevel);
  }, [roomToneLevel]);

  const dropRoomTone = useCallback(() => {
    window.clearTimeout(roomToneTimer.current);
    soundEngine.setRoomTone(0);
    roomToneTimer.current = window.setTimeout(restoreRoomTone, 400);
  }, [restoreRoomTone]);

  useEffect(() => restoreRoomTone, [restoreRoomTone]);

  useEffect(() => horrorEventEngine.subscribe((event) => {
    if (actStage < 2 || (event !== 'hijack' && event !== 'discrepancy')) return;
    setNotice({ kind: event, stage: actStage });
  }), [actStage]);

  const canShowAnomaly = actStage >= 2 && isScreenVisible && peelStage < 2;
  const visibleNotice = canShowAnomaly && notice?.stage === actStage ? notice : null;
  useEffect(() => {
    if (!visibleNotice) return;
    dropRoomTone();
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [visibleNotice, dropRoomTone]);

  const canDriftClock = canShowAnomaly && isMonitorFocused;
  useEffect(() => {
    setClockDrift(null);
    if (!canDriftClock) return;

    let nextDrift: '23:00' | 'SHIFT 1095' = '23:00';
    let resetTimer: number | undefined;
    const driftTimer = window.setInterval(() => {
      setClockDrift(nextDrift);
      nextDrift = nextDrift === '23:00' ? 'SHIFT 1095' : '23:00';
      dropRoomTone();
      resetTimer = window.setTimeout(() => setClockDrift(null), 6500);
    }, 45000);

    return () => {
      window.clearInterval(driftTimer);
      window.clearTimeout(resetTimer);
    };
  }, [actStage, canDriftClock, dropRoomTone]);

  const isFirstClose = (target: EventTarget) => {
    if (actStage < 2 || hesitatedStages.current.has(actStage) || !(target instanceof Element)) return false;
    const closeButton = target.closest('.tcd-win-titlebar .tcd-win-close');
    const appId = closeButton?.closest<HTMLElement>('.tcd-win')?.dataset.winId;
    return Boolean(appId && appId !== 'audit');
  };

  const handleTriggerStgCrash = useCallback(() => {
    soundEngine.playBsodCrash();
    setStgCrashPhase('bsod');
    onEmitSubtitle(stgLines.onBsod, '');
    stgTimers.current.push(window.setTimeout(() => {
      setStgCrashPhase('reboot');
      soundEngine.playOsBootBeep();
      setWindows((prev) => ({
        ...prev,
        pony: { ...prev.pony, isOpen: false },
      }));
      onStgCrashedAndRemoved();
      stgTimers.current.push(window.setTimeout(() => {
        setStgCrashPhase('none');
        onEmitSubtitle(stgLines.onRebootIconGone, '');
      }, 1600));
    }, 2200));
  }, [onStgCrashedAndRemoved, onEmitSubtitle, stgLines]);
  const [clockText, setClockText] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );


  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: actStage >= 3 ? '2-digit' : undefined,
        })
      );
      if (isMonitorFocused) {
        setSessionSeconds((s) => s + 1);
      }
    };
    tick();
    const timer = window.setInterval(tick, isMonitorFocused ? 1000 : 15000);
    return () => window.clearInterval(timer);
  }, [actStage, isMonitorFocused]);

  const openOrFocusApp = useCallback((appId: OsAppId) => {
    soundEngine.playKeyClick();
    if (appId === 'pony' && !launchSpoken.current) {
      launchSpoken.current = true;
      onEmitSubtitle(stgLines.onLaunch, '');
    }
    setStartMenuOpen(false);
    setTopZ((prevZ) => {
      const nextZ = prevZ + 1;
      setWindows((prev) => {
        const cur = prev[appId];
        const openMaximized = appId === 'pony' && !cur.isOpen;
        return {
          ...prev,
          [appId]: {
            ...cur,
            isOpen: true,
            zIndex: nextZ,
            ...(openMaximized
              ? {
                  isMaximized: true,
                  restoreRect: cur.restoreRect ?? {
                    x: 112,
                    y: 12,
                    width: 800,
                    height: 540,
                  },
                  x: 0,
                  y: 0,
                  width: VIRTUAL_CRT_W,
                  height: VIRTUAL_CRT_H - TASKBAR_H,
                }
              : {}),
          },
        };
      });
      return nextZ;
    });
    setActiveApp(appId);
  }, [onEmitSubtitle, stgLines]);

  const [activeFableId, setActiveFableId] = useState<FableId>('fable_morning');
  const lastLaunchNonceRef = useRef<number>(0);
  useEffect(() => {
    if (!launchAppRequest || launchAppRequest.nonce === lastLaunchNonceRef.current) return;
    lastLaunchNonceRef.current = launchAppRequest.nonce;
    if (launchAppRequest.fableId) setActiveFableId(launchAppRequest.fableId);
    openOrFocusApp(launchAppRequest.appId);
  }, [launchAppRequest, openOrFocusApp]);

  const closeApp = useCallback((appId: OsAppId) => {
    setWindows((prev) => ({
      ...prev,
      [appId]: { ...prev[appId], isOpen: false, isMaximized: false },
    }));
    setActiveApp((cur) => (cur === appId ? null : cur));
    setNotice((cur) => cur?.kind === 'close' ? null : cur);
  }, []);

  const moveApp = useCallback((appId: OsAppId, x: number, y: number) => {
    setWindows((prev) => ({
      ...prev,
      [appId]: { ...prev[appId], x, y },
    }));
  }, []);

  const resizeApp = useCallback((appId: OsAppId, width: number, height: number) => {
    setWindows((prev) => ({
      ...prev,
      [appId]: { ...prev[appId], width, height },
    }));
  }, []);

  const toggleMaximizeApp = useCallback((appId: OsAppId) => {
    setWindows((prev) => {
      const win = prev[appId];
      if (win.isMaximized) {
        const rest = win.restoreRect ?? {
          x: win.x,
          y: win.y,
          width: win.width,
          height: win.height,
        };
        return {
          ...prev,
          [appId]: {
            ...win,
            ...rest,
            isMaximized: false,
            restoreRect: undefined,
          },
        };
      }
      return {
        ...prev,
        [appId]: {
          ...win,
          isMaximized: true,
          restoreRect: {
            x: win.x,
            y: win.y,
            width: win.width,
            height: win.height,
          },
          x: 0,
          y: 0,
          width: VIRTUAL_CRT_W,
          height: VIRTUAL_CRT_H - TASKBAR_H,
        },
      };
    });
  }, []);

  const getWindowTitle = (id: OsAppId): string => {
    switch (id) {
      case 'archivedb':
        return lang === 'zh' ? '档案检索' : 'Archives';
      case 'commissary':
        return lang === 'zh' ? '后勤配给' : 'Commissary';
      case 'pony':
        return lang === 'zh' ? '天堂征服者' : 'Heaven Conqueror';
      case 'fable': {
        const fableTitle = getFableTitle(getFable(activeFableId), lang);
        return lang === 'zh' ? `寓言磁带 · ${fableTitle}` : `Fable Reel · ${fableTitle}`;
      }
      case 'rulepatch':
        return 'RULE_PATCH.EXE';
      case 'paint':
        return lang === 'zh' ? '画图' : 'Paint';
      case 'intranet':
        return lang === 'zh' ? '内部门户' : 'Employee Portal';
      case 'mydocs':
        return lang === 'zh' ? '办公文档' : 'Office Files';
      case 'pictures':
        return lang === 'zh' ? '个人相册' : 'Photo Album';
      case 'notepad':
        return lang === 'zh' ? '记事本' : 'Notepad';
      case 'calc':
        return lang === 'zh' ? '计算器' : 'Calculator';
      case 'recycle':
        return lang === 'zh' ? '回收站' : 'Recycle Bin';
      case 'sysmon':
        return lang === 'zh' ? '系统状态' : 'System Monitor';
      case 'audit':
        return lang === 'zh' ? '身份核验' : 'Identity Audit';
    }
  };

  const openWindowList = (Object.values(windows) as OsWindowState[]).filter(
    (w) => w.isOpen
  );
  const isBranchB = endingChoice === 'B';
  const route = lockedRoute ?? endingChoice;
  const isCheerfulAct3 = actStage === 3 && route === 'B';
  const isClinical = actStage === 3 && route === 'A';
  const isAct4DarkMode = isEffectiveLensBroken && actStage >= 4;
  const showCorruptedBadge =
    isAct4DarkMode && !(endingChoice === 'A' && endingARedacted.length >= 2);

  const isAct2BleedMode = actStage === 2;
  const paletteClass = isCheerfulAct3
    ? 'theme-act3-fairytale'
    : isAct4DarkMode
    ? 'theme-act4-audit'
    : isClinical
    ? 'theme-clinical'
    : isAct2BleedMode
    ? 'theme-act2-bleed'
    : 'theme-act1-win90s';

  return (
    <div
      className={`tcd-os-crt-screen ${paletteClass} ${
        isBranchB ? `peel-stage-${peelStage}` : ''
      }${isMonitorFocused ? ' crt-reading-focus' : ''}`}
      lang={lang === 'zh' ? 'zh-CN' : 'en'}
      onClick={() => {
        setSelectedIcon(null);
        setStartMenuOpen(false);
      }}
    >
      {/* Retro CRT Glass, RGB Phosphor Aperture Grille & Fine Scanlines */}
      <div className="crt-scanline-layer" aria-hidden="true" />
      <div className="crt-aperture-grille" aria-hidden="true" />
      <div className="crt-glass-curvature" aria-hidden="true" />
      <div
        className={`crt-disco-reflection ${
          isAct4DarkMode && !isBranchB ? 'disco-active' : ''
        } ${isBranchB ? 'disco-frozen' : ''}`}
        aria-hidden="true"
      />
      {isAct4DarkMode && !isBranchB && (
        <div className="crt-crimson-edge-bleed" aria-hidden="true" />
      )}

      {/* TCD-OS 2.3 GRAPHICAL SHELL (Fixed 1024x604 virtual workspace) */}
      <div
        ref={desktopRef}
        onPointerDownCapture={(event) => {
          // The window's pointer-down focus handler plays a key click.
          if (event.button === 0 && isFirstClose(event.target)) event.stopPropagation();
        }}
        onClickCapture={(event) => {
          if (!isFirstClose(event.target)) return;
          event.stopPropagation();
          hesitatedStages.current.add(actStage);
          setNotice({ kind: 'close', stage: actStage });
        }}
        className={`tcd-os-workspace ${
          isBranchB && peelStage >= 3 ? 'shell-unmounted' : ''
        }`}
      >
        <DesktopWallpaper stage={actStage} route={route} />

        {/* Desktop Watermark / Act 3 Wholesome Commendation Badge */}
        <div
          className={`tcd-os-watermark ${
            isBranchB && peelStage >= 2 ? 'peel-drop-2' : ''
          }`}
          aria-hidden="true"
        >
          {isCheerfulAct3 ? (
            <div className="tcd-fairytale-slogan-card">
              <div className="fairytale-slogan-title">
                {lang === 'zh'
                  ? '☀ Poly 友善部 ☀'
                  : '☀ POLY FRIENDLY DEPARTMENT ☀'}
              </div>
              <div className="fairytale-slogan-sub">
                {lang === 'zh'
                  ? '先进示范工位 · 微笑服务每一天'
                  : 'COMMENDATION STATION · SERVICE WITH A SMILE'}
              </div>
            </div>
          ) : null}
        </div>

        {/* Desktop Icon Grid */}
        <div
          className={`tcd-desktop-icons ${
            isBranchB && peelStage >= 2 ? 'peel-drop-2' : ''
          }`}
        >
          {DESKTOP_ICONS.filter(
            (icon) =>
              (!icon.actMin || actStage >= icon.actMin) &&
              !(icon.id === 'pony' && stgCrashedAndRemoved)
          ).map((icon) => (
            <button
              key={icon.id}
              type="button"
              data-testid={`desktop-icon-${icon.id}`}
              className={`tcd-desktop-icon ${
                selectedIcon === icon.id ? 'icon-selected' : ''
              } ${icon.id === 'audit' ? 'icon-alert' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                if (e.detail === 0) {
                  openOrFocusApp(icon.id);
                } else {
                  soundEngine.playKeyClick();
                  setSelectedIcon(icon.id);
                }
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openOrFocusApp(icon.id);
              }}
              title={
                lang === 'zh'
                  ? `双击打开 ${icon.labelZh}`
                  : `Double-click to open ${icon.labelEn}`
              }
            >
              <span className="tcd-pixel-icon-frame">
                <PixelAppIcon id={icon.id} size={32} />
              </span>
              <span className="tcd-icon-label">
                {lang === 'zh' ? icon.labelZh : icon.labelEn}
              </span>
            </button>
          ))}
        </div>

        {/* Open Draggable & Resizable Retro Windows */}
        {openWindowList.map((win) => (
          <RetroWindow
            key={win.id}
            id={win.id}
            title={getWindowTitle(win.id)}
            x={win.x}
            y={win.y}
            width={win.width}
            height={win.height}
            minWidth={win.minWidth}
            minHeight={win.minHeight}
            zIndex={win.zIndex}
            isActive={activeApp === win.id}
            isMaximized={win.isMaximized}
            isCorrupted={win.id === 'audit'}
            isFairyTale={isCheerfulAct3 && win.id !== 'audit'}
            closable={win.id !== 'audit'}
            peelClass={
              isBranchB && peelStage >= 1
                ? peelStage >= 2
                  ? 'peel-drop-2'
                  : 'peel-drop-1'
                : ''
            }
            containerRef={desktopRef}
            onFocus={() => openOrFocusApp(win.id)}
            onClose={() => closeApp(win.id)}
            onToggleMaximize={() => toggleMaximizeApp(win.id)}
            onMove={(nx, ny) => moveApp(win.id, nx, ny)}
            onResize={(nw, nh) => resizeApp(win.id, nw, nh)}
          >
            {win.id === 'archivedb' && (
              <ArchiveDbApp
                lang={lang}
                actStage={actStage}
                lockedRoute={lockedRoute}
                routeDecisions={routeDecisions}
                onRecordRouteChoice={onRecordRouteChoice}
              />
            )}
            {win.id === 'commissary' && (
              <CommissaryApp
                lang={lang}
                actStage={actStage}
                workCredits={workCredits}
                activeChuteOp={activeChuteOp}
                onPurchaseItem={onPurchaseCommissaryItem}
              />
            )}
            {win.id === 'pony' && !stgCrashedAndRemoved && (
              <PonyStgApp
                lang={lang}
                actStage={actStage}
                routeBias={route ?? 'neutral'}
                isActive={activeApp === 'pony' && isMonitorFocused}
                onTriggerBossCrash={handleTriggerStgCrash}
              />
            )}
            {win.id === 'fable' && (
              <div className="os-fable-reel">
                <nav className="os-fable-reel__reels" aria-label={lang === 'zh' ? '寓言卷' : 'Fable reels'}>
                  {getFableList().map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={activeFableId === f.id}
                      data-testid={`fable-tab-${f.id}`}
                      onClick={() => {
                        soundEngine.playKeyClick();
                        setActiveFableId(f.id);
                      }}
                    >
                      {getFableTitle(f, lang)}
                    </button>
                  ))}
                </nav>
                <div className="os-fable-reel__game">
                  <AllegoryRpgEngine
                    key={activeFableId}
                    fableId={activeFableId}
                    lang={lang}
                    onExit={() => closeApp('fable')}
                  />
                </div>
              </div>
            )}
            {win.id === 'rulepatch' && (
              <RulePatchApp
                lang={lang}
                resolvedRoute={routeDecisions?.pc_choice_archive_s2 ?? null}
                onClose={() => closeApp('rulepatch')}
                onResolveRoute={(r, feedback) => {
                  onRecordRouteChoice?.('pc_choice_archive_s2', r, 2, feedback);
                  onEmitSubtitle(feedback, 'RULE_PATCH.EXE');
                }}
              />
            )}
            {win.id === 'paint' && <PaintApp lang={lang} actStage={actStage} />}
            {win.id === 'intranet' && (
              <IntranetApp
                lang={lang}
                actStage={actStage}
                lockedRoute={lockedRoute}
                routeDecisions={routeDecisions}
                onRecordRouteChoice={onRecordRouteChoice}
              />
            )}
            {win.id === 'mydocs' && (
              <MyDocsApp lang={lang} actStage={actStage} lockedRoute={lockedRoute} />
            )}
            {win.id === 'pictures' && (
              <PicturesApp
                lang={lang}
                actStage={actStage}
                lockedRoute={lockedRoute}
                routeDecisions={routeDecisions}
                onRecordRouteChoice={onRecordRouteChoice}
                onDiscoverAnomaly={onDiscoverAnomaly}
              />
            )}
            {win.id === 'notepad' && (
              <NotepadApp
                lang={lang}
                actStage={actStage}
                onDiscoverAnomaly={onDiscoverAnomaly}
              />
            )}
            {win.id === 'calc' && (
              <CalcApp
                lang={lang}
                actStage={actStage}
                onDiscoverAnomaly={onDiscoverAnomaly}
              />
            )}
            {win.id === 'recycle' && <RecycleBinApp lang={lang} actStage={actStage} />}
            {win.id === 'sysmon' && (
              <SysMonApp
                lang={lang}
                actStage={actStage}
                sessionSeconds={sessionSeconds}
                complianceScore={complianceScore}
                awarenessScore={awarenessScore}
                drawerLocks={drawerLocks}
                calibrationAudible={isMonitorFocused && isScreenVisible && activeApp === 'sysmon'}
                onDiscoverAnomaly={onDiscoverAnomaly}
              />
            )}
          </RetroWindow>
        ))}

        {/* Start / Programs Popup Menu */}
        {startMenuOpen && (
          <div
            className="tcd-start-menu"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tcd-start-head">
              {lang === 'zh'
                ? '综合档案更正署 · TCD-OS 2.3'
                : 'ARCHIVE CORRECTION BUREAU · TCD-OS 2.3'}
            </div>
            {DESKTOP_ICONS.filter(
              (icon) =>
                (!icon.actMin || actStage >= icon.actMin) &&
                !(icon.id === 'pony' && stgCrashedAndRemoved)
            ).map((icon) => (
              <button
                key={icon.id}
                type="button"
                className="tcd-start-item"
                onClick={() => openOrFocusApp(icon.id)}
              >
                <PixelAppIcon id={icon.id} size={16} />
                <span>{lang === 'zh' ? icon.labelZh : icon.labelEn}</span>
              </button>
            ))}
            <button type="button" className="tcd-start-item" onClick={() => openOrFocusApp('mydocs')}>
              <PixelAppIcon id="mydocs" size={16} /><span>{getWindowTitle('mydocs')}</span>
            </button>
            <button type="button" className="tcd-start-item" onClick={() => openOrFocusApp('intranet')}>
              <PixelAppIcon id="intranet" size={16} /><span>{getWindowTitle('intranet')}</span>
            </button>
            <div className="tcd-start-sep" />
            <button
              type="button"
              className="tcd-start-item"
              onClick={() => {
                soundEngine.playPaperRustle();
                setStartMenuOpen(false);
                onExitMonitor();
              }}
            >
              <span>
                {lang === 'zh' ? '退回办公桌' : 'Return to Desk'}
              </span>
            </button>
          </div>
        )}

        {/* Bottom Retro Taskbar / Status Bar */}
        <footer
          className={`tcd-taskbar ${
            isBranchB && peelStage >= 2 ? 'peel-drop-2' : ''
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className={`tcd-start-btn ${startMenuOpen ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playKeyClick();
              setStartMenuOpen((prev) => !prev);
            }}
          >
            {isCheerfulAct3
              ? lang === 'zh'
                ? '☀ 开始'
                : '☀ Start'
              : lang === 'zh'
              ? '■ 程序'
              : '■ Start'}
          </button>

          <div className="tcd-task-tabs">
            {openWindowList.map((win) => (
              <button
                key={win.id}
                type="button"
                className={`tcd-task-tab ${
                  activeApp === win.id ? 'active' : ''
                }`}
                onClick={() => openOrFocusApp(win.id)}
              >
                {getWindowTitle(win.id)}
              </button>
            ))}
          </div>

          <div className="tcd-archive-notice" role="status">
            {visibleNotice ? ARCHIVE_NOTICES[visibleNotice.kind][lang] : null}
          </div>
          <div className="tcd-task-tray">
            <span
              className="os-corrupted-id"
              title={lang === 'zh' ? '当前操作员' : 'Active Operator'}
            >
              {isClinical ? (lang === 'zh' ? '核验暂停' : 'VERIFY SUSPENDED') : isCheerfulAct3 ? 'POLY ☀' : '████'}
            </span>
            <button
              type="button"
              className="tcd-tray-btn"
              onClick={() => {
                soundEngine.playKeyClick();
                onToggleLang();
              }}
              title={lang === 'zh' ? '切换语言' : 'Switch Language'}
            >
              {lang === 'zh' ? '中文' : 'EN'}
            </button>
            <span className="tcd-tray-clock">
              {canDriftClock && clockDrift === 'SHIFT 1095' ? clockDrift : (
                <>
                  {lang === 'zh' ? '2583年11月13日' : 'Nov 13, 2583'}{' '}
                  {canDriftClock && clockDrift ? clockDrift : clockText}
                </>
              )}
            </span>
          </div>
        </footer>
      </div>

      {/* Simulated Stage 1 Boss BSOD & Reboot Overlay (strict single-language) */}
      {stgCrashPhase === 'bsod' && (
        <div className="crt-bsod-overlay" data-testid="crt-bsod-overlay">
          {lang === 'zh' ? (
            <>
              <div className="crt-bsod-header">系统严重异常</div>
              <p>图形子系统在内存地址 0028:C0011E36 处发生不可恢复的冲突。</p>
              <p>异常进程已强制终止，未登记的娱乐程序映像已从磁盘索引中移除。</p>
              <p>正在转储核心状态并重新启动终端……</p>
            </>
          ) : (
            <>
              <div className="crt-bsod-header">SYSTEM FATAL EXCEPTION</div>
              <p>An unrecoverable conflict occurred in graphics subsystem at 0028:C0011E36.</p>
              <p>Unregistered entertainment binary has been terminated and purged from disk index.</p>
              <p>Dumping system state and restarting terminal...</p>
            </>
          )}
        </div>
      )}

      {stgCrashPhase === 'reboot' && (
        <div className="crt-reboot-overlay" data-testid="crt-reboot-overlay">
          {lang === 'zh' ? (
            <>
              <div>综合档案更正署 · 终端自检程序</div>
              <div>基本内存校验……通过</div>
              <div>挂载地下二层归档卷……通过</div>
              <div>恢复操作员 ████ 会话……</div>
            </>
          ) : (
            <>
              <div>ARCHIVE CORRECTION BUREAU · TERMINAL SELF-TEST</div>
              <div>BASE MEMORY CHECK... OK</div>
              <div>MOUNTING SUB-LEVEL 2 ARCHIVE... OK</div>
              <div>RESTORING OPERATOR ████ SESSION...</div>
            </>
          )}
        </div>
      )}
    </div>
  );
});

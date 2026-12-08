import { horrorEventEngine } from '../../utils/horrorEventEngine';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getCampaignScript } from '../../data/campaignScript';
import { getV5Script } from '../../data/v5EndingsAndSetpieces';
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

function PolyIntervention({ lang, route, canShow }: {
  lang: Language;
  route: 'A' | 'B';
  canShow: boolean;
}) {
  const script = getV5Script(lang).setpieces.s3PolyIntervention;
  const branch = route === 'A' ? script.routeA : script.routeB;
  const [open, setOpen] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [responding, setResponding] = useState(false);
  const step = branch.steps[stepIndex];
  const visible = open && canShow;
  const anchorRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!visible) return;
    const collapse = (event: PointerEvent) => {
      if (event.target instanceof Node && !anchorRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', collapse, true);
    return () => document.removeEventListener('pointerdown', collapse, true);
  }, [visible]);

  const dismiss = () => {
    soundEngine.playKeyClick();
    setOpen(false);
    trayRef.current?.focus();
  };

  const advance = () => {
    soundEngine.playKeyClick();
    setResponding(false);
    setStepIndex(stepIndex + 1);
  };

  return (
    <div className="os-v5-poly-tray" ref={anchorRef}>
      <button ref={trayRef} type="button" className="tcd-tray-btn" aria-expanded={visible}
        aria-controls={visible ? 'v5-poly-popup' : undefined} onClick={() => {
          soundEngine.playKeyClick();
          setOpen(!open);
        }}>
        {script.assistantName}
      </button>
      {visible && (
        <section id="v5-poly-popup" className="os-v5-poly" aria-labelledby="v5-poly-title"
          data-testid="v5-poly-intervention" data-route={route} data-step={stepIndex + 1}>
          <header>
            <strong id="v5-poly-title">{branch.windowTitle}</strong>
            <button type="button" className="os-retro-btn" onClick={dismiss}>×</button>
          </header>
          <div className="os-v5-poly-content">
            <span className="os-v5-poly-icon" aria-hidden="true">
              {route === 'B' && <span className="os-v5-poly-petals" />}
              <span className="os-v5-poly-face"><i /><i />
                {route === 'B' && stepIndex >= 1 && <><i /><i /></>}
              </span>
            </span>
            <div aria-live="polite">
              {step ? (
                responding ? <p>{step.responseText}</p> : <>
                  <strong>{step.greeting}</strong>
                  <p>{step.question}</p>
                </>
              ) : <p>{branch.closingToast}</p>}
            </div>
          </div>
          {step && (
            <footer>
              <button type="button" className="os-retro-btn" onClick={() => {
                if (responding) {
                  advance();
                } else {
                  soundEngine.playKeyClick();
                  setResponding(true);
                }
              }}>{responding ? '→' : step.buttonText}</button>
              {!responding && (
                <button type="button" className="os-retro-btn" onClick={() => {
                  if (stepIndex === branch.steps.length - 1) dismiss();
                  else advance();
                }}>⊘</button>
              )}
            </footer>
          )}
        </section>
      )}
    </div>
  );
}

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
  const [helper, setHelper] = useState(false);
  const [noDodged, setNoDodged] = useState(false);
  const [pendingDiscrepancy, setPendingDiscrepancy] = useState(false);
  const [sync, setSync] = useState<{ text: string; id: number } | null>(null);
  const [hauntedIcon, setHauntedIcon] = useState<{ id: OsAppId; label?: string } | null>(null);
  const iconTimer = useRef(0);
  const iconCooldown = useRef(0);

  useEffect(() => {
    let timer = 0;
    const unsubscribe = horrorEventEngine.subscribe(event => {
      if (event === 'discrepancy') setPendingDiscrepancy(true);
      if (event !== 'hijack') return;
      setHelper(true);
      setNoDodged(false);
      setSync({ id: performance.now(), text: '' });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setSync(current => current?.text ? current : null), 220);
    });
    return () => { unsubscribe(); window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!pendingDiscrepancy || !isScreenVisible || actStage !== 2) return;
    setSync({ id: performance.now(), text: lang === 'zh' ? '记录不一致' : 'RECORD DISCREPANCY' });
    const timer = window.setTimeout(() => { setSync(null); setPendingDiscrepancy(false); }, 1050);
    return () => { window.clearTimeout(timer); setSync(null); };
  }, [pendingDiscrepancy, isScreenVisible, actStage, lang]);

  useEffect(() => () => window.clearTimeout(iconTimer.current), []);
  const disturbIcon = (id: OsAppId) => {
    const now = performance.now();
    if (actStage < 2 || !isMonitorFocused || (id !== 'recycle' && id !== 'archivedb') ||
        now < iconCooldown.current || Math.random() >= .43) return;
    iconCooldown.current = now + 10500;
    const labels = lang === 'zh' ? ['别看', '留下', '304'] : ["DON'T LOOK", 'STAY', '304'];
    setHauntedIcon({ id, label: Math.random() < .5 ? labels[Math.floor(Math.random() * labels.length)] : undefined });
    iconTimer.current = window.setTimeout(() => setHauntedIcon(null), 650);
  };
  const windowAnomaly = () => {
    if (isMonitorFocused && actStage === 2 && !helper) horrorEventEngine.trigger('hijack', actStage, { chance: .24 });
  };
  const isAct4DarkMode = isEffectiveLensBroken && actStage >= 4;
  const showCorruptedBadge =
    isAct4DarkMode && !(endingChoice === 'A' && endingARedacted.length >= 2);

  // Four-Stage Visual Palette Progression:
  // Act 1 (or restored Branch A) -> Authentic 1990s Win 3.1 Teal (#008080)
  // Act 2 -> Pony Island Subversive Bleed (#133336 + scratched tally marks + RGB icon shift)
  // Act 3 -> Clean, Sunny, Wholesome Model-Office Desktop
  // Act 4 -> Dark Crimson Interrogation Desktop (AUDIT_302.EXE)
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
      {(isClinical || isCheerfulAct3) && <div className="crt-phosphor-ghost" aria-hidden="true">
        {isClinical ? '302-47 // DO NOT VERIFY' : 'WELCOME HOME · 302'}
      </div>}
      {sync && <div key={sync.id} className="crt-sync-twitch" aria-hidden="true">{sync.text}</div>}
      {actStage >= 2 && actStage <= 3 && <div className={`crt-surface ${isCheerfulAct3 ? 'dew' : 'etched'}`} aria-hidden="true">
        {!isCheerfulAct3 && <svg viewBox="0 0 1024 604" preserveAspectRatio="none">
          {[0, 1, 2, 3, 4].map(i => <path key={i} transform={`translate(${943 + (i % 2) * 5} ${66 + i * 38}) rotate(${i % 3 - 2})`}
            d="M0 0l1 24 M8 -1l1 26 M16 0v24 M24 1l1 24 M-4 23L29 2" />)}
        </svg>}
      </div>}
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
        className={`tcd-os-workspace ${
          isBranchB && peelStage >= 3 ? 'shell-unmounted' : ''
        }`}
      >
        {/* ACT 3: Clean, Sunny, Wholesome Model-Office Clouds, Rainbow & Cheerful Sun */}
        {isCheerfulAct3 && (
          <svg
            className="os-wallpaper-svg os-act3-fairytale-bg"
            viewBox="0 0 1024 570"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <g id="wallpaper-daisy">
                {[0, 60, 120, 180, 240, 300].map(angle => <ellipse key={angle} cy="-9" rx="4.5" ry="6" fill="#fffcdf" transform={`rotate(${angle})`} />)}
                <circle r="5" fill="#e0a649" />
              </g>
            </defs>
            {[[203, 255], [350, 117], [655, 208], [868, 358], [527, 415], [964, 248]].map(([x, y], i) =>
              <use key={i} href="#wallpaper-daisy" x={x} y={y} opacity=".75" />)}
            {/* Sunny Pastel Rainbow Arch */}
            <path
              d="M 140 570 A 420 390 0 0 1 980 570"
              fill="none"
              stroke="rgba(130, 212, 255, 0.36)"
              strokeWidth="26"
            />
            <path
              d="M 166 570 A 394 364 0 0 1 954 570"
              fill="none"
              stroke="rgba(255, 224, 118, 0.44)"
              strokeWidth="26"
            />
            <path
              d="M 192 570 A 368 338 0 0 1 928 570"
              fill="none"
              stroke="rgba(255, 198, 222, 0.32)"
              strokeWidth="26"
            />

            {/* Smiling Sunshine Badge (positioned neatly below top-right stage bar) */}
            <g transform="translate(840, 128)">
              <circle cx="0" cy="0" r="40" fill="#ffe66d" stroke="#f0a830" strokeWidth="4" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <rect
                  key={deg}
                  x="-5"
                  y="-60"
                  width="10"
                  height="13"
                  fill="#ffcf4d"
                  transform={`rotate(${deg})`}
                />
              ))}
              {/* Cheerful eyes, rosy cheeks & friendly smile */}
              <rect x="-15" y="-12" width="7" height="7" fill="#3a2810" />
              <rect x="8" y="-12" width="7" height="7" fill="#3a2810" />
              <circle cx="-21" cy="4" r="5" fill="#ff9bb5" opacity="0.7" />
              <circle cx="21" cy="4" r="5" fill="#ff9bb5" opacity="0.7" />
              <path
                d="M -16 6 Q 0 22 16 6"
                fill="none"
                stroke="#3a2810"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>

            {/* Fluffy Pixel-Art Clouds */}
            {[
              [220, 90, 1],
              [540, 62, 0.85],
              [780, 445, 1.1],
              [290, 470, 0.9],
            ].map(([cx, cy, sc], idx) => (
              <g
                key={`cloud-${idx}`}
                transform={`translate(${cx}, ${cy}) scale(${sc})`}
                fill="#ffffff"
                opacity="0.88"
              >
                <rect x="0" y="16" width="110" height="24" />
                <rect x="16" y="4" width="76" height="20" />
                <rect x="32" y="-6" width="42" height="14" />
              </g>
            ))}

            {/* Cheerful Sunshine Sparkles */}
            {[
              [140, 220],
              [935, 225],
              [950, 345],
              [180, 390],
            ].map(([sx, sy], idx) => (
              <text
                key={`sparkle-${idx}`}
                x={sx}
                y={sy}
                fill="#f0a830"
                fontSize="20"
                fontFamily="monospace"
                opacity="0.85"
              >
                {idx % 2 === 0 ? '★' : '✦'}
              </text>
            ))}
          </svg>
        )}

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
                  ? '☀ 综合档案更正署 · 示范工作站 ☀'
                  : '☀ ARCHIVE CORRECTION BUREAU · MODEL STATION ☀'}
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
              onPointerEnter={() => disturbIcon(icon.id)}
              className={`tcd-desktop-icon ${
                selectedIcon === icon.id ? 'icon-selected' : ''
              } ${icon.id === 'audit' ? 'icon-alert' : ''} ${hauntedIcon?.id === icon.id && !hauntedIcon.label ? 'icon-reluctant' : ''}`}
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
                {(hauntedIcon?.id === icon.id && hauntedIcon.label) || (lang === 'zh' ? icon.labelZh : icon.labelEn)}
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
            onClose={() => { closeApp(win.id); windowAnomaly(); }}
            onDragEnd={windowAnomaly}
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
                routeBias={endingChoice ?? 'neutral'}
                isActive={activeApp === 'pony' && isMonitorFocused}
                onTriggerBossCrash={handleTriggerStgCrash}
              />
            )}
            {win.id === 'fable' && (
              <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: '#0e1110' }}>
                <div style={{ display: 'flex', gap: 6, padding: '4px 8px', background: '#1c241e', borderBottom: '1px solid #3c4a3e', flexWrap: 'wrap' }}>
                  {getFableList().map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`os-retro-btn ${activeFableId === f.id ? 'active' : ''}`}
                      data-testid={`fable-tab-${f.id}`}
                      onClick={() => {
                        soundEngine.playKeyClick();
                        setActiveFableId(f.id);
                      }}
                    >
                      {getFableTitle(f, lang)}
                    </button>
                  ))}
                </div>
                <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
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

        {actStage === 2 && helper && peelStage === 0 && <section className="os-horror-helper" role="dialog" aria-labelledby="horror-helper-title"
          onClick={event => event.stopPropagation()}>
          <header>
            <strong id="horror-helper-title">{lang === 'zh' ? '一致性已恢复' : 'Consistency Restored'}</strong>
            <button type="button" aria-label={lang === 'zh' ? '关闭' : 'Close'} onClick={() => setHelper(false)}>×</button>
          </header>
          <p>{lang === 'zh' ? '请勿离开 302 号座椅。' : 'Please do not leave Chair #302.'}</p>
          <footer>
            <button type="button" className="os-retro-btn" onClick={() => setHelper(false)}>{lang === 'zh' ? '确定' : 'OK'}</button>
            <button type="button" className={`os-retro-btn ${noDodged ? 'helper-dodged' : ''}`}
              onPointerEnter={() => setNoDodged(true)} onClick={() => setHelper(false)}>{lang === 'zh' ? '否' : 'No'}</button>
          </footer>
        </section>}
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

          <div className="tcd-task-tray">
            {actStage >= 3 && (
              <PolyIntervention key={route ?? 'A'} lang={lang} route={route ?? 'A'}
                canShow={isMonitorFocused && isScreenVisible && !startMenuOpen && activeApp !== 'audit' && peelStage < 2} />
            )}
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
              {lang === 'zh'
                ? `2583年11月13日 ${clockText}`
                : `Nov 13, 2583 ${clockText}`}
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

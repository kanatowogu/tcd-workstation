import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChapterCompleteOverlay } from './components/ChapterCompleteOverlay';
import { ConsumeOverlay } from './components/ConsumeOverlay';
import { DeskScene } from './components/DeskScene';
import { PenBadgeScreenState } from './components/DeskWorkbench3D';
import { OverheadDeskView } from './components/OverheadDeskView';
import { PocketBar, PocketContextAction } from './components/PocketBar';
import { TcdOsDesktop } from './components/os/TcdOsDesktop';
import { SubtitleHUD } from './components/SubtitleHUD';
import { TRANSFERABLE_ITEMS_CATALOG } from './data/bureaucraticDocs';
import { evaluateDossierSubmission } from './data/chapter01Dossiers';
import { getNarrativeBundle } from './data/narrativeAssets';
import {
  ActStage,
  AuditOptionId,
  Ch01DocId,
  ConsumableItemId,
  CorrectionTagCategory,
  DeskFileId,
  DeskPropItemId,
  DeskSurfaceItemId,
  EndingARedactId,
  FocusTarget,
  GameState,
  Language,
  PocketInventoryEntry,
  PocketItemId,
  RedactionStroke,
  TransferableItemId,
  V2PropId,
} from './types';
import { soundEngine } from './utils/soundEngine';

const DRAWER_PASSCODES: Record<1 | 2, number[]> = {
  1: [2, 8, 4, 7],
  2: [0, 4, 5, 1],
};

const isDeskPropItem = (id: TransferableItemId): id is DeskPropItemId =>
  id === 'prop_stamp';

const isPocketItem = (id: TransferableItemId): id is PocketItemId =>
  id === 'prop_cassette' ||
  id === 'prop_photo_scrap' ||
  id === 'prop_magnifier' ||
  id === 'item_biscuits' ||
  id === 'item_mints' ||
  id === 'item_coffee';

function addToPocket(
  inv: PocketInventoryEntry[],
  id: PocketItemId,
  qty: number
): PocketInventoryEntry[] {
  const existing = inv.find((e) => e.id === id);
  if (existing) {
    return inv.map((e) => (e.id === id ? { ...e, count: e.count + qty } : e));
  }
  return [...inv, { id, count: qty }];
}

function removeFromPocket(
  inv: PocketInventoryEntry[],
  id: PocketItemId,
  qty = 1
): PocketInventoryEntry[] {
  return inv
    .map((e) => (e.id === id ? { ...e, count: e.count - qty } : e))
    .filter((e) => e.count > 0);
}

const INITIAL_GAME_STATE: GameState = {
  actStage: 1,
  isPhase2Doubt: false,
  lensBroken: false,
  resignationRejected: false,
  endingChoice: null,
  endingARedacted: [],
  endingBSelection: null,
  peelStage: 0,

  complianceScore: 0,
  awarenessScore: 0,
  shiftNoticeAcknowledged: false,
  discoveredAnomalies: [],

  inspectedProps: [],
  phase2PropsInspected: [],
  phase3PropsInspected: [],

  drawerLocks: [false, true, true],
  unlockedDrawers: [0],
  openDrawers: [false, false, false],
  isTapePlaying: false,
  activeDeskFiles: ['manual', 'file01', 'file02', 'file03'],
  drawerContents: [['prop_magnifier', 'prop_cassette'], ['file05'], []],
  deskPropItems: [],
  pocketItems: [],
  tapeCassetteInserted: false,
  redactedDocTargets: [],

  lastResignQuoteIndex: -1,
  lastIdleBanterIndex: -1,

  // Chapter 01 Vertical Slice State
  pocketInventory: [],
  hasAcquiredPocketItem: false,
  magnifierOnDesk: false,
  magnifierDeskPos: { x: 430, y: 270 },
  deskBiscuitsCount: 6,
  deskLayout: {
    arthur_note: { x: 64, y: 42, zIndex: 4, rot: 0 },
    family_photo: { x: 64, y: 214, zIndex: 5, rot: 0 },
    desk_biscuits: { x: 64, y: 424, zIndex: 6, rot: 0 },
    ref101: { x: 286, y: 48, zIndex: 7, rot: 0 },
    ref102: { x: 306, y: 368, zIndex: 6, rot: 0 },
    d103: { x: 660, y: 120, zIndex: 8, rot: 0 },
    d102: { x: 632, y: 84, zIndex: 9, rot: 0 },
    d101: { x: 604, y: 48, zIndex: 10, rot: 0 },
  },
  redactionHistory: { d101: [], d102: [], d103: [] },
  lastMarkedDocId: null,
  tagCards: [],
  dossiers: {
    d101: { status: 'pending', attempts: 0, feedbackSlip: null },
    d102: { status: 'pending', attempts: 0, feedbackSlip: null },
    d103: { status: 'pending', attempts: 0, feedbackSlip: null },
  },
  workCredits: 0,
  cumulativeErrors: 0,
  discretionaryArthurRemark: 'undecided',
  activeChuteOp: null,
  cassettePlayed: false,
  stgCrashedAndRemoved: false,
  ch01Completed: false,
  ch01ModalOpen: false,
};

type InnerVoiceState =
  | { kind: 'wakeup' }
  | { kind: 'idle_banter'; index: number }
  | { kind: 'monitor_hint' }
  | { kind: 'desk_file_phase2'; fileId: DeskFileId }
  | { kind: 'custom'; textZh: string; textEn: string; sourceZh: string; sourceEn: string }
  | { kind: 'direct'; text: string; source: string }
  | { kind: 'prop'; id: V2PropId; stage: 1 | 2 | 3; lineIndex: number }
  | { kind: 'resign'; stage: 0 | 1 | 2; index: number }
  | { kind: 'longpress_stage'; stage: 'pct25' | 'pct55' | 'pct75_rebound' }
  | { kind: 'rejected' }
  | { kind: 'endingA_step'; id: EndingARedactId }
  | { kind: 'endingA_final' }
  | { kind: 'endingB_final' };

const BRIGHTNESS_STORAGE_KEY = 'tcd_scene_brightness';
const DEFAULT_BRIGHTNESS = 1.2;

function loadInitialBrightness(): number {
  try {
    const raw = window.localStorage.getItem(BRIGHTNESS_STORAGE_KEY);
    if (raw === null) return DEFAULT_BRIGHTNESS;
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_BRIGHTNESS;
    return Math.min(2.0, Math.max(0.5, parsed));
  } catch {
    return DEFAULT_BRIGHTNESS;
  }
}

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('zh');
  const [brightness, setBrightness] = useState<number>(loadInitialBrightness);
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);
  const [focusTarget, setFocusTarget] = useState<FocusTarget>('none');
  const [voiceState, setVoiceState] = useState<InnerVoiceState>({ kind: 'wakeup' });
  const [subtitleLagging, setSubtitleLagging] = useState(false);
  const [lastInteractionTick, setLastInteractionTick] = useState<number>(0);

  const [propClickCounts, setPropClickCounts] = useState<Record<V2PropId, number>>({
    prop_glass: 0,
    prop_lunchbox: 0,
    prop_mug: 0,
    polaroid: 0,
  });

  const [isDeskLampOn, setIsDeskLampOn] = useState<boolean>(true);
  const [hoveredPropLabel, setHoveredPropLabel] = useState<string | null>(null);
  const [markerMode, setMarkerMode] = useState<boolean>(false);
  const [penBadge, setPenBadge] = useState<PenBadgeScreenState>({
    visible: false,
    x: 0,
    y: 0,
  });
  const [tapeInsertTrigger, setTapeInsertTrigger] = useState<number>(0);
  const [dialDigits, setDialDigits] = useState<Record<1 | 2, number[]>>({
    1: [0, 0, 0, 0],
    2: [0, 0, 0, 0],
  });
  const [blinkCut, setBlinkCut] = useState<boolean>(false);
  const [consumingItem, setConsumingItem] = useState<ConsumableItemId | null>(null);
  const [transferToast, setTransferToast] = useState<string | null>(null);

  const screenOverlayRef = useRef<HTMLDivElement>(null);
  const worldDropHandlerRef = useRef<
    ((itemId: PocketItemId, clientX: number, clientY: number) => void) | null
  >(null);
  const peelTimersRef = useRef<number[]>([]);
  const cassetteTimersRef = useRef<number[]>([]);
  const chuteTimerRef = useRef<number | null>(null);
  const consumeTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setTransferToast(msg);
    toastTimerRef.current = window.setTimeout(() => setTransferToast(null), 1800);
  }, []);

  const bundle = getNarrativeBundle(lang);
  const { v2_2_3, v2_4_5 } = bundle;

  // Derived explicit narrative flags
  const isEndingAFullyRestored =
    gameState.endingChoice === 'A' && gameState.endingARedacted.length === 3;
  const isEffectiveLensBroken =
    (gameState.lensBroken || gameState.actStage >= 3) && !isEndingAFullyRestored;
  const isPhase2Doubt =
    !isEffectiveLensBroken &&
    (gameState.isPhase2Doubt || gameState.actStage === 2);

  const bumpInteraction = useCallback(() => {
    setLastInteractionTick((t) => t + 1);
  }, []);

  const toggleLanguage = useCallback(() => {
    bumpInteraction();
    setLang((prev) => (prev === 'zh' ? 'en' : 'zh'));
  }, [bumpInteraction]);

  // Persist scene brightness
  useEffect(() => {
    try {
      window.localStorage.setItem(BRIGHTNESS_STORAGE_KEY, brightness.toFixed(2));
    } catch {
      // ignore storage errors
    }
  }, [brightness]);

  // Clear world prop hover preview when entering focused inspection (except top-down drawers)
  useEffect(() => {
    if (
      focusTarget !== 'none' &&
      focusTarget !== 'drawer_0' &&
      focusTarget !== 'drawer_1' &&
      focusTarget !== 'drawer_2'
    ) {
      setHoveredPropLabel(null);
    }
  }, [focusTarget]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      peelTimersRef.current.forEach((t) => window.clearTimeout(t));
      cassetteTimersRef.current.forEach((t) => window.clearTimeout(t));
      if (chuteTimerRef.current) window.clearTimeout(chuteTimerRef.current);
      if (consumeTimerRef.current) window.clearTimeout(consumeTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      soundEngine.stopCassetteAudio();
    };
  }, []);

  // Developer Stage Switcher (Jump directly to Act 1 / 2 / 3 / 4)
  const handleJumpActStage = useCallback(
    (stage: ActStage) => {
      bumpInteraction();
      peelTimersRef.current.forEach((t) => window.clearTimeout(t));
      peelTimersRef.current = [];

      if (stage >= 3) {
        soundEngine.playLensBreak();
      } else {
        soundEngine.playKeyClick();
      }

      setGameState((prev) => ({
        ...prev,
        actStage: stage,
        isPhase2Doubt: stage === 2,
        lensBroken: stage >= 3,
        resignationRejected: stage === 4 ? true : false,
        endingChoice: null,
        endingARedacted: [],
        endingBSelection: null,
        peelStage: 0,
      }));

      if (stage === 4) {
        setFocusTarget('monitor');
      }

      setVoiceState({
        kind: 'custom',
        textZh:
          stage === 1
            ? '已切换至第一幕：常规夜班值守。点击 CRT 显示器进入 TCD-OS。'
            : stage === 2
            ? '已切换至第二幕：文档异变与配件异常已激活。'
            : stage === 3
            ? '已切换至第三幕：认知滤镜碎裂，迪斯科彩灯与童话桌面已激活。'
            : '已切换至第四幕：AUDIT_302.EXE 强制身份核验已启动。',
        textEn:
          stage === 1
            ? 'Switched to Act 1: Routine Night Shift. Click CRT to enter TCD-OS.'
            : stage === 2
            ? 'Switched to Act 2: Subtle document drift & accessories anomalies active.'
            : stage === 3
            ? 'Switched to Act 3: Lens shattered — disco lights & pastel desktop active.'
            : 'Switched to Act 4: AUDIT_302.EXE mandatory identity interrogation active.',
        sourceZh: `DEV // ACT 0${stage}`,
        sourceEn: `DEV // ACT 0${stage}`,
      });
    },
    [bumpInteraction]
  );

  // Global Keyboard Shortcuts: Layered ESC exit & Alt+1..4 for Dev Stage Switcher
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (focusTarget !== 'none') {
          e.preventDefault();
          setMarkerMode(false);
          setPenBadge({ visible: false, x: 0, y: 0 });
          if (
            focusTarget === 'drawer_0' ||
            focusTarget === 'drawer_1' ||
            focusTarget === 'drawer_2'
          ) {
            soundEngine.playDrawerSlide(false);
            setGameState((prev) => ({ ...prev, openDrawers: [false, false, false] }));
          } else {
            soundEngine.playPaperRustle();
          }
          setFocusTarget('none');
          return;
        }
        if (gameState.openDrawers.some(Boolean)) {
          e.preventDefault();
          soundEngine.playDrawerSlide(false);
          setGameState((prev) => ({ ...prev, openDrawers: [false, false, false] }));
          return;
        }
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === '1') {
          e.preventDefault();
          handleJumpActStage(1);
        } else if (e.key === '2') {
          e.preventDefault();
          handleJumpActStage(2);
        } else if (e.key === '3') {
          e.preventDefault();
          handleJumpActStage(3);
        } else if (e.key === '4') {
          e.preventDefault();
          handleJumpActStage(4);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusTarget, gameState.openDrawers, handleJumpActStage]);

  // Idle Banter Timer (25–35s of inactivity when resting on desk)
  useEffect(() => {
    if (isEffectiveLensBroken || focusTarget !== 'none') {
      return;
    }

    const delayMs = 25000 + Math.floor(Math.random() * 10000);
    const timer = window.setTimeout(() => {
      const pool = v2_2_3.asset1.randomIdleBanter;
      const candidates = pool
        .map((_, idx) => idx)
        .filter((idx) => idx !== gameState.lastIdleBanterIndex);
      const chosenIndex =
        candidates[Math.floor(Math.random() * candidates.length)] ?? 0;

      setGameState((prev) => ({
        ...prev,
        lastIdleBanterIndex: chosenIndex,
      }));
      setVoiceState({ kind: 'idle_banter', index: chosenIndex });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    lastInteractionTick,
    gameState.lastIdleBanterIndex,
    isEffectiveLensBroken,
    focusTarget,
    v2_2_3.asset1.randomIdleBanter,
  ]);

  // Resolve localized single-line subtitle text & source tag
  const resolveInnerVoice = (): { text: string; source: string } => {
    const a1 = v2_2_3.asset1;

    switch (voiceState.kind) {
      case 'wakeup':
        return {
          text:
            lang === 'zh'
              ? '又是地下 B 区的夜班。看看桌面上的便签和卷宗，或者点一下显示器。'
              : 'Another night shift in Sector B. Check the notes and dossiers on the desk, or focus the CRT.',
          source: lang === 'zh' ? '工位 #302' : 'DESK #302',
        };
      case 'monitor_hint':
        return {
          text:
            lang === 'zh'
              ? '点击 CRT 显示器屏幕即可拉近进入 TCD-OS v1.84 工作站。'
              : 'Click the CRT monitor screen to zoom into TCD-OS v1.84.',
          source: lang === 'zh' ? 'TCD-OS v1.84' : 'TCD-OS v1.84',
        };
      case 'desk_file_phase2':
        return {
          text:
            lang === 'zh'
              ? `纸质卷宗（${voiceState.fileId.toUpperCase()}）将在实体工作台阶段展开核验，先点击电脑查看内网与日常文档。`
              : `Physical dossier (${voiceState.fileId.toUpperCase()}) belongs on the desk workbench—click the CRT monitor first.`,
          source: lang === 'zh' ? '桌面卷宗' : 'DESK DOSSIER',
        };
      case 'idle_banter':
        return {
          text: a1.randomIdleBanter[voiceState.index] ?? a1.randomIdleBanter[0],
          source: lang === 'zh' ? '工位随想' : 'IDLE THOUGHT',
        };
      case 'custom':
        return {
          text: lang === 'zh' ? voiceState.textZh : voiceState.textEn,
          source: lang === 'zh' ? voiceState.sourceZh : voiceState.sourceEn,
        };
      case 'direct':
        return {
          text: voiceState.text,
          source: voiceState.source,
        };
      case 'prop': {
        const propItem =
          v2_4_5.asset4_props.find((p) => p.id === voiceState.id) ??
          v2_4_5.asset4_props[0];
        if (voiceState.stage === 3) {
          const lines = propItem.phase3_disco.subtitleLines;
          return {
            text: lines[voiceState.lineIndex % lines.length],
            source: propItem.phase3_disco.corruptedSourceTag,
          };
        }
        if (voiceState.stage === 2) {
          return {
            text: propItem.phase2_doubt.subtitle,
            source: propItem.title,
          };
        }
        const lines = propItem.phase1_routine.subtitleLines;
        return {
          text: lines[voiceState.lineIndex % lines.length],
          source: propItem.title,
        };
      }
      case 'resign': {
        const pool =
          voiceState.stage === 0
            ? v2_4_5.asset5_resignation.stage0_mundane
            : voiceState.stage === 1
            ? v2_4_5.asset5_resignation.stage1_deflection
            : v2_4_5.asset5_resignation.stage2_viscous;
        return {
          text: pool[voiceState.index] ?? pool[0],
          source: lang === 'zh' ? '人事自助' : 'HR PORTAL',
        };
      }
      case 'longpress_stage':
        return {
          text: v2_4_5.asset5_resignation.longPressStages[voiceState.stage],
          source: lang === 'zh' ? '注销阻力' : 'TERMINATION LOCK',
        };
      case 'rejected':
        return {
          text: v2_4_5.asset5_resignation.protagonistRealization,
          source: 'ERR_CABINET_LOCK',
        };
      case 'endingA_step': {
        const found = v2_4_5.asset6_endings.endingA.activeRedactionLines.find(
          (l) => l.id === voiceState.id
        );
        return {
          text: found?.onRedactSubtitle ?? '',
          source: lang === 'zh' ? '协议 A // 修复' : 'PROTOCOL A // CONTAIN',
        };
      }
      case 'endingA_final':
        return {
          text: v2_4_5.asset6_endings.endingA.finalSubtitle,
          source: lang === 'zh' ? 'DAY 1,096 // #302' : 'DAY 1,096 // #302',
        };
      case 'endingB_final':
        return {
          text: v2_4_5.asset6_endings.endingB.finalSubtitle,
          source: 'CABINET_03_MERGER',
        };
    }
  };

  const { text: innerVoiceText, source: innerVoiceSource } = resolveInnerVoice();

  // Dual-Track Agency Helpers (idempotent per key)
  const handleDiscoverAnomaly = useCallback(
    (key: string, subtitle?: string) => {
      bumpInteraction();
      setGameState((prev) => {
        if (prev.discoveredAnomalies.includes(key)) return prev;
        return {
          ...prev,
          awarenessScore: prev.awarenessScore + 1,
          discoveredAnomalies: [...prev.discoveredAnomalies, key],
        };
      });
      if (subtitle) {
        setVoiceState({
          kind: 'direct',
          text: subtitle,
          source: lang === 'zh' ? '系统异常' : 'ANOMALY',
        });
      }
    },
    [bumpInteraction, lang]
  );

  const handleBumpCompliance = useCallback(
    (key: string, amount = 1) => {
      bumpInteraction();
      setGameState((prev) => {
        if (prev.discoveredAnomalies.includes(key)) return prev;
        return {
          ...prev,
          complianceScore: prev.complianceScore + amount,
          discoveredAnomalies: [...prev.discoveredAnomalies, key],
        };
      });
    },
    [bumpInteraction]
  );

  // Institutional Green 3-Tier Cabinet Drawer Handlers (Top-Down 3D Inspection)
  const handleToggleDrawer = useCallback(
    (index: 0 | 1 | 2) => {
      bumpInteraction();
      if (gameState.drawerLocks[index]) return;
      const nextOpen = !gameState.openDrawers[index];
      soundEngine.playDrawerSlide(nextOpen);
      setGameState((prev) => {
        const nextArr: [boolean, boolean, boolean] = [false, false, false];
        nextArr[index] = nextOpen;
        return { ...prev, openDrawers: nextArr };
      });
      setFocusTarget(
        nextOpen
          ? ((`drawer_${index}` as FocusTarget))
          : 'none'
      );
      const drawerNamesZh = ['上层抽屉', '中层抽屉', '底层抽屉'];
      const drawerNamesEn = ['Top Drawer', 'Middle Drawer', 'Bottom Drawer'];
      setVoiceState({
        kind: 'custom',
        textZh: nextOpen ? `拉开了${drawerNamesZh[index]}。` : `推回了${drawerNamesZh[index]}。`,
        textEn: nextOpen ? `Opened ${drawerNamesEn[index]}.` : `Closed ${drawerNamesEn[index]}.`,
        sourceZh: drawerNamesZh[index],
        sourceEn: drawerNamesEn[index],
      });
    },
    [bumpInteraction, gameState.drawerLocks, gameState.openDrawers]
  );

  const handleFocusLock = useCallback(
    (index: 1 | 2) => {
      bumpInteraction();
      soundEngine.playLockRattle();
      if (index === 2) {
        setVoiceState({
          kind: 'custom',
          textZh: '底层抽屉已封存，不在今晚值守范围内。',
          textEn: "The bottom drawer is sealed off — outside tonight's shift scope.",
          sourceZh: '档案柜',
          sourceEn: 'CABINET',
        });
        return;
      }
      setGameState((prev) => ({
        ...prev,
        openDrawers: [false, false, false],
      }));
      setFocusTarget('lock_drawer_1');
      setVoiceState({
        kind: 'custom',
        textZh: '黄铜四位密码锁。',
        textEn: '4-dial brass padlock.',
        sourceZh: '黄铜密码锁',
        sourceEn: 'Brass Padlock',
      });
    },
    [bumpInteraction]
  );

  const handleCommitDialDigit = useCallback(
    (drawerIdx: 1 | 2, wheelIdx: number, digit: number) => {
      bumpInteraction();
      setDialDigits((prev) => {
        const next = [...prev[drawerIdx]];
        next[wheelIdx] = digit;
        return { ...prev, [drawerIdx]: next };
      });
    },
    [bumpInteraction]
  );

  const handleUnlockComplete = useCallback(
    (drawerIdx: 1 | 2) => {
      bumpInteraction();
      const drawerNamesZh = ['上层抽屉', '中层抽屉', '底层抽屉'];
      const drawerNamesEn = ['Top Drawer', 'Middle Drawer', 'Bottom Drawer'];
      setGameState((prev) => {
        const nextLocks = [...prev.drawerLocks] as [boolean, boolean, boolean];
        nextLocks[drawerIdx] = false;
        const nextUnlocked = prev.unlockedDrawers.includes(drawerIdx)
          ? prev.unlockedDrawers
          : [...prev.unlockedDrawers, drawerIdx];
        const nextOpen: [boolean, boolean, boolean] = [false, false, false];
        nextOpen[drawerIdx] = true;
        return {
          ...prev,
          drawerLocks: nextLocks,
          unlockedDrawers: nextUnlocked,
          openDrawers: nextOpen,
          ch01Completed: drawerIdx === 1 ? true : prev.ch01Completed,
        };
      });
      soundEngine.playDrawerSlide(true);
      setFocusTarget(`drawer_${drawerIdx}` as FocusTarget);
      setVoiceState({
        kind: 'custom',
        textZh: `${drawerNamesZh[drawerIdx]}的挂锁落在了地上。`,
        textEn: 'The padlock unlatched and fell beside the cabinet.',
        sourceZh: drawerNamesZh[drawerIdx],
        sourceEn: drawerNamesEn[drawerIdx],
      });
      if (drawerIdx === 1) {
        window.setTimeout(() => {
          setGameState((prev) => ({ ...prev, ch01ModalOpen: true }));
        }, 1250);
      }
    },
    [bumpInteraction]
  );

  const handleTakeOutFromDrawer = useCallback(
    (drawerIdx: 0 | 1 | 2, itemId: TransferableItemId) => {
      bumpInteraction();
      const meta = TRANSFERABLE_ITEMS_CATALOG[itemId];
      if (isDeskPropItem(itemId) || isPocketItem(itemId)) {
        soundEngine.playKeyClick();
      } else {
        soundEngine.playPaperRustle();
      }

      setGameState((prev) => {
        const nextContents = prev.drawerContents.map((list, idx) =>
          idx === drawerIdx ? list.filter((x) => x !== itemId) : list
        ) as [TransferableItemId[], TransferableItemId[], TransferableItemId[]];

        if (isPocketItem(itemId)) {
          return {
            ...prev,
            drawerContents: nextContents,
            pocketInventory: addToPocket(prev.pocketInventory, itemId, 1),
            hasAcquiredPocketItem: true,
          };
        }

        if (isDeskPropItem(itemId)) {
          const nextProps = prev.deskPropItems.includes(itemId)
            ? prev.deskPropItems
            : [...prev.deskPropItems, itemId];
          return {
            ...prev,
            drawerContents: nextContents,
            deskPropItems: nextProps,
          };
        }

        const nextFiles = prev.activeDeskFiles.includes(itemId)
          ? prev.activeDeskFiles
          : [...prev.activeDeskFiles, itemId];
        return {
          ...prev,
          drawerContents: nextContents,
          activeDeskFiles: nextFiles,
        };
      });

      showToast(
        lang === 'zh'
          ? `已放入随身口袋：${meta.titleZh}`
          : `Added to Pocket: ${meta.titleEn}`
      );
      setVoiceState({
        kind: 'custom',
        textZh: meta.descZh,
        textEn: meta.descEn,
        sourceZh: meta.titleZh,
        sourceEn: meta.titleEn,
      });
    },
    [bumpInteraction, lang, showToast]
  );

  const handleDropItemToWorld = useCallback(
    (itemId: PocketItemId, clientX: number, clientY: number) => {
      if (focusTarget === 'desk_docs') {
        if (itemId === 'prop_magnifier' && clientY > 110) {
          soundEngine.playKeyClick();
          setGameState((prev) => ({
            ...prev,
            pocketInventory: removeFromPocket(prev.pocketInventory, 'prop_magnifier', 1),
            magnifierOnDesk: true,
          }));
          showToast(lang === 'zh' ? '放大镜已放到桌面' : 'Magnifier placed on desk');
          return;
        }
        if (
          (itemId === 'item_biscuits' ||
            itemId === 'item_mints' ||
            itemId === 'item_coffee') &&
          clientY > 110
        ) {
          const kind =
            itemId === 'item_biscuits'
              ? 'biscuit'
              : itemId === 'item_mints'
              ? 'mint'
              : 'coffee';
          soundEngine.playConsume(kind);
          setGameState((prev) => ({
            ...prev,
            pocketInventory: removeFromPocket(prev.pocketInventory, itemId, 1),
          }));
          if (consumeTimerRef.current) window.clearTimeout(consumeTimerRef.current);
          setConsumingItem(itemId);
          consumeTimerRef.current = window.setTimeout(() => setConsumingItem(null), 1350);
          return;
        }
      }
      worldDropHandlerRef.current?.(itemId, clientX, clientY);
    },
    [focusTarget, lang, showToast]
  );

  const startCassettePlaybackSequence = useCallback(() => {
    cassetteTimersRef.current.forEach((t) => window.clearTimeout(t));
    cassetteTimersRef.current = [];
    soundEngine.startCassetteAudio();

    const lines =
      lang === 'zh'
        ? [
            '“……如果你在听这盘带子，说明你又把自己的事记混了。”',
            '“第二层抽屉里的东西别乱放，密码我按老习惯设的——”',
            '“前两位是她今年现在的岁数。去看看 1981 年那张生日照片算一算，今年已经是 1984 年十一月了。”',
            '“后两位，是你自己工号牌的最后两位数字。……记住，别再忘了。”',
          ]
        : [
            '"...If you are listening to this tape, you have started forgetting again."',
            '"I locked the second drawer using our usual rule—"',
            '"First two digits: her current age this year. Check the 1981 birthday photo—remember it is November 1984 now."',
            '"Last two digits: the final two numbers of your own employee ID. ...Do not forget again."',
          ];

    setVoiceState({
      kind: 'direct',
      text: lines[0],
      source: lang === 'zh' ? '磁带录音 // 1984' : 'CASSETTE // 1984',
    });

    [1, 2, 3].forEach((idx) => {
      const t = window.setTimeout(() => {
        setVoiceState({
          kind: 'direct',
          text: lines[idx],
          source: lang === 'zh' ? '磁带录音 // 1984' : 'CASSETTE // 1984',
        });
      }, idx * 4200);
      cassetteTimersRef.current.push(t);
    });

    const endT = window.setTimeout(() => {
      soundEngine.stopCassetteAudio();
      setGameState((prev) => ({ ...prev, isTapePlaying: false }));
    }, 17000);
    cassetteTimersRef.current.push(endT);
  }, [lang]);

  const handleDropCassetteOnDeck = useCallback(() => {
    bumpInteraction();
    setGameState((prev) => ({
      ...prev,
      pocketInventory: removeFromPocket(prev.pocketInventory, 'prop_cassette', 1),
      tapeCassetteInserted: true,
      cassettePlayed: true,
    }));
    setTapeInsertTrigger((t) => t + 1);
    showToast(lang === 'zh' ? '磁带已放入录音机' : 'Cassette inserted into deck');
  }, [bumpInteraction, lang, showToast]);

  const handleCassetteInsertComplete = useCallback(() => {
    soundEngine.playTapeMechanism(true);
    setGameState((prev) => ({
      ...prev,
      isTapePlaying: true,
      cassettePlayed: true,
    }));
    startCassettePlaybackSequence();
  }, [startCassettePlaybackSequence]);

  const handleDropMagnifierOnDesk = useCallback(() => {
    bumpInteraction();
    soundEngine.playKeyClick();
    setGameState((prev) => ({
      ...prev,
      pocketInventory: removeFromPocket(prev.pocketInventory, 'prop_magnifier', 1),
      magnifierOnDesk: true,
    }));
    showToast(lang === 'zh' ? '放大镜已放到桌面' : 'Magnifier placed on desk');
  }, [bumpInteraction, lang, showToast]);

  const handleConsumePocketItem = useCallback(
    (itemId: PocketItemId) => {
      if (
        itemId !== 'item_biscuits' &&
        itemId !== 'item_mints' &&
        itemId !== 'item_coffee'
      ) {
        return;
      }
      bumpInteraction();
      const kind =
        itemId === 'item_biscuits'
          ? 'biscuit'
          : itemId === 'item_mints'
          ? 'mint'
          : 'coffee';
      soundEngine.playConsume(kind);
      setGameState((prev) => ({
        ...prev,
        pocketInventory: removeFromPocket(prev.pocketInventory, itemId, 1),
      }));
      if (consumeTimerRef.current) window.clearTimeout(consumeTimerRef.current);
      setConsumingItem(itemId);
      consumeTimerRef.current = window.setTimeout(() => setConsumingItem(null), 1350);
    },
    [bumpInteraction]
  );

  const handleUsePocketItem = useCallback(
    (itemId: PocketItemId, action: PocketContextAction) => {
      if (action === 'play_cassette') {
        handleDropCassetteOnDeck();
      } else if (action === 'place_magnifier') {
        handleDropMagnifierOnDesk();
      } else if (action === 'consume') {
        handleConsumePocketItem(itemId);
      }
    },
    [handleConsumePocketItem, handleDropCassetteOnDeck, handleDropMagnifierOnDesk]
  );

  const handleToggleMarkerMode = useCallback(() => {
    setMarkerMode((m) => !m);
  }, []);

  const handleMarkDocTargetRedacted = useCallback(
    (targetId: string) => {
      bumpInteraction();
      setGameState((prev) => {
        if (prev.redactedDocTargets.includes(targetId)) return prev;
        return {
          ...prev,
          complianceScore: prev.complianceScore + 1,
          redactedDocTargets: [...prev.redactedDocTargets, targetId],
        };
      });
    },
    [bumpInteraction]
  );

  // Desktop Low-Poly Cassette Tape Recorder Handler
  const handleToggleTape = useCallback(() => {
    bumpInteraction();
    if (!gameState.tapeCassetteInserted) {
      soundEngine.playKeyClick();
      setVoiceState({
        kind: 'custom',
        textZh: '磁带仓是空的。也许上层抽屉里有一盘旧录音带。',
        textEn: 'The cassette well is empty. Check the unlocked top drawer for a tape.',
        sourceZh: '磁带录音机',
        sourceEn: 'TAPE RECORDER',
      });
      return;
    }

    const nextPlaying = !gameState.isTapePlaying;
    soundEngine.playTapeMechanism(nextPlaying);

    if (!nextPlaying) {
      cassetteTimersRef.current.forEach((t) => window.clearTimeout(t));
      cassetteTimersRef.current = [];
      soundEngine.stopCassetteAudio();
      setGameState((prev) => ({ ...prev, isTapePlaying: false }));
      setVoiceState({
        kind: 'custom',
        textZh: '按下停止键，磁带轮盘停了下来。',
        textEn: 'Pressed STOP. The cassette reels halt.',
        sourceZh: '磁带录音机',
        sourceEn: 'TAPE RECORDER',
      });
      return;
    }

    setGameState((prev) => ({ ...prev, isTapePlaying: true, cassettePlayed: true }));
    startCassettePlaybackSequence();
  }, [
    bumpInteraction,
    gameState.isTapePlaying,
    gameState.tapeCassetteInserted,
    startCassettePlaybackSequence,
  ]);

  // Cabinet-Top Withered Plant Handler
  const handleInspectPlant = useCallback(() => {
    bumpInteraction();
    soundEngine.playPaperRustle();
    setGameState((prev) => {
      const key = `plant_inspect_act${prev.actStage}`;
      const bump =
        prev.actStage >= 2 && !prev.discoveredAnomalies.includes(key);
      return {
        ...prev,
        awarenessScore: prev.awarenessScore + (bump ? 1 : 0),
        discoveredAnomalies: bump
          ? [...prev.discoveredAnomalies, key]
          : prev.discoveredAnomalies,
      };
    });
    setVoiceState({
      kind: 'custom',
      textZh: isEffectiveLensBroken
        ? '这盆一直蔫掉的绿植不知什么时候开满了艳红和粉色的纸花……地下室连太阳都没有，怎么会开得这么欢喜？'
        : isPhase2Doubt
        ? '枯黄的叶片一碰就碎成灰白纸屑，花盆土里好像插着半截生锈的订书钉。'
        : '柜顶那盆没人浇水的绿植已经彻底枯黄了，干巴巴地耷拉在陶土盆沿。',
      textEn: isEffectiveLensBroken
        ? 'That dead office plant is suddenly bursting with bright pink and crimson blossoms... with zero sunlight down here.'
        : isPhase2Doubt
        ? 'Dry leaves crumble into pale paper flakes at a touch, and a rusted staple pokes from the soil.'
        : 'The neglected potted plant on the cabinet has completely dried out and drooped over the clay rim.',
      sourceZh: isEffectiveLensBroken ? '窗台幻象 // 盆栽' : '柜顶盆栽',
      sourceEn: isEffectiveLensBroken ? 'BLOOMING PLANT' : 'POTTED PLANT',
    });
  }, [bumpInteraction, isEffectiveLensBroken, isPhase2Doubt]);

  // Focused Left-Rear Vintage Desk Lamp Toggle
  const handleToggleDeskLamp = useCallback(() => {
    bumpInteraction();
    soundEngine.playKeyClick();
    setIsDeskLampOn((prev) => {
      const next = !prev;
      setVoiceState({
        kind: 'custom',
        textZh: next
          ? '拨动金属台灯开关，暖黄的光圈重新照亮了桌角的手册、铝制饭盒和泛黄便签。'
          : '关掉了桌角的台灯，只有头顶冷白日光灯和 CRT 屏幕余光照着桌面。',
        textEn: next
          ? 'Clicked the vintage desk lamp back on—a warm pool of light settles over the manual, lunchbox, and corner notes.'
          : 'Switched the corner desk lamp off, leaving the cold overhead fluorescent and CRT glow.',
        sourceZh: '旧式金属台灯',
        sourceEn: 'DESK LAMP',
      });
      return next;
    });
  }, [bumpInteraction]);

  // Repeating 11/13 Desk Calendar Inspection
  const handleInspectCalendar = useCallback(() => {
    bumpInteraction();
    soundEngine.playPaperRustle();
    setGameState((prev) => {
      const key = `calendar_1113_act${prev.actStage}`;
      const bump = !prev.discoveredAnomalies.includes(key);
      return {
        ...prev,
        awarenessScore: prev.awarenessScore + (bump ? 1 : 0),
        discoveredAnomalies: bump
          ? [...prev.discoveredAnomalies, key]
          : prev.discoveredAnomalies,
      };
    });
    setVoiceState({
      kind: 'custom',
      textZh: isEffectiveLensBroken
        ? '台历的纸页已经发脆，密密麻麻划掉的红笔圆圈全都圈在同一个“11/13”上……今天到底过完了没有？'
        : isPhase2Doubt
        ? '翻了翻桌角的小台历，前几页和后几页手写的日期怎么全都是被红笔反复划掉的“11/13”？'
        : '桌角的小台历标着 11 月 13 日，前头几格被前任用红笔画了不少叉，大概是排班记事。',
      textEn: isEffectiveLensBroken
        ? 'The desk calendar pages feel brittle—every single crossed-out box in red ink lands on the same date: 11/13.'
        : isPhase2Doubt
        ? 'Checked the corner desk calendar: page after page has handwritten "11/13" crossed out over and over in red ink.'
        : 'A small corner desk calendar reads Nov 13, with several boxes crossed out by the previous clerk.',
      sourceZh: '桌角小台历 // 11/13',
      sourceEn: 'DESK CALENDAR // 11/13',
    });
  }, [bumpInteraction, isEffectiveLensBroken, isPhase2Doubt]);

  // Focus Selection on 3D Desk (with ~0.15s blink-cut for seated <-> overhead desk)
  const handleSelectFocus = useCallback((target: FocusTarget) => {
    bumpInteraction();
    const isBlinkTransition =
      (focusTarget === 'none' && target === 'desk_docs') ||
      (focusTarget === 'desk_docs' && target === 'none');

    const applyTarget = () => {
      if (
        target !== 'none' &&
        target !== 'drawer_0' &&
        target !== 'drawer_1' &&
        target !== 'drawer_2'
      ) {
        setHoveredPropLabel(null);
      }
      if (target === 'none') {
        setGameState((prev) =>
          prev.openDrawers.some(Boolean)
            ? { ...prev, openDrawers: [false, false, false] }
            : prev
        );
      }
      setFocusTarget(target);
    };

    if (isBlinkTransition) {
      soundEngine.playPaperRustle();
      setBlinkCut(true);
      window.setTimeout(() => {
        applyTarget();
        window.setTimeout(() => setBlinkCut(false), 75);
      }, 75);
      return;
    }

    applyTarget();

    if (target === 'monitor') {
      soundEngine.playKeyClick();
      return;
    }

    if (target !== 'none') {
      soundEngine.playPaperRustle();
    }

    if (
      target === 'prop_magnifier' ||
      target === 'prop_cassette' ||
      target === 'prop_stamp'
    ) {
      const meta = TRANSFERABLE_ITEMS_CATALOG[target];
      setVoiceState({
        kind: 'custom',
        textZh: meta.descZh,
        textEn: meta.descEn,
        sourceZh: meta.titleZh,
        sourceEn: meta.titleEn,
      });
      return;
    }

    if (
      target === 'prop_lunchbox' ||
      target === 'prop_mug' ||
      target === 'partition' ||
      target === 'polaroid'
    ) {
      const propId: V2PropId = target === 'partition' ? 'prop_glass' : target;
      const currentCount = propClickCounts[propId] ?? 0;

      setPropClickCounts((prev) => ({
        ...prev,
        [propId]: currentCount + 1,
      }));

      if (isPhase2Doubt) {
        setSubtitleLagging(true);
        window.setTimeout(() => setSubtitleLagging(false), 180);
      }

      const stage: 1 | 2 | 3 = isEffectiveLensBroken
        ? 3
        : isPhase2Doubt
        ? 2
        : 1;

      setGameState((prev) => {
        const nextInspected = prev.inspectedProps.includes(propId)
          ? prev.inspectedProps
          : [...prev.inspectedProps, propId];

        const nextPhase2 =
          stage === 2 && !prev.phase2PropsInspected.includes(propId)
            ? [...prev.phase2PropsInspected, propId]
            : prev.phase2PropsInspected;

        const nextPhase3 =
          stage === 3 && !prev.phase3PropsInspected.includes(propId)
            ? [...prev.phase3PropsInspected, propId]
            : prev.phase3PropsInspected;

        const anomalyKey = `prop_${propId}_s${stage}`;
        const bumpAware =
          stage >= 2 && !prev.discoveredAnomalies.includes(anomalyKey);

        return {
          ...prev,
          inspectedProps: nextInspected,
          phase2PropsInspected: nextPhase2,
          phase3PropsInspected: nextPhase3,
          awarenessScore: prev.awarenessScore + (bumpAware ? 1 : 0),
          discoveredAnomalies: bumpAware
            ? [...prev.discoveredAnomalies, anomalyKey]
            : prev.discoveredAnomalies,
        };
      });

      setVoiceState({
        kind: 'prop',
        id: propId,
        stage,
        lineIndex: currentCount,
      });
    }
  }, [bumpInteraction, focusTarget, isEffectiveLensBroken, isPhase2Doubt, propClickCounts]);

  // Overhead Desk & Chapter 01 Archival Handlers
  const handleMoveDeskItem = useCallback((id: DeskSurfaceItemId, x: number, y: number) => {
    setGameState((prev) => ({
      ...prev,
      deskLayout: {
        ...prev.deskLayout,
        [id]: { ...prev.deskLayout[id], x, y },
      },
    }));
  }, []);

  const handleBringDeskItemToFront = useCallback((id: DeskSurfaceItemId) => {
    setGameState((prev) => {
      const maxZ = Math.max(
        ...Object.values(prev.deskLayout).map((p) => p.zIndex),
        10
      );
      return {
        ...prev,
        deskLayout: {
          ...prev.deskLayout,
          [id]: { ...prev.deskLayout[id], zIndex: maxZ + 1 },
        },
      };
    });
  }, []);

  const handleAddRedactionStroke = useCallback(
    (docId: Ch01DocId, stroke: RedactionStroke) => {
      bumpInteraction();
      setGameState((prev) => ({
        ...prev,
        lastMarkedDocId: docId,
        redactionHistory: {
          ...prev.redactionHistory,
          [docId]: [...prev.redactionHistory[docId], stroke],
        },
      }));
    },
    [bumpInteraction]
  );

  const handleUndoRedaction = useCallback(() => {
    bumpInteraction();
    setGameState((prev) => {
      const targetDoc =
        prev.lastMarkedDocId && prev.redactionHistory[prev.lastMarkedDocId].length > 0
          ? prev.lastMarkedDocId
          : (['d101', 'd102', 'd103'] as Ch01DocId[]).find(
              (id) => prev.redactionHistory[id].length > 0
            ) ?? null;
      if (!targetDoc) return prev;
      soundEngine.playPaperRustle();
      return {
        ...prev,
        redactionHistory: {
          ...prev.redactionHistory,
          [targetDoc]: prev.redactionHistory[targetDoc].slice(0, -1),
        },
      };
    });
  }, [bumpInteraction]);

  const handleResetDossierInk = useCallback(
    (docId: Ch01DocId) => {
      bumpInteraction();
      setGameState((prev) => ({
        ...prev,
        redactionHistory: {
          ...prev.redactionHistory,
          [docId]: [],
        },
      }));
    },
    [bumpInteraction]
  );

  const handleDispenseTagCard = useCallback(() => {
    bumpInteraction();
    setGameState((prev) => {
      const idx = prev.tagCards.filter((c) => c.attachedDocId === null).length;
      const newCard = {
        id: `tag_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        categories: [],
        attachedDocId: null,
        x: 980 - (idx % 3) * 18,
        y: 120 + (idx % 3) * 18,
        zIndex: 28 + prev.tagCards.length,
      };
      return {
        ...prev,
        tagCards: [...prev.tagCards, newCard],
      };
    });
  }, [bumpInteraction]);

  const handleToggleTagCategory = useCallback(
    (cardId: string, cat: CorrectionTagCategory) => {
      bumpInteraction();
      setGameState((prev) => ({
        ...prev,
        tagCards: prev.tagCards.map((c) => {
          if (c.id !== cardId) return c;
          const exists = c.categories.includes(cat);
          return {
            ...c,
            categories: exists
              ? c.categories.filter((x) => x !== cat)
              : [...c.categories, cat],
          };
        }),
      }));
    },
    [bumpInteraction]
  );

  const handleMoveTagCard = useCallback(
    (cardId: string, x: number, y: number, attachedDocId: Ch01DocId | null) => {
      setGameState((prev) => ({
        ...prev,
        tagCards: prev.tagCards.map((c) =>
          c.id === cardId
            ? {
                ...c,
                x,
                y,
                attachedDocId,
                zIndex: 40,
              }
            : c
        ),
      }));
    },
    []
  );

  const handleDetachTagCard = useCallback((cardId: string) => {
    soundEngine.playKeyClick();
    setGameState((prev) => ({
      ...prev,
      tagCards: prev.tagCards.map((c) =>
        c.id === cardId
          ? { ...c, attachedDocId: null, x: 960, y: 150, zIndex: 35 }
          : c
      ),
    }));
  }, []);

  const handleSubmitDossier = useCallback(
    (docId: Ch01DocId) => {
      bumpInteraction();
      if (gameState.activeChuteOp !== null) return;
      if (gameState.dossiers[docId].status === 'approved') return;

      soundEngine.playPneumaticSuction();
      setGameState((prev) => ({
        ...prev,
        activeChuteOp: { kind: 'submission', docId },
        dossiers: {
          ...prev.dossiers,
          [docId]: { ...prev.dossiers[docId], status: 'processing' },
        },
      }));

      if (chuteTimerRef.current) window.clearTimeout(chuteTimerRef.current);
      chuteTimerRef.current = window.setTimeout(() => {
        soundEngine.playPneumaticReturn();
        setGameState((prev) => {
          const strokes = prev.redactionHistory[docId] ?? [];
          const attachedTag = prev.tagCards.find((c) => c.attachedDocId === docId);
          const nextErrCount = prev.cumulativeErrors + 1;
          const res = evaluateDossierSubmission(
            docId,
            strokes,
            attachedTag,
            nextErrCount
          );

          if (res.outcome === 'approved') {
            soundEngine.playCreditChime();
            return {
              ...prev,
              activeChuteOp: null,
              workCredits: prev.workCredits + 2,
              complianceScore: prev.complianceScore + 1,
              discretionaryArthurRemark:
                res.discretionaryChoice ?? prev.discretionaryArthurRemark,
              tagCards: attachedTag
                ? prev.tagCards.filter((c) => c.id !== attachedTag.id)
                : prev.tagCards,
              dossiers: {
                ...prev.dossiers,
                [docId]: {
                  status: 'approved',
                  attempts: prev.dossiers[docId].attempts + 1,
                  feedbackSlip: null,
                },
              },
            };
          }

          // Returned with feedback slip
          const clearInk = res.outcome === 'excessive_redaction';
          return {
            ...prev,
            activeChuteOp: null,
            cumulativeErrors: nextErrCount,
            redactionHistory: clearInk
              ? { ...prev.redactionHistory, [docId]: [] }
              : prev.redactionHistory,
            dossiers: {
              ...prev.dossiers,
              [docId]: {
                status: 'pending',
                attempts: prev.dossiers[docId].attempts + 1,
                feedbackSlip: res.feedbackSlip,
              },
            },
          };
        });
      }, 1950);
    },
    [bumpInteraction, gameState.activeChuteOp, gameState.dossiers]
  );

  const handlePurchaseCommissaryItem = useCallback(
    (itemId: ConsumableItemId, cost: number) => {
      bumpInteraction();
      if (gameState.activeChuteOp !== null) return;
      if (gameState.workCredits < cost) return;

      const qty =
        itemId === 'item_biscuits' ? 10 : itemId === 'item_mints' ? 3 : 1;

      soundEngine.playPneumaticSuction();
      setGameState((prev) => ({
        ...prev,
        workCredits: prev.workCredits - cost,
        activeChuteOp: { kind: 'delivery', itemId },
      }));

      if (chuteTimerRef.current) window.clearTimeout(chuteTimerRef.current);
      chuteTimerRef.current = window.setTimeout(() => {
        soundEngine.playPneumaticReturn();
        setGameState((prev) => ({
          ...prev,
          activeChuteOp: null,
          pocketInventory: addToPocket(prev.pocketInventory, itemId, qty),
          hasAcquiredPocketItem: true,
        }));
        const meta = TRANSFERABLE_ITEMS_CATALOG[itemId];
        showToast(
          lang === 'zh'
            ? `气动管送达：${meta.titleZh} ×${qty}`
            : `Delivered via Chute: ${meta.titleEn} x${qty}`
        );
      }, 2000);
    },
    [bumpInteraction, gameState.activeChuteOp, gameState.workCredits, lang, showToast]
  );

  const handleEatDeskBiscuit = useCallback(() => {
    bumpInteraction();
    soundEngine.playConsume('biscuit');
    setGameState((prev) => ({
      ...prev,
      deskBiscuitsCount: Math.max(0, prev.deskBiscuitsCount - 1),
    }));
    if (consumeTimerRef.current) window.clearTimeout(consumeTimerRef.current);
    setConsumingItem('item_biscuits');
    consumeTimerRef.current = window.setTimeout(() => setConsumingItem(null), 1350);
  }, [bumpInteraction]);

  const handlePocketDeskBiscuits = useCallback(() => {
    bumpInteraction();
    soundEngine.playKeyClick();
    setGameState((prev) => {
      if (prev.deskBiscuitsCount <= 0) return prev;
      return {
        ...prev,
        pocketInventory: addToPocket(
          prev.pocketInventory,
          'item_biscuits',
          prev.deskBiscuitsCount
        ),
        hasAcquiredPocketItem: true,
        deskBiscuitsCount: 0,
      };
    });
    showToast(
      lang === 'zh' ? '小芦苇饼干已放入随身口袋' : 'Little Reed Biscuits added to Pocket'
    );
  }, [bumpInteraction, lang, showToast]);

  // Intranet Shift Handover Acknowledgement
  const handleAcknowledgeShift = () => {
    bumpInteraction();
    setGameState((prev) => ({
      ...prev,
      shiftNoticeAcknowledged: true,
      complianceScore: prev.shiftNoticeAcknowledged
        ? prev.complianceScore
        : prev.complianceScore + 1,
    }));
    setVoiceState({
      kind: 'custom',
      textZh: '交班通告已签收。Arthur 的工位就隔着一块磨砂玻璃，台灯还亮着。',
      textEn:
        'Shift handover acknowledged. Arthur’s lamp is still glowing behind the frosted partition.',
      sourceZh: 'INTRANET.EXE',
      sourceEn: 'INTRANET.EXE',
    });
  };

  // Pre-Broken Resignation Attempt inside INTRANET.EXE (Act 1 & Act 2)
  const handleResignAttemptPreBroken = (stage: 0 | 1 | 2) => {
    bumpInteraction();
    const pool =
      stage === 0
        ? v2_4_5.asset5_resignation.stage0_mundane
        : stage === 1
        ? v2_4_5.asset5_resignation.stage1_deflection
        : v2_4_5.asset5_resignation.stage2_viscous;

    const candidates = pool
      .map((_, idx) => idx)
      .filter((idx) => idx !== gameState.lastResignQuoteIndex);
    const chosenIndex =
      candidates[Math.floor(Math.random() * candidates.length)] ?? 0;

    soundEngine.playKeyClick();
    setGameState((prev) => {
      const key = `resign_try_act${prev.actStage}`;
      const isNew = !prev.discoveredAnomalies.includes(key);
      return {
        ...prev,
        lastResignQuoteIndex: chosenIndex,
        awarenessScore: prev.awarenessScore + (isNew ? 1 : 0),
        discoveredAnomalies: isNew
          ? [...prev.discoveredAnomalies, key]
          : prev.discoveredAnomalies,
      };
    });
    setVoiceState({ kind: 'resign', stage, index: chosenIndex });

    const stageLabel =
      lang === 'zh'
        ? `ACT 0${gameState.actStage} // 审批暂缓`
        : `ACT 0${gameState.actStage} // DEFERRED`;

    return { quote: pool[chosenIndex] ?? pool[0], stageLabel };
  };

  // Act 3 Hold-to-Resign Callbacks
  const handleLongPressStageHint = (
    stage: 'pct25' | 'pct55' | 'pct75_rebound'
  ) => {
    bumpInteraction();
    setVoiceState({ kind: 'longpress_stage', stage });
  };

  const handleCompleteLongPressResign = () => {
    bumpInteraction();
    setGameState((prev) => ({
      ...prev,
      resignationRejected: true,
    }));
    setVoiceState({ kind: 'rejected' });
  };

  // Transition into Act 4 (AUDIT_302.EXE auto-launches)
  const handleLaunchAudit = () => {
    bumpInteraction();
    setGameState((prev) => ({
      ...prev,
      actStage: 4,
      lensBroken: true,
      resignationRejected: true,
    }));
    setFocusTarget('monitor');
    setVoiceState({
      kind: 'custom',
      textZh: 'AUDIT_302.EXE 已接管终端。它正在问我究竟是谁。',
      textEn: 'AUDIT_302.EXE has taken over the terminal. It is asking who I am.',
      sourceZh: 'AUDIT_302.EXE',
      sourceEn: 'AUDIT_302.EXE',
    });
  };

  // Trigger Branch B 3-Stage OS Skin Peeling (peelStage 0 -> 1 -> 2 -> 3)
  const triggerBranchBPeelSequence = (selection: 'E' | 'F') => {
    peelTimersRef.current.forEach((t) => window.clearTimeout(t));
    peelTimersRef.current = [];

    setGameState((prev) => ({
      ...prev,
      endingChoice: 'B',
      endingBSelection: selection,
      peelStage: 0,
    }));
    setVoiceState({ kind: 'endingB_final' });

    const t1 = window.setTimeout(() => {
      soundEngine.playGlitch();
      setGameState((prev) => ({ ...prev, peelStage: 1 }));
    }, 320);
    const t2 = window.setTimeout(() => {
      soundEngine.playPaperRustle();
      setGameState((prev) => ({ ...prev, peelStage: 2 }));
    }, 950);
    const t3 = window.setTimeout(() => {
      soundEngine.playGlitch();
      setGameState((prev) => ({ ...prev, peelStage: 3 }));
    }, 1650);

    peelTimersRef.current = [t1, t2, t3];
  };

  // AUDIT_302.EXE Option Selection (A/B/C/D -> Branch A; E/F -> Branch B)
  const handleSelectAuditOption = (option: AuditOptionId) => {
    bumpInteraction();
    if (option === 'E') {
      triggerBranchBPeelSequence('E');
      return;
    }
    if (option === 'F') {
      triggerBranchBPeelSequence('F');
      return;
    }

    // A, B, C, or D -> Branch A (Active 3-line redaction to restore warm loop)
    setGameState((prev) => ({
      ...prev,
      endingChoice: 'A',
      endingARedacted: [],
      peelStage: 0,
    }));
    setVoiceState({
      kind: 'custom',
      textZh: '选择已归档。请亲手涂黑最后三条异常记录，恢复正常班次。',
      textEn:
        'Identity logged. Redact the final three anomalous lines to restore your normal shift.',
      sourceZh: '协议 A // 修复',
      sourceEn: 'PROTOCOL A // CONTAIN',
    });
  };

  // Branch A Active Redaction (Extinguishes 3D Disco Lights Magenta -> Cyan -> Amber)
  const handleRedactEndingA = (id: EndingARedactId) => {
    bumpInteraction();
    if (gameState.endingARedacted.includes(id)) return;
    const nextRedacted = [...gameState.endingARedacted, id];
    setGameState((prev) => ({
      ...prev,
      endingARedacted: nextRedacted,
    }));
    if (nextRedacted.length === 3) {
      setVoiceState({ kind: 'endingA_final' });
    } else {
      setVoiceState({ kind: 'endingA_step', id });
    }
  };

  // Reset Full Loop back to Act 1
  const handleResetGame = () => {
    peelTimersRef.current.forEach((t) => window.clearTimeout(t));
    peelTimersRef.current = [];
    cassetteTimersRef.current.forEach((t) => window.clearTimeout(t));
    cassetteTimersRef.current = [];
    if (chuteTimerRef.current) window.clearTimeout(chuteTimerRef.current);
    soundEngine.stopCassetteAudio();
    setGameState(INITIAL_GAME_STATE);
    setFocusTarget('none');
    setMarkerMode(false);
    setPenBadge({ visible: false, x: 0, y: 0 });
    setDialDigits({ 1: [0, 0, 0, 0], 2: [0, 0, 0, 0] });
    setVoiceState({ kind: 'wakeup' });
    setPropClickCounts({
      prop_glass: 0,
      prop_lunchbox: 0,
      prop_mug: 0,
      polaroid: 0,
    });
  };

  const handleExitMonitor = useCallback(() => handleSelectFocus('none'), [handleSelectFocus]);
  const handleEmitSubtitle = useCallback(
    (text: string, source: string) => setVoiceState({ kind: 'direct', text, source }),
    []
  );
  const handleConfirmOptionFToBranchB = useCallback(
    () => triggerBranchBPeelSequence('F'),
    []
  );

  const isPropInspecting =
    focusTarget === 'prop_lunchbox' ||
    focusTarget === 'prop_mug' ||
    focusTarget === 'polaroid' ||
    focusTarget === 'prop_magnifier' ||
    focusTarget === 'prop_stamp';

  const isDeskIdle = focusTarget === 'none';

  return (
    <div
      className={`game-3d-root ${
        isEffectiveLensBroken ? 'theme-crimson-broken' : 'theme-sepia-archival'
      }`}
    >
      {/* Subtle 3% Film Grain & Soft Edge Vignette */}
      <div className="archival-grain-overlay" aria-hidden="true" />

      {/* Dimmed Backdrop when Holding a 3D Prop in Front of Camera (pointer-events: none for 360° drag) */}
      {isPropInspecting && <div className="prop-inspect-vignette" />}

      {/* Auto-Hide Top-Edge Pocket Inventory Bar */}
      <PocketBar
        lang={lang}
        items={gameState.pocketInventory}
        hasAcquiredPocketItem={gameState.hasAcquiredPocketItem}
        onDropItemToWorld={handleDropItemToWorld}
        onUseItem={handleUsePocketItem}
        onHoverLabel={setHoveredPropLabel}
      />

      {/* Fullscreen First-Person 3D Low-Poly Office Desk Scene */}
      <DeskScene
        lang={lang}
        actStage={gameState.actStage}
        focusTarget={focusTarget}
        isDeskIdle={isDeskIdle && !gameState.ch01ModalOpen}
        lensBroken={isEffectiveLensBroken}
        endingChoice={gameState.endingChoice}
        endingARedactedCount={
          gameState.endingChoice === 'A' ? gameState.endingARedacted.length : 0
        }
        brightness={brightness}
        drawerLocks={gameState.drawerLocks}
        openDrawers={gameState.openDrawers}
        drawerContents={gameState.drawerContents}
        dialDigits={dialDigits}
        passcodes={DRAWER_PASSCODES}
        isTapePlaying={gameState.isTapePlaying}
        tapeInsertTrigger={tapeInsertTrigger}
        isDeskLampOn={isDeskLampOn}
        activeDeskFiles={gameState.activeDeskFiles}
        deskPropItems={gameState.deskPropItems}
        magnifierOnDesk={gameState.magnifierOnDesk}
        deskBiscuitsCount={gameState.deskBiscuitsCount}
        chuteProcessing={gameState.activeChuteOp !== null}
        markerMode={markerMode}
        redactedTargets={gameState.redactedDocTargets}
        screenOverlayRef={screenOverlayRef}
        worldDropHandlerRef={worldDropHandlerRef}
        onSelectFocus={handleSelectFocus}
        onToggleDrawer={handleToggleDrawer}
        onFocusLock={handleFocusLock}
        onCommitDialDigit={handleCommitDialDigit}
        onUnlockComplete={handleUnlockComplete}
        onPickDrawerItem={handleTakeOutFromDrawer}
        onToggleTape={handleToggleTape}
        onCassetteInsertComplete={handleCassetteInsertComplete}
        onDropCassetteOnDeck={handleDropCassetteOnDeck}
        onDropMagnifierOnDesk={handleDropMagnifierOnDesk}
        onDropConsumableToConsume={handleConsumePocketItem}
        onInspectPlant={handleInspectPlant}
        onToggleDeskLamp={handleToggleDeskLamp}
        onInspectCalendar={handleInspectCalendar}
        onToggleMarkerMode={handleToggleMarkerMode}
        onMarkTargetRedacted={handleMarkDocTargetRedacted}
        onPenBadgeChange={setPenBadge}
        onHoverPropChange={setHoveredPropLabel}
      />

      {/* Clean Overhead Desk View (focusTarget === 'desk_docs') */}
      {focusTarget === 'desk_docs' && (
        <OverheadDeskView
          lang={lang}
          deskLayout={gameState.deskLayout}
          redactionHistory={gameState.redactionHistory}
          tagCards={gameState.tagCards}
          dossiers={gameState.dossiers}
          magnifierOnDesk={gameState.magnifierOnDesk}
          magnifierDeskPos={gameState.magnifierDeskPos}
          deskBiscuitsCount={gameState.deskBiscuitsCount}
          activeChuteOp={gameState.activeChuteOp}
          markerMode={markerMode}
          onToggleMarkerMode={handleToggleMarkerMode}
          onMoveDeskItem={handleMoveDeskItem}
          onBringDeskItemToFront={handleBringDeskItemToFront}
          onAddRedactionStroke={handleAddRedactionStroke}
          onUndoRedaction={handleUndoRedaction}
          onResetDossierInk={handleResetDossierInk}
          onDispenseTagCard={handleDispenseTagCard}
          onToggleTagCategory={handleToggleTagCategory}
          onMoveTagCard={handleMoveTagCard}
          onDetachTagCard={handleDetachTagCard}
          onSubmitDossier={handleSubmitDossier}
          onMoveMagnifier={(x, y) =>
            setGameState((prev) => ({ ...prev, magnifierDeskPos: { x, y } }))
          }
          onEatDeskBiscuit={handleEatDeskBiscuit}
          onPocketDeskBiscuits={handlePocketDeskBiscuits}
          onExit={() => handleSelectFocus('none')}
        />
      )}

      {/* Icon-Only [ALT] + [LMB] Micro-Badge Projected Beside 3D Marker Pen */}
      {penBadge.visible && focusTarget === 'desk_docs' && !markerMode && (
        <div
          className="pen-shortcut-badge pen-world-badge"
          style={{
            left: `${penBadge.x - 96}px`,
            top: `${penBadge.y - 16}px`,
          }}
          aria-hidden="true"
        >
          <span className="pixel-keycap">ALT</span>
          <span className="badge-plus">+</span>
          <svg className="pixel-mouse-icon" viewBox="0 0 14 18" width="14" height="18">
            <rect
              x="1"
              y="1"
              width="12"
              height="16"
              rx="4"
              fill="#1f1c18"
              stroke="#dfd7c8"
              strokeWidth="1.5"
            />
            <rect x="2" y="2" width="4.5" height="6" rx="2" fill="#e8c86b" />
            <line x1="7" y1="2" x2="7" y2="8.5" stroke="#dfd7c8" strokeWidth="1" />
            <line x1="1.5" y1="8.5" x2="12.5" y2="8.5" stroke="#dfd7c8" strokeWidth="1" />
          </svg>
        </div>
      )}

      {/* Continuously Projected Live 3D-Aligned CRT Screen Hosting TCD-OS v1.84 */}
      <div
        ref={screenOverlayRef}
        className="crt-overlay-portal"
        style={{ opacity: 0, pointerEvents: 'none', visibility: 'hidden' }}
      >
        <TcdOsDesktop
          lang={lang}
          actStage={gameState.actStage}
          isEffectiveLensBroken={isEffectiveLensBroken}
          shiftNoticeAcknowledged={gameState.shiftNoticeAcknowledged}
          resignationRejected={gameState.resignationRejected}
          complianceScore={gameState.complianceScore}
          awarenessScore={gameState.awarenessScore}
          drawerLocks={gameState.drawerLocks}
          endingChoice={gameState.endingChoice}
          endingARedacted={gameState.endingARedacted}
          endingBSelection={gameState.endingBSelection}
          peelStage={gameState.peelStage}
          isMonitorFocused={focusTarget === 'monitor'}
          workCredits={gameState.workCredits}
          activeChuteOp={gameState.activeChuteOp}
          stgCrashedAndRemoved={gameState.stgCrashedAndRemoved}
          onPurchaseCommissaryItem={handlePurchaseCommissaryItem}
          onStgCrashedAndRemoved={() =>
            setGameState((prev) => ({ ...prev, stgCrashedAndRemoved: true }))
          }
          onToggleLang={toggleLanguage}
          onExitMonitor={handleExitMonitor}
          onAcknowledgeShift={handleAcknowledgeShift}
          onResignAttemptPreBroken={handleResignAttemptPreBroken}
          onLongPressStageHint={handleLongPressStageHint}
          onCompleteLongPressResign={handleCompleteLongPressResign}
          onLaunchAudit={handleLaunchAudit}
          onSelectAuditOption={handleSelectAuditOption}
          onConfirmOptionFToBranchB={handleConfirmOptionFToBranchB}
          onRedactEndingA={handleRedactEndingA}
          onDiscoverAnomaly={handleDiscoverAnomaly}
          onBumpCompliance={handleBumpCompliance}
          onEmitSubtitle={handleEmitSubtitle}
          onJumpActStage={handleJumpActStage}
          onResetGame={handleResetGame}
        />
      </div>

      {/* Minimalist HUD: Collapsed Corner Gear + Single Bottom-Edge Subtitle Line */}
      <SubtitleHUD
        lang={lang}
        actStage={gameState.actStage}
        focusTarget={focusTarget}
        lensBroken={isEffectiveLensBroken}
        endingARedactedCount={
          gameState.endingChoice === 'A' ? gameState.endingARedacted.length : 0
        }
        hoveredPropLabel={hoveredPropLabel}
        innerVoice={innerVoiceText}
        innerVoiceSource={innerVoiceSource}
        subtitleLagging={subtitleLagging}
        brightness={brightness}
        onChangeBrightness={setBrightness}
        onToggleLang={toggleLanguage}
        onJumpActStage={handleJumpActStage}
      />
      {/* Consumable Bite/Sip Animation Overlay */}
      <ConsumeOverlay lang={lang} item={consumingItem} />

      {/* Transfer Feedback Toast */}
      {transferToast && (
        <div className="transfer-toast-pill" role="status">
          {transferToast}
        </div>
      )}

      {/* Fast ~0.15s Blink-Cut Transition Veil */}
      {blinkCut && <div className="blink-cut-veil" aria-hidden="true" />}

      {/* Chapter 01 Completion Overlay */}
      <ChapterCompleteOverlay
        lang={lang}
        visible={gameState.ch01ModalOpen}
        workCredits={gameState.workCredits}
        approvedDossiersCount={
          (['d101', 'd102', 'd103'] as Ch01DocId[]).filter(
            (id) => gameState.dossiers[id].status === 'approved'
          ).length
        }
        discretionaryChoice={gameState.discretionaryArthurRemark}
        onContinueExploring={() =>
          setGameState((prev) => ({ ...prev, ch01ModalOpen: false }))
        }
        onReplayChapter={handleResetGame}
      />
    </div>
  );
};

export default App;

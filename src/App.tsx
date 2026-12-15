import { PerceptualAlienationLayer } from './components/PerceptualAlienationLayer';
import { horrorEventEngine } from './utils/horrorEventEngine';
import type { HorrorEvent } from './utils/horrorEventEngine';
import { CommissaryContext } from './components/os/apps/CommissaryApp';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ConsumeOverlay } from './components/ConsumeOverlay';
import { PinnedRefDock } from './components/PinnedRefDock';
import { EndingA, EndingB, type EndingAJumpTarget, type EndingBJumpTarget } from './components/CampaignEnding';
import { DevMenu, type DevPresetId, type DevSetpieceId } from './components/DevMenu';
import { DeskScene } from './components/DeskScene';
import { EmployeeManualDrawer } from './components/EmployeeManualDrawer';
import { GlassEngulfment3D, type GlassEngulfmentVariant } from './components/GlassEngulfment3D';
import { PrologueSequence } from './components/PrologueSequence';
import { StartupDiorama3D } from './components/StartupDiorama3D';
import { TcdOsDesktop } from './components/os/TcdOsDesktop';
import { SubtitleHUD } from './components/SubtitleHUD';
import { TRANSFERABLE_ITEMS_CATALOG } from './data/bureaucraticDocs';
import { CASSETTE_TAPES } from './data/cassettes';
import { getCampaignScript } from './data/campaignScript';
import type { FableId } from './data/v6NestedGames';
import { evaluateDossierSubmission } from './data/chapter01Dossiers';
import { getNarrativeBundle } from './data/narrativeAssets';
import {
  ActStage,
  AuditOptionId,
  CassetteId,
  Ch01DocId,
  ConsumableItemId,
  CorrectionTagCategory,
  DeskFileId,
  DeskPropItemId,
  DrawerEvidenceId,
  DrawerItemId,
  EndingARedactId,
  FocusTarget,
  GameState,
  Language,
  OsAppId,
  PinnedPcRef,
  PocketItemId,
  RedactionStroke,
  RouteChoiceKey,
  TapeDeckTransportState,
  TransferableItemId,
  V2PropId,
  isDrawerEvidence,
} from './types';
import { soundEngine } from './utils/soundEngine';
import { campaignDossierAt, campaignReceipt, evaluateCampaignInk, evaluateCampaignSubmission, getDeskDossier } from './utils/campaignDesk';

const DRAWER_PASSCODES: Record<1 | 2, number[]> = {
  1: [2, 8, 4, 7],
  2: [8, 0, 1, 4],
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

const APPROVAL_CREDITS = 12;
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
  routeScoreA: 0,
  routeScoreB: 0,
  lockedRoute: null,
  routeDecisions: {},
  mintUseCount: 0,
  shiftNoticeAcknowledged: false,
  discoveredAnomalies: [],

  inspectedProps: [],
  phase2PropsInspected: [],
  phase3PropsInspected: [],

  drawerLocks: [false, true, true],
  unlockedDrawers: [0],
  openDrawers: [false, false, false],
  isTapePlaying: false,
  discoveredCassettes: ['tape_handover', 'tape_ambient'],
  loadedCassetteId: null,
  tapeDeckLidOpen: false,
  tapeTransport: 'stopped',
  activeDeskFiles: ['manual', 'file01'],
  drawerContents: [['prop_magnifier', 'prop_cassette', 'file02', 'file03'], getCampaignScript('zh').drawer2Evidences.map((entry) => entry.id), []],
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
  deskMintsCount: 0,
  deskCoffeeSips: 3,
  deskCoffeeCans: 0,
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
  workCredits: 20,
  cumulativeErrors: 0,
  discretionaryArthurRemark: 'undecided',
  activeChuteOp: null,
  cassettePlayed: false,
  stgCrashedAndRemoved: false,
};

const dossierFiles: DrawerItemId[] = ['file01', 'file02', 'file03'];
const resetDeskDocuments = {
  activeDeskFiles: ['manual'] as GameState['activeDeskFiles'],
  dossiers: INITIAL_GAME_STATE.dossiers,
  redactionHistory: INITIAL_GAME_STATE.redactionHistory,
  lastMarkedDocId: null,
  tagCards: [],
};

type InnerVoiceState =
  | { kind: 'wakeup' }
  | { kind: 'idle_banter'; index: number }
  | { kind: 'monitor_hint' }
  | { kind: 'desk_file_phase2'; fileId: DeskFileId }
  | { kind: 'custom'; textZh: string; textEn: string; sourceZh: string; sourceEn: string }
  | { kind: 'direct'; text: string; source: string }
  | { kind: 'cassette_line'; id: CassetteId; index: number }
  | { kind: 'campaign_dossier_inspect'; stage: 2 | 3; slot: Ch01DocId }
  | { kind: 'prop'; id: V2PropId; stage: 1 | 2 | 3; lineIndex: number }
  | { kind: 'resign'; stage: 0 | 1 | 2; index: number }
  | { kind: 'longpress_stage'; stage: 'pct25' | 'pct55' | 'pct75_rebound' }
  | { kind: 'rejected' }
  | { kind: 'endingA_step'; id: EndingARedactId }
  | { kind: 'endingA_final' }
  | { kind: 'endingB_final' };

const BRIGHTNESS_STORAGE_KEY = 'tcd_scene_brightness';
const REDUCED_MOTION_STORAGE_KEY = 'tcd_reduced_motion';
const DEFAULT_BRIGHTNESS = 1.0;

type IntroPhase = 'startup' | 'prologue' | 'gameplay';

function loadInitialReducedMotion(): boolean {
  try {
    const raw = window.localStorage.getItem(REDUCED_MOTION_STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

function loadInitialBrightness(): number {
  try {
    const raw = window.localStorage.getItem(BRIGHTNESS_STORAGE_KEY);
    if (raw === null) return DEFAULT_BRIGHTNESS;
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_BRIGHTNESS;
    return Math.min(1.6, Math.max(0.6, parsed));
  } catch {
    return DEFAULT_BRIGHTNESS;
  }
}

export const App: React.FC = () => {
  const query = new URLSearchParams(window.location.search);
  const skipIntroOnBoot = query.get('skip-intro') === '1' || query.get('skipIntro') === '1';
  const [introPhase, setIntroPhase] = useState<IntroPhase>(skipIntroOnBoot ? 'gameplay' : 'startup');
  const [startupInteractivePreview, setStartupInteractivePreview] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(loadInitialReducedMotion);
  const [glassEngulfment, setGlassEngulfment] = useState<{
    active: boolean;
    variant: GlassEngulfmentVariant;
  }>({ active: false, variant: 'mixed' });
  const glassEngulfmentDoneRef = useRef<(() => void) | null>(null);
  const [seating, setSeating] = useState(skipIntroOnBoot);
  const [evidenceId, setEvidenceId] = useState<DrawerEvidenceId | null>(null);
  const [photoPeelAt, setPhotoPeelAt] = useState<number | null>(null);
  const [saddleOccupied, setSaddleOccupied] = useState(false);
  const [shiftRevision, setShiftRevision] = useState(0);
  const devModeEnabled = true; // F9 / DEV toggle always accessible for v4.0+ testing
  const [devMenuOpen, setDevMenuOpen] = useState(
    query.get('dev') === '1' || query.get('demo') === '1'
  );
  const devMenuOpenRef = useRef(devMenuOpen);
  const setDevMenuVisibility = useCallback((open: boolean) => {
    devMenuOpenRef.current = open;
    setDevMenuOpen(open);
  }, []);
  const [launchAppRequest, setLaunchAppRequest] = useState<{ appId: OsAppId; fableId?: FableId; nonce: number } | null>(null);
  const [pinnedPcRefs, setPinnedPcRefs] = useState<PinnedPcRef[]>([]);
  const handlePinPcRef = useCallback((ref: PinnedPcRef) => {
    soundEngine.playKeyClick();
    setPinnedPcRefs((prev) => {
      const exists = prev.some((r) => r.id === ref.id);
      if (exists) return prev.filter((r) => r.id !== ref.id);
      const next = [...prev, ref];
      return next.length > 3 ? next.slice(next.length - 3) : next;
    });
  }, []);
  const handleUnpinPcRef = useCallback((id: string) => {
    soundEngine.playKeyClick();
    setPinnedPcRefs((prev) => prev.filter((r) => r.id !== id));
  }, []);
  const [endingAJump, setEndingAJump] = useState<EndingAJumpTarget | null>(null);
  const [endingBJump, setEndingBJump] = useState<EndingBJumpTarget | null>(null);
  const [guiltLineIndex, setGuiltLineIndex] = useState<number | null>(null);
  const stageAnomaliesRef = useRef({ inkSpread: false, magnifierEvade: false });
  const devJumpNonceRef = useRef(0);
  const handlePerspectiveReveal = useCallback(() => {
    setPhotoPeelAt(performance.now());
    setFocusTarget('none');
  }, []);
  const [lang, setLang] = useState<Language>('en');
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
  const [tapeInsertTrigger, setTapeInsertTrigger] = useState<number>(0);
  const [dialDigits, setDialDigits] = useState<Record<1 | 2, number[]>>({
    1: [0, 0, 0, 0],
    2: [0, 0, 0, 0],
  });
  const [blinkCut, setBlinkCut] = useState<boolean>(false);
  const [manualOpen, setManualOpen] = useState<boolean>(false);
  const [mintPick,setMintPick]=useState<{index:number;slots:readonly boolean[]}>();
  const [consumingItem, setConsumingItem] = useState<ConsumableItemId | null>(null);

  const screenOverlayRef = useRef<HTMLDivElement>(null);
  const peelTimersRef = useRef<number[]>([]);
  const cassetteTimersRef = useRef<number[]>([]);
  const delayedDrawer = useRef<1 | 2 | null>(null);
  const chuteTimerRef = useRef<number | null>(null);
  const blinkTimersRef = useRef<number[]>([]);
  const subtitleLagTimerRef = useRef<number | null>(null);

  const clearBlink = useCallback(() => {
    blinkTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    blinkTimersRef.current = [];
  }, []);

  const blinkTo = useCallback((applyTarget: () => void) => {
    clearBlink();
    setBlinkCut(true);
    blinkTimersRef.current.push(window.setTimeout(() => {
      applyTarget();
      blinkTimersRef.current.push(window.setTimeout(() => setBlinkCut(false), 75));
    }, 75));
  }, [clearBlink]);

  useEffect(() => {
    if (!seating || introPhase !== 'gameplay') return;
    const duration = getCampaignScript('zh').stage1.introSequence.durationMs;
    let timer = window.setTimeout(() => setSeating(false), duration);
    const play = () => {
      window.removeEventListener('pointerdown', play);
      window.removeEventListener('keydown', play);
      window.clearTimeout(timer);
      soundEngine.playSeatingSequence(0);
      timer = window.setTimeout(() => setSeating(false), duration);
    };
    window.addEventListener('pointerdown', play);
    window.addEventListener('keydown', play);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', play);
      window.removeEventListener('keydown', play);
    };
  }, [seating, introPhase]);

  const bundle = getNarrativeBundle(lang);
  const campaign = getCampaignScript(lang);
  const guiltMonologue = campaign.stage3ForkFeedback.guiltShieldMonologue;
  const guiltLine = guiltLineIndex === null ? null : guiltMonologue[guiltLineIndex] ?? null;
  useEffect(() => {
    if (guiltLineIndex === null || gameState.actStage !== 3) return;
    const line = guiltMonologue[guiltLineIndex];
    const duration = Math.max(2800, (line?.length ?? 0) * (lang === 'zh' ? 95 : 36));
    const timer = window.setTimeout(() => {
      if (guiltLineIndex + 1 < guiltMonologue.length) {
        setGuiltLineIndex(guiltLineIndex + 1);
      } else {
        soundEngine.playDrawerSlide(true);
        setGuiltLineIndex(null);
      }
    }, duration);
    return () => window.clearTimeout(timer);
  }, [gameState.actStage, guiltLineIndex, guiltMonologue, lang]);

  const evidence = campaign.drawer2Evidences.find((entry) => entry.id === evidenceId);
  const { v2_2_3, v2_4_5 } = bundle;

  // Derived explicit narrative flags
  const isEndingAFullyRestored =
    gameState.actStage === 4 && gameState.endingChoice === 'A';
  const isEffectiveLensBroken =
    (gameState.lensBroken || gameState.actStage >= 3) && !isEndingAFullyRestored;
  const isPhase2Doubt =
    !isEffectiveLensBroken &&
    (gameState.isPhase2Doubt || gameState.actStage === 2);

  useEffect(() => {
    const stage = gameState.actStage;
    soundEngine.setStageAmbience(stage, gameState.endingChoice ?? gameState.lockedRoute);
    soundEngine.setRoomTone(stage === 1 || gameState.endingChoice === 'A' ? 0 : stage === 2 ? 0.022 : 0.036);
    return () => { soundEngine.setAmbienceMode('silent'); soundEngine.setRoomTone(0); };
  }, [gameState.actStage, gameState.endingChoice, gameState.lockedRoute]);

  useEffect(() => {
    if (voiceState.kind === 'campaign_dossier_inspect') {
      const current = voiceState;
      const timer = window.setTimeout(() => {
        setVoiceState(prev => prev === current ? { kind: 'direct', text: '', source: '' } : prev);
      }, 5100);
      return () => window.clearTimeout(timer);
    }
    if (focusTarget !== 'desk_docs' && focusTarget !== 'monitor' &&
        !(voiceState.kind === 'direct' && voiceState.source === 'desk-campaign')) return;
    if (voiceState.kind !== 'custom' && voiceState.kind !== 'direct') return;
    if (voiceState.kind === 'direct' && !voiceState.text) return;
    const duration = focusTarget === 'monitor' && voiceState.kind === 'direct'
      ? Math.max(4800,voiceState.text.length*(lang==='zh' ? 155 : 60)) : 4800;
    const timer = window.setTimeout(() => {
      setVoiceState((prev) =>
        prev.kind === 'custom' || prev.kind === 'direct'
          ? { kind: 'direct', text: '', source: '' }
          : prev
      );
    }, duration);
    return () => window.clearTimeout(timer);
  }, [focusTarget, voiceState, lang]);

  const bumpInteraction = useCallback(() => {
    setLastInteractionTick((t) => t + 1);
  }, []);

  const toggleLanguage = useCallback(() => {
    bumpInteraction();
    setVoiceState((voice) => voice.kind === 'direct' ? { ...voice, text: '' } : voice);
    setLang((prev) => (prev === 'zh' ? 'en' : 'zh'));
  }, [bumpInteraction]);

  const handleToggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(REDUCED_MOTION_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const triggerGlassEngulfment = useCallback(
    (variant: GlassEngulfmentVariant, onDone?: () => void) => {
      glassEngulfmentDoneRef.current = onDone ?? null;
      soundEngine.playGlassEngulfment(reducedMotion);
      setGlassEngulfment({ active: true, variant });
    },
    [reducedMotion]
  );

  const handleGlassEngulfmentComplete = useCallback(() => {
    setGlassEngulfment((prev) => ({ ...prev, active: false }));
    const cb = glassEngulfmentDoneRef.current;
    glassEngulfmentDoneRef.current = null;
    cb?.();
  }, []);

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
      if (subtitleLagTimerRef.current !== null) window.clearTimeout(subtitleLagTimerRef.current);
      clearBlink();
      soundEngine.stopCassetteAudio();
    };
  }, [clearBlink]);

  const openedBefore = useRef(new Set<number>());
  useEffect(() => horrorEventEngine.subscribe(event => {
    if (event === 'knock' || event === 'scatter' || event === 'inspect' || event === 'discrepancy') {
      soundEngine.playHorrorAccent(event);
    }
  }), []);

  const resetShiftView = useCallback((stage: ActStage) => {
    setIntroPhase('gameplay');
    setStartupInteractivePreview(false);
    setGlassEngulfment((prev) => (prev.active ? { ...prev, active: false } : prev));
    glassEngulfmentDoneRef.current = null;
    horrorEventEngine.reset();
    openedBefore.current.clear();
    for (const timer of [...peelTimersRef.current, ...cassetteTimersRef.current,
      chuteTimerRef.current, subtitleLagTimerRef.current]) {
      if (timer !== null) window.clearTimeout(timer);
    }
    peelTimersRef.current = [];
    cassetteTimersRef.current = [];
    chuteTimerRef.current = null;
    delayedDrawer.current = null;
    subtitleLagTimerRef.current = null;
    clearBlink();
    stageAnomaliesRef.current = { inkSpread: false, magnifierEvade: false };
    setGuiltLineIndex(null);
    setEndingAJump(null);
    setEndingBJump(null);
    soundEngine.stopCassetteAudio();
    setSaddleOccupied(false);
    setShiftRevision((revision) => revision + 1);
    setSeating(false);
    setEvidenceId(null);
    setPhotoPeelAt(null);
    setManualOpen(false);
    setMarkerMode(false);
    setHoveredPropLabel(null);
    setDialDigits({ 1: stage >= 2 ? DRAWER_PASSCODES[1] : [0, 0, 0, 0], 2: [0, 0, 0, 0] });
    setTapeInsertTrigger(0);
    setIsDeskLampOn(stage !== 4);
    setConsumingItem(null);
    setBlinkCut(false);
    setSubtitleLagging(false);
    setPinnedPcRefs([]);
    setPropClickCounts({ prop_glass: 0, prop_lunchbox: 0, prop_mug: 0, polaroid: 0 });
    setFocusTarget(stage === 4 ? 'monitor' : stage === 3 ? 'desk_docs' : 'none');
    setGameState({
      ...INITIAL_GAME_STATE,
      actStage: stage,
      endingChoice: stage === 4 ? 'B' : null,
      lensBroken: stage >= 3,
      ...(stage >= 2 ? {
        activeDeskFiles: ['manual', 'file01', 'file02'],
        drawerLocks: [false, false, true], unlockedDrawers: [0, 1],
        drawerContents: [[], stage === 2 ? INITIAL_GAME_STATE.drawerContents[1] : [], []],
        magnifierOnDesk: true,
        deskMintsCount: 6,
        deskCoffeeSips: 3,
      } : {}),
      ...(stage >= 3 ? {
        dossiers: { ...INITIAL_GAME_STATE.dossiers, d101: { status: 'approved', attempts: 1, feedbackSlip: null } },
      } : {}),
    });
    setVoiceState(stage === 1 ? { kind: 'wakeup' } : {
      kind: 'direct', source: 'desk-campaign',
      text: stage === 2 ? campaign.stage1.drawerTwoUnlock.onUnlockSubtitle
        : stage === 4 ? campaign.stage3ForkFeedback.onRefuseBranchBTransition : '',
    });
    bumpInteraction();
  }, [bumpInteraction, campaign, clearBlink]);

  const handleJumpActStage = resetShiftView;

  useEffect(() => {
    if (!devModeEnabled) return;

    const onDevKey = (event: KeyboardEvent) => {
      if (event.key === 'F9' || (event.key === 'Escape' && devMenuOpenRef.current)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) setDevMenuVisibility(event.key === 'F9' && !devMenuOpenRef.current);
        return;
      }

      if (event.altKey && !event.ctrlKey && !event.metaKey && /^Digit[1-4]$/.test(event.code)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) handleJumpActStage(Number(event.code.slice(-1)) as ActStage);
      }
    };
    window.addEventListener('keydown', onDevKey, true);
    return () => window.removeEventListener('keydown', onDevKey, true);
  }, [devModeEnabled, handleJumpActStage, setDevMenuVisibility]);

  // Global gameplay keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (consumingItem) return;
      if (e.key==='Escape' && document.querySelector('.cg-window')) return;
      if (e.code === 'KeyM' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey &&
          focusTarget === 'desk_docs' && !manualOpen && !evidenceId &&
          !(e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable="true"]'))) {
        e.preventDefault();
        soundEngine.playKeyClick();
        setMarkerMode((enabled) => !enabled);
        return;
      }
      if (e.key === 'Escape' && evidenceId) {
        e.preventDefault();
        setEvidenceId(null);
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'z' &&
        focusTarget === 'desk_docs'
      ) {
        e.preventDefault();
        setGameState((prev) => {
          const targetDoc =
            prev.lastMarkedDocId && prev.dossiers[prev.lastMarkedDocId].status === 'pending' &&
            prev.redactionHistory[prev.lastMarkedDocId].length > 0
              ? prev.lastMarkedDocId
              : (['d101', 'd102', 'd103'] as Ch01DocId[]).find(
                  (id) => prev.dossiers[id].status === 'pending' && prev.redactionHistory[id].length > 0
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
        return;
      }

      if (e.key === 'Escape') {
        if (manualOpen) {
          e.preventDefault();
          soundEngine.playManualFlip();
          setManualOpen(false);
          return;
        }
        if (focusTarget === 'desk_docs' && markerMode) {
          e.preventDefault();
          setMarkerMode(false);
          return;
        }
        if (focusTarget !== 'none') {
          e.preventDefault();
          setMarkerMode(false);
          if (focusTarget === 'desk_docs') {
            soundEngine.playPaperRustle();
            blinkTo(() => setFocusTarget('none'));
            return;
          }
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

    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusTarget, gameState.openDrawers, manualOpen, markerMode, evidenceId, blinkTo, consumingItem]);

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
          text: campaign.stage1.introSequence.openingSubtitle,
          source: lang === 'zh' ? '工位 #302' : 'DESK #302',
        };
      case 'monitor_hint':
        return {
          text:
            lang === 'zh'
              ? '点击 CRT 显示器屏幕即可拉近进入综合档案终端。'
              : 'Click the CRT monitor screen to focus the workstation terminal.',
          source: lang === 'zh' ? '综合档案终端' : 'TERMINAL',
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
      case 'campaign_dossier_inspect': {
        const doc = gameState.actStage === voiceState.stage
          ? campaignDossierAt(voiceState.stage, voiceState.slot, lang, gameState.lockedRoute)
          : undefined;
        return { text: doc?.onInspectSubtitle ?? '', source: 'desk-campaign' };
      }
      case 'cassette_line': {
        const tape = CASSETTE_TAPES[voiceState.id];
        const lines = lang === 'zh' ? tape.linesZh : tape.linesEn;
        return { text: lines[voiceState.index] ?? '', source: lang === 'zh' ? tape.titleZh : tape.titleEn };
      }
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
          source: lang === 'zh' ? '修复协议' : 'PROTOCOL A',
        };
      }
      case 'endingA_final':
        return {
          text: v2_4_5.asset6_endings.endingA.finalSubtitle,
          source: lang === 'zh' ? '第 1096 个夜班' : 'DAY 1,096',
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
      setHoveredPropLabel(null);
      const nextOpen = !gameState.openDrawers[index];
      soundEngine.playDrawerSlide(nextOpen);
      if (nextOpen && index <= 1) {
        if (openedBefore.current.has(index)) horrorEventEngine.trigger('scatter', gameState.actStage);
        openedBefore.current.add(index);
      }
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
      // Let the slide and the contents speak. Preserve audible cassette lines.
      setVoiceState(v => v.kind === 'cassette_line' ? v : {kind:'direct',text:'',source:''});
    },
    [bumpInteraction, gameState.drawerLocks, gameState.openDrawers, gameState.actStage]
  );

  const handleFocusLock = useCallback(
    (index: 1 | 2) => {
      bumpInteraction();
      soundEngine.playLockRattle();
      setGameState((prev) => ({ ...prev, openDrawers: [false, false, false] }));
      setFocusTarget(index === 1 ? 'lock_drawer_1' : 'lock_drawer_2');
      if (index === 2 && gameState.actStage >= 2) {
        setVoiceState({
          kind: 'custom',
          textZh: '剪报边上的字……封门那天，年份和日子。',
          textEn: 'The note on the clipping… Year and day the door shut.',
          sourceZh: '档案柜', sourceEn: 'CABINET',
        });
      } else if (index === 2) {
        setVoiceState({
          kind: 'custom',
          textZh: '底层抽屉已封存，不在今晚值守范围内。',
          textEn: "The bottom drawer is sealed off — outside tonight's shift scope.",
          sourceZh: '档案柜',
          sourceEn: 'CABINET',
        });
      } else if (!gameState.unlockedDrawers.includes(1)) {
        setVoiceState({ kind: 'direct', text: campaign.stage1.arthurStickyNote.onReadSubtitle, source: 'Arthur' });
      }
    },
    [bumpInteraction, campaign, gameState.unlockedDrawers, gameState.actStage]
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
      // Finish the in-flight decision before locking a route. A late receipt
      // must never change a dossier using the same tray in the next shift.
      if (gameState.activeChuteOp?.kind === 'submission' && chuteTimerRef.current !== null) {
        delayedDrawer.current = drawerIdx;
        return;
      }
      setGameState((prev) => {
        const advancesToTwo = drawerIdx === 1 && prev.actStage === 1;
        const advancesToThree = drawerIdx === 2 && prev.actStage <= 2;
        const nextLocks = [...prev.drawerLocks] as [boolean, boolean, boolean];
        nextLocks[drawerIdx] = false;
        const nextUnlocked = prev.unlockedDrawers.includes(drawerIdx)
          ? prev.unlockedDrawers
          : [...prev.unlockedDrawers, drawerIdx];
        const nextOpen: [boolean, boolean, boolean] = [false, false, false];
        nextOpen[drawerIdx] = true;

        let lockedRoute = prev.lockedRoute;
        if (advancesToThree && !lockedRoute) {
          const retainedS2 =
            prev.routeDecisions.s2_d201_west4 === 'B' ||
            prev.routeDecisions.s2_d202_clipping === 'B';
          lockedRoute =
            prev.routeScoreB > prev.routeScoreA
              ? 'B'
              : prev.routeScoreB === prev.routeScoreA && retainedS2
              ? 'B'
              : 'A';
        }

        const drawerContents = prev.drawerContents.map((contents) => contents.filter(
          (item) => !dossierFiles.includes(item)
        )) as GameState['drawerContents'];
        if (advancesToTwo || advancesToThree) drawerContents[drawerIdx].push('file01', 'file02');
        return {
          ...prev,
          ...((advancesToTwo || advancesToThree) ? { drawerContents } : {}),
          ...(advancesToTwo ? {
            ...resetDeskDocuments,
            actStage: 2 as const,
            deskMintsCount: Math.max(prev.deskMintsCount, 6),
            activeChuteOp: prev.activeChuteOp?.kind === 'submission' ? null : prev.activeChuteOp,
          } : {}),
          ...(advancesToThree ? {
            ...resetDeskDocuments,
            actStage: 3 as const,
            // A crash erased the previous build. Its route-specific successor
            // must still be discoverable after the third drawer unlocks.
            stgCrashedAndRemoved: false,
            lockedRoute,
            endingChoice: lockedRoute,
            lensBroken: true,
            activeChuteOp: prev.activeChuteOp?.kind === 'submission' ? null : prev.activeChuteOp,
          } : {}),
          drawerLocks: nextLocks,
          unlockedDrawers: nextUnlocked,
          openDrawers: nextOpen,
        };
      });
      soundEngine.playDrawerSlide(true);
      openedBefore.current.add(drawerIdx);
      setFocusTarget(`drawer_${drawerIdx}` as FocusTarget);
      setVoiceState({
        kind: 'custom',
        textZh: `${drawerNamesZh[drawerIdx]}的挂锁落在了地上。`,
        textEn: 'The padlock unlatched and fell beside the cabinet.',
        sourceZh: drawerNamesZh[drawerIdx],
        sourceEn: drawerNamesEn[drawerIdx],
      });
      if (drawerIdx === 1) setVoiceState({ kind: 'direct', text: campaign.stage1.drawerTwoUnlock.onUnlockSubtitle, source: '' });
    },
    [bumpInteraction, campaign, gameState.actStage, gameState.activeChuteOp]
  );

  useEffect(() => {
    const drawer = delayedDrawer.current;
    if (drawer === null || gameState.activeChuteOp !== null) return;
    delayedDrawer.current = null;
    if (gameState.drawerLocks[drawer]) handleUnlockComplete(drawer);
  }, [gameState.activeChuteOp, gameState.drawerLocks, handleUnlockComplete]);

  const stopCassettePlaybackInternal = useCallback(() => {
    cassetteTimersRef.current.forEach((t) => window.clearTimeout(t));
    cassetteTimersRef.current = [];
    soundEngine.stopCassetteAudio();
  }, []);

  const handleTakeOutFromDrawer = useCallback(
    (drawerIdx: 0 | 1 | 2, itemId: DrawerItemId) => {
      bumpInteraction();
      if (isDrawerEvidence(itemId)) {
        if (drawerIdx !== 1 || gameState.drawerLocks[1] || !gameState.drawerContents[1].includes(itemId)) return;
        soundEngine.playPaperRustle();
        setEvidenceId(itemId);
        // Reading a clipping leaves it in the drawer for later cross-checks.
        return;
      }
      if (!gameState.drawerContents[drawerIdx].includes(itemId) || gameState.drawerLocks[drawerIdx]) return;
      const meta = TRANSFERABLE_ITEMS_CATALOG[itemId];
      if (isDeskPropItem(itemId) || isPocketItem(itemId)) {
        soundEngine.playKeyClick();
      } else {
        soundEngine.playPaperRustle();
      }

      setGameState((prev) => {
        const nextContents = prev.drawerContents.map((list, idx) =>
          idx === drawerIdx ? list.filter((x) => x !== itemId) : list
        ) as GameState['drawerContents'];

        if (isPocketItem(itemId)) {
          const nextDiscovered =
            itemId === 'prop_cassette' &&
            !prev.discoveredCassettes.includes('tape_personal')
              ? [...prev.discoveredCassettes, 'tape_personal' as CassetteId]
              : prev.discoveredCassettes;
          return {
            ...prev,
            drawerContents: nextContents,
            discoveredCassettes: nextDiscovered,
            ...(itemId === 'prop_magnifier'
              ? { magnifierOnDesk: true }
              : itemId === 'item_biscuits'
              ? { deskBiscuitsCount: prev.deskBiscuitsCount + 1 }
              : itemId === 'item_mints'
              ? { deskMintsCount: prev.deskMintsCount + 3 }
              : itemId === 'item_coffee'
              ? { deskCoffeeCans: prev.deskCoffeeCans + 1 }
              : {}),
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

      if (itemId === 'prop_cassette') {
        stopCassettePlaybackInternal();
        setGameState((prev) => ({
          ...prev,
          loadedCassetteId: 'tape_personal',
          openDrawers: [false, false, false],
          tapeTransport: 'stopped', isTapePlaying: false,
          tapeDeckLidOpen: false,
          tapeCassetteInserted: true,
        }));
        setTapeInsertTrigger((trigger) => trigger + 1);
        setFocusTarget('tape_deck');
        return;
      }
      if (dossierFiles.includes(itemId) || itemId === 'prop_magnifier') {
        setMarkerMode(false);
        setGameState(prev => ({ ...prev, openDrawers: [false, false, false] }));
        blinkTo(() => setFocusTarget('desk_docs'));
        return;
      }
      setVoiceState({
        kind: 'custom',
        textZh: meta.descZh,
        textEn: meta.descEn,
        sourceZh: meta.titleZh,
        sourceEn: meta.titleEn,
      });
    },
    [bumpInteraction, blinkTo, gameState.drawerLocks, gameState.drawerContents, stopCassettePlaybackInternal, lang]
  );

  const startCassettePlaybackSequence = useCallback(
    (cassetteId: CassetteId) => {
      stopCassettePlaybackInternal();
      soundEngine.startCassetteAudio();
      if (horrorEventEngine.trigger('tape', gameState.actStage)) soundEngine.playCassetteWow();

      const tape = CASSETTE_TAPES[cassetteId];
      const lineCount = Math.max(tape.linesEn.length, tape.linesZh.length);
      setVoiceState({ kind: 'cassette_line', id: cassetteId, index: 0 });

      for (let index = 1; index < lineCount; index++) {
        const t = window.setTimeout(() => {
          setVoiceState({ kind: 'cassette_line', id: cassetteId, index });
        }, index * 4300);
        cassetteTimersRef.current.push(t);
      }

      const endT = window.setTimeout(() => {
        soundEngine.stopCassetteAudio();
        setGameState((prev) => ({
          ...prev,
          isTapePlaying: false,
          tapeTransport: 'stopped',
        }));
      }, lineCount * 4300 + 800);
      cassetteTimersRef.current.push(endT);
    },
    [stopCassettePlaybackInternal, gameState.actStage]
  );

  const handleToggleTapeLid = useCallback(() => {
    bumpInteraction();
    setGameState((prev) => {
      const nextOpen = !prev.tapeDeckLidOpen;
      soundEngine.playTapeEject(nextOpen);
      if (nextOpen) {
        stopCassettePlaybackInternal();
      }
      return {
        ...prev,
        tapeDeckLidOpen: nextOpen,
        isTapePlaying: nextOpen ? false : prev.isTapePlaying,
        tapeTransport: nextOpen ? 'stopped' : prev.tapeTransport,
      };
    });
  }, [bumpInteraction, stopCassettePlaybackInternal]);

  const handleSelectCassette = useCallback(
    (id: CassetteId) => {
      bumpInteraction();
      stopCassettePlaybackInternal();
      soundEngine.playTapeEject(false);
      const tape = CASSETTE_TAPES[id];
      setGameState((prev) => ({
        ...prev,
        discoveredCassettes: prev.discoveredCassettes.includes(id)
          ? prev.discoveredCassettes
          : [...prev.discoveredCassettes, id],
        loadedCassetteId: id,
        tapeDeckLidOpen: false,
        tapeCassetteInserted: true,
        isTapePlaying: false,
        tapeTransport: 'stopped',
      }));
      setVoiceState({
        kind: 'custom',
        textZh: `已装入「${tape.titleZh}」，按下播放键即可收听。`,
        textEn: `Loaded "${tape.titleEn}". Press Play to listen.`,
        sourceZh: tape.titleZh,
        sourceEn: tape.titleEn,
      });
    },
    [bumpInteraction, stopCassettePlaybackInternal]
  );

  const handleSetTapeTransport = useCallback(
    (nextState: TapeDeckTransportState) => {
      bumpInteraction();
      if (nextState === 'stopped') {
        stopCassettePlaybackInternal();
        soundEngine.playTapeMechanism(false);
        setGameState((prev) => ({
          ...prev,
          isTapePlaying: false,
          tapeTransport: 'stopped',
        }));
        return;
      }

      if (!gameState.loadedCassetteId) {
        soundEngine.playKeyClick();
        setVoiceState({
          kind: 'custom',
          textZh: '磁带仓是空的。先按弹出键打开仓盖，再从一旁的磁带架挑一盘装进去。',
          textEn: 'The cassette well is empty. Press Eject and pick a tape from the side rack.',
          sourceZh: '录音机',
          sourceEn: 'Tape Deck',
        });
        return;
      }

      if (gameState.tapeDeckLidOpen) {
        soundEngine.playTapeEject(false);
      }

      if (nextState === 'playing') {
        soundEngine.playTapeMechanism(true);
        const id = gameState.loadedCassetteId;
        setGameState((prev) => ({
          ...prev,
          tapeDeckLidOpen: false,
          isTapePlaying: true,
          tapeTransport: 'playing',
          cassettePlayed: true,
        }));
        startCassettePlaybackSequence(id);
        return;
      }

      // Rewinding or Fast-Forwarding
      stopCassettePlaybackInternal();
      soundEngine.playTapeWhir(nextState);
      setGameState((prev) => ({
        ...prev,
        tapeDeckLidOpen: false,
        isTapePlaying: false,
        tapeTransport: nextState,
      }));
      const settleT = window.setTimeout(() => {
        setGameState((prev) => ({ ...prev, tapeTransport: 'stopped' }));
      }, 1350);
      cassetteTimersRef.current.push(settleT);
    },
    [
      bumpInteraction,
      gameState.loadedCassetteId,
      gameState.tapeDeckLidOpen,
      startCassettePlaybackSequence,
      stopCassettePlaybackInternal,
    ]
  );

  const handleCassetteInsertComplete = useCallback(() => {
    // Auto-play after the drawer cassette is inserted into the deck.
    const targetId = gameState.loadedCassetteId ?? 'tape_personal';
    soundEngine.playTapeMechanism(true);
    setGameState((prev) => ({
      ...prev,
      isTapePlaying: true,
      tapeTransport: 'playing',
      cassettePlayed: true,
    }));
    startCassettePlaybackSequence(targetId);
  }, [gameState.loadedCassetteId, startCassettePlaybackSequence]);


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

  // Desktop Low-Poly Cassette Tape Recorder Handler (focuses close-up deck)
  const handleToggleTape = useCallback(() => {
    bumpInteraction();
    setFocusTarget('tape_deck');
  }, [bumpInteraction]);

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
  }, [bumpInteraction]);

  // Focused Left-Rear Vintage Desk Lamp Toggle
  const handleToggleDeskLamp = useCallback(() => {
    bumpInteraction();
    soundEngine.playKeyClick();
    setIsDeskLampOn((prev) => !prev);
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
  }, [bumpInteraction]);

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
      blinkTo(applyTarget);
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
        if (subtitleLagTimerRef.current !== null) window.clearTimeout(subtitleLagTimerRef.current);
        subtitleLagTimerRef.current = window.setTimeout(() => {
          subtitleLagTimerRef.current = null;
          setSubtitleLagging(false);
        }, 180);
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

      if (stage === 1) setVoiceState({ kind: 'prop', id: propId, stage, lineIndex: currentCount });
      else if (target === 'polaroid') setVoiceState({ kind: 'direct', source: '', text: campaign.stage2SyncAnomalies.photoContradictionSubtitle });
      else if (target === 'prop_mug' || target === 'prop_lunchbox') setVoiceState({ kind: 'direct', source: '', text: campaign.snacks[target === 'prop_mug' ? 'item_coffee' : 'item_biscuits'][stage === 2 ? 'stage2Desc' : 'stage3TruthDesc'] });
    }
  }, [blinkTo, bumpInteraction, campaign, focusTarget, isEffectiveLensBroken, isPhase2Doubt, propClickCounts]);

  // Overhead Desk & Chapter 01 Archival Handlers
  const handleAddRedactionStroke = useCallback(
    (docId: Ch01DocId, stroke: RedactionStroke) => {
      bumpInteraction();
      if (gameState.actStage === 2 && !stageAnomaliesRef.current.inkSpread) {
        stageAnomaliesRef.current.inkSpread = true;
        setVoiceState({ kind: 'direct', source: 'desk-campaign', text: campaign.stage2SyncAnomalies.inkSpreadSubtitle });
      }
      setGameState((prev) => ({
        ...prev,
        lastMarkedDocId: docId,
        redactionHistory: {
          ...prev.redactionHistory,
          [docId]: [...prev.redactionHistory[docId], stroke],
        },
      }));
    },
    [bumpInteraction, campaign, gameState.actStage]
  );

  const handleMagnifierEvade = useCallback(() => {
    if (gameState.actStage < 2 || stageAnomaliesRef.current.magnifierEvade) return;
    stageAnomaliesRef.current.magnifierEvade = true;
    setVoiceState({ kind: 'direct', source: 'desk-campaign', text: campaign.stage2SyncAnomalies.magnifierEvadeSubtitle });
  }, [campaign, gameState.actStage]);

  const handleUndoRedaction = useCallback(() => {
    bumpInteraction();
    setGameState((prev) => {
      const targetDoc =
        prev.lastMarkedDocId && prev.dossiers[prev.lastMarkedDocId].status === 'pending' && prev.redactionHistory[prev.lastMarkedDocId].length > 0
          ? prev.lastMarkedDocId
          : (['d101', 'd102', 'd103'] as Ch01DocId[]).find(
              (id) => prev.dossiers[id].status === 'pending' && prev.redactionHistory[id].length > 0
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

  const handleDispenseTagCard = useCallback((doc?: Ch01DocId, category?: CorrectionTagCategory) => {
    bumpInteraction();
    setGameState((prev) => {
      const idx = prev.tagCards.filter((c) => c.attachedDocId === null).length;
      const newCard = {
        id: `tag_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        categories: category ? [category] : [],
        attachedDocId: doc ?? null,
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
        tagCards: prev.tagCards.map((card) => {
          if (card.id === cardId) return { ...card, x, y, attachedDocId, zIndex: 40 };
          if (attachedDocId && card.attachedDocId === attachedDocId) {
            return { ...card, attachedDocId: null, zIndex: 35 };
          }
          return card;
        }),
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

  const enterEnding = useCallback((branch: 'A' | 'B', docId: Ch01DocId) => {
    setMarkerMode(false);
    setEndingBJump(null);
    setFocusTarget(branch === 'B' ? 'monitor' : 'none');
    setIsDeskLampOn(branch === 'A');
    setGameState((prev) => ({
      ...prev, actStage: 4, endingChoice: branch, activeChuteOp: null,
      workCredits: prev.workCredits + APPROVAL_CREDITS,
      openDrawers: [false, false, false],
      tagCards: prev.tagCards.filter((card) => card.attachedDocId !== docId),
      dossiers: { ...prev.dossiers, [docId]: {
        status: 'approved', attempts: prev.dossiers[docId].attempts + 1, feedbackSlip: null,
      } },
      ...(branch === 'A' ? { deskMintsCount: prev.deskMintsCount + 3 } : {}),
    }));
    setVoiceState({ kind: 'direct', source: '', text: branch === 'A'
      ? campaign.stage3ForkFeedback.onRedactBranchATransition
      : campaign.stage3ForkFeedback.onRefuseBranchBTransition });
  }, [campaign]);

  const handleSubmitDossier = useCallback(
    (docId: Ch01DocId) => {
      bumpInteraction();
      if (chuteTimerRef.current !== null || gameState.activeChuteOp !== null || gameState.dossiers[docId].status !== 'pending') return false;
      const { actStage, redactionHistory, tagCards, cumulativeErrors } = gameState;
      const doc = campaignDossierAt(actStage, docId, lang, gameState.lockedRoute);
      if (actStage !== 1 && !doc) return false;
      if (actStage === 3 && docId === 'd102' && (gameState.dossiers.d101.status !== 'approved' || guiltLineIndex !== null)) return false;
      const strokes = redactionHistory[docId];
      const attachedTag = tagCards.find((card) => card.attachedDocId === docId);
      const ink = doc ? evaluateCampaignInk(getDeskDossier(actStage, docId, lang, gameState.lockedRoute), strokes) : null;
      const finalFork = actStage === 3 && doc?.lines.some((line) => line.isFinalForkLine);
      const res = doc && ink
        ? evaluateCampaignSubmission(actStage, doc, ink, attachedTag)
        : evaluateDossierSubmission(docId, strokes, attachedTag, cumulativeErrors + 1, lang);

      if (actStage === 2 && !strokes.length) horrorEventEngine.trigger('discrepancy', actStage);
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
        chuteTimerRef.current = null;

        const retained = !!doc?.allowRetention && !strokes.length;
        const accepted = res.outcome === 'approved' || retained;
        const ending = finalFork && accepted;
        if (accepted || ending) {
          (soundEngine.playCreditChime as (stage?: ActStage, route?: 'A' | 'B' | null) => void)(
            actStage, gameState.lockedRoute
          );
        }
        if (ending) {
          enterEnding(gameState.lockedRoute ?? (strokes.length ? 'A' : 'B'), docId);
          return;
        }
        if (accepted) {
          if (actStage === 3 && docId === 'd101' && guiltMonologue.length) {
            setVoiceState({ kind: 'direct', text: '', source: '' });
            setGuiltLineIndex(0);
          }
          else if (actStage === 2 && strokes.length === 0 && res.outcome !== 'approved') {
            setVoiceState({
              kind: 'custom',
              textZh: '档案未经涂黑直接入库——系统记录了一次“保留原件”覆写。',
              textEn: 'Submitted unredacted — the chute logs a RETENTION OVERRIDE without blocking the shift.',
              sourceZh: '气动回执',
              sourceEn: 'CHUTE RECEIPT',
            });
          } else if (doc) setVoiceState({ kind: 'direct', text: doc.onApproveSubtitle, source: 'desk-campaign' });
        }
        setGameState((prev) => {
          const nextErrCount = prev.cumulativeErrors + 1;
          const isS2Retention = actStage === 2 && retained;

          if (accepted) {
            const nextDecisions = { ...prev.routeDecisions };
            let nextScoreA = prev.routeScoreA;
            let nextScoreB = prev.routeScoreB;

            if (actStage === 1 && docId === 'd102' && res.discretionaryChoice && !nextDecisions.s1_d102_arthur) {
              if (res.discretionaryChoice === 'redacted') {
                nextDecisions.s1_d102_arthur = 'A';
                nextScoreA += 1;
              } else {
                nextDecisions.s1_d102_arthur = 'B';
                nextScoreB += 1;
              }
            } else if (actStage === 2 && (docId === 'd101' || docId === 'd102')) {
              const choiceKey: RouteChoiceKey = docId === 'd101' ? 's2_d201_west4' : 's2_d202_clipping';
              if (!nextDecisions[choiceKey]) {
                if (isS2Retention) {
                  nextDecisions[choiceKey] = 'B';
                  nextScoreB += 2;
                } else {
                  nextDecisions[choiceKey] = 'A';
                  nextScoreA += 2;
                }
              }
            }

            const branch = gameState.lockedRoute === 'B' ? 'stage3B' : 'stage3A';
            const retentionSlip = actStage === 3 && retained
              ? {
                  kind: 'approved' as const,
                  textZh: getCampaignScript('zh').v4[branch].retentionOverrideSlip,
                  textEn: getCampaignScript('en').v4[branch].retentionOverrideSlip,
                }
              : isS2Retention
              ? {
                  kind: 'approved' as const,
                  textZh: '保留原件已登记 · 未执行涂黑（覆写放行）',
                  textEn: 'RETENTION LOGGED · UNREDACTED OVERRIDE ACCEPTED',
                }
              : null;

            return {
              ...prev,
              activeChuteOp: null,
              workCredits: prev.workCredits + APPROVAL_CREDITS,
              complianceScore: prev.complianceScore + (retained ? 0 : 1),
              awarenessScore: prev.awarenessScore + (retained ? 1 : 0),
              routeScoreA: nextScoreA,
              routeScoreB: nextScoreB,
              routeDecisions: nextDecisions,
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
                  feedbackSlip: retentionSlip ?? res.feedbackSlip ?? campaignReceipt(actStage, 'approved'),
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
      return true;
    },
    [bumpInteraction, gameState, lang, enterEnding, guiltLineIndex, guiltMonologue.length]
  );

  const handleInspectDossier = useCallback((docId: Ch01DocId) => {
    const stage = gameState.actStage;
    if (stage !== 2 && stage !== 3) return;
    const doc = campaignDossierAt(stage, docId, lang, gameState.lockedRoute);
    if (!doc || (stage === 3 && docId === 'd102' && (gameState.dossiers.d101.status !== 'approved' || guiltLineIndex !== null))) return;
    setVoiceState({ kind: 'campaign_dossier_inspect', stage, slot: docId });
  }, [gameState.actStage, gameState.lockedRoute, gameState.dossiers.d101.status, guiltLineIndex, lang]);

  const handlePurchaseCommissaryItem = useCallback(
    (itemId: ConsumableItemId, cost: number) => {
      bumpInteraction();
      if (chuteTimerRef.current !== null || gameState.activeChuteOp !== null || gameState.actStage === 4) return;
      if (saddleOccupied || gameState.workCredits < cost) return;
      handleSelectFocus('desk_docs');
      setGameState(prev => prev.activeChuteOp || prev.workCredits < cost ? prev : ({
        ...prev,
        workCredits: prev.workCredits - cost,
        activeChuteOp: { kind: 'delivery', itemId },
      }));
    },
    [bumpInteraction, gameState.actStage, gameState.activeChuteOp, gameState.workCredits, handleSelectFocus, saddleOccupied]
  );

  const unpackDelivery = useCallback(() => {
    const order = gameState.activeChuteOp;
    if (order?.kind !== 'delivery') return;
    setGameState(prev => prev.activeChuteOp !== order ? prev : ({
      ...prev,
      activeChuteOp: null,
      ...(order.itemId === 'item_biscuits'
        ? { deskBiscuitsCount: prev.deskBiscuitsCount + 10 }
        : order.itemId === 'item_mints'
        ? { deskMintsCount: prev.deskMintsCount + 3 }
        : { deskCoffeeCans: prev.deskCoffeeCans + 1 }),
    }));
    if (gameState.actStage === 2 && order.itemId === 'item_coffee') {
      setVoiceState({ kind: 'direct', source: 'desk-campaign', text: campaign.stage2SyncAnomalies.spoiledDeliverySubtitle });
    }
  }, [campaign, gameState.actStage, gameState.activeChuteOp]);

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
      textZh: '交班通告已签收。桌面托盘里还有三份待核销表单。',
      textEn: 'Shift handover logged. Three forms left in the desk tray.',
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
        ? `第 ${gameState.actStage} 幕 · 审批暂缓`
        : `ACT 0${gameState.actStage} · DEFERRED`;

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
      sourceZh: '修复协议',
      sourceEn: 'PROTOCOL A',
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

  const handleDevJumpPreset = useCallback((preset: DevPresetId) => {
    if (preset === 'S1') {
      resetShiftView(1);
      return;
    }
    if (preset === 'S2') {
      resetShiftView(2);
      return;
    }
    if (preset === 'S3-A') {
      resetShiftView(3);
      setDialDigits({ 1: DRAWER_PASSCODES[1], 2: DRAWER_PASSCODES[2] });
      setFocusTarget('none');
      setGameState((prev) => ({
        ...prev,
        actStage: 3,
        activeDeskFiles: ['manual', 'file01'],
        drawerContents: [[], [], ['file02']],
        dossiers: INITIAL_GAME_STATE.dossiers,
        lockedRoute: 'A',
        endingChoice: 'A',
        lensBroken: true,
        deskMintsCount: 6,
        deskCoffeeSips: 3,
        mintUseCount: 3,
        drawerLocks: [false, false, false],
        unlockedDrawers: [0, 1, 2],
        routeScoreA: 6,
        routeScoreB: 1,
        complianceScore: 10,
        awarenessScore: 2,
      }));
      return;
    }
    if (preset === 'S3-B') {
      resetShiftView(3);
      setDialDigits({ 1: DRAWER_PASSCODES[1], 2: DRAWER_PASSCODES[2] });
      setFocusTarget('none');
      setGameState((prev) => ({
        ...prev,
        actStage: 3,
        activeDeskFiles: ['manual', 'file01'],
        drawerContents: [[], [], ['file02']],
        dossiers: INITIAL_GAME_STATE.dossiers,
        lockedRoute: 'B',
        endingChoice: 'B',
        lensBroken: true,
        deskMintsCount: 6,
        deskCoffeeSips: 3,
        mintUseCount: 3,
        drawerLocks: [false, false, false],
        unlockedDrawers: [0, 1, 2],
        routeScoreA: 1,
        routeScoreB: 6,
        complianceScore: 2,
        awarenessScore: 10,
      }));
      return;
    }
    if (preset === 'S4-A') {
      resetShiftView(4);
      setGameState((prev) => ({
        ...prev,
        actStage: 4,
        endingChoice: 'A',
        lensBroken: false,
        drawerLocks: [false, false, false],
        unlockedDrawers: [0, 1, 2],
      }));
      setFocusTarget('none');
      setIsDeskLampOn(true);
      return;
    }
    if (preset === 'S4-B') {
      resetShiftView(4);
      setGameState((prev) => ({
        ...prev,
        actStage: 4,
        endingChoice: 'B',
        lensBroken: true,
        drawerLocks: [false, false, false],
        unlockedDrawers: [0, 1, 2],
      }));
      setFocusTarget('monitor');
    }
  }, [resetShiftView]);

  const handleDevLaunchStg = useCallback(() => {
    setSeating(false);
    setManualOpen(false);
    setEvidenceId(null);
    setMarkerMode(false);
    setEndingBJump(null);
    setGameState((prev) => ({ ...prev, stgCrashedAndRemoved: false, openDrawers: [false, false, false] }));
    setFocusTarget('monitor');
    devJumpNonceRef.current += 1;
    setLaunchAppRequest({ appId: 'pony', nonce: devJumpNonceRef.current });
  }, []);

  const handleRecordRouteChoice = useCallback(
    (key: RouteChoiceKey, side: 'A' | 'B', weight: number, feedback: string) => {
      bumpInteraction();
      setGameState((prev) => {
        if (prev.routeDecisions[key]) return prev;
        // A late play may grant the one-time prize, never retroactive route weight.
        if (prev.lockedRoute) return {
          ...prev, routeDecisions:{...prev.routeDecisions,[key]:side},
        };
        return {
          ...prev,
          routeScoreA: prev.routeScoreA + (side === 'A' ? weight : 0),
          routeScoreB: prev.routeScoreB + (side === 'B' ? weight : 0),
          routeDecisions: { ...prev.routeDecisions, [key]: side },
        };
      });
      setVoiceState({ kind: 'direct', text: feedback, source: 'TCD-OS' });
    },
    [bumpInteraction]
  );

  const mintStock = gameState.deskMintsCount;
  const coffeeStock = gameState.deskCoffeeCans;
  const coffeeSips = gameState.deskCoffeeSips;

  const startConsumption = (item: ConsumableItemId) => {
    if (item === 'item_mints' && mintStock <= 0) return;
    if (item === 'item_biscuits' && gameState.deskBiscuitsCount <= 0) return;
    if (item === 'item_coffee' && coffeeSips <= 0 && coffeeStock <= 0) return;
    setHoveredPropLabel(null);
    setConsumingItem(item);
  };

  const commitConsumption = (item = consumingItem) => {
    if (!item) return;
    if (!consumingItem) {
      soundEngine.playConsume(item === 'item_biscuits' ? 'biscuit' : item === 'item_mints' ? 'mint' : 'coffee');
    }
    bumpInteraction();
    if (item === 'item_mints') {
      horrorEventEngine.trigger('mint', gameState.actStage);
      const route = gameState.lockedRoute ?? gameState.endingChoice;
      const count = Math.min(3, gameState.mintUseCount + 1) as 0 | 1 | 2 | 3;
      const spec = gameState.actStage >= 3 && route
        ? route === 'A' ? campaign.v4.mintTin.s3aOverride : campaign.v4.mintTin.s3bOverride
        : campaign.v4.mintTin.baseStages[count];
      setVoiceState({ kind: 'direct', text: spec.eatSubtitle, source: spec.lidLabel });
    } else {
      const snack = campaign.snacks[item];
      const stage = gameState.actStage;
      setVoiceState({ kind: 'direct', source: 'desk-campaign', text: stage === 1
        ? snack.stage1EatSubtitle : stage === 2 ? snack.stage2EatSubtitle : snack.stage3EatSubtitle });
    }
    setGameState((prev) => {
      if (item === 'item_biscuits') {
        return {
          ...prev,
          deskBiscuitsCount: Math.max(0, prev.deskBiscuitsCount - 1),
        };
      }
      if (item === 'item_mints') {
        return {
          ...prev,
          deskMintsCount: Math.max(0, prev.deskMintsCount - 1),
          mintUseCount: prev.mintUseCount + 1,
        };
      }
      // Coffee: sip from mug; if mug was empty and we had a Cat Coffee Can, open can to refill (3) and take 1 sip -> 2
      if (prev.deskCoffeeSips > 0) {
        return {
          ...prev,
          deskCoffeeSips: prev.deskCoffeeSips - 1,
        };
      }
      if (prev.deskCoffeeCans > 0) {
        return {
          ...prev,
          deskCoffeeCans: prev.deskCoffeeCans - 1,
          deskCoffeeSips: 2,
        };
      }
      return prev;
    });
  };

  const handleDevHorror = (event: HorrorEvent) => {
    setDevMenuVisibility(false);
    if (event === 'hijack') setFocusTarget('monitor');
    if (event === 'knock' || event === 'eye') setFocusTarget('none');
    horrorEventEngine.trigger(event, gameState.actStage, { force: true });
  };
  const handleDevOpenHorrorApp = (appId: OsAppId) => {
    setDevMenuVisibility(false);
    setFocusTarget('monitor');
    setLaunchAppRequest({ appId, nonce: ++devJumpNonceRef.current });
  };

  const handleDevEndingA = useCallback((target: Omit<EndingAJumpTarget, 'nonce'>) => {
    resetShiftView(4);
    devJumpNonceRef.current += 1;
    setEndingAJump({ ...target, nonce: devJumpNonceRef.current });
    setGameState((prev) => ({
      ...prev,
      actStage: 4,
      lockedRoute: 'A',
      endingChoice: 'A',
      lensBroken: false,
      drawerLocks: [false, false, false],
      unlockedDrawers: [0, 1, 2],
    }));
    setFocusTarget('none');
    setIsDeskLampOn(true);
  }, [resetShiftView]);

  const handleDevEndingB = useCallback((target: Omit<EndingBJumpTarget, 'nonce'>) => {
    resetShiftView(4);
    devJumpNonceRef.current += 1;
    setEndingBJump({ ...target, nonce: devJumpNonceRef.current });
    setGameState((prev) => ({
      ...prev,
      actStage: 4,
      lockedRoute: 'B',
      endingChoice: 'B',
      lensBroken: true,
      drawerLocks: [false, false, false],
      unlockedDrawers: [0, 1, 2],
    }));
    setFocusTarget('monitor');
  }, [resetShiftView]);

  const handleDevLaunchSetpiece = useCallback((setpiece: DevSetpieceId) => {
    if (setpiece === 'stg') {
      handleDevLaunchStg();
      return;
    }
    if (setpiece === 'rulepatch') {
      resetShiftView(2);
      setFocusTarget('monitor');
      devJumpNonceRef.current += 1;
      setLaunchAppRequest({ appId: 'rulepatch', nonce: devJumpNonceRef.current });
      return;
    }
    if (setpiece === 'lore_mydocs') {
      resetShiftView(1);
      setFocusTarget('monitor');
      devJumpNonceRef.current += 1;
      setLaunchAppRequest({ appId: 'mydocs', nonce: devJumpNonceRef.current });
      return;
    }
    if (
      setpiece === 'fable_morning' ||
      setpiece === 'fable_meter_reader' ||
      setpiece === 'fable_arthur_handover' ||
      setpiece === 'fable_going_home'
    ) {
      if (setpiece === 'fable_going_home') handleDevJumpPreset('S3-B');
      else if (setpiece === 'fable_morning') resetShiftView(1);
      else resetShiftView(2);
      setFocusTarget('monitor');
      devJumpNonceRef.current += 1;
      setLaunchAppRequest({ appId: 'fable', fableId: setpiece, nonce: devJumpNonceRef.current });
    }
  }, [handleDevJumpPreset, handleDevLaunchStg, resetShiftView]);

  const handleResetGame = useCallback(() => {
    setPinnedPcRefs([]);
    resetShiftView(1);
  }, [resetShiftView]);

  const handleDevEnding = (target: Omit<EndingBJumpTarget, 'nonce'> | null) => {
    resetShiftView(4);
    if (target) {
      devJumpNonceRef.current = Math.max(Date.now(), devJumpNonceRef.current + 1);
      setEndingBJump({ ...target, nonce: devJumpNonceRef.current });
    } else {
      setGameState((prev) => ({ ...prev, endingChoice: 'A', lensBroken: false }));
      setVoiceState({ kind: 'direct', source: '', text: '' });
      setFocusTarget('none');
      setIsDeskLampOn(true);
    }
  };

  const handleDevUnlock = (drawer: 1 | 2) => {
    setDialDigits((prev) => ({ ...prev, [drawer]: DRAWER_PASSCODES[drawer] }));
    if (drawer === 1 && gameState.actStage === 1 &&
        gameState.activeChuteOp?.kind === 'submission' && chuteTimerRef.current !== null) {
      window.clearTimeout(chuteTimerRef.current);
      chuteTimerRef.current = null;
    }
    setGameState((prev) => {
      const drawerLocks = [...prev.drawerLocks] as GameState['drawerLocks'];
      drawerLocks[drawer] = false;
      return {
        ...prev,
        ...(drawer === 1 && prev.actStage === 1 ? {
          ...resetDeskDocuments,
          drawerContents: [
            prev.drawerContents[0].filter((item) => !dossierFiles.includes(item)),
            [...prev.drawerContents[1], 'file01', 'file02'],
            prev.drawerContents[2],
          ] as GameState['drawerContents'],
          actStage: 2 as const,
          deskMintsCount: Math.max(prev.deskMintsCount, 6),
          activeChuteOp: prev.activeChuteOp?.kind === 'submission' ? null : prev.activeChuteOp,
        } : {}),
        drawerLocks,
        unlockedDrawers: prev.unlockedDrawers.includes(drawer)
          ? prev.unlockedDrawers : [...prev.unlockedDrawers, drawer],
      };
    });
    if (focusTarget === `lock_drawer_${drawer}`) setFocusTarget('none');
  };

  const handleDevGrantMagnifier = () => setGameState((prev) => ({
    ...prev,
    magnifierOnDesk: true,
    drawerContents: [
      prev.drawerContents[0].filter((id) => id !== 'prop_magnifier'),
      prev.drawerContents[1], prev.drawerContents[2],
    ],
  }));

  const handleDevGrantTape = () => setGameState((prev) => ({
    ...prev,
    discoveredCassettes: prev.discoveredCassettes.includes('tape_personal')
      ? prev.discoveredCassettes : [...prev.discoveredCassettes, 'tape_personal'],
  }));

  const handleDevOpenStartupDiorama = useCallback(() => {
    setDevMenuVisibility(false);
    setStartupInteractivePreview(true);
    setIntroPhase('startup');
  }, [setDevMenuVisibility]);

  const handleDevTestGlassEngulfment = useCallback(() => {
    setDevMenuVisibility(false);
    const variant: GlassEngulfmentVariant =
      gameState.lockedRoute === 'B' ? 'bloom' : gameState.lockedRoute === 'A' ? 'rot' : 'mixed';
    triggerGlassEngulfment(variant);
  }, [gameState.lockedRoute, setDevMenuVisibility, triggerGlassEngulfment]);

  const completePrologue = useCallback(() => {
    setSeating(false);
    setIntroPhase('gameplay');
  }, []);

  const handleDevReplayPrologue = useCallback(() => {
    setDevMenuVisibility(false);
    setFocusTarget('none');
    setIntroPhase('prologue');
  }, [setDevMenuVisibility]);

  const handleDevFocus = (target: FocusTarget) => {
    setIntroPhase('gameplay');
    clearBlink();
    setBlinkCut(false);
    setSeating(false);
    setManualOpen(false);
    setEvidenceId(null);
    setMarkerMode(false);
    setHoveredPropLabel(null);
    setEndingBJump(null);
    setGameState((prev) => ({
      ...prev, openDrawers: [false, false, false],
      endingChoice: prev.actStage === 4 ? null : prev.endingChoice,
    }));
    setFocusTarget(target);
    if (target === 'lock_drawer_1') handleFocusLock(1);
    else soundEngine.playKeyClick();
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
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Dimmed Backdrop when Holding a 3D Prop in Front of Camera (pointer-events: none for 360° drag) */}
      {isPropInspecting && <div className="prop-inspect-vignette" />}

      {/* Fullscreen First-Person 3D Low-Poly Office Desk Scene (Includes True 3D Overhead Desk & Tape Deck Close-Up) */}
      <PerceptualAlienationLayer
        key={shiftRevision}
        stage={gameState.actStage}
        route={gameState.lockedRoute ?? gameState.endingChoice}
      />
      <DeskScene
        inspecting={consumingItem}
        prologueActive={introPhase === 'prologue'}
        reducedMotion={reducedMotion}
        onPrologueComplete={completePrologue}
        key={`desk-${shiftRevision}`}
        seating={seating}
        photoPeelAt={photoPeelAt}
        lang={lang}
        actStage={gameState.actStage}
        focusTarget={focusTarget}
        isDeskIdle={isDeskIdle}
        lensBroken={isEffectiveLensBroken}
        endingChoice={gameState.endingChoice}
        lockedRoute={gameState.lockedRoute}
        mintUseCount={gameState.mintUseCount}
        mintStock={mintStock}
        coffeeStock={coffeeStock}
        coffeeSips={coffeeSips}
        onUseMintTin={(quick,index,slots) => {
          if (quick) return commitConsumption('item_mints');
          setMintPick({index,slots});
          startConsumption('item_mints');
        }}
        onDrinkCoffee={() => startConsumption('item_coffee')}
        onEatDeskBiscuit={quick => quick ? commitConsumption('item_biscuits') : startConsumption('item_biscuits')}
        endingARedactedCount={
          gameState.endingChoice === 'A' ? gameState.endingARedacted.length : 0
        }
        brightness={brightness}
        drawerLocks={gameState.drawerLocks}
        openDrawers={gameState.openDrawers}
        drawerContents={gameState.actStage === 3 &&
          (gameState.dossiers.d101.status !== 'approved' || guiltLineIndex !== null)
          ? [gameState.drawerContents[0], gameState.drawerContents[1],
            gameState.drawerContents[2].filter((id) => id !== 'file02')]
          : gameState.drawerContents}
        dialDigits={dialDigits}
        passcodes={DRAWER_PASSCODES}
        isTapePlaying={gameState.isTapePlaying}
        tapeInsertTrigger={tapeInsertTrigger}
        isDeskLampOn={!seating && isDeskLampOn}
        activeDeskFiles={gameState.activeDeskFiles}
        deskPropItems={gameState.deskPropItems}
        magnifierOnDesk={gameState.magnifierOnDesk}
        deskBiscuitsCount={gameState.deskBiscuitsCount}
        chuteProcessing={gameState.activeChuteOp !== null}
        markerMode={markerMode}
        redactedTargets={gameState.redactedDocTargets}
        redactionHistory={gameState.redactionHistory}
        tagCards={gameState.tagCards}
        dossiers={gameState.dossiers}
        activeChuteOp={gameState.activeChuteOp}
        discoveredCassettes={gameState.discoveredCassettes}
        loadedCassetteId={gameState.loadedCassetteId}
        tapeDeckLidOpen={gameState.tapeDeckLidOpen}
        tapeTransport={gameState.tapeTransport}
        screenOverlayRef={screenOverlayRef}
        onSelectFocus={handleSelectFocus}
        onToggleDrawer={handleToggleDrawer}
        onFocusLock={handleFocusLock}
        onCommitDialDigit={handleCommitDialDigit}
        onUnlockComplete={handleUnlockComplete}
        onPickDrawerItem={handleTakeOutFromDrawer}
        onToggleTape={handleToggleTape}
        onCassetteInsertComplete={handleCassetteInsertComplete}
        onInspectPlant={handleInspectPlant}
        onToggleDeskLamp={handleToggleDeskLamp}
        onInspectCalendar={handleInspectCalendar}
        onToggleMarkerMode={handleToggleMarkerMode}
        onMarkTargetRedacted={handleMarkDocTargetRedacted}
        onAddRedactionStroke={handleAddRedactionStroke}
        onUndoRedaction={handleUndoRedaction}
        onDispenseTagCard={handleDispenseTagCard}
        onToggleTagCategory={handleToggleTagCategory}
        onReturnTagCard={id=>setGameState(prev=>({...prev,tagCards:prev.tagCards.filter(c=>c.id!==id)}))}
        onMoveTagCard={handleMoveTagCard}
        onDetachTagCard={handleDetachTagCard}
        onSubmitDossier={handleSubmitDossier}
          onUnpackDelivery={unpackDelivery}
          onSaddleChange={setSaddleOccupied}
        onInspectDossier={handleInspectDossier}
        sealedDossierHeld={guiltLineIndex !== null}
        onMagnifierEvade={handleMagnifierEvade}
        onInspectStickyNote={() => setVoiceState({ kind: 'direct', source: 'desk-campaign', text: campaign.stage1.arthurStickyNote.onReadSubtitle })}
        manualOpen={manualOpen}
        onOpenManual={() => {
          soundEngine.playManualFlip();
          setManualOpen(true);
        }}
        onToggleTapeLid={handleToggleTapeLid}
        onSelectCassette={handleSelectCassette}
        onSetTapeTransport={handleSetTapeTransport}
        onHoverPropChange={setHoveredPropLabel}
      />

      {/* Slide-Out Hardcover Employee Manual (triggered by clicking the 3D manual book on the left edge) */}
      <EmployeeManualDrawer
        lang={lang}
        isOpen={manualOpen}
        onSetOpen={setManualOpen}
        hideSpineTab
      />

      {/* Continuously Projected Live 3D-Aligned CRT Screen Hosting TCD-OS 2.3 */}
      <div
        ref={screenOverlayRef}
        className="crt-overlay-portal"
        hidden={introPhase === 'prologue'}
        style={{ opacity: 0, pointerEvents: 'none', visibility: 'hidden' }}
      >
        <CommissaryContext.Provider value={{ route: gameState.lockedRoute, saddleOccupied }}>
        <TcdOsDesktop
          personalTape={gameState.loadedCassetteId === 'tape_personal' && gameState.cassettePlayed}
          key={`os-${shiftRevision}`}
          lang={lang}
          actStage={gameState.actStage}
          isEffectiveLensBroken={isEffectiveLensBroken}
          shiftNoticeAcknowledged={gameState.shiftNoticeAcknowledged}
          resignationRejected={gameState.resignationRejected}
          complianceScore={gameState.complianceScore}
          awarenessScore={gameState.awarenessScore}
          drawerLocks={gameState.drawerLocks}
          lockedRoute={gameState.lockedRoute}
          routeDecisions={gameState.routeDecisions}
          onRecordRouteChoice={handleRecordRouteChoice}
          endingChoice={gameState.endingChoice}
          endingARedacted={gameState.endingARedacted}
          endingBSelection={gameState.endingBSelection}
          peelStage={gameState.peelStage}
          isMonitorFocused={focusTarget === 'monitor'}
          isScreenVisible={focusTarget === 'monitor' || focusTarget === 'none'}
          workCredits={gameState.workCredits}
          activeChuteOp={gameState.activeChuteOp}
          stgCrashedAndRemoved={gameState.stgCrashedAndRemoved}
          launchAppRequest={launchAppRequest}
          onPurchaseCommissaryItem={handlePurchaseCommissaryItem}
          onStgCrashedAndRemoved={() =>
            setGameState((prev) => prev.actStage === gameState.actStage
              ? { ...prev, stgCrashedAndRemoved: true } : prev)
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
          onResetGame={handleResetGame}
          pinnedRefIds={pinnedPcRefs.map((r) => r.id)}
          onPinRef={handlePinPcRef}
          onRewardCredits={(delta) =>
            setGameState((prev) => ({ ...prev, workCredits: prev.workCredits + delta }))
          }
        />
        </CommissaryContext.Provider>
      </div>

      {/* Keep PC reference windows with the monitor, clear of the physical desk. */}
      {focusTarget === 'monitor' && <PinnedRefDock
        lang={lang}
        pinnedRefs={pinnedPcRefs}
        visible
        onUnpin={handleUnpinPcRef}
        onFocusMonitor={() => handleSelectFocus('monitor')}
      />}

      {/* Minimalist HUD: Collapsed Corner Gear + Single Bottom-Edge Subtitle Line */}
      {introPhase !== 'prologue' && <SubtitleHUD
        lang={lang}
        actStage={gameState.actStage}
        focusTarget={focusTarget}
        lensBroken={isEffectiveLensBroken}
        endingARedactedCount={
          gameState.endingChoice === 'A' ? gameState.endingARedacted.length : 0
        }
        hoveredPropLabel={hoveredPropLabel}
        innerVoice={evidence ? evidence.onInspectSubtitles.join(' ') : guiltLine ?? innerVoiceText}
        innerVoiceSource={evidence ? '' : guiltLine ? 'desk-campaign' : innerVoiceSource}
        subtitleLagging={subtitleLagging}
        brightness={brightness}
        onChangeBrightness={setBrightness}
        onToggleLang={toggleLanguage}
      />}
      {devModeEnabled && (introPhase !== 'startup' || devMenuOpen) && (
        <DevMenu
          open={devMenuOpen}
          stage={gameState.actStage}
          routeTag={gameState.endingChoice ? `ROUTE ${gameState.endingChoice}` : 'NEUTRAL'}
          focusTarget={focusTarget}
          credits={gameState.workCredits}
          reducedMotion={reducedMotion}
          onToggle={() => setDevMenuVisibility(!devMenuOpenRef.current)}
          onClose={() => setDevMenuVisibility(false)}
          onJumpPreset={handleDevJumpPreset}
          onLaunchSetpiece={handleDevLaunchSetpiece}
          onOpenStartupDiorama={handleDevOpenStartupDiorama}
          onTestGlassEngulfment={handleDevTestGlassEngulfment}
          onReplayPrologue={handleDevReplayPrologue}
          onToggleReducedMotion={handleToggleReducedMotion}
          onHorrorEvent={handleDevHorror}
          onOpenHorrorApp={handleDevOpenHorrorApp}
          onEndingA={handleDevEndingA}
          onEndingB={handleDevEndingB}
          onUnlock={handleDevUnlock}
          onGrantMagnifier={handleDevGrantMagnifier}
          onGrantTape={handleDevGrantTape}
          onGrantCredits={() => setGameState((prev) => ({ ...prev, workCredits: prev.workCredits + 10 }))}
          onFocus={handleDevFocus}
          onReset={handleResetGame}
        />
      )}
      {/* Consumable Bite/Sip Animation Overlay */}
      <ConsumeOverlay
        mintPick={mintPick}
        lang={lang}
        actStage={gameState.actStage}
        route={gameState.lockedRoute ?? gameState.endingChoice ?? 'neutral'}
        lensBroken={isEffectiveLensBroken}
        mintUseCount={gameState.mintUseCount}
        remaining={
          consumingItem === 'item_mints'
            ? mintStock
            : consumingItem === 'item_coffee'
            ? coffeeSips > 0
              ? coffeeSips
              : 3
            : gameState.deskBiscuitsCount
        }
        item={consumingItem}
        onConsume={() => commitConsumption()}
        onDismiss={() => setConsumingItem(null)}
      />



      {/* Fast ~0.15s Blink-Cut Transition Veil */}
      {blinkCut && <div className="blink-cut-veil" aria-hidden="true" />}
      {seating && introPhase === 'gameplay' && <div className="seating-blackout" aria-hidden="true" />}
      {introPhase === 'startup' && (
        <StartupDiorama3D
          lang={lang}
          reducedMotion={reducedMotion}
          interactivePreview={startupInteractivePreview}
          onToggleLang={toggleLanguage}
          onToggleReducedMotion={handleToggleReducedMotion}
          onComplete={() => {
            setStartupInteractivePreview(false);
            setIntroPhase('prologue');
          }}
        />
      )}
      {introPhase === 'prologue' && (
        <PrologueSequence
          lang={lang}
          reducedMotion={reducedMotion}
          onComplete={completePrologue}
        />
      )}
      <GlassEngulfment3D
        active={glassEngulfment.active}
        reducedMotion={reducedMotion}
        variant={glassEngulfment.variant}
        onComplete={handleGlassEngulfmentComplete}
      />
      {gameState.actStage === 4 && gameState.endingChoice === 'A' && (
        <EndingA key={`ending-a-${shiftRevision}`} initialJump={endingAJump} script={campaign.branchA} lang={lang} onReplay={handleResetGame} />
      )}
      {gameState.actStage === 4 && gameState.endingChoice === 'B' && (
        <EndingB key={`ending-b-${shiftRevision}`} initialJump={endingBJump} script={campaign.branchB} lang={lang} openingLine={campaign.stage3ForkFeedback.onRefuseBranchBTransition} onReveal={handlePerspectiveReveal} onReplay={handleResetGame} />
      )}

      {evidence && (
        <div className="evidence-scrim" onClick={e=>{ if (e.target===e.currentTarget) setEvidenceId(null); }} onContextMenu={(event) => { event.preventDefault(); setEvidenceId(null); }}>
          <article className="evidence-sheet" data-copy={evidence.id} role="dialog" aria-modal="true" aria-label={evidence.title}>
            <button type="button" className="evidence-close" aria-label={lang === 'zh' ? '放回原处' : 'Put back'} autoFocus onClick={() => setEvidenceId(null)}>×</button>
            <header><b>{evidence.code}</b><time>{evidence.date}</time></header>
            <h2>{evidence.title}</h2>
            <div className="copy-imprint">{evidence.issuer}</div>
            {evidence.body.map((line) => <p key={line}>{line}</p>)}
            {evidence.handwrittenMargin && <aside>{evidence.handwrittenMargin}</aside>}
          </article>
        </div>
      )}
    </div>
  );
};

export default App;

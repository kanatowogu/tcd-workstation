export type ActStage = 1 | 2 | 3 | 4;

export type RedactTargetId =
  | 'f1_target1'
  | 'f1_target2'
  | 'f3_target1'
  | 'f4_target1'
  | 'f5_target1';

export type PropId = 'prop_lunchbox' | 'prop_mug' | 'prop_glass';
export type V2PropId = PropId | 'polaroid';
export type EndingARedactId = 'endA_1' | 'endA_2' | 'endA_3';
export type AuditOptionId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type DeskFileId =
  | 'manual'
  | 'file01'
  | 'file02'
  | 'file03'
  | 'file04'
  | 'file05'
  | 'memo_requisition'
  | 'memo_archive_index';

export type DeskPropItemId = 'prop_magnifier' | 'prop_stamp';
export type ConsumableItemId = 'item_biscuits' | 'item_mints' | 'item_coffee';
export type PocketItemId =
  | 'prop_cassette'
  | 'prop_photo_scrap'
  | 'prop_magnifier'
  | ConsumableItemId;
export type TransferableItemId = DeskFileId | DeskPropItemId | PocketItemId;
export type DrawerEvidenceId = 'ev_west4_slip' | 'ev_rx_receipt' | 'ev_photo_envelope';
export type DrawerItemId = TransferableItemId | DrawerEvidenceId;
export const isDrawerEvidence = (id: DrawerItemId): id is DrawerEvidenceId =>
  id === 'ev_west4_slip' || id === 'ev_rx_receipt' || id === 'ev_photo_envelope';

export type Ch01DocId = 'd101' | 'd102' | 'd103';
export type Ch01RefId = 'ref101' | 'ref102';
export type DeskSurfaceItemId =
  | Ch01DocId
  | Ch01RefId
  | 'arthur_note'
  | 'family_photo'
  | 'desk_biscuits';

export type CorrectionTagCategory =
  | 'figures'
  | 'dates'
  | 'personnel'
  | 'events'
  | 'images'
  | 'other';

export interface PocketInventoryEntry {
  id: PocketItemId;
  count: number;
}

export interface RedactionStroke {
  id: string;
  points: Array<{ x: number; y: number }>;
  width: number;
}

export interface CorrectionTagCard {
  id: string;
  categories: CorrectionTagCategory[];
  attachedDocId: Ch01DocId | null;
  x: number;
  y: number;
  zIndex: number;
}

export interface FeedbackSlip {
  kind:
    | 'approved'
    | 'missing_redaction'
    | 'missing_tag'
    | 'wrong_category'
    | 'excessive_redaction';
  textZh: string;
  textEn: string;
  surveillanceNoteZh?: string;
  surveillanceNoteEn?: string;
  handwritten?: boolean;
}

export interface DossierRuntimeState {
  status: 'pending' | 'processing' | 'approved';
  attempts: number;
  feedbackSlip: FeedbackSlip | null;
}

export interface DeskItemPos {
  x: number;
  y: number;
  zIndex: number;
  rot: number;
}

export type ActiveChuteOp =
  | null
  | { kind: 'submission'; docId: Ch01DocId }
  | { kind: 'delivery'; itemId: ConsumableItemId };

export type OsAppId =
  | 'intranet'
  | 'mydocs'
  | 'pictures'
  | 'archivedb'
  | 'commissary'
  | 'pony'
  | 'rulepatch'
  | 'fable'
  | 'paint'
  | 'notepad'
  | 'calc'
  | 'recycle'
  | 'sysmon'
  | 'audit';

export type CassetteId = 'tape_handover' | 'tape_ambient' | 'tape_personal';
export type TapeDeckTransportState =
  | 'stopped'
  | 'playing'
  | 'rewinding'
  | 'fast_forwarding';

export type Language = 'zh' | 'en';

export type FocusTarget =
  | 'none'
  | 'monitor'
  | 'partition'
  | 'tape_deck'
  | 'prop_lunchbox'
  | 'prop_mug'
  | 'prop_mint_tin'
  | 'polaroid'
  | 'prop_magnifier'
  | 'prop_cassette'
  | 'prop_stamp'
  | 'drawer_0'
  | 'drawer_1'
  | 'drawer_2'
  | 'lock_drawer_1'
  | 'lock_drawer_2'
  | 'desk_docs';

export type RouteChoiceKey =
  | 's1_d102_arthur'
  | 's2_d201_west4'
  | 's2_d202_clipping'
  | 'pc_choice_archive_s2'
  | 'pc_choice_intranet_s2'
  | 'pc_choice_photo_s2'
  | 'pc_choice_rulepatch_s2';

export interface PinnedPcRef {
  id: string;
  sourceApp: 'intranet' | 'archivedb' | 'mydocs' | 'pictures';
  code?: string;
  titleZh: string;
  titleEn: string;
  bodyZh: string;
  bodyEn: string;
  imageSrc?: string;
}

export interface GameState {
  // Core narrative progression milestones (decoupled from raw redaction counts)
  actStage: ActStage;
  isPhase2Doubt: boolean;
  lensBroken: boolean;
  resignationRejected: boolean;
  endingChoice: 'A' | 'B' | null;
  endingARedacted: EndingARedactId[];
  endingBSelection: 'E' | 'F' | null;
  peelStage: 0 | 1 | 2 | 3;

  // Dual-track player agency (never soft-locks progression; strictly hidden from HUD)
  complianceScore: number;
  awarenessScore: number;
  routeScoreA: number;
  routeScoreB: number;
  lockedRoute: 'A' | 'B' | null;
  routeDecisions: Partial<Record<RouteChoiceKey, 'A' | 'B'>>;
  mintUseCount: number;
  shiftNoticeAcknowledged: boolean;
  discoveredAnomalies: string[];

  // 3D Desk prop inspection tracking
  inspectedProps: V2PropId[];
  phase2PropsInspected: V2PropId[];
  phase3PropsInspected: V2PropId[];

  // Phase 2 extensibility interfaces (3-tier locked filing cabinet & physical workbench)
  drawerLocks: [boolean, boolean, boolean];
  unlockedDrawers: number[];
  openDrawers: [boolean, boolean, boolean];
  isTapePlaying: boolean;
  discoveredCassettes: CassetteId[];
  loadedCassetteId: CassetteId | null;
  tapeDeckLidOpen: boolean;
  tapeTransport: TapeDeckTransportState;
  activeDeskFiles: DeskFileId[];
  drawerContents: [DrawerItemId[], DrawerItemId[], DrawerItemId[]];
  deskPropItems: DeskPropItemId[];
  pocketItems: PocketItemId[];
  tapeCassetteInserted: boolean;
  redactedDocTargets: string[];

  // Quote de-duplication
  lastResignQuoteIndex: number;
  lastIdleBanterIndex: number;

  // Chapter 01 Vertical Slice & Physical Desk Supply State
  pocketInventory: PocketInventoryEntry[];
  hasAcquiredPocketItem: boolean;
  magnifierOnDesk: boolean;
  magnifierDeskPos: { x: number; y: number };
  deskBiscuitsCount: number;
  deskMintsCount: number;
  deskCoffeeSips: number;
  deskCoffeeCans: number;
  deskLayout: Record<DeskSurfaceItemId, DeskItemPos>;
  redactionHistory: Record<Ch01DocId, RedactionStroke[]>;
  lastMarkedDocId: Ch01DocId | null;
  tagCards: CorrectionTagCard[];
  dossiers: Record<Ch01DocId, DossierRuntimeState>;
  workCredits: number;
  cumulativeErrors: number;
  discretionaryArthurRemark: 'undecided' | 'kept' | 'redacted';
  activeChuteOp: ActiveChuteOp;
  cassettePlayed: boolean;
  stgCrashedAndRemoved: boolean;
}

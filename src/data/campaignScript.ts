import { CorrectionTagCategory, ConsumableItemId, Language } from '../types';

/* ============================================================================
 * 《更正部 / The Correction Department (TCD)》 v4.0
 * 4-Stage Spatial Structure (S1 → S2 → S3-A / S3-B → S4-A / S4-B)
 * Dual Monster Endings · Hidden S1–S2 Branching · Mutating Mint Tin
 *
 * Strict Editorial Standards (tcd12.7.md v4.0):
 * 1. Pure single-language isolation: `en` is 100% English, `zh` is 100% Chinese.
 * 2. Current date: Nov 13, 2583. Zero real-world era tags / countries / brands.
 * 3. Zero premature S1 spoilers, zero raw SAN/route meters, zero AI clichés.
 * 4. Mint Tin is NEVER explained away as real-world psychiatric medication.
 * 5. Both S4-A and S4-B are Monster Endings pointing to the SAME reality.
 * ============================================================================ */

export interface CampaignDossierLine {
  id: string;
  label: string;
  value: string;
  isRequiredRedaction?: boolean;
  isDiscretionary?: boolean;
  isFinalForkLine?: boolean;
}

export interface CampaignDossier {
  id: string;
  stage: 2 | 3;
  code: string;
  stamp: string;
  title: string;
  department: string;
  date: string;
  lines: CampaignDossierLine[];
  footnote: string;
  requiredCategory: CorrectionTagCategory;
  creditReward: number;
  allowRetention?: boolean;
  onInspectSubtitle: string;
  onApproveSubtitle: string;
  onRetainSubtitle?: string;
  onRefuseForkSubtitle?: string;
}

export interface CampaignBulletin {
  id: string;
  stage: 2 | 3;
  masthead: string;
  issue: string;
  headline: string;
  subhead: string;
  columns: [string, string];
  boxTitle: string;
  boxRows: Array<{ label: string; value: string }>;
}

export interface DrawerTwoEvidence {
  id: 'ev_west4_slip' | 'ev_rx_receipt' | 'ev_photo_envelope';
  code: string;
  title: string;
  issuer: string;
  date: string;
  body: string[];
  handwrittenMargin?: string;
  onInspectSubtitles: string[];
}

export interface PneumaticSlipTier {
  tier: 'missing_redaction' | 'missing_tag' | 'wrong_category' | 'excessive_redaction' | 'approved';
  handwritten?: boolean;
  stage1Text: string;
  stage1EscalatedText: string;
  stage2AbnormalText: string;
  stage3ColdText: string;
}

export interface SnackStageText {
  id: ConsumableItemId;
  name: string;
  stage1Desc: string;
  stage1EatSubtitle: string;
  stage2Desc: string;
  stage2EatSubtitle: string;
  stage3TruthDesc: string;
  stage3EatSubtitle: string;
}

export interface MintTinStageSpec {
  usesStage: 0 | 1 | 2 | 3;
  lidLabel: string;
  subLabel: string;
  inspectDesc: string;
  eatSubtitle: string;
  textureKey: 'mint_tin_s1' | 'mint_tin_s3a' | 'mint_tin_s3b';
}

export interface PcRouteChoiceSpec {
  id: 'pc_choice_archive_s2' | 'pc_choice_intranet_s2' | 'pc_choice_photo_s2';
  app: 'archivedb' | 'intranet' | 'pictures';
  weight: 1 | 2;
  promptTitle: string;
  promptBody: string;
  optionALabel: string;
  optionAFeedback: string;
  optionBLabel: string;
  optionBFeedback: string;
}

export interface PropDiffCopy {
  coffeeMug: string;
  coaster: string;
  deskLamp: string;
  lunchbox: string;
  pottedPlant: string;
  filingCabinet: string;
  frostedPartition: string;
}

export interface Stage3BranchSpec {
  route: 'A' | 'B';
  cabinet3UnlockSubtitle: string;
  cabinet3OpenSubtitle: string;
  dossiers: {
    d301: CampaignDossier;
    d302: CampaignDossier;
  };
  retentionOverrideSlip: string;
  propDiffs: PropDiffCopy;
}

export interface MonsterEndingSpec {
  route: 'A' | 'B';
  endingCode: string;
  endingTitle: string;
  endingSubtitle: string;
  stgCollapseTitle: string;
  stgCollapseLines: string[];
  revealSubtitles: string[];
  closingStatement: string;
  credits: string[];
  replayLabel: string;
}

export interface StgStageCopy {
  s1Title: string;
  s1Launch: string;
  s2Title: string;
  s2Flicker: string;
  s3aTitle: string;
  s3aSubtitle: string;
  s3bTitle: string;
  s3bSubtitle: string;
}

export interface CampaignV4Extension {
  cabinets: {
    cabinet2Password: '2847';
    cabinet3Password: '8014';
    cabinet1Hint: string;
    cabinet2WrongCode: string;
    cabinet3LockedHint: string;
    cabinet3WrongCode: string;
  };
  mintTin: {
    arrivalSubtitle: string;
    baseStages: [MintTinStageSpec, MintTinStageSpec, MintTinStageSpec, MintTinStageSpec];
    s3aOverride: MintTinStageSpec;
    s3bOverride: MintTinStageSpec;
  };
  s2RetentionSlips: {
    d201: string;
    d202: string;
  };
  pcChoices: Record<PcRouteChoiceSpec['id'], PcRouteChoiceSpec>;
  stage3A: Stage3BranchSpec;
  stage3B: Stage3BranchSpec;
  stgEvolution: StgStageCopy;
  endingS4A: MonsterEndingSpec;
  endingS4B: MonsterEndingSpec;
}

export interface CampaignScriptBundle {
  stage1: {
    introSequence: {
      durationMs: number;
      cameraSettleMs: number;
      audioCues: string[];
      openingSubtitle: string;
    };
    arthurStickyNote: {
      header: string;
      date: string;
      lines: string[];
      onReadSubtitle: string;
    };
    operatingManual: {
      title: string;
      edition: string;
      creed: string;
      sections: Array<{ heading: string; body: string }>;
      footer: string;
    };
    stgReactions: {
      onLaunch: string;
      onBsod: string;
      onRebootIconGone: string;
    };
    drawerTwoUnlock: {
      onUnlockSubtitle: string;
      onOpenEmptyCheckSubtitle: string;
    };
  };
  snacks: Record<ConsumableItemId, SnackStageText>;
  pneumaticSlips: Record<PneumaticSlipTier['tier'], PneumaticSlipTier>;
  drawer2Evidences: DrawerTwoEvidence[];
  stage2Bulletins: Record<'ref201' | 'ref202', CampaignBulletin>;
  stage2Dossiers: Record<'d201' | 'd202', CampaignDossier>;
  stage2SyncAnomalies: {
    inkSpreadSubtitle: string;
    photoContradictionSubtitle: string;
    magnifierEvadeSubtitle: string;
    spoiledDeliverySubtitle: string;
  };
  stage3Dossiers: Record<'d301' | 'd302', CampaignDossier>;
  stage3ForkFeedback: {
    guiltShieldMonologue: string[];
    onRedactBranchATransition: string;
    onRefuseBranchBTransition: string;
  };
  branchA: {
    endingCode: string;
    endingTitle: string;
    endingSubtitle: string;
    pneumaticReturnSlip: {
      header: string;
      stamp: string;
      lines: string[];
    };
    sequenceLines: Array<{ cue: string; speaker: string; text: string }>;
    nextShiftNotice: string;
    closingStatement: string;
    credits: string[];
    replayLabel: string;
  };
  branchB: {
    endingCode: string;
    endingTitle: string;
    endingSubtitle: string;
    pixelRpg: {
      windowTitle: string;
      bgmCue: string;
      backdropAsset: string;
      scenes: Array<{
        id: string;
        location: string;
        speaker: string;
        text: string;
        happyChoice: string;
        refuseChoice: string;
        forcedRewriteText: string;
      }>;
      dodgingButtonHint: string;
      breakthroughLine: string;
    };
    fakeSummaryTear: {
      fakeTitle: string;
      fakeBadge: string;
      fakeStats: string[];
      fakeButton: string;
      tearSequence: string[];
    };
    perspectiveReveal: {
      recBadge: string;
      timestamp: string;
      fpsLabel: string;
      signalStatus: string;
      revealAsset: string;
      telemetryLines: string[];
      revealSubtitles: string[];
      closingStatement: string;
    };
    credits: string[];
    replayLabel: string;
  };
  v4: CampaignV4Extension;
}

/* ============================================================================
 * ENGLISH MASTER SCRIPT (`en`) — v4.0
 * ============================================================================ */

const CAMPAIGN_SCRIPT_EN: CampaignScriptBundle = {
  stage1: {
    introSequence: {
      durationMs: 1500,
      cameraSettleMs: 200,
      audioCues: [
        'Heavy steel door latches shut',
        'Rubber soles step twice across concrete',
        'Pneumatic office chair cylinder settles',
        'Desk lamp pull-cord clicks on',
      ],
      openingSubtitle: 'The radiator is actually ticking tonight. Better read Arthur\'s note first.',
    },
    arthurStickyNote: {
      header: 'From Arthur',
      date: 'Nov 13 · Handover',
      lines: [
        'Three forms tonight: check rations and schedules against the bulletins, verify the personnel roll in Archive DB.',
        'Facilities swapped the chute gasket—returns kick back in three or four seconds. Don\'t forget the tag cards.',
        'Left two sleeves of "Little Reed" Biscuits by the monitor. I took two; rest are yours.',
        'Off tomorrow—see you after.',
      ],
      onReadSubtitle: 'He always says two and takes four. Fine—let me clear the tray.',
    },
    operatingManual: {
      title: 'General Archive & Correction Office · Sector B Night Manual',
      edition: '2583 Revision',
      creed: 'The Correction Department does not investigate facts. It maintains the consistency of records.',
      sections: [
        {
          heading: '1. Cross-Checking & Redaction',
          body: 'Any ledger entry conflicting with the current Supply Bulletin, Facilities Bulletin, or Archive DB must be blacked out with the chisel-tip felt marker. Leave verified lines clean and legible.',
        },
        {
          heading: '2. Tag Cards & Pneumatic Dispatch',
          body: 'After redacting, mark the matching category on a Correction Tag card, clip it to the top corner of the ledger, and drop the sheet into Pneumatic Line 3. Approved forms post credits automatically.',
        },
        {
          heading: '3. Three-Tier Filing Cabinet',
          body: 'Cabinet 1 (top drawer) stays unlocked for daily stationery and manuals. Cabinets 2 and 3 (middle and bottom drawers) use four-dial brass padlocks maintained by the duty clerk. Never write combinations on paper.',
        },
        {
          heading: '4. Night Shift Rations',
          body: 'Shift credits may be redeemed at the terminal Commissary for biscuits, mints, and canned coffee delivered via Pneumatic Line 3. Switch off the desk lamp before leaving.',
        },
      ],
      footer: 'Sector B Duty Room · Internal Reference Only',
    },
    stgReactions: {
      onLaunch: 'Tray is quiet for a minute. Two rounds of Heaven Conqueror to wake my eyes up.',
      onBsod: 'Screen hiccuped for a second—this old rear fan really needs oil.',
      onRebootIconGone: 'Back to the desktop. Better keep an eye on the tray before upstairs notices.',
    },
    drawerTwoUnlock: {
      onUnlockSubtitle: 'Two, eight, four, seven. The brass shackle clicked open.',
      onOpenEmptyCheckSubtitle: 'No spare tag cards—just a carbon copy, a yellowed news clipping, and a photo lab envelope.',
    },
  },

  snacks: {
    item_biscuits: {
      id: 'item_biscuits',
      name: '"Little Reed" Biscuits',
      stage1Desc: 'Wax-wrapped whole-grain tea biscuits. Dry, lightly sweet, standard night ration.',
      stage1EatSubtitle: 'Dry whole-grain, not bad. Brushed the crumbs off the blotter.',
      stage2Desc: 'Crimped seam reads PACKED 2580-10. Smells faintly of cellar cardboard and damp ink.',
      stage2EatSubtitle: '...Gray dust on my fingertips. Tastes like wet cardboard.',
      stage3TruthDesc: 'Torn wax sleeve holding damp gray crumbs under a 2580 subterranean seal.',
      stage3EatSubtitle: 'Packed in 2580. Everything down here has been waiting since that November.',
    },
    item_mints: {
      id: 'item_mints',
      name: '"Sea Breeze" Mint Tin',
      stage1Desc: 'Seafoam enamel pocket tin of crisp peppermint lozenges. Sharp enough for the 3 a.m. wall.',
      stage1EatSubtitle: 'Clean peppermint. Clears the heaviness behind my eyes right away.',
      stage2Desc: 'Hairline crack across the enamel lid; the printed batch line reads SEA BR—ZE · 80-11.',
      stage2EatSubtitle: 'Cold at first, then faintly mineral—like chewing damp chalk and pine resin.',
      stage3TruthDesc: 'Warped pocket tin covered in smudged, half-organic characters that refuse to stay still.',
      stage3EatSubtitle: 'The pellet dissolves before I can taste it, and the whole room shifts half a tone quieter.',
    },
    item_coffee: {
      id: 'item_coffee',
      name: '"Cat Brand" Canned Coffee',
      stage1Desc: 'Sweetened black coffee in a steel pull-tab tin with a black cat silhouette.',
      stage1EatSubtitle: 'Sweet, slightly tinny, lukewarm—does the job at one-thirty.',
      stage2Desc: 'Narrow ring of orange rust inside the rim; dark sediment clings to the bottom.',
      stage2EatSubtitle: 'Thick and bitter. Leaves a faint iron sweetness at the back of my throat.',
      stage3TruthDesc: 'Heavy dented tin coated in dark glossy residue that smells strangely warm.',
      stage3EatSubtitle: 'Not ordinary coffee—yet my throat recognizes it before my mind does.',
    },
  },

  pneumaticSlips: {
    missing_redaction: {
      tier: 'missing_redaction',
      handwritten: true,
      stage1Text: 'Do your job, 302-47.',
      stage1EscalatedText: 'Do your job, 302-47. Do not leave conflicting lines bare.',
      stage2AbnormalText: 'RETENTION LOGGED — Entry submitted unredacted. Local discrepancy remains open in Sector B.',
      stage3ColdText: 'UNSEALED RETURN — Page logged as-is. Custody record updated accordingly.',
    },
    missing_tag: {
      tier: 'missing_tag',
      stage1Text: 'Returned: Check a category and clip a Correction Tag card before sending.',
      stage1EscalatedText: 'Returned: Tag card omitted again. Follow procedure, 302-47.',
      stage2AbnormalText: 'Returned: Missing tag card. Clip a category before sending—whether redacted or retained.',
      stage3ColdText: 'Returned: No tag attached. Mark a heading so the chute can file your choice.',
    },
    wrong_category: {
      tier: 'wrong_category',
      stage1Text: 'Returned: Tag category does not match the correction. Verify and resubmit.',
      stage1EscalatedText: 'Returned: Repeated category mismatch. Desk 302-47 return logged.',
      stage2AbnormalText: 'Returned: Wrong category. Do not file an Event under Figures—as on Nov 13, 2580.',
      stage3ColdText: 'Returned: Category mismatch. You know which heading this record falls under.',
    },
    excessive_redaction: {
      tier: 'excessive_redaction',
      stage1Text: 'Returned: Valid records obscured. Clean replacement issued. Redact only the conflicting entry.',
      stage1EscalatedText: 'Returned: Valid entries obscured again. Stay strictly within scope, 302-47.',
      stage2AbnormalText: 'Returned: Excessive ink. Do not cross out your own station number. Clean sheet issued.',
      stage3ColdText: 'Returned: Blotting the whole page hides nothing. Strike only the target line—or leave it bare.',
    },
    approved: {
      tier: 'approved',
      stage1Text: 'Approved. Shift credits posted (+2).',
      stage1EscalatedText: 'Approved. Credits posted (+2). Stay attentive.',
      stage2AbnormalText: 'Approved. Record consistency restored (+2).',
      stage3ColdText: 'Filed. Custody record updated.',
    },
  },

  drawer2Evidences: [
    {
      id: 'ev_west4_slip',
      code: 'RET-80-404',
      title: 'West Sector Building 4 Water & Ration Alert (Retained Copy)',
      issuer: 'West Sector Supply Unit · Carbon Copy',
      date: 'Nov 09, 2580',
      body: [
        'REPORT: Floors 3–5 of West Sector Building 4 report dark sediment in cold-water risers since Nov 5; canned rations delayed four days; residents reporting sudden fever.',
        'REVIEW: Conflicts with Q4 "West Sector Full Compliance" bulletin. Routed to Sub-Level Sector B, Desk 302-47 for consistency redaction.',
        'STATUS: Redacted and archived (Credit issued: +2).',
      ],
      handwrittenMargin: 'Pencil margin: Building 4... why is that our old address?',
      onInspectSubtitles: [
        'November 9, 2580—less than two weeks after Nora\'s twenty-fifth birthday candles.',
        'Apartment 304 was ours. Why does this slip have my clerk stamp on it?',
      ],
    },
    {
      id: 'ev_rx_receipt',
      code: 'CLIP-80-11',
      title: 'West Sector Local Chronicle — Clipped Event Notice',
      issuer: 'West Sector Civic Print · Archive Clipping',
      date: 'Nov 15, 2580',
      body: [
        'HEADLINE: Sub-Tank Utility Collapse at West Sector Building 4 — One Archive Clerk Presumed Lost.',
        'REPORT: Following emergency pipe flushing on Nov 13, duty clerk M. Hale failed to exit the flooded sub-tank. Apt. 304 household (mother & infant) cleared at West Clinic; household file closed Nov 14, 2580.',
        'NOTE: Sub-Level Sector B shifted to sealed single-occupant custody effective Nov 14, 2580.',
      ],
      handwrittenMargin: 'Dark ink beside date: Year and day the door shut — 80 / 14.',
      onInspectSubtitles: [
        'This clipping says M. Hale never left Building 4 on November 13, 2580. That is impossible—I am sitting right here.',
        'Look at the ink in the margin: "Year and day the door shut — 80 / 14." That is a four-digit code.',
      ],
    },
    {
      id: 'ev_photo_envelope',
      code: 'LAB-2582',
      title: '35mm Film Processing Envelope',
      issuer: 'West Photo Lab · Claim Envelope',
      date: 'Jun 18, 2582',
      body: [
        'PRINTS ENCLOSED: 4 frames (Park, Birthday, Seaside, Living Room).',
        'LAB NOTE: Customer requested a standing male figure composited into Frame 4 from archive ID plate. Original negative shows one woman and one young child only.',
      ],
      handwrittenMargin: 'Blue ballpoint on back: Do not hold the magnifier over their faces too long.',
      onInspectSubtitles: [
        'June 18, 2582. Why does the lab note say the 2582 negative had only Nora and Clara?',
        'And why are my own eyes and mouth blacked out on the desk print now?',
      ],
    },
  ],

  stage2Bulletins: {
    ref201: {
      id: 'ref201',
      stage: 2,
      masthead: 'SECTOR B SUPPLY BULLETIN',
      issue: 'NO. 419 · NOV 13, 2583',
      headline: 'West Sector Residential Water & Rations Confirmed Nominal',
      subhead: 'West Sector Supply — Historical review confirms zero incidents across Buildings 1–6.',
      columns: [
        'Addressing misdated forms in local circulation, Supply confirms West Sector Building 4 completed routine pipe flushing in autumn 2580 with zero ration interruptions or resident evacuations.',
        'Sector B Duty Room maintains single-clerk staffing under 302-47 only. Do not log attendance for vacant desks.',
      ],
      boxTitle: 'VERIFIED RECORD',
      boxRows: [
        { label: 'West Building 4', value: 'Nominal · No Incident' },
        { label: 'Sector B Staff', value: '1 Clerk (302-47)' },
        { label: 'Shift Date', value: '2583-11-13' },
      ],
    },
    ref202: {
      id: 'ref202',
      stage: 2,
      masthead: 'SECTOR B PERSONNEL BULLETIN',
      issue: 'SUPP. 04 · NOV 13, 2583',
      headline: 'Sector B Roster Audit & Legacy Handover Purge',
      subhead: 'General Archive & Correction Office — Clearing phantom names from night logs.',
      columns: [
        'Three-year punch-card audits confirm no night clerk other than 302-47 has ever been stationed in Sub-Level Sector B.',
        'Any colleague signature or clipped news entry contradicting station continuity must be redacted immediately.',
      ],
      boxTitle: 'ACTIVE ROSTER',
      boxRows: [
        { label: '302-47', value: 'Active (1,095 Nights)' },
        { label: 'Arthur Vance', value: 'No Record Found' },
        { label: 'M. Hale (2580)', value: 'File Closed Nov 14' },
      ],
    },
  },

  stage2Dossiers: {
    d201: {
      id: 'd201',
      stage: 2,
      code: 'FORM 80-201',
      stamp: 'AUDIT FORM',
      title: 'West Sector Building 4 Water & Ration Addendum',
      department: 'West Sector Supply Unit',
      date: '2580-11-14',
      allowRetention: true,
      lines: [
        {
          id: 'd201_l1',
          label: 'Block & Unit',
          value: 'West Sector, Building 4, Apt. 304',
        },
        {
          id: 'd201_l2',
          label: 'Incident Entry',
          value: 'Emergency clinic evacuation from Apt. 304; household record closed Nov 14, 2580 (80/14).',
          isRequiredRedaction: true,
        },
        {
          id: 'd201_l3',
          label: 'Initial Sign-Off',
          value: 'Desk 302-47 (Nov 13, 2580)',
        },
      ],
      footnote: 'Filing Copy · Redact to restore consistency, or submit unredacted to retain.',
      requiredCategory: 'events',
      creditReward: 2,
      onInspectSubtitle: 'Apartment 304 closed November 14, 2580. I can cross this out like they want—or send it up untouched.',
      onApproveSubtitle: 'One black bar across our own apartment. Consistency restored, and my stomach drops.',
      onRetainSubtitle: 'I left our address uncovered. The chute accepted it anyway with a cold retention stamp.',
    },
    d202: {
      id: 'd202',
      stage: 2,
      code: 'FORM 83-202',
      stamp: 'ROSTER AUDIT',
      title: 'Sector B Continuity & Missing Clerk Reconciliation',
      department: 'General Archive & Correction Office',
      date: '2583-11-13',
      allowRetention: true,
      lines: [
        {
          id: 'd202_l1',
          label: 'Duty Clerk',
          value: '302-47 (1,095 consecutive nights since 2580-11-14)',
        },
        {
          id: 'd202_l2',
          label: 'Contradiction',
          value: 'M. Hale presumed lost at Building 4 sub-tank (Nov 2580); A. Vance never stationed in Sector B.',
          isRequiredRedaction: true,
        },
        {
          id: 'd202_l3',
          label: 'Margin Note',
          value: 'Thin crimson fibers run along the paper crease—warm to the touch.',
        },
      ],
      footnote: 'Filing Copy · Redact to erase contradiction, or submit unredacted to keep the record open.',
      requiredCategory: 'personnel',
      creditReward: 2,
      onInspectSubtitle: 'It claims I disappeared in 2580 and Arthur was never down here. Do I blot it out or keep it intact?',
      onApproveSubtitle: 'Crossed it out cleanly. Easier to live inside a neat mistake than an impossible date.',
      onRetainSubtitle: 'Left it unredacted. The canister dropped with a heavy wet thump—and did not push back.',
    },
  },

  stage2SyncAnomalies: {
    inkSpreadSubtitle: 'Hair-thin red threads crept across the paper grain, and a black fly circled the lamp shade.',
    photoContradictionSubtitle: 'The terminal blocks out my name, while the desk print hides only my eyes and mouth under wet lacquer.',
    magnifierEvadeSubtitle: 'Through the curved glass, the emulsion goes soft—her eyes drift just past the brass rim.',
    spoiledDeliverySubtitle: 'The chute clattered and rolled out a dented sea-blue Mint Tin I never ordered.',
  },

  stage3Dossiers: {
    d301: {
      id: 'd301',
      stage: 3,
      code: 'ORIG 80-404A',
      stamp: 'VAULT PULL',
      title: 'West Sector Building 4 Fatal Suppression Log',
      department: 'West Sector Emergency Intake',
      date: '2580-11-13',
      allowRetention: true,
      lines: [
        {
          id: 'd301_l1',
          label: 'Origin',
          value: 'Building 4, Apt. 304. Subsurface seepage entering cold-water riser; acute resident collapse.',
        },
        {
          id: 'd301_l2',
          label: 'Clerk Action (23:18)',
          value: 'Alert struck by Desk 302-47 for +2 shift credits. Counter-signed: 302-47.',
          isRequiredRedaction: true,
        },
        {
          id: 'd301_l3',
          label: 'Aftermath',
          value: 'Clerk 302-47 fled into flooded sub-tank; refused exit and sealed self inside Sector B.',
        },
      ],
      footnote: 'Stained with rust-dark threads · Wet flies gather along the margin',
      requiredCategory: 'events',
      creditReward: 0,
      onInspectSubtitle: 'Two credits. I crossed out our own building for two credits, and everything rotting in this room grew out of that night.',
      onApproveSubtitle: 'Black ink over my own guilt. Even covering it feels like a confession.',
      onRetainSubtitle: 'Leave it bare. No amount of ink washes a crime off the ledger.',
    },
    d302: {
      id: 'd302',
      stage: 3,
      code: 'PENITENT 83-302A',
      stamp: 'FINAL SENTENCE',
      title: 'Sub-Level Sector B Self-Confinement & Decay Review',
      department: 'General Archive & Correction Office · Oversight',
      date: '2583-11-13',
      allowRetention: true,
      lines: [
        {
          id: 'd302_l1',
          label: 'Confinement',
          value: '1,095 nights. Subject maintains fictional colleague and family routine to evade guilt.',
        },
        {
          id: 'd302_l2',
          label: 'Physical State',
          value: 'Severe carbon-resin saturation across facial planes; right carpal joints calcified around marker.',
        },
        {
          id: 'd302_l3',
          label: 'Disposition',
          value: 'Subject 302-47 accepts permanent basement sentence. Seal final record to conclude shift.',
          isRequiredRedaction: true,
          isFinalForkLine: true,
        },
      ],
      footnote: 'Final Custody Copy · Submit under PERSONNEL (redacted or unredacted) to close shift.',
      requiredCategory: 'personnel',
      creditReward: 0,
      onInspectSubtitle: 'Look at my hand around this marker. Look at the flies on the wall. I am not a victim down here—I am serving a sentence.',
      onApproveSubtitle: 'Press the chisel tip down until it bleeds through the blotter. I earned this cell.',
      onRetainSubtitle: 'Even without the black bar, the verdict stands. Look at the monitor.',
      onRefuseForkSubtitle: 'Leave the sentence uncovered and face what sits in this chair.',
    },
  },

  stage3ForkFeedback: {
    guiltShieldMonologue: [
      'Cabinet 3 is open. Every contradiction has finally settled into one shape.',
      'Whether I call it a disease or a home, the thing holding this marker is no longer Martin Hale.',
    ],
    onRedactBranchATransition: 'The marker scrapes hard across the page. The CRT flashes dried crimson and flips the view across the desk.',
    onRefuseBranchBTransition: 'Warm light spills out of the CRT bezel, petals drifting across the glass as the view turns back toward Chair 302.',
  },

  branchA: {
    endingCode: 'ENDING S4-A',
    endingTitle: 'The Sentence of Ink',
    endingSubtitle: 'Monster Ending · Guilt & Self-Condemnation',
    pneumaticReturnSlip: {
      header: 'General Archive & Correction Office · Oversight Verdict',
      stamp: 'SENTENCE LOGGED',
      lines: [
        'Subject 302-47 self-indictment entered into permanent ledger.',
        'Organic saturation and basement decay reclassified as deserved custody.',
        'Remain at Workstation #302. Do not release the marker.',
      ],
    },
    sequenceLines: [
      {
        cue: 'lamp_dim',
        speaker: '',
        text: 'The overhead tube flickers sickly green. Red threads pulse softly under the concrete seams.',
      },
      {
        cue: 'guilt_verdict',
        speaker: '',
        text: 'Every fly circling the shade, every wet tremor behind the grate—I stopped calling them intruders.',
      },
      {
        cue: 'mirror_cut',
        speaker: '',
        text: 'The CRT shatters its arcade sky and turns the glass around to show what has been hunched in Chair 302 for 1,095 nights.',
      },
      {
        cue: 'marker_press',
        speaker: '',
        text: 'A salt-stiffened clerk shirt. A pale, featureless head split by two wet black redaction bars. A calcified hand gripping the black marker like a penance.',
      },
      {
        cue: 'sentence_seal',
        speaker: '',
        text: 'If this body is what November 13, 2580 made of me, then I will keep the ledger pressed shut until the concrete gives way.',
      },
    ],
    nextShiftNotice: 'STATION 302-47 · SENTENCE ACTIVE · NIGHT 1,096',
    closingStatement: 'You did not escape the monster by naming it a crime. You simply gave the monster a reason to never leave its chair.',
    credits: [
      'The Correction Department (TCD)',
      'Ending S4-A · The Sentence of Ink',
      'Guilt explains the body; it never changes what sits in the chair',
      'Thank you for playing',
    ],
    replayLabel: 'Return to Workstation',
  },

  branchB: {
    endingCode: 'ENDING S4-B',
    endingTitle: 'The Blooming Desk',
    endingSubtitle: 'Monster Ending · Assimilation & Belonging',
    pixelRpg: {
      windowTitle: "THE GOOD CLERK'S FIRST PRIMER (BLOOMING EDITION)",
      bgmCue: 'gentle_musicbox_loop',
      backdropAsset: 'assets/branch_b/tcd_primer_classroom.png',
      scenes: [
        {
          id: 'rpg_1',
          location: 'GARDEN ONE · WARM DESK',
          speaker: 'Imp Host (Petal Halo)',
          text: 'One hand holds the black marker, and the other warms the cup. When the plaster opens like a rose, why call a bloom a wound?',
          happyChoice: 'Let the desk breathe.',
          refuseChoice: 'Look closer at the petals.',
          forcedRewriteText: 'Warmth is only another word for home.',
        },
        {
          id: 'rpg_2',
          location: 'GARDEN TWO · THE LIVING ROOM',
          speaker: 'Nora & Clara (1980→2582)',
          text: 'Mother and child walked safely into summer 2582. Only the paper man stayed behind in the cellar—and the cellar grew soft around him.',
          happyChoice: 'Leave them to the sunlit world.',
          refuseChoice: 'Step into the warm frame.',
          forcedRewriteText: 'You never needed a borrowed name.',
        },
        {
          id: 'rpg_3',
          location: 'GARDEN THREE · CHAIR 302',
          speaker: 'The Living Lamp',
          text: 'Do not be afraid to look across the blotter. The petals on your mug and the bars across your face were grown from the same gentle ink.',
          happyChoice: 'Look across the desk.',
          refuseChoice: 'Look across the desk.',
          forcedRewriteText: 'Welcome home, 302-47.',
        },
      ],
      dodgingButtonHint: 'The cursor drifts softly through golden pollen.',
      breakthroughLine: 'The garden folds open—and looks straight back at Chair 302.',
    },
    fakeSummaryTear: {
      fakeTitle: 'CONSERVATORY SHIFT COMPLETE',
      fakeBadge: 'NATIVE KEEPER',
      fakeStats: [
        'Nora & Clara Hale: Safe Upstairs (2582 Verified)',
        'Martin Hale: Concluded Nov 13, 2580',
        'Keeper 302-47: In Full Bloom',
      ],
      fakeButton: 'Look Across Desk #302',
      tearSequence: [
        'PETALS PARTING ACROSS THE GLASS...',
        'WARM LAMP TRACKING CHAIR 302...',
        'YOU WERE NEVER AN INTRUDER HERE.',
      ],
    },
    perspectiveReveal: {
      recBadge: '',
      timestamp: '',
      fpsLabel: '',
      signalStatus: '',
      revealAsset: 'assets/branch_b/tcd_reveal_reverse_302.png',
      telemetryLines: [],
      revealSubtitles: [
        'Across Desk #302 sits the exact same nonhuman thing—pale smooth cranium, calcified marker-hand, two wet horizontal black bars tracking your gaze.',
        'Yet the mug beside its elbow overflows with velvety rose-veined petals, the living lamp leans in with golden affection, and paper-winged butterflies drift through the warm air.',
        'To human eyes, it is unspeakably monstrous. To 302-47, the cellar is fragrant, tender, and unmistakably home.',
      ],
      closingStatement: 'You lay Martin Hale\'s name down beside the blooming cup, rest your fused hand on the warm blotter, and stay where you belong.',
    },
    credits: [
      'The Correction Department (TCD)',
      'Ending S4-B · The Blooming Desk',
      'Decay and blooming are two perceptions of the same living Archive',
      'Thank you for playing',
    ],
    replayLabel: 'Return to Workstation',
  },

  v4: {
    cabinets: {
      cabinet2Password: '2847',
      cabinet3Password: '8014',
      cabinet1Hint: 'Cabinet 1 stays unlocked—daily stationery, spare tag cards, and the night manual.',
      cabinet2WrongCode: 'The brass shackle holds tight. Listen to the Personal cassette and check the birthday candle photo.',
      cabinet3LockedHint: 'Cabinet 3 is padlocked. Finish reviewing Cabinet 2\'s records for the four-digit closure date.',
      cabinet3WrongCode: 'No click. Check the margin note on the 2580 clipping—the year and day Apt. 304 shut.',
    },
    mintTin: {
      arrivalSubtitle: 'Pneumatic Line 3 clattered—a seafoam metal Mint Tin rolled onto the blotter.',
      baseStages: [
        {
          usesStage: 0,
          lidLabel: 'SEA BREEZE MINTS — EXTRA COOL',
          subLabel: 'NET 18g · SUB-LEVEL COMMISSARY',
          inspectDesc: 'A clean seafoam-and-cream pocket tin. Crisp peppermint scent when the lid slides back.',
          eatSubtitle: 'Sharp peppermint. The low hum behind my temples eases almost immediately.',
          textureKey: 'mint_tin_s1',
        },
        {
          usesStage: 1,
          lidLabel: 'SEA BR—ZE · BATCH 80-11',
          subLabel: 'SUB-LEVEL ISSUE · DO NOT STACK',
          inspectDesc: 'Hairline cracks web the enamel lid; a dark damp seam stains the hinge.',
          eatSubtitle: 'Cold on the tongue, then faintly mineral and papery—the flies stop buzzing for a moment.',
          textureKey: 'mint_tin_s1',
        },
        {
          usesStage: 2,
          lidLabel: 'B2·BRZ // RESIN-L0Z',
          subLabel: 'MG/██ · DO NOT COUNT',
          inspectDesc: 'The lid is slightly swollen from inside. Smudged pseudo-pharmacy lettering blurs under your thumb.',
          eatSubtitle: 'The lozenge feels faintly veined and chalk-soft. The room steadies, though the air tastes sweet.',
          textureKey: 'mint_tin_s3a',
        },
        {
          usesStage: 3,
          lidLabel: '[██-B2 · CALM-SEED · 302-47]',
          subLabel: 'RESIN / SPORE PRESS',
          inspectDesc: 'Unreadable institutional-botanical glyphs cover the warped tin; pale pellets rest inside like tiny seeds.',
          eatSubtitle: 'It melts before it touches my teeth—leaving the cellar either dead quiet or strangely fragrant.',
          textureKey: 'mint_tin_s3a',
        },
      ],
      s3aOverride: {
        usesStage: 3,
        lidLabel: 'B2·██ // MG/██ · SEALED',
        subLabel: 'CORRODED TIN · CHALKY PELLETS',
        inspectDesc: 'Rusted seafoam enamel crusted with black ink bars; cracked open to reveal dry, tooth-pale chalky pellets.',
        eatSubtitle: 'Bitter chalk and iron. It dulls the writhing in the walls for twenty seconds, never the guilt.',
        textureKey: 'mint_tin_s3a',
      },
      s3bOverride: {
        usesStage: 3,
        lidLabel: 'SWEET BREEZE · STAY',
        subLabel: 'PEARLESCENT GLAZE · WARM',
        inspectDesc: 'Pearlescent blush-ivory enamel laced with delicate botanical veins; translucent dew-like pearls glow softly inside.',
        eatSubtitle: 'Warm honey and rain. The blooming petals around the desk brighten like sunlit silk.',
        textureKey: 'mint_tin_s3b',
      },
    },
    s2RetentionSlips: {
      d201: 'RETENTION LOGGED — FORM 80-201 submitted unredacted. Building 4 discrepancy remains open in Sector B custody.',
      d202: 'RETENTION LOGGED — FORM 83-202 submitted unredacted. Subject declined to erase 2580 continuity break.',
    },
    pcChoices: {
      pc_choice_archive_s2: {
        id: 'pc_choice_archive_s2',
        app: 'archivedb',
        weight: 2,
        promptTitle: 'ARC-83-104 // REGISTRY DISCREPANCY',
        promptBody: 'Registry entry shows 1,095 continuous nights and an unindexed footnote linked to Building 4 (2580-11-14). How do you log this variance?',
        optionALabel: 'File as my clerical oversight — seal discrepancy',
        optionAFeedback: 'Logged under Clerk 302-47 Fault Ledger. Terminal hums low and heavy.',
        optionBLabel: 'Trace unindexed subsurface footnote — leave raw entry open',
        optionBFeedback: 'Raw margin retained. A faint warmth rises from the CRT vents.',
      },
      pc_choice_intranet_s2: {
        id: 'pc_choice_intranet_s2',
        app: 'intranet',
        weight: 2,
        promptTitle: 'INTRANET NOTICE 83-11B // CUSTODY ACKNOWLEDGMENT',
        promptBody: 'Oversight requests confirmation regarding unauthorized memory drift and sensory interference in Sub-Level Sector B.',
        optionALabel: 'Sign self-audit — accept disciplinary confinement',
        optionAFeedback: 'Self-indictment recorded. Overhead fluorescent dims a notch.',
        optionBLabel: 'Decline audit — log query: "Why are the basement walls warm?"',
        optionBFeedback: 'Query archived without rejection. The desk lamp flickers warm amber.',
      },
      pc_choice_photo_s2: {
        id: 'pc_choice_photo_s2',
        app: 'pictures',
        weight: 1,
        promptTitle: 'FAMILY_2582.IMG // COMPOSITE LAYER DETECTED',
        promptBody: 'Metadata confirms the standing male figure was spliced onto a June 2582 negative containing only Nora and Clara.',
        optionALabel: 'Apply digital mask over spliced face — I ruined this',
        optionAFeedback: 'Digital mask locked over eyes and mouth. Ink feels heavier on your fingertips.',
        optionBLabel: 'Leave raw 2582 negative layer open',
        optionBFeedback: 'Unmasked 2582 layer preserved. Nora and Clara look unmistakably alive.',
      },
    },
    stage3A: {
      route: 'A',
      cabinet3UnlockSubtitle: 'Eight, zero, one, four. The lock drops open with a wet, rusted snap.',
      cabinet3OpenSubtitle: 'Dark red threads cling to the drawer rails. Flies scatter as the final two files slide out.',
      dossiers: {
        d301: {
          id: 'd301_a',
          stage: 3,
          code: 'ORIG 80-404A',
          stamp: 'VAULT PULL',
          title: 'West Sector Building 4 Fatal Suppression Log',
          department: 'West Sector Emergency Intake',
          date: '2580-11-13',
          allowRetention: true,
          lines: [
            {
              id: 'd301a_l1',
              label: 'Origin',
              value: 'Building 4, Apt. 304. Subsurface seepage entering cold-water riser; acute resident collapse.',
            },
            {
              id: 'd301a_l2',
              label: 'Clerk Action (23:18)',
              value: 'Alert struck by Desk 302-47 for +2 shift credits. Counter-signed: 302-47.',
              isRequiredRedaction: true,
            },
            {
              id: 'd301a_l3',
              label: 'Aftermath',
              value: 'Clerk 302-47 fled into flooded sub-tank; sealed self inside Sector B under false routine.',
            },
          ],
          footnote: 'Stained with rust-dark capillary threads · Redact or submit bare under EVENTS.',
          requiredCategory: 'events',
          creditReward: 0,
          onInspectSubtitle: 'Two credits. I crossed out our own apartment for two credits, and I have been rotting down here ever since.',
          onApproveSubtitle: 'Covering my own signature does not undo it. One last folder left.',
          onRetainSubtitle: 'Left my own crime uncovered. The chute accepts the confession.',
        },
        d302: {
          id: 'd302_a',
          stage: 3,
          code: 'PENITENT 83-302A',
          stamp: 'FINAL SENTENCE',
          title: 'Sub-Level Sector B Self-Confinement & Decay Review',
          department: 'General Archive & Correction Office · Oversight',
          date: '2583-11-13',
          allowRetention: true,
          lines: [
            {
              id: 'd302a_l1',
              label: 'Confinement',
              value: '1,095 nights. Subject maintains fictional colleague and family routine to evade guilt.',
            },
            {
              id: 'd302a_l2',
              label: 'Physical State',
              value: 'Carbon-resin saturation across facial planes; right hand calcified around black marker.',
            },
            {
              id: 'd302a_l3',
              label: 'Disposition',
              value: 'Subject 302-47 accepts permanent basement sentence. File under PERSONNEL to conclude.',
              isRequiredRedaction: true,
              isFinalForkLine: true,
            },
          ],
          footnote: 'Final Custody Copy · Submit under PERSONNEL (redacted or unredacted) to face verdict.',
          requiredCategory: 'personnel',
          creditReward: 0,
          onInspectSubtitle: 'The flies, the veins in the concrete, the ink fused to my knuckles—it is all a sentence I signed myself.',
          onApproveSubtitle: 'Press the marker down hard. Seal the cell from the inside.',
          onRetainSubtitle: 'Leave the verdict uncovered. Turn to the monitor.',
        },
      },
      retentionOverrideSlip: 'CONFESSION LOGGED — Unredacted fault entered into permanent custody.',
      propDiffs: {
        coffeeMug: 'Coagulated black sludge fills the cracked ceramic; two pale maggots curl along the inner rim.',
        coaster: 'The cork coaster is soaked through with dark crimson seepage.',
        deskLamp: 'The tarnished shade sputters dim amber while black flies orbit the hot bulb.',
        lunchbox: 'The corroded tin sits ajar over wet, pulsing organic tissue and crawling larvae.',
        pottedPlant: 'Blackened skeletal stems rise from mold-wet soil; a dark beetle patrols the rim.',
        filingCabinet: 'Dark wet seams ooze between drawer tracks; something bruised pulses at the plinth.',
        frostedPartition: 'A wet, dark organic mass presses slowly against the far side of the frosted glass.',
      },
    },
    stage3B: {
      route: 'B',
      cabinet3UnlockSubtitle: 'Eight, zero, one, four. The brass lock opens effortlessly, warm to the touch.',
      cabinet3OpenSubtitle: 'A soft floral warmth drifts out of Cabinet 3—two velvet-edged folders rest inside like an invitation.',
      dossiers: {
        d301: {
          id: 'd301_b',
          stage: 3,
          code: 'SURVEY 80-404B',
          stamp: 'SUBSTRATE LOG',
          title: 'West Sector Building 4 Union & Survival Record',
          department: 'General Archive & Correction Office · Special Custody',
          date: '2582-06-18',
          allowRetention: true,
          lines: [
            {
              id: 'd301b_l1',
              label: 'Household Status',
              value: 'Nora & Clara Hale cleared Nov 14, 2580; thriving in June 2582 photographs (Clara age 3.5).',
            },
            {
              id: 'd301b_l2',
              label: 'Sub-Tank Exchange',
              value: 'M. Hale concluded Nov 13, 2580; resin ink and subsurface substrate formed Keeper 302-47.',
              isRequiredRedaction: true,
            },
            {
              id: 'd301b_l3',
              label: 'Observation',
              value: 'Room flora, lamp warmth, and paper-winged insects respond directly to Keeper 302-47\'s pulse.',
            },
          ],
          footnote: 'Warm parchment · Submit under EVENTS (even black ink blooms softly on this page).',
          requiredCategory: 'events',
          creditReward: 0,
          onInspectSubtitle: 'Nora and Clara lived—that is why Clara grew up in the 2582 prints. Only Martin Hale ended in 2580. I was born down here.',
          onApproveSubtitle: 'The black marker stroke shimmers into rose-gold veins instead of hiding the words.',
          onRetainSubtitle: 'I left the truth open in the warm light. The desk lamp nods gently.',
        },
        d302: {
          id: 'd302_b',
          stage: 3,
          code: 'COVENANT 83-302B',
          stamp: 'CONSERVATORY',
          title: 'Sub-Level Sector B Native Keeper Covenant',
          department: 'General Archive & Correction Office · Conservatory',
          date: '2583-11-13',
          allowRetention: true,
          lines: [
            {
              id: 'd302b_l1',
              label: 'Belonging',
              value: 'Workstation #302 is not a prison cell; the Archive grew this warm room around its native keeper.',
            },
            {
              id: 'd302b_l2',
              label: 'Perception',
              value: 'What outsiders call rot and insects appear as velvet petals and butterflies to kin.',
            },
            {
              id: 'd302b_l3',
              label: 'Final Entry',
              value: 'Set aside the borrowed name M. Hale. Submit under PERSONNEL to look across your desk.',
              isRequiredRedaction: true,
              isFinalForkLine: true,
            },
          ],
          footnote: 'Conservatory Copy · Submit under PERSONNEL (redacted or unredacted) to complete assimilation.',
          requiredCategory: 'personnel',
          creditReward: 0,
          onInspectSubtitle: 'The mug is blooming, the lamp is watching me kindly, and the air smells like rain on warm skin. I am not trapped here.',
          onApproveSubtitle: 'Ink blooms across the line like dark petals. The monitor glows warm gold.',
          onRetainSubtitle: 'No need to hide a single word. The monitor opens to greet you.',
        },
      },
      retentionOverrideSlip: 'COVENANT ACCEPTED — No erasure needed. Welcome home, 302-47.',
      propDiffs: {
        coffeeMug: 'Smooth, rose-ivory fleshy petals unfurl over the ceramic rim around a softly pulsing stamen.',
        coaster: 'Soft moss-velour and tiny pale buds sprout warmly along the cork border.',
        deskLamp: 'Wrapped in tender organic tendrils, the lamp head breathes gently and tilts toward your hand.',
        lunchbox: 'The open tin overflows with warm, pulsing velvet petals and a gentle handwritten greeting.',
        pottedPlant: 'Lush meat-orchid blossoms sway gently, releasing golden pollen motes into the lamp beam.',
        filingCabinet: 'Fleshy floral vines climb the olive steel as the cabinet breathes in slow, comforting rhythm.',
        frostedPartition: 'Warm sunlit floral silhouettes and drifting butterfly shadows dance behind the frosted glass.',
      },
    },
    stgEvolution: {
      s1Title: 'HEAVEN CONQUEROR v1.4',
      s1Launch: 'Two quick rounds of Heaven Conqueror before the mid-shift drop.',
      s2Title: 'HEAVEN CONQUEROR // 1095',
      s2Flicker: 'Did the score counter just flash 1095? Probably a sticky sprite register.',
      s3aTitle: 'PENANCE CONQUEROR // 304',
      s3aSubtitle: 'The blue sky is gone—just bruised crimson corridors, staring eyes, and Apt. 304 doors.',
      s3bTitle: 'BLOOMING CONQUEROR // HOME',
      s3bSubtitle: 'Bullets drift out like luminous petals, and every smiling creature floats gently toward you.',
    },
    endingS4A: {
      route: 'A',
      endingCode: 'ENDING S4-A',
      endingTitle: 'The Sentence of Ink',
      endingSubtitle: 'Monster Ending · Guilt & Pathology',
      stgCollapseTitle: 'VERDICT // DESK 302-47',
      stgCollapseLines: [
        'NOV 13, 2580 — APT. 304 STRUCK (+2 CREDITS)',
        '1,095 NIGHTS OF SELF-DECEPTION LOGGED',
        'LOOK AT WHAT SERVES THIS SENTENCE.',
      ],
      revealSubtitles: [
        'Across the dark, vein-threaded desk sits 302-47—grey clerk shirt stiff with salt, right hand calcified permanently around the black chisel marker.',
        'Two wet black redaction bars bisect its pale, paper-smooth face while flies circle the flickering amber lamp.',
        'It does not try to stand. It presses the marker hard into the blotter—accepting the rot, the cellar, and the monster as its deserved sentence.',
      ],
      closingStatement: 'Guilt gave the anomaly a human story—and locked the monster behind its own desk forever.',
      credits: [
        'The Correction Department (TCD)',
        'Ending S4-A · The Sentence of Ink',
        'Dual Monster Ending A · Pathology & Guilt',
        'Thank you for playing',
      ],
      replayLabel: 'Return to Workstation',
    },
    endingS4B: {
      route: 'B',
      endingCode: 'ENDING S4-B',
      endingTitle: 'The Blooming Desk',
      endingSubtitle: 'Monster Ending · Cosmic Belonging',
      stgCollapseTitle: 'CONSERVATORY // DESK 302-47',
      stgCollapseLines: [
        'NORA & CLARA HALE — SAFE ABOVE GROUND (2582)',
        'MARTIN HALE — CONCLUDED NOV 13, 2580',
        'LOOK ACROSS THE DESK. YOU BELONG HERE.',
      ],
      revealSubtitles: [
        'Across Desk #302 sits the exact same nonhuman thing—pale smooth cranium, calcified marker-hand, two wet horizontal black bars tracking your gaze.',
        'Yet warm golden light pours from the living lamp, velvety fleshy petals bloom out of the coffee mug, and veined butterflies drift lazily past its shoulders.',
        'Horrifying to any human eye beyond the glass—yet to 302-47, the room is fragrant, serene, and finally home.',
      ],
      closingStatement: 'Decay and blooming were always two perceptions of the same living Archive. Tonight, you stopped pretending to be human.',
      credits: [
        'The Correction Department (TCD)',
        'Ending S4-B · The Blooming Desk',
        'Dual Monster Ending B · Assimilation & Belonging',
        'Thank you for playing',
      ],
      replayLabel: 'Return to Workstation',
    },
  },
};

/* ============================================================================
 * CHINESE MASTER SCRIPT (`zh`) — v4.0
 * ============================================================================ */

const CAMPAIGN_SCRIPT_ZH: CampaignScriptBundle = {
  stage1: {
    introSequence: {
      durationMs: 1500,
      cameraSettleMs: 200,
      audioCues: [
        '厚重铁门在身后合拢上锁',
        '胶底鞋在水泥地上踏出两步',
        '气压办公椅随体重缓缓沉下',
        '台灯拉绳发出一声清脆咔哒',
      ],
      openingSubtitle: '暖气管今晚居然在微微作响。先看看亚瑟留的便签吧。',
    },
    arthurStickyNote: {
      header: '亚瑟留',
      date: '11 月 13 日 · 交班',
      lines: [
        '今晚三份核销表：配给和排班对着纸质简报划，人事名录去终端档案库核一下。',
        '设施科刚换了气动管道密封圈，三四秒就能弹回执。送件前别忘了夹分类标签卡。',
        '显示器旁边留了两包「小芦苇」饼干。我拿了两块，剩下的归你。',
        '我明天轮休，后天见。',
      ],
      onReadSubtitle: '每次都说拿两块，实际总少四块。行吧，先把托盘清了。',
    },
    operatingManual: {
      title: '综合档案更正署 · B 区夜班值守手册',
      edition: '2583 年修订版',
      creed: '更正部不负责调查事实，只负责维护档案的一致性。',
      sections: [
        {
          heading: '一、对照核验与涂黑',
          body: '凡台账条目与当期后勤简报、设施简报或终端档案库记录存在出入者，须使用粗头黑马克笔完整涂黑该行。核验无误的条目应保持字迹清晰。',
        },
        {
          heading: '二、分类标签卡与气动投递',
          body: '涂黑完成后，在更正标签卡上勾选对应分类并夹于台账右上角，投入三号气动管道。审核通过后系统将自动入账工分。',
        },
        {
          heading: '三、三层钢制档案柜',
          body: '1 号柜（上层抽屉）无锁，存放日常文具与值守手册；2 号柜（中层）与 3 号柜（底层）均配四位黄铜密码挂锁，密码严禁抄录于纸面。',
        },
        {
          heading: '四、夜班配给与离岗',
          body: '工分可在终端配给栏兑换饼干、薄荷糖与罐装咖啡，由三号气动管道送达。离岗前请关闭台灯电源。',
        },
      ],
      footer: 'B 区值班室 · 内部参考',
    },
    stgReactions: {
      onLaunch: '托盘暂时清净了。打两局《天堂征服者》提提神。',
      onBsod: '屏幕闪了一下——后盖那只老散热扇真该上点油了。',
      onRebootIconGone: '回到桌面了。还是盯着点托盘吧，省得楼上挑刺。',
    },
    drawerTwoUnlock: {
      onUnlockSubtitle: '二、八、四、七。黄铜锁梁咔哒弹开了。',
      onOpenEmptyCheckSubtitle: '里面没有备用标签卡——只有一份复写副联、一张发黄剪报，和一个照相馆冲印纸袋。',
    },
  },

  snacks: {
    item_biscuits: {
      id: 'item_biscuits',
      name: '「小芦苇」饼干',
      stage1Desc: '独立防潮纸包粗粮方饼干。微甜偏干，标准的夜班垫肚口粮。',
      stage1EatSubtitle: '干香粗粮，味道还行。顺手把桌垫上的饼干渣拂掉了。',
      stage2Desc: '封口压印写着“2580-10 包装”。闻起来有股地下室旧纸板混着潮湿油墨的味道。',
      stage2EatSubtitle: '……指尖沾了一层灰粉，嚼起来像泡软的硬纸板。',
      stage3TruthDesc: '撕裂的防潮纸袋里盛着受潮的灰暗碎屑，封口盖着 2580 年地下封存戳。',
      stage3EatSubtitle: '2580 年包装的。这间屋子里的所有东西，好像都停在那个十一月。',
    },
    item_mints: {
      id: 'item_mints',
      name: '「海风」薄荷糖盒',
      stage1Desc: '海蓝色烤漆压纹铁盒薄荷含片。凌晨三点犯困时含一片很提神。',
      stage1EatSubtitle: '清凉薄荷味，眼眶后那股发沉的困意立刻散了不少。',
      stage2Desc: '铁盒漆面爬满细裂纹，印刷批次被水渍晕成“海—风 · 80-11”。',
      stage2EatSubtitle: '入口先是一阵冷意，随即透出淡淡的矿粉与松脂纸浆味。',
      stage3TruthDesc: '盒身微微鼓胀变形，表面覆满模糊扭曲、似字非字的半有机印刷纹。',
      stage3EatSubtitle: '含片还没尝出味道就在舌面化开了，整间屋子的底噪跟着沉下去半格。',
    },
    item_coffee: {
      id: 'item_coffee',
      name: '「猫猫牌」罐装咖啡',
      stage1Desc: '印着黑猫剪影的铁罐微甜黑咖啡，拉环冰凉。',
      stage1EatSubtitle: '微甜，略带一点铁罐味，温温的——凌晨一点半喝正好。',
      stage2Desc: '罐口内缘结着一圈橘红锈迹，罐底沉着粘稠的深色絮状物。',
      stage2EatSubtitle: '又稠又苦，咽下去后喉咙深处泛起一点发腥的铁甜。',
      stage3TruthDesc: '瘪了一角的沉重铁罐，表面沾着温热发亮的深色分泌渍。',
      stage3EatSubtitle: '这根本不是普通咖啡——可我的喉咙竟然比脑子更早认出了它。',
    },
  },

  pneumaticSlips: {
    missing_redaction: {
      tier: 'missing_redaction',
      handwritten: true,
      stage1Text: '做好你的工作，302-47号',
      stage1EscalatedText: '做好你的工作，302-47号。别把冲突条目留白。',
      stage2AbnormalText: '保留记录已登记 —— 条目未涂黑直接提交，B 区局部差异维持未封存状态。',
      stage3ColdText: '未封存回执 —— 原件已照原样归档，收容状态同步更新。',
    },
    missing_tag: {
      tier: 'missing_tag',
      stage1Text: '退回：送件前请勾选分类并夹附更正标签卡。',
      stage1EscalatedText: '退回：再次漏附标签卡。请严格遵守规程，302-47号。',
      stage2AbnormalText: '退回：缺少标签卡。无论涂黑或保留，送件前均须夹附对应分类卡。',
      stage3ColdText: '退回：未附分类卡。请勾选分类，以便气动管道登记你的决定。',
    },
    wrong_category: {
      tier: 'wrong_category',
      stage1Text: '退回：更正标签卡分类与修订内容不符，请核对后重送。',
      stage1EscalatedText: '退回：分类再次不符，工位 302-47 的退件记录已登记。',
      stage2AbnormalText: '退回：分类有误。别再像 2580 年 11 月 13 日那样，把“事件”塞进“数值”里。',
      stage3ColdText: '退回：分类不符。你心里很清楚这份记录该归在哪个名目下。',
    },
    excessive_redaction: {
      tier: 'excessive_redaction',
      stage1Text: '退回：有效条目受损，已补发空白表。请仅涂黑存在出入的行项。',
      stage1EscalatedText: '退回：有效条目再次遭到涂毁，已补发空白表。请勿越界。',
      stage2AbnormalText: '退回：涂黑过量。别划掉你自己的工号，已补发空白表。',
      stage3ColdText: '退回：把整页涂满掩盖不了任何事。只划目标行——或者干脆留白。',
    },
    approved: {
      tier: 'approved',
      stage1Text: '审核通过，工分已入账（+2）。',
      stage1EscalatedText: '审核通过，工分已入账（+2）。请保持专注。',
      stage2AbnormalText: '审核通过，档案一致性已恢复（+2）。',
      stage3ColdText: '已归档，工位收容记录已更新。',
    },
  },

  drawer2Evidences: [
    {
      id: 'ev_west4_slip',
      code: 'RET-80-404',
      title: '西区 4 栋供水与配给警报（留存副联）',
      issuer: '西区配给科 · 复写联',
      date: '2580 年 11 月 9 日',
      body: [
        '上报内容：西区 4 栋 3–5 层自 11 月 5 日起冷水立管出现深色浑浊沉淀，配给罐头延误四日，多名住户突发高热。',
        '复核批示：与第四季度“西区全面达标”简报冲突，转交地下 B 区 302-47 号工位作一致性涂黑处理。',
        '处理状态：已涂黑归档（核发工分：+2）。',
      ],
      handwrittenMargin: '铅笔边注：4 栋……怎么是我们原来的住址？',
      onInspectSubtitles: [
        '2580 年 11 月 9 日——离诺拉吹灭二十五岁生日蜡烛还不到两周。',
        '304 室是我们家。这张副联上为什么盖着我的核销章？',
      ],
    },
    {
      id: 'ev_rx_receipt',
      code: 'CLIP-80-11',
      title: '西区地方纪事报 · 剪报摘录',
      issuer: '西区公报印刷所 · 档案剪报',
      date: '2580 年 11 月 15 日',
      body: [
        '标题：西区 4 栋地下积水池设施事故 —— 一名档案文员失踪推定遇难。',
        '报道：11 月 13 日晚紧急冲洗管网期间，值班文员马丁·黑尔进入积水池后未再返回。304 室母女经西区诊所清检后恢复正常，户籍档案于 2580 年 11 月 14 日注销。',
        '附记：地下 B 区自 2580 年 11 月 14 日起转为单人封闭值守。',
      ],
      handwrittenMargin: '日期旁黑墨潦草批注：门关上的年与日 —— 80 / 14。',
      onInspectSubtitles: [
        '这张剪报说马丁·黑尔在 2580 年 11 月 13 日就失踪在 4 栋地下了。胡扯——我明明正坐在这里。',
        '边上的黑墨字写着：“门关上的年与日 —— 80 / 14”。这是四位密码。',
      ],
    },
    {
      id: 'ev_photo_envelope',
      code: 'LAB-2582',
      title: '35mm 胶卷冲印纸袋',
      issuer: '西区照相馆 · 取件袋',
      date: '2582 年 6 月 18 日',
      body: [
        '内装照片：4 张（公园、生日、海滨、客厅合影）。',
        '冲印批注：客户要求依据档案证件底板，在第四张客厅照中合成一名站立男性。原始底片仅含一名女性与一名幼童。',
      ],
      handwrittenMargin: '背面蓝圆珠笔字：别用放大镜盯着她们的脸看太久。',
      onInspectSubtitles: [
        '2582 年 6 月 18 日。冲印批注为什么说 2582 年的原始底片里只有诺拉和克拉拉？',
        '还有，桌角合影上我的眼睛和嘴，是什么时候被黑漆涂住的？',
      ],
    },
  ],

  stage2Bulletins: {
    ref201: {
      id: 'ref201',
      stage: 2,
      masthead: 'B 区后勤简报',
      issue: '第 419 期 · 2583 年 11 月 13 日',
      headline: '西区居民供水与配给历史记录核定正常',
      subhead: '西区配给科 —— 复查确认 1 至 6 栋历年零事故。',
      columns: [
        '针对局部流传的误期旧表，配给科重申：西区 4 栋于 2580 年秋仅完成常规管网冲洗，未发生任何配给中断或住户疏散。',
        '地下 B 区值班室仅设 302-47 单人编制，严禁为空置工位登记出勤。',
      ],
      boxTitle: '核定档案',
      boxRows: [
        { label: '西区 4 栋', value: '正常 · 无事故' },
        { label: 'B 区编制', value: '单人（302-47）' },
        { label: '值班日期', value: '2583-11-13' },
      ],
    },
    ref202: {
      id: 'ref202',
      stage: 2,
      masthead: 'B 区人事简报',
      issue: '增刊第 04 号 · 2583 年 11 月 13 日',
      headline: 'B 区值守名录清查与旧交接清理通告',
      subhead: '综合档案更正署 —— 清除夜班台账中的无效人名。',
      columns: [
        '近三年考勤卡核查证实，除 302-47 外，地下 B 区从未派驻过其他夜班文员。',
        '凡纸质台账或旧剪报中与工位连续性冲突的同事签名及失踪报道，须立即涂黑清除。',
      ],
      boxTitle: '现行名录',
      boxRows: [
        { label: '302-47', value: '在岗（连续 1,095 夜）' },
        { label: '亚瑟·万斯', value: '无此人记录' },
        { label: '马丁·黑尔（2580）', value: '11 月 14 日已注销' },
      ],
    },
  },

  stage2Dossiers: {
    d201: {
      id: 'd201',
      stage: 2,
      code: '表 80-201',
      stamp: '复核台账',
      title: '西区 4 栋供水与户籍补录核查表',
      department: '西区配给科',
      date: '2580-11-14',
      allowRetention: true,
      lines: [
        {
          id: 'd201_l1',
          label: '楼栋与室号',
          value: '西区 4 栋 304 室',
        },
        {
          id: 'd201_l2',
          label: '事件记录',
          value: '304 室住户紧急送诊；户籍档案于 2580 年 11 月 14 日（80/14）注销。',
          isRequiredRedaction: true,
        },
        {
          id: 'd201_l3',
          label: '初核签收',
          value: '302-47 号工位（2580 年 11 月 13 日）',
        },
      ],
      footnote: '存档联 · 可涂黑恢复一致，亦可保留原文直接投递。',
      requiredCategory: 'events',
      creditReward: 2,
      onInspectSubtitle: '2580 年 11 月 14 日，304 室注销。我可以照他们的意思划掉这一行——也可以原封不动送上去。',
      onApproveSubtitle: '一道黑杠划过自家的门牌。账面一致了，胃里却沉了下去。',
      onRetainSubtitle: '我把自家的地址留在了纸面上。气动管道没有卡住，只冷冰冰地盖了一枚保留回执。',
    },
    d202: {
      id: 'd202',
      stage: 2,
      code: '表 83-202',
      stamp: '名录复核',
      title: 'B 区连续值守与失踪文员核对表',
      department: '综合档案更正署',
      date: '2583-11-13',
      allowRetention: true,
      lines: [
        {
          id: 'd202_l1',
          label: '当值文员',
          value: '302-47（自 2580-11-14 起连续 1,095 夜）',
        },
        {
          id: 'd202_l2',
          label: '矛盾条目',
          value: '马丁·黑尔于 2580 年 11 月 4 栋积水池失踪；亚瑟·万斯从未驻守 B 区。',
          isRequiredRedaction: true,
        },
        {
          id: 'd202_l3',
          label: '纸面异常',
          value: '纸页折痕里渗着极细的暗红丝线，指尖碰上去微微发温。',
        },
      ],
      footnote: '存档联 · 可涂黑抹去矛盾，亦可保留原文直接投递。',
      requiredCategory: 'personnel',
      creditReward: 2,
      onInspectSubtitle: '它说我 2580 年就失踪了，亚瑟也从未下过 B 区。是把它涂掉，还是原样留着？',
      onApproveSubtitle: '干脆利落划掉了。活在一个整齐的过错里，总比面对不可能的日期容易些。',
      onRetainSubtitle: '我一笔没涂。传输筒沉沉地闷响着吸走了原件，没有退回。',
    },
  },

  stage2SyncAnomalies: {
    inkSpreadSubtitle: '极细的暗红血丝顺着纸纹爬开，一只黑蝇绕着暖黄的灯罩打起了转。',
    photoContradictionSubtitle: '终端把我的名字糊成了黑块，而桌角那张合影只用湿黑漆封住了我的眼睛和嘴。',
    magnifierEvadeSubtitle: '隔着弧面玻璃，相纸乳剂微微发虚——她的视线悄悄滑出了黄铜镜框之外。',
    spoiledDeliverySubtitle: '气动管道哐当一响，滚出一只我从没兑换过的海蓝色薄荷糖铁盒。',
  },

  stage3Dossiers: {
    d301: {
      id: 'd301',
      stage: 3,
      code: 'ORIG 80-404A',
      stamp: '库底调卷',
      title: '西区 4 栋恶性压案原始记录',
      department: '西区应急收件处',
      date: '2580-11-13',
      allowRetention: true,
      lines: [
        {
          id: 'd301_l1',
          label: '事发地点',
          value: '西区 4 栋 304 室。地下渗漏侵入冷水立管，住户突发急性昏厥。',
        },
        {
          id: 'd301_l2',
          label: '文员处置（23:18）',
          value: '302-47 为领取 +2 工分划除该紧急警报。复核签章：302-47。',
          isRequiredRedaction: true,
        },
        {
          id: 'd301_l3',
          label: '后续去向',
          value: '302-47 擅自闯入积水池，随后拒绝上行，自行封锁于地下 B 区。',
        },
      ],
      footnote: '纸边沾着锈暗血丝 · 几只湿润的黑蝇趴在页脚',
      requiredCategory: 'events',
      creditReward: 0,
      onInspectSubtitle: '两工分。为了两工分我亲手划掉了自家的楼栋，这间屋子里所有腐烂的东西，全是从那一夜长出来的。',
      onApproveSubtitle: '用黑墨盖住自己的签章也洗不掉什么。还剩最后一份卷宗。',
      onRetainSubtitle: '就让它裸露在灯光下吧。再厚的墨也抹不掉欠下的账。',
    },
    d302: {
      id: 'd302',
      stage: 3,
      code: 'PENITENT 83-302A',
      stamp: '终审裁定',
      title: '地下 B 区自我监禁与溃变复核单',
      department: '综合档案更正署 · 监督室',
      date: '2583-11-13',
      allowRetention: true,
      lines: [
        {
          id: 'd302_l1',
          label: '监禁时长',
          value: '1,095 夜。对象借虚构搭档与家庭日常逃避压案罪责。',
        },
        {
          id: 'd302_l2',
          label: '躯体状态',
          value: '面部呈重度碳墨渗蚀；右手腕骨与黑色粗头马克笔钙化粘连。',
        },
        {
          id: 'd302_l3',
          label: '终局处置',
          value: '302-47 接受永久地下服刑。归入「人事」类提交以结束本班。',
          isRequiredRedaction: true,
          isFinalForkLine: true,
        },
      ],
      footnote: '终审副本 · 无论涂黑或保留，夹附「人事」卡提交即进入终局。',
      requiredCategory: 'personnel',
      creditReward: 0,
      onInspectSubtitle: '看看这只和黑笔长死在一起的手，看看墙上的苍蝇和血肉。我不是被关进来的受害者——我是在服刑。',
      onApproveSubtitle: '把笔尖狠狠压下去，让墨水透进桌垫。这间牢房是我自己挣来的。',
      onRetainSubtitle: '就算不画那道黑杠，判决也已经生效了。抬头看显示器吧。',
      onRefuseForkSubtitle: '留着判决原文，直面坐在椅子里的东西。',
    },
  },

  stage3ForkFeedback: {
    guiltShieldMonologue: [
      '3 号柜开了。所有的矛盾终于收拢成了同一个轮廓。',
      '不管我把它称作病灶还是归宿，握着这支黑笔的东西，早就不再是马丁·黑尔了。',
    ],
    onRedactBranchATransition: '黑笔刮过纸面发出干涩的摩擦声。CRT 闪过一片干涸暗红，视角猛地翻转到了桌子对面。',
    onRefuseBranchBTransition: '暖金色的光从 CRT 边框漫了出来，花瓣掠过玻璃，画面温柔地转向了 302 号座椅。',
  },

  branchA: {
    endingCode: '结局 S4-A',
    endingTitle: '墨刑',
    endingSubtitle: '怪物结局 · 愧疚与自我判刑',
    pneumaticReturnSlip: {
      header: '综合档案更正署 · 监督室裁定回执',
      stamp: '刑期已登记',
      lines: [
        '对象 302-47 之自白与责任认定已写入永久台账。',
        '室内渗蚀与躯体异变核定为应得监禁状态。',
        '留守 302 号工位，不得松开黑笔。',
      ],
    },
    sequenceLines: [
      {
        cue: 'lamp_dim',
        speaker: '',
        text: '头顶的灯管闪着病态的惨绿，暗红血丝在水泥缝隙下缓缓搏动。',
      },
      {
        cue: 'guilt_verdict',
        speaker: '',
        text: '绕着灯罩嗡鸣的黑蝇、格栅后湿润的蠕动——我不再把它们当成入侵者了。',
      },
      {
        cue: 'mirror_cut',
        speaker: '',
        text: 'CRT 里的街机天空骤然碎裂，屏幕翻向桌子对面，照出在 302 号椅上佝偻了 1,095 夜的身影。',
      },
      {
        cue: 'marker_press',
        speaker: '',
        text: '泛着盐渍的灰工服、苍白平滑却被两道湿黑涂黑条横剖的头颅、与粗头黑笔长成一体的手。',
      },
      {
        cue: 'sentence_seal',
        speaker: '',
        text: '既然这具躯壳是 2580 年 11 月 13 日留给我的刑罚，那我就坐在这里，把这本账永远压死。',
      },
    ],
    nextShiftNotice: '302-47 号工位 · 刑期生效 · 第 1,096 夜',
    closingStatement: '把怪物解释成罪有应得，并没有让你变回人类——只是给了椅子里的怪物一个永不离开的理由。',
    credits: [
      '《更正部》',
      '结局 S4-A · 《墨刑》',
      '愧疚解释了躯壳，却从未改变椅子里坐着什么',
      '感谢游玩',
    ],
    replayLabel: '返回工位',
  },

  branchB: {
    endingCode: '结局 S4-B',
    endingTitle: '绽放工位',
    endingSubtitle: '怪物结局 · 同化与宇宙归属',
    pixelRpg: {
      windowTitle: '好文员第一课（盛开版）',
      bgmCue: 'gentle_musicbox_loop',
      backdropAsset: 'assets/branch_b/tcd_primer_classroom.png',
      scenes: [
        {
          id: 'rpg_1',
          location: '第一课 · 温热的工位',
          speaker: '花冠小恶魔',
          text: '一只手握着黑笔，另一只手捂热杯子。墙皮像玫瑰一样舒展开的时候，为什么要把盛开叫做伤口呢？',
          happyChoice: '听着工位呼吸。',
          refuseChoice: '凑近看看花瓣。',
          forcedRewriteText: '温暖不过是“家”的另一种说法。',
        },
        {
          id: 'rpg_2',
          location: '第二课 · 客厅合影',
          speaker: '诺拉与克拉拉（2580→2582）',
          text: '妈妈和孩子早已平安走进了 2582 年的夏天。留在地下室里的只有纸人——而地下室为你长软了。',
          happyChoice: '把阳光留给她们。',
          refuseChoice: '留在温热的画框里。',
          forcedRewriteText: '你早就不必借用死者的名字了。',
        },
        {
          id: 'rpg_3',
          location: '第三课 · 302 号座椅',
          speaker: '活体台灯',
          text: '别害怕看向桌垫对面。杯口盛开的花瓣，和你脸上那两道湿润的黑条，原本就长自同一滴温柔的墨。',
          happyChoice: '看向桌子对面。',
          refuseChoice: '看向桌子对面。',
          forcedRewriteText: '欢迎回家，302-47。',
        },
      ],
      dodgingButtonHint: '光标在暖金色的花粉里轻轻漂浮。',
      breakthroughLine: '花园温柔地向内折开——直直望向 302 号座椅。',
    },
    fakeSummaryTear: {
      fakeTitle: '温室值守完成',
      fakeBadge: '原生守档者',
      fakeStats: [
        '诺拉与克拉拉·黑尔：地面平安（2582 年底片证实）',
        '马丁·黑尔：2580 年 11 月 13 日已终结',
        '守档者 302-47：完全盛开',
      ],
      fakeButton: '望向 302 号工位',
      tearSequence: [
        '玻璃上的花瓣缓缓分开……',
        '温热的台灯轻轻转向 302 号座椅……',
        '你从来都不是这里的闯入者。',
      ],
    },
    perspectiveReveal: {
      recBadge: '',
      timestamp: '',
      fpsLabel: '',
      signalStatus: '',
      revealAsset: 'assets/branch_b/tcd_reveal_reverse_302.png',
      telemetryLines: [],
      revealSubtitles: [
        '桌子对面坐着完全相同的非人存在——苍白平滑的纸质头颅、钙化的执笔之手、随视线微动的两道湿润黑条。',
        '可它手肘旁的咖啡杯正盛开出天鹅绒般的肉质花瓣，活体台灯垂下暖金色的柔光，脉络透明的蝴蝶在肩侧缓缓起落。',
        '隔着屏幕的人类会感到毛骨悚然；但在 302-47 自己的感知里，这间屋子芬芳、温柔、终于回家了。',
      ],
      closingStatement: '你把“马丁·黑尔”这个早已死去的名字轻轻搁在绽放的咖啡杯旁，将手平放在温热的桌垫上，留在了本就属于你的地方。',
    },
    credits: [
      '《更正部》',
      '结局 S4-B · 《绽放工位》',
      '腐烂与盛开，本就是同一座活体档案室的两种知觉',
      '感谢游玩',
    ],
    replayLabel: '返回工位',
  },

  v4: {
    cabinets: {
      cabinet2Password: '2847',
      cabinet3Password: '8014',
      cabinet1Hint: '1 号柜默认无锁，存放日常文具、备用标签卡与值守手册。',
      cabinet2WrongCode: '黄铜锁梁纹丝不动。听一听私人录音带，再对照相册里的生日蜡烛算一下。',
      cabinet3LockedHint: '3 号柜上着密码锁。仔细翻看 2 号柜里的旧档案，找出那个四位结案日期。',
      cabinet3WrongCode: '没有弹开。看看 2580 年那张剪报边上的黑墨字——304 室关上门的年与日。',
    },
    mintTin: {
      arrivalSubtitle: '三号气动管道哐当一响——一只海蓝色的金属薄荷糖盒滚到了桌垫上。',
      baseStages: [
        {
          usesStage: 0,
          lidLabel: '「海风」薄荷糖 — 劲爽型',
          subLabel: '净重 18 克 · 地下配给',
          inspectDesc: '干净的海蓝配乳白烤漆铁盒，推开盒盖有一股清爽利落的薄荷香。',
          eatSubtitle: '清冽的薄荷味，太阳穴后那阵低沉的嗡鸣立刻散了不少。',
          textureKey: 'mint_tin_s1',
        },
        {
          usesStage: 1,
          lidLabel: '海—风 · 批次 80-11',
          subLabel: '地下配发 · 勿叠放',
          inspectDesc: '烤漆盒盖爬满细密裂纹，铰链缝隙里渗着一圈潮湿发暗的水渍。',
          eatSubtitle: '入口发冷，随后泛起矿粉与潮湿纸浆的余味——苍蝇的嗡嗡声短暂安静了下来。',
          textureKey: 'mint_tin_s1',
        },
        {
          usesStage: 2,
          lidLabel: '海风·██ // 树脂含片',
          subLabel: 'MG/██ · 勿核对数量',
          inspectDesc: '盒盖从里面微微鼓胀起来，晕染的伪药标签字迹在指腹下模糊晃动。',
          eatSubtitle: '含片带着细微脉络，像受潮的粉笔般绵软。房间稳了下来，空气却透出一点甜腥。',
          textureKey: 'mint_tin_s3a',
        },
        {
          usesStage: 3,
          lidLabel: '[██-B2 · 静息籽 · 302-47]',
          subLabel: '树脂 / 孢粉压片',
          inspectDesc: '变形的铁盒印满无法拼读的机构植物字符，盒里躺着几粒苍白温软、形似种籽的颗粒。',
          eatSubtitle: '颗粒还没碰到牙齿就在舌尖化开——地下室瞬间陷入死寂，或者涌起奇异的花香。',
          textureKey: 'mint_tin_s3a',
        },
      ],
      s3aOverride: {
        usesStage: 3,
        lidLabel: 'B2·██ // MG/██ · 封存',
        subLabel: '锈蚀铁盒 · 灰白粉粒',
        inspectDesc: '海蓝漆面锈斑累累，几道黑墨涂黑条盖住了半截剂量字样；裂开的盒缝里露出灰白如碎齿的粉片。',
        eatSubtitle: '又涩又腥的粉笔铁锈味。它把墙里的蠕动压住了二十秒，却压不住胸口那股罪感。',
        textureKey: 'mint_tin_s3a',
      },
      s3bOverride: {
        usesStage: 3,
        lidLabel: '柔风 · 留下',
        subLabel: '珠光釉面 · 温热',
        inspectDesc: '珠光暖粉乳白釉面爬满纤细温柔的植物脉络，盒里静静卧着几枚半透明、像露珠般微亮的软珠。',
        eatSubtitle: '温热的蜂蜜混着雨后草木香。工位四周盛开的花瓣在柔光里越发像晒暖的丝绒。',
        textureKey: 'mint_tin_s3b',
      },
    },
    s2RetentionSlips: {
      d201: '保留记录已登记 —— 表 80-201 未涂黑提交。西区 4 栋差异维持未封存状态。',
      d202: '保留记录已登记 —— 表 83-202 未涂黑提交。对象拒绝抹除 2580 年连续性断层。',
    },
    pcChoices: {
      pc_choice_archive_s2: {
        id: 'pc_choice_archive_s2',
        app: 'archivedb',
        weight: 2,
        promptTitle: '档 83-104 // 登记表异常提示',
        promptBody: '登记表显示已连续值守 1,095 夜，并附带一条指向西区 4 栋（2580-11-14）的未索引页脚。如何处理此偏差？',
        optionALabel: '归为本人工作笔误 —— 封存偏差',
        optionAFeedback: '已记入 302-47 过失台账。终端机箱发出沉闷低鸣。',
        optionBLabel: '追踪底层未索引页脚 —— 保留原始条目',
        optionBFeedback: '原始页脚已保留。CRT 散热孔飘出一阵奇异的暖意。',
      },
      pc_choice_intranet_s2: {
        id: 'pc_choice_intranet_s2',
        app: 'intranet',
        weight: 2,
        promptTitle: '内网通告 83-11B // 值守确认',
        promptBody: '监督室要求就地下 B 区近期出现的记忆漂移与感官干扰签署书面回应。',
        optionALabel: '签署自查悔过 —— 接受纪律隔离',
        optionAFeedback: '自查悔过书已归档。头顶的日光灯管暗下去一档。',
        optionBLabel: '拒绝悔过 —— 提交询问：“为什么地下室的墙是温热的？”',
        optionBFeedback: '询问已收录，未被驳回。台灯温柔地闪过一缕暖金。',
      },
      pc_choice_photo_s2: {
        id: 'pc_choice_photo_s2',
        app: 'pictures',
        weight: 1,
        promptTitle: 'FAMILY_2582.IMG // 检测到合成图层',
        promptBody: '元数据证实，画面中站立的男性系由旧底板合成至 2582 年 6 月仅含诺拉与克拉拉的底片之上。',
        optionALabel: '为合成面孔覆盖数字遮罩 —— 是我毁了这一切',
        optionAFeedback: '眼部与嘴部已锁定数字黑块。指尖的油墨感越发沉重。',
        optionBLabel: '保留 2582 年原始未遮蔽底片层',
        optionBFeedback: '原始 2582 底片层已敞开。画面里的诺拉和克拉拉真切地活着。',
      },
    },
    stage3A: {
      route: 'A',
      cabinet3UnlockSubtitle: '八、零、一、四。锈蚀的锁扣发出一声沉闷潮湿的脆响，弹开了。',
      cabinet3OpenSubtitle: '暗红丝线粘连在抽屉滑轨上，几只黑蝇扑棱着从最后两份卷宗间惊飞。',
      dossiers: {
        d301: {
          id: 'd301_a',
          stage: 3,
          code: 'ORIG 80-404A',
          stamp: '库底调卷',
          title: '西区 4 栋恶性压案原始记录',
          department: '西区应急收件处',
          date: '2580-11-13',
          allowRetention: true,
          lines: [
            {
              id: 'd301a_l1',
              label: '事发地点',
              value: '西区 4 栋 304 室。地下渗漏侵入冷水立管，住户突发急性昏厥。',
            },
            {
              id: 'd301a_l2',
              label: '文员处置（23:18）',
              value: '302-47 为领取 +2 工分划除该紧急警报。复核签章：302-47。',
              isRequiredRedaction: true,
            },
            {
              id: 'd301a_l3',
              label: '后续去向',
              value: '302-47 擅自闯入积水池，随后以虚假日常将自己反锁在地下 B 区。',
            },
          ],
          footnote: '纸边渗着锈暗毛细丝线 · 夹附「事件」卡提交（涂黑或保留均可）。',
          requiredCategory: 'events',
          creditReward: 0,
          onInspectSubtitle: '两工分。为了区区两工分我划掉了自家的门牌，这三年来我一直躲在地下烂掉。',
          onApproveSubtitle: '盖住自己的签章也抹不掉欠下的命。还剩最后一份卷宗。',
          onRetainSubtitle: '把自己的罪行原样交上去了。气动管道收下了这份自白。',
        },
        d302: {
          id: 'd302_a',
          stage: 3,
          code: 'PENITENT 83-302A',
          stamp: '终审裁定',
          title: '地下 B 区自我监禁与溃变复核单',
          department: '综合档案更正署 · 监督室',
          date: '2583-11-13',
          allowRetention: true,
          lines: [
            {
              id: 'd302a_l1',
              label: '监禁时长',
              value: '1,095 夜。对象借虚构搭档与家庭日常逃避压案罪责。',
            },
            {
              id: 'd302a_l2',
              label: '躯体状态',
              value: '面部呈碳墨渗蚀；右手与黑色粗头马克笔钙化融合。',
            },
            {
              id: 'd302a_l3',
              label: '终局处置',
              value: '302-47 接受永久地下服刑。夹附「人事」卡提交以结案。',
              isRequiredRedaction: true,
              isFinalForkLine: true,
            },
          ],
          footnote: '终审副本 · 夹附「人事」卡提交（涂黑或保留均可）以面对裁定。',
          requiredCategory: 'personnel',
          creditReward: 0,
          onInspectSubtitle: '满室苍蝇、墙里的血丝、长死在指节上的黑笔——这一切全是我亲手签下的判书。',
          onApproveSubtitle: '把黑笔狠狠压下去，从里面把这间牢房彻底封死。',
          onRetainSubtitle: '不必再遮盖了。抬头看向显示器吧。',
        },
      },
      retentionOverrideSlip: '自白已登记 —— 未涂黑过失记录已写入永久监禁台账。',
      propDiffs: {
        coffeeMug: '裂开的瓷杯里盛着凝结的暗黑稠泥，两条苍白蠕虫沿着杯口内壁缓缓爬行。',
        coaster: '软木杯垫早已被暗红潮湿的渗液彻底浸透。',
        deskLamp: '锈暗的灯罩闪着昏黄微光，几只黑蝇绕着发烫的灯泡焦躁打转。',
        lunchbox: '腐蚀发暗的铝盒半敞着，里面卧着湿润搏动的血肉组织与蠕动幼体。',
        pottedPlant: '焦黑干枯的枝干扎在发霉的湿土里，一只黑甲虫沿着盆沿缓缓巡游。',
        filingCabinet: '抽屉缝隙渗出暗沉粘液，铁柜底座旁鼓起一块缓慢搏动的淤红组织。',
        frostedPartition: '磨砂玻璃另一侧贴着一团潮湿暗沉的有机肉块，正随着呼吸微微起伏。',
      },
    },
    stage3B: {
      route: 'B',
      cabinet3UnlockSubtitle: '八、零、一、四。黄铜锁扣温热顺滑地弹开了。',
      cabinet3OpenSubtitle: '一股温柔的花木暖意从 3 号柜飘了出来——两份卷宗像请柬一样安静躺着。',
      dossiers: {
        d301: {
          id: 'd301_b',
          stage: 3,
          code: 'SURVEY 80-404B',
          stamp: '基底纪要',
          title: '西区 4 栋融合与住户幸存核查志',
          department: '综合档案更正署 · 特别收容科',
          date: '2582-06-18',
          allowRetention: true,
          lines: [
            {
              id: 'd301b_l1',
              label: '原住户去向',
              value: '诺拉与克拉拉·黑尔于 2580-11-14 平安迁出，2582 年 6 月相片证实母女安好（克拉拉三岁半）。',
            },
            {
              id: 'd301b_l2',
              label: '积水池交汇',
              value: '马丁·黑尔于 2580-11-13 终结；碳墨与地底基底交融，诞出守档者 302-47。',
              isRequiredRedaction: true,
            },
            {
              id: 'd301b_l3',
              label: '环境观测',
              value: '工位花萼、暖光台灯与纸翼蝶影均与 302-47 的脉搏同频呼吸。',
            },
          ],
          footnote: '温润纸页 · 夹附「事件」卡提交（连黑墨落在这页纸上也会柔和绽开）。',
          requiredCategory: 'events',
          creditReward: 0,
          onInspectSubtitle: '诺拉和克拉拉活下来了——所以 2582 年的照片里克拉拉长大了。死在 2580 年的只有马丁·黑尔，而我诞生在这里。',
          onApproveSubtitle: '黑马克笔划过纸面，竟没有盖住字迹，反而晕开了一缕玫瑰金色的脉络。',
          onRetainSubtitle: '我把真相敞开在暖光下。桌角的台灯温柔地朝我点了点头。',
        },
        d302: {
          id: 'd302_b',
          stage: 3,
          code: 'COVENANT 83-302B',
          stamp: '温室名录',
          title: '地下 B 区原生守档者归属约书',
          department: '综合档案更正署 · 温室科',
          date: '2583-11-13',
          allowRetention: true,
          lines: [
            {
              id: 'd302b_l1',
              label: '工位归属',
              value: '302 号工位从来不是牢房；活体档案室围绕它的原生守档者长出了这座温室。',
            },
            {
              id: 'd302b_l2',
              label: '知觉反转',
              value: '外人眼中的腐败与虫群，在同类视野里本就是天鹅绒般的花瓣与蝴蝶。',
            },
            {
              id: 'd302b_l3',
              label: '终局入册',
              value: '放下借来的名字“马丁·黑尔”。夹附「人事」卡提交，望向你的工位。',
              isRequiredRedaction: true,
              isFinalForkLine: true,
            },
          ],
          footnote: '温室副本 · 夹附「人事」卡提交（涂黑或保留均可）以完成归属。',
          requiredCategory: 'personnel',
          creditReward: 0,
          onInspectSubtitle: '杯子开花了，台灯温柔地注视着我，空气像雨后晒暖的肌肤一样芬芳。我从来没有被困住。',
          onApproveSubtitle: '墨迹化作深色花瓣在纸页上舒展，显示器漫出温暖的金光。',
          onRetainSubtitle: '一个字也不必藏。显示器已经敞开，准备迎接你了。',
        },
      },
      retentionOverrideSlip: '归属已确认 —— 无需涂抹任何字句。欢迎回家，302-47。',
      propDiffs: {
        coffeeMug: '柔润的玫瑰象牙色肉质花瓣从瓷杯口缓缓舒展，花心雌蕊散发着暖甜微光。',
        coaster: '天鹅绒般的柔苔与细小苍白花苞沿着软木杯垫边缘温暖萌发。',
        deskLamp: '灯臂缠绕着温润的有机藤脉，灯头随呼吸轻轻起伏，像宠物般偏向你的手。',
        lunchbox: '敞开的铝盒里涌满柔软搏动的丝绒花瓣，夹着一张温柔的手写问候。',
        pottedPlant: '丰润摇曳的肉质兰花舒展花冠，在暖灯的光束里洒下金色花粉微尘。',
        filingCabinet: '肉质花藤攀上橄榄绿钢柜，柜身随着平缓令人安心的节律轻轻呼吸。',
        frostedPartition: '磨砂玻璃背后映出阳光般温暖的花影，成群蝴蝶的轮廓正悠然掠过。',
      },
    },
    stgEvolution: {
      s1Title: '天堂征服者 v1.4',
      s1Launch: '趁下半夜派件前，打两局《天堂征服者》提提神。',
      s2Title: '天堂征服者 // 1095',
      s2Flicker: '刚才计分板是不是闪了一下 1095？八成是老显存串帧了。',
      s3aTitle: '墨刑征服者 // 304',
      s3aSubtitle: '蓝天不见了——只剩淤红走廊、凝视的眼瞳，还有一扇扇写着 304 的门。',
      s3bTitle: '盛开征服者 // 归属',
      s3bSubtitle: '子弹化作发亮的花瓣轻飘飘散开，微笑的生灵们正温柔地朝你聚拢。',
    },
    endingS4A: {
      route: 'A',
      endingCode: '结局 S4-A',
      endingTitle: '墨刑',
      endingSubtitle: '怪物结局 · 愧疚与病理自责',
      stgCollapseTitle: '裁定 // 302-47 号工位',
      stgCollapseLines: [
        '2580 年 11 月 13 日 —— 304 室警报已划除（+2 工分）',
        '1,095 夜自我欺骗记录在案',
        '看看是谁在执行这场刑罚。',
      ],
      revealSubtitles: [
        '爬满暗红血丝的工位对面坐着 302-47——泛着盐渍的灰工服，右手腕骨与粗头黑马克笔永久钙化融合。',
        '两道湿润漆黑的涂黑条横剖着它苍白如纸的平滑面容，黑蝇绕着闪烁的昏黄台灯打转。',
        '它没有试图起身，只是把黑笔狠狠压进桌垫——把腐烂、地下室和这副怪物躯壳，全盘认作自己应得的刑罚。',
      ],
      closingStatement: '愧疚为异常套上了一个人类悲剧的壳——并把椅子里的怪物永远反锁在了自己的工位上。',
      credits: [
        '《更正部》',
        '结局 S4-A · 《墨刑》',
        '双怪物结局 A · 病理与愧疚',
        '感谢游玩',
      ],
      replayLabel: '返回工位',
    },
    endingS4B: {
      route: 'B',
      endingCode: '结局 S4-B',
      endingTitle: '绽放工位',
      endingSubtitle: '怪物结局 · 宇宙归属与同化',
      stgCollapseTitle: '温室 // 302-47 号工位',
      stgCollapseLines: [
        '诺拉与克拉拉·黑尔 —— 地面平安（2582 年证实）',
        '马丁·黑尔 —— 2580 年 11 月 13 日已终结',
        '望向桌子对面。你本就属于这里。',
      ],
      revealSubtitles: [
        '302 号工位对面坐着完全相同的非人存在——苍白平滑的纸质头颅、钙化的执笔之手、随视线微动的两道湿润黑条。',
        '可活体台灯垂下暖金柔光，天鹅绒般的肉质花瓣正从咖啡杯里盛开，脉络蝴蝶在它肩侧悠然起落。',
        '在玻璃外的人类眼中，这幅画面毛骨悚然；但在 302-47 的感知里，这间屋子芬芳、宁静、终于回家了。',
      ],
      closingStatement: '腐烂与盛开，本就是同一座活体档案室的两种知觉。今晚，你终于不再假装自己仍是人类。',
      credits: [
        '《更正部》',
        '结局 S4-B · 《绽放工位》',
        '双怪物结局 B · 同化与归属',
        '感谢游玩',
      ],
      replayLabel: '返回工位',
    },
  },
};

export const CAMPAIGN_SCRIPTS: Record<Language, CampaignScriptBundle> = {
  en: CAMPAIGN_SCRIPT_EN,
  zh: CAMPAIGN_SCRIPT_ZH,
};

export function getCampaignScript(lang: Language): CampaignScriptBundle {
  return CAMPAIGN_SCRIPTS[lang];
}

// Convenience aliases for direct imports (defaulting to EN-first where unspecified)
export const STAGE1_SCRIPT = CAMPAIGN_SCRIPT_EN.stage1;
export const SNACK_STAGE_STATES = CAMPAIGN_SCRIPT_EN.snacks;
export const PNEUMATIC_RETURN_SLIPS = CAMPAIGN_SCRIPT_EN.pneumaticSlips;
export const DRAWER2_EVIDENCES = CAMPAIGN_SCRIPT_EN.drawer2Evidences;
export const STAGE2_BULLETINS = CAMPAIGN_SCRIPT_EN.stage2Bulletins;
export const STAGE2_DOSSIERS = CAMPAIGN_SCRIPT_EN.stage2Dossiers;
export const STAGE2_SYNC_ANOMALIES = CAMPAIGN_SCRIPT_EN.stage2SyncAnomalies;
export const STAGE3_DOSSIERS = CAMPAIGN_SCRIPT_EN.stage3Dossiers;
export const STAGE3_FORK_FEEDBACK = CAMPAIGN_SCRIPT_EN.stage3ForkFeedback;
export const BRANCH_A_SCRIPT = CAMPAIGN_SCRIPT_EN.branchA;
export const BRANCH_B_SCRIPT = CAMPAIGN_SCRIPT_EN.branchB;
export const V4_SCRIPT = CAMPAIGN_SCRIPT_EN.v4;
export { V5_SCRIPTS, getV5Script } from './v5EndingsAndSetpieces';
export type {
  V5ScriptBundle,
  V5PrimerTask,
  V5CurdleBeat,
  V5DreadCard,
  V5SelfErasureBeat,
  V5CalibrationChannel,
  V5DarkroomLayer,
  V5PolyStep,
} from './v5EndingsAndSetpieces';
export {
  V6_OPTIONAL_LORE,
  getOptionalLoreDocs,
  getOptionalLoreTitle,
} from './v6OptionalLore';
export type { OptionalLoreApp, OptionalLoreDoc } from './v6OptionalLore';
export {
  V6_FABLES,
  V6_RULE_PATCH,
  getFable,
  getFableList,
  getFableTitle,
} from './v6NestedGames';
export type {
  FableId,
  FableVisualStyle,
  FableHotspot,
  FableRoom,
  AllegoryFableSpec,
  RulePatchRow,
  RulePatchSpec,
} from './v6NestedGames';

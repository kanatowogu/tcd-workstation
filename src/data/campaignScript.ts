import { CorrectionTagCategory, ConsumableItemId, Language } from '../types';

/* ============================================================================
 * 《更正部 / The Correction Department (TCD)》
 * Stage 1–4 & Branch A / Branch B Complete Master Script (EN-First + ZH)
 * Adapted from `docs/story/AUTHOR_TRUTH_BIBLE.md`, `TCD_MASTER_STORY.md`,
 * and `TCD_MASTER_STORY_ZH.md`.
 *
 * Strict Editorial Standards (tcd12.7.md v3.0):
 * 1. Pure single-language isolation: `en` is 100% English, `zh` is 100% Chinese.
 * 2. Current date: Nov 13, 2583. Zero real-world era tags / countries / brands.
 * 3. Zero fourth-wall/programmer tags, zero raw meters, zero AI melodrama.
 * 4. 99% grounded mundane Stage 1; 3-layer cognitive architecture;
 *    Branch B transitions through calm Apocryphal Primer theater into an
 *    8fps monochrome reverse-perspective reveal (pure in-game render).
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
  onInspectSubtitle: string;
  onApproveSubtitle: string;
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
}

/* ============================================================================
 * ENGLISH MASTER SCRIPT (`en`)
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
      openingSubtitle: 'The radiator is actually ticking tonight. Better read Arthur’s note first.',
    },
    arthurStickyNote: {
      header: 'From Arthur',
      date: 'Nov 13 · Handover',
      lines: [
        'Three forms tonight: check rations and schedules against the bulletins, verify the personnel roll in Archive DB.',
        'Facilities swapped the chute gasket—returns kick back in three or four seconds. Don’t forget the tag cards.',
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
          heading: '3. Desk Implements & Drawer Locks',
          body: 'The top drawer holds daily stationery and the brass magnifier. Middle and bottom drawers use four-dial padlocks maintained by the duty clerk. Never write padlock combinations on paper.',
        },
        {
          heading: '4. Night Shift Rations',
          body: 'Shift credits may be redeemed at the terminal Commissary for biscuits, mints, and canned coffee delivered via Pneumatic Line 3. Switch off the desk lamp before leaving.',
        },
      ],
      footer: 'Sector B Duty Room · Internal Reference Only',
    },
    stgReactions: {
      onLaunch: 'Tray is clear for a minute. Two rounds of Heaven Conqueror before the mid-shift drop.',
      onBsod: '...Blue screen? Knew that rattling rear fan would give out sooner or later.',
      onRebootIconGone: 'Icon is gone. Probably saved both of us a write-up—Arthur hid it under TAX_81 anyway.',
    },
    drawerTwoUnlock: {
      onUnlockSubtitle: 'Two, eight, four, seven. Brass shackle clicked open.',
      onOpenEmptyCheckSubtitle: 'No spare tag cards—just three old slips and a kraft envelope lying flat.',
    },
  },

  snacks: {
    item_biscuits: {
      id: 'item_biscuits',
      name: '"Little Reed" Biscuits',
      stage1Desc: 'Wax-wrapped whole-grain tea biscuits. Dry, lightly sweet, standard night ration.',
      stage1EatSubtitle: 'Dry whole-grain, not bad. Brushed the crumbs off the blotter.',
      stage2Desc: 'Crimped seam reads PACKED 2580-10. Three years old, smelling faintly of cellar cardboard.',
      stage2EatSubtitle: '...Gray dust on my fingertips. Tastes like wet cardboard.',
      stage3TruthDesc: 'Torn wax sleeve holding damp gray crumbs under a 2580 condemned-stock seal.',
      stage3EatSubtitle: 'Three years old. How long has Supply been dropping expired sleeves down the chute?',
    },
    item_mints: {
      id: 'item_mints',
      name: '"Sea Breeze" Mints',
      stage1Desc: 'Foil-blister peppermint lozenges. Sharp enough for the 3 a.m. wall.',
      stage1EatSubtitle: 'Cold peppermint. Clears the heaviness behind the eyes right away.',
      stage2Desc: 'Under the peeled blue paper backing, tiny dot-matrix letters read QT-47 · LOT 83-11.',
      stage2EatSubtitle: 'Not menthol at all. Just leaves the tip of my tongue numb.',
      stage3TruthDesc: 'Repackaged Quiet-Tab 47 blister strip stamped at the Clinic dispensary.',
      stage3EatSubtitle: 'My tongue went numb and the ballast hum softened—that is why I stop questioning the room.',
    },
    item_coffee: {
      id: 'item_coffee',
      name: '"Cat Brand" Canned Coffee',
      stage1Desc: 'Sweetened black coffee in a steel pull-tab tin with a black cat silhouette.',
      stage1EatSubtitle: 'Sweet, slightly tinny, lukewarm—does the job at one-thirty.',
      stage2Desc: 'Narrow ring of orange rust inside the rim; dark, chalky sludge drags across the bottom.',
      stage2EatSubtitle: 'Thick, bitter syrup. Leaves the back of my neck heavy as lead.',
      stage3TruthDesc: 'Oral stabilizer solution in a disguised ration tin to prevent acute recall.',
      stage3EatSubtitle: 'Not coffee. Bitter stabilizer, and my own tongue just filled in the taste it expected.',
    },
  },

  pneumaticSlips: {
    missing_redaction: {
      tier: 'missing_redaction',
      handwritten: true,
      stage1Text: 'Do your job, 302-47.',
      stage1EscalatedText: 'Do your job, 302-47. Do not leave lines bare.',
      stage2AbnormalText: 'Stop leaving words uncovered, 302-47. You used to ink faster.',
      stage3ColdText: 'Draw the line. One clean pass keeps the ledger closed.',
    },
    missing_tag: {
      tier: 'missing_tag',
      stage1Text: 'Returned: Check a category and clip a Correction Tag card before sending.',
      stage1EscalatedText: 'Returned: Tag card omitted again. Follow procedure, 302-47.',
      stage2AbnormalText: 'Returned: Missing tag card. Reminder: today has always been November 13.',
      stage3ColdText: 'Returned: No tag attached. Leaving the sheet untagged does not alter custody.',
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
      stage3ColdText: 'Returned: Blotting the whole page accomplishes nothing. Strike only the final line.',
    },
    approved: {
      tier: 'approved',
      stage1Text: 'Approved. Shift credits posted (+2).',
      stage1EscalatedText: 'Approved. Credits posted (+2). Stay attentive.',
      stage2AbnormalText: 'Approved. Record consistency restored.',
      stage3ColdText: 'Approved. Consistency maintained.',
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
        'REPORT: Floors 3–5 of West Sector Building 4 report dark sediment and cloudy tap water since Nov 5; canned rations delayed four days; residents presenting with sudden high fever.',
        'REVIEW: Conflicts with Q4 "West Sector Full Compliance" bulletin. Routed to Sub-Level Sector B, Desk 302-47 for consistency redaction.',
        'STATUS: Redacted and archived (Credit issued: +2).',
      ],
      handwrittenMargin: 'Pencil margin: Building 4... why is that our old address?',
      onInspectSubtitles: [
        'November 9, 2580—less than two weeks after Nora’s twenty-fifth birthday candles.',
        'Apartment 304 was ours. I would never cross out our own building for two credits.',
      ],
    },
    {
      id: 'ev_rx_receipt',
      code: 'RX-83-302',
      title: 'Sector B Long-Term Dispensary Pickup Slip',
      issuer: 'General Archive & Correction Office · Clinic',
      date: 'Nov 01, 2583',
      body: [
        'RECIPIENT ID: 302-47',
        'DISPENSED: Quiet-Tab 47 (Repackaged as "Sea Breeze" Mints) × 3 strips; Oral Stabilizer Solution (Repackaged as "Cat Brand" Coffee) × 6 cans.',
        'CLINIC NOTE: Subject rejects labeled medication. Maintain standard ration wrappers to ensure nightly dosage and prevent acute recall episodes.',
      ],
      onInspectSubtitles: [
        'Dated November 1—twelve days ago. Quiet-Tab 47 under the Sea Breeze backing.',
        'That cold feeling wasn’t peppermint. My tongue went numb.',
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
      handwrittenMargin: 'Blue ballpoint on back: Do not put the magnifier on their faces. They turn away when you look.',
      onInspectSubtitles: [
        'June 18, 2582. Look at the living-room print—black lacquer strokes over my eyes and mouth only.',
        'And why does the lab note say the 2582 negative had only Nora and Clara?',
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
        'Any colleague signature or margin note appearing on paper ledgers must be redacted as a transcription bleed.',
      ],
      boxTitle: 'ACTIVE ROSTER',
      boxRows: [
        { label: '302-47', value: 'Active (Continuous Night)' },
        { label: 'Arthur Vance', value: 'No Record Found' },
        { label: 'Handover Tapes', value: 'Single-Clerk Custody' },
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
      date: '2580-11-13',
      lines: [
        {
          id: 'd201_l1',
          label: 'Block & Unit',
          value: 'West Sector, Building 4, Apt. 304',
        },
        {
          id: 'd201_l2',
          label: 'Incident Entry',
          value: 'Emergency medical evacuation from Apt. 304; household file closed Nov 14, 2580.',
          isRequiredRedaction: true,
        },
        {
          id: 'd201_l3',
          label: 'Initial Sign-Off',
          value: 'Desk 302-47 (Nov 13, 2580)',
        },
      ],
      footnote: 'Filing Copy · Old black marker thumbprint in lower-right corner',
      requiredCategory: 'events',
      creditReward: 2,
      onInspectSubtitle: 'Apartment 304 closed November 14, 2580—the morning after I crossed out Building 4. I did this to them for two credits.',
      onApproveSubtitle: 'Keep your head down and finish the stack. If the ledger stays consistent, I do not have to look at November 14 again.',
    },
    d202: {
      id: 'd202',
      stage: 2,
      code: 'FORM 83-202',
      stamp: 'ROSTER AUDIT',
      title: 'Sector B Night Shift Attendance Verification',
      department: 'General Archive & Correction Office',
      date: '2583-11-13',
      lines: [
        {
          id: 'd202_l1',
          label: 'Duty Clerk',
          value: '302-47 (1,095 consecutive nights)',
        },
        {
          id: 'd202_l2',
          label: 'Relief Colleague',
          value: 'Arthur Vance (alternating night shift, biscuits & tape)',
          isRequiredRedaction: true,
        },
        {
          id: 'd202_l3',
          label: 'Note (Arthur)',
          value: 'Ignore the bulletin. I could not stand the damp down here and put in for a transfer.',
          isDiscretionary: true,
        },
      ],
      footnote: 'Filing Copy · Margin ink tracks in sync with terminal registry',
      requiredCategory: 'personnel',
      creditReward: 2,
      onInspectSubtitle: 'One thousand and ninety-five consecutive nights alone. They locked me downstairs on Quiet-Tab 47 after I broke down, letting me imagine a partner.',
      onApproveSubtitle: 'At least guilt makes sense. A terrible mistake at a desk still belongs to a world I know how to live in.',
    },
  },

  stage2SyncAnomalies: {
    inkSpreadSubtitle: 'Black resin ink crept onto my knuckle—and on the terminal, the photographer block widened two pixels.',
    photoContradictionSubtitle: 'The terminal blocks out the photographer field, while the desk print hides only my eyes and mouth under lacquer.',
    magnifierEvadeSubtitle: 'Through the curved glass, the emulsion goes soft—her eyes drift just past the brass rim.',
    spoiledDeliverySubtitle: 'The chute dropped a tin with rust on the rim and chalky sludge rattling at the bottom.',
  },

  stage3Dossiers: {
    d301: {
      id: 'd301',
      stage: 3,
      code: 'ORIG 80-404',
      stamp: 'VAULT PULL',
      title: 'West Sector Building 4 Emergency Intake (Original)',
      department: 'West Sector Emergency Intake',
      date: '2580-11-13',
      lines: [
        {
          id: 'd301_l1',
          label: 'Origin & Substance',
          value: 'Building 4, Floors 3–5 (Apt. 304). Subsurface black seepage entering cold-water riser; acute fever.',
        },
        {
          id: 'd301_l2',
          label: 'Action (23:18)',
          value: 'Struck by Desk 302-47 per Q4 Compliance Bulletin (+2 credits). Counter-signed: 302-47.',
          isRequiredRedaction: true,
        },
        {
          id: 'd301_l3',
          label: 'Addendum (01:40)',
          value: 'Clerk 302-47 departed station without clearance; located inside Building 4 flooded sub-tank with ink implement.',
        },
      ],
      footnote: 'Sprocket edges yellowed · Purple intake stamp soaked through reverse',
      requiredCategory: 'events',
      creditReward: 0,
      onInspectSubtitle: 'Ankle-deep black water beneath the laundry pipes, iron hatch swung wide... I saw Apt. 304 too late and ran back after the damage was done.',
      onApproveSubtitle: 'I tried to undo it too late. No wonder I stayed underground swallowing sedatives for three years—except wait. Check the 2582 dates.',
    },
    d302: {
      id: 'd302',
      stage: 3,
      code: 'SEALED 83-302',
      stamp: 'CUSTODY REVIEW',
      title: 'Sub-Level Sector B Special Custody Review',
      department: 'General Archive & Correction Office · Special Custody',
      date: '2583-11-13',
      lines: [
        {
          id: 'd302_l1',
          label: 'Enclosure & Playback',
          value: '1,095 nights (2580-11-14–2583-11-13). Single-occupant custody; A. Vance retained via archived reel.',
        },
        {
          id: 'd302_l2',
          label: 'Building 4 & Apt. 304',
          value: 'Breach sealed via transfer into 302-47; M. Hale removed 2580-11-14. N. & C. Hale cleared upstairs (Nominal). Jun 2582 composite issued.',
        },
        {
          id: 'd302_l3',
          label: 'Inspection & Disposition',
          value: 'Optical check suspended (facial ink saturation; fused pen grip). Clerk 302-47 ceased human residency 2580-11-13. Maintain custody.',
          isRequiredRedaction: true,
          isFinalForkLine: true,
        },
      ],
      footnote: 'Special Custody Copy · Clerk 302-47 final entry filed under PERSONNEL. Unmarked returns initiate automatic custody audit.',
      requiredCategory: 'personnel',
      creditReward: 0,
      onInspectSubtitle: 'Nora and Clara lived past 2580—that is why Clara is three and a half in the 2582 prints. Only my name left Apt. 304, and my fingers never let go of this marker.',
      onApproveSubtitle: 'One straight pass from left to right. As long as someone inks the line, the water upstairs runs clear.',
      onRefuseForkSubtitle: 'No. Leave the last sentence bare under the lamp.',
    },
  },

  stage3ForkFeedback: {
    guiltShieldMonologue: [
      'Wait. Look at the seaside print and the living-room print side by side—same floral collar, same cream scrunchie, both printed June 18, 2582.',
      'If Nora and Clara died in November 2580, who walked along that foggy boardwalk in 2582? And Hall recorded MAINT-B2 from Level 1, outside a sealed concrete vault.',
      'And on SHIFT-01, right before "twenty-five eighty-three," there is a splice click. Arthur never worked down here.',
    ],
    onRedactBranchATransition: 'One clean black bar across the period. The canister drops, and a fresh foil strip lands in the basket.',
    onRefuseBranchBTransition: 'Three seconds of stillness. Then the monitor pops once, wipes the archive, and boots a pastel blue title banner.',
  },

  branchA: {
    endingCode: 'ENDING A',
    endingTitle: 'The Perfect Record',
    endingSubtitle: 'Redacted / Sealed',
    pneumaticReturnSlip: {
      header: 'General Archive & Correction Office · Verification Slip',
      stamp: 'CONSISTENT',
      lines: [
        'All shift ledgers for Desk 302-47 reconciled cleanly.',
        'Discrepancies obscured under standard custody tolerances.',
        'One fresh strip of "Sea Breeze" Mints enclosed. Take as scheduled.',
      ],
    },
    sequenceLines: [
      {
        cue: 'lamp_warm',
        speaker: '',
        text: 'Clean peppermint blooms under my tongue. The iron pressure behind my brow loosens, and the desk lamp glows steady amber.',
      },
      {
        cue: 'arthur_resolved',
        speaker: '',
        text: 'Poor Arthur—no wonder he is off the roster. He hated the damp down here and finally pushed his transfer up to the third floor.',
      },
      {
        cue: 'sunlight_illusion',
        speaker: '',
        text: '(Through the iron duct, small sneakers scuff down a sunlit hallway, followed by a four-year-old’s sudden laugh)',
      },
      {
        cue: 'domestic_voice',
        speaker: 'Nora',
        text: 'Almost done? The kettle is already on—wash your hands and come eat.',
      },
      {
        cue: 'loop_reset',
        speaker: '',
        text: 'I blink once. The flip-clock reads 23:00; beside the monitor sit two sleeves of Little Reed biscuits, the first already torn open.',
      },
    ],
    nextShiftNotice: 'STATION 302-47 · NOV 13, 2583 · RECORD STATUS: CONSISTENT · PENDING FORMS: 3',
    closingStatement: 'The Correction Department does not investigate facts. It maintains the consistency of records. Above Sector B, the tap water in Apartment 304 runs clear.',
    credits: [
      'The Correction Department (TCD)',
      'Ending A · The Perfect Record',
      'All records filed in full consistency',
      'Thank you for playing',
    ],
    replayLabel: 'Begin Next Shift',
  },

  branchB: {
    endingCode: 'ENDING B',
    endingTitle: 'The Last Witness',
    endingSubtitle: 'Unredacted / Unsealed',
    pixelRpg: {
      windowTitle: "THE GOOD CLERK'S FIRST PRIMER (SUNNY EDITION)",
      bgmCue: 'gentle_musicbox_loop',
      backdropAsset: 'assets/branch_b/tcd_primer_classroom.png',
      scenes: [
        {
          id: 'rpg_1',
          location: 'LESSON ONE · SUNNY CLASSROOM',
          speaker: 'Imp Host (Paper Halo)',
          text: 'One hand holds the black crayon, and the other holds the mint. When a page shows an untidy seam, we color it quiet until tomorrow feels fresh again.',
          happyChoice: 'Take a mint and color the seam.',
          refuseChoice: 'Close the book.',
          forcedRewriteText: 'Good hands stay quiet.',
        },
        {
          id: 'rpg_2',
          location: 'LESSON TWO · THE LIVING ROOM',
          speaker: 'Mother & Child',
          text: 'Here is Mother, here is the child, and here is the neat space beside them. Two candles burn above the twenty-five without melting; when wax stays still, nobody has to leave the room.',
          happyChoice: 'Keep the frame neat.',
          refuseChoice: 'Leave the table.',
          forcedRewriteText: 'Three is the tidy number.',
        },
        {
          id: 'rpg_3',
          location: 'LESSON THREE · GOLDEN AWARD STAGE',
          speaker: 'Imp Host & Marker Cherubs',
          text: 'Only restless clerks look across the desk. Let the mint smooth the page flat, and the lamp will stay warm until morning.',
          happyChoice: 'Stay in the light.',
          refuseChoice: 'Look across the desk.',
          forcedRewriteText: 'No mirrors until morning.',
        },
      ],
      dodgingButtonHint: '(The choice box slides gently away from the arrow)',
      breakthroughLine: '...Put the gold sticker away. I am not turning another page.',
    },
    fakeSummaryTear: {
      fakeTitle: 'SHIFT COMPLETE · GOLD STAR',
      fakeBadge: 'Model Clerk of the Night: 302-47',
      fakeStats: [
        'Redaction Accuracy: 100%',
        'Partner Handover (A. Vance): Nominal',
        'Household Status: Apartment 304 (Warm & Whole)',
        'Route Home: West Sector Building 4 (Clear)',
      ],
      fakeButton: 'Return to Apartment 304',
      tearSequence: [
        'CUSTODY FAULT · 302-47',
        'APT. 304 RECORD CLOSED: 2580-11-14 (M. Hale Removed)',
        'OCCUPANCY: SINGLE (1,095 Nights · A. Vance: No Record)',
        'PLAYBACK LOOP: TERMINATED (Archived Ground Reel)',
        'COMPOSITE PLATE LAB-2582: Original Negative Two Persons Only',
        'REVERSING WORKSTATION PERSPECTIVE...',
      ],
    },
    perspectiveReveal: {
      recBadge: 'SECTOR B · 302-47',
      timestamp: '2583-11-13',
      fpsLabel: 'MONOCHROME DITHERS',
      signalStatus: 'WORKSTATION #302 · REVERSE VIEW',
      revealAsset: 'assets/branch_b/tcd_reveal_reverse_302.png',
      telemetryLines: [
        'VIEW: Across Desk #302 toward Duty Chair',
        'OCCUPANCY: 1 (Single-Occupant Enclosure)',
        'IMPLEMENT: Chisel marker fused to calcified grip',
        'BLOTTER PRINT: Lacquer flaking from frame',
      ],
      revealSubtitles: [
        'The lamp stands on the right now. The chair is facing me.',
        'Three years at this desk, and my fingers never once left the barrel of the marker.',
        'Above the blotter, the dried black paint curls off the 2582 print—leaving behind a tired human smile I no longer own.',
        'Nora and Clara walked out of 2580 alive. There was never an Arthur down here.',
        'Whatever kept Building 4 sealed all these nights is sitting in my chair, and it is not going home.',
      ],
      closingStatement: 'The marker slips free and rolls across the blotter. Above Pneumatic Line 3, the amber lamp clicks dark—and tonight, nobody is drawing the black line.',
    },
    credits: [
      'The Correction Department (TCD)',
      'Ending B · The Last Witness',
      'No redaction filed tonight',
      'Thank you for playing',
    ],
    replayLabel: 'Begin Next Shift',
  },
};

/* ============================================================================
 * CHINESE MASTER SCRIPT (`zh`) — Independent Natural Literary Chinese
 * ============================================================================ */

const CAMPAIGN_SCRIPT_ZH: CampaignScriptBundle = {
  stage1: {
    introSequence: {
      durationMs: 1500,
      cameraSettleMs: 200,
      audioCues: [
        '厚重铁门合拢落锁',
        '胶底鞋踩过水泥地两步',
        '办公椅气压杆下沉一声',
        '台灯拉绳咔哒亮起',
      ],
      openingSubtitle: '今晚北墙暖气管难得在响，先看看亚瑟留下的便签吧。',
    },
    arthurStickyNote: {
      header: '亚瑟留',
      date: '十一月十三日 · 交班',
      lines: [
        '今晚桌上三份表：配给、排班对着简报划，人事名录去终端档案库查一眼。',
        '后勤刚给气动口换了新皮圈，三四秒就能吐回执，别忘了夹分类卡。',
        '显示器边放了两包「小芦苇」饼干，我先拿了两片，剩下的归你垫胃。',
        '明天我轮休，后天见。',
      ],
      onReadSubtitle: '每次都说拿两片，一数少了四片。行吧，先把桌面上的三份表清了。',
    },
    operatingManual: {
      title: '综合档案更正署 · 地下 B 区夜班值守手册',
      edition: '2583 年修订本',
      creed: '更正部不负责调查事实，只负责维护档案的一致性。',
      sections: [
        {
          heading: '一、核对与涂黑',
          body: '凡台账与当期后勤简报、设施通报或终端档案库存在出入之行项，须以黑色扁头记号笔涂黑遮蔽。其余无误条目须保持字迹清晰，不得连带涂毁。',
        },
        {
          heading: '二、分类标签与气动投递',
          body: '完成涂黑后，取对应分类之更正标签卡以回形针夹附于台账右上角，投入三号气动传输口。核验通过后自动记入当班工分。',
        },
        {
          heading: '三、工位器具与抽屉保管',
          body: '上层抽屉存放日常文具与黄铜放大镜。中层及底层抽屉加装四位密码挂锁，由当班文员自行保管，严禁将密码抄录于公开纸面。',
        },
        {
          heading: '四、夜班配给与离岗',
          body: '当班工分可于终端配给窗口兑换饼干、薄荷糖及罐装咖啡，由三号气动管道直达工位。离岗前请关闭台灯电源。',
        },
      ],
      footer: '地下 B 区值班室印制 · 仅供当班文员查阅',
    },
    stgReactions: {
      onLaunch: '这会儿没新件下来，打两局《天堂征服者》醒醒神。',
      onBsod: '……蓝屏了？早说机箱后头那只响了一礼拜的风扇撑不住。',
      onRebootIconGone: '图标没了？没准还省了挨批，本来也是亚瑟偷塞在 TAX_81 目录里的。',
    },
    drawerTwoUnlock: {
      onUnlockSubtitle: '二、八、四、七。黄铜锁扣咔哒弹开了。',
      onOpenEmptyCheckSubtitle: '没有备用分类卡——抽屉底只压着三份薄薄的旧件和一个牛皮纸袋。',
    },
  },

  snacks: {
    item_biscuits: {
      id: 'item_biscuits',
      name: '「小芦苇」粗粮饼干',
      stage1Desc: '防潮蜡纸包全麦方饼干，配给科常备夜宵，干脆微甜。',
      stage1EatSubtitle: '全麦干香，味道还行。顺手把桌垫上的碎屑扫干净。',
      stage2Desc: '封口压痕印着 2580-10 出厂。整整三年了，带着一股地窖纸盒潮味。',
      stage2EatSubtitle: '……指尖沾了一层灰粉，嚼起来像受潮的旧纸板。',
      stage3TruthDesc: '撕开的蜡纸袋里只剩灰潮碎屑，边缝压着 2580 年报废封条。',
      stage3EatSubtitle: '整整三年。配给科到底多久没往地下室送过新货了？',
    },
    item_mints: {
      id: 'item_mints',
      name: '「海风」薄荷糖',
      stage1Desc: '铝箔板装硬糖，下半夜发困时含一颗能清神。',
      stage1EatSubtitle: '清凉劲儿一下透上来，眼皮松快了不少。',
      stage2Desc: '揭开蓝色糖纸背面，铝箔原压字迹写着：QT-47 · 批号 83-11。',
      stage2EatSubtitle: '一点薄荷味也没有，只觉得舌尖微微发木。',
      stage3TruthDesc: '医务室分装的静息片-47 铝箔板，外层另覆「海风」糖纸。',
      stage3EatSubtitle: '舌尖发麻，镇流器的嗡鸣也跟着淡了——难怪每次含完就不再深想。',
    },
    item_coffee: {
      id: 'item_coffee',
      name: '「猫猫牌」罐装咖啡',
      stage1Desc: '印着黑猫剪影的铁罐微甜黑咖啡，一点半提神正好。',
      stage1EatSubtitle: '微甜带点铁皮味，不冷不热，夜班够用。',
      stage2Desc: '拉环内圈生着一圈细锈，摇晃时罐底沉着一层暗稠药粉。',
      stage2EatSubtitle: '又苦又涩的稠浆，喝完后颈沉得像灌了铅。',
      stage3TruthDesc: '伪装成咖啡罐的口服安定液，用于抑制夜班对象的记忆回闪。',
      stage3EatSubtitle: '根本不是咖啡。只是苦药水，舌头自己替它补全了熟味。',
    },
  },

  pneumaticSlips: {
    missing_redaction: {
      tier: 'missing_redaction',
      handwritten: true,
      stage1Text: '做好你的工作，302-47号。',
      stage1EscalatedText: '做好你的工作，302-47号。不要漏划条目。',
      stage2AbnormalText: '别把字句留在纸面上，302-47号。你以前划得利落。',
      stage3ColdText: '划过去。只要一笔，台账就能合拢。',
    },
    missing_tag: {
      tier: 'missing_tag',
      stage1Text: '退回：送件前请勾选分类并夹附更正标签卡。',
      stage1EscalatedText: '退回：再次漏附更正标签卡。请按规程作业，302-47号。',
      stage2AbnormalText: '退回：缺少分类标签。提醒：今天始终是十一月十三日。',
      stage3ColdText: '退回：未附标签。不别卡并不改变留置状态。',
    },
    wrong_category: {
      tier: 'wrong_category',
      stage1Text: '退回：标签分类与更正内容不符，请核对重送。',
      stage1EscalatedText: '退回：分类再次不符。工位 302-47 退件已登记。',
      stage2AbnormalText: '退回：分类有误。别把「事件」归到「数值」里——就像 2580 年 11 月 13 日那样。',
      stage3ColdText: '退回：分类不符。你清楚这一行归属哪一类。',
    },
    excessive_redaction: {
      tier: 'excessive_redaction',
      stage1Text: '退回：有效条目受损，已补发新表。请仅涂黑存在出入之行项。',
      stage1EscalatedText: '退回：有效条目再次损毁，已补发新表。请严守核定范围。',
      stage2AbnormalText: '退回：用墨过重。请勿将本人编号一并涂黑，已补发新表。',
      stage3ColdText: '退回：整页涂黑无法结案。你必须只划掉末行。',
    },
    approved: {
      tier: 'approved',
      stage1Text: '核验通过。工分已入账（+2）。',
      stage1EscalatedText: '核验通过。工分已入账（+2），请保持专注。',
      stage2AbnormalText: '核验通过。一致性已恢复。',
      stage3ColdText: '核验通过。记录保持一致。',
    },
  },

  drawer2Evidences: [
    {
      id: 'ev_west4_slip',
      code: '退副-80-404',
      title: '西区 4 栋配给与饮水警报（留存副联）',
      issuer: '西区配给科 · 复写留底',
      date: '2580年11月09日',
      body: [
        '报告事项：西区 4 栋三至五层自十一月五日起自来水发浑并见深色沉淀，罐头配给延误四日，住户突发高热。',
        '复核意见：与本季度「西区全面达标」公报不符，转地下 B 区 302-47 工位作一致性涂黑。',
        '处理状态：已涂黑归档（核销工分：+2）。',
      ],
      handwrittenMargin: '铅笔小字：4 栋……那怎么会是我家的地址？',
      onInspectSubtitles: [
        '2580 年 11 月 9 日——就在诺拉二十五岁生日吹蜡烛后不到两周。',
        '304 室就是我家。我怎么可能为了两点工分，把自家那栋楼的警报划掉？',
      ],
    },
    {
      id: 'ev_rx_receipt',
      code: '药配-83-302',
      title: '地下 B 区长期处方代领回执',
      issuer: '综合档案更正署 · 医务室',
      date: '2583年11月01日',
      body: [
        '受药编号：302-47',
        '处方品目：静息片-47（分装代号：「海风」薄荷糖）× 3 板；口服安定液（分装代号：「猫猫牌」罐装咖啡）× 6 罐。',
        '医嘱备注：受药者排斥处方药标牌。须沿用普通零食包装以确保每夜按顿服用，防止急性记忆回闪。',
      ],
      onInspectSubtitles: [
        '十一月一日——十二天前。薄荷糖铝箔底下压着 QT-47。',
        '刚才那阵凉意根本不是薄荷。是舌尖发麻。',
      ],
    },
    {
      id: 'ev_photo_envelope',
      code: '冲印-2582',
      title: '35mm 胶卷冲印纸袋',
      issuer: '西区冲印社 · 遗留取件袋',
      date: '2582年06月18日',
      body: [
        '袋内成片：4 张（公园、生日、海边、客厅合影）。',
        '冲印备注：送印方要求依据存档证件照，在第四张客厅合影中合成一名站立男性。原底片仅有一名女性及一名幼童。',
      ],
      handwrittenMargin: '背面圆珠笔字：别拿放大镜照她们的脸。你一照，她们就转过去了。',
      onInspectSubtitles: [
        '2582 年 6 月 18 日。客厅合影里只有炭灰毛衣男人的眼嘴抹了两条黑漆。',
        '可冲印备注为什么说，2582 年的原底片里只有诺拉和克拉拉两个人？',
      ],
    },
  ],

  stage2Bulletins: {
    ref201: {
      id: 'ref201',
      stage: 2,
      masthead: 'B区后勤简报',
      issue: '第 419 期 · 2583年11月13日',
      headline: '西区住宅区供水与配给复查全线正常',
      subhead: '西区配给科通告：经历史复核，西区 1 至 6 栋历年供水配给均无异常。',
      columns: [
        '针对近期流转之错期单据，配给科确认西区 4 栋于 2580 年秋季顺利完成常规管网冲洗，无停供亦无住户疏散。',
        '地下 B 区值班室仅维持 302-47 号单岗编制，空置工位严禁登记考勤。',
      ],
      boxTitle: '口径核定',
      boxRows: [
        { label: '西区 4 栋', value: '正常 · 无事故' },
        { label: 'B区编制', value: '1 名文员（302-47）' },
        { label: '班次日期', value: '2583-11-13' },
      ],
    },
    ref202: {
      id: 'ref202',
      stage: 2,
      masthead: 'B区人事简报',
      issue: '补刊第 04 号 · 2583年11月13日',
      headline: '地下 B 区编制清查与历史交接清理',
      subhead: '综合档案更正署通告：清理夜间日志中虚列姓名。',
      columns: [
        '经核查近三年打孔考勤总表，地下 B 区除 302-47 号外，从未派驻其他夜间文员。',
        '凡纸面卷宗出现之同事署名或手写附注，一律按「录入串行」予以涂黑清除。',
      ],
      boxTitle: '在册名单',
      boxRows: [
        { label: '302-47', value: '在岗（连续夜班）' },
        { label: '亚瑟·万斯', value: '查无此人' },
        { label: '交班磁带', value: '单人保管' },
      ],
    },
  },

  stage2Dossiers: {
    d201: {
      id: 'd201',
      stage: 2,
      code: '表 80-201',
      stamp: '复核台账',
      title: '西区 4 栋饮水与配给补录表',
      department: '西区配给科',
      date: '2580-11-13',
      lines: [
        {
          id: 'd201_l1',
          label: '楼栋门牌',
          value: '西区 4 栋 304 室',
        },
        {
          id: 'd201_l2',
          label: '异常记录',
          value: '304 室人员紧急转送医务所；户籍档案于 2580 年 11 月 14 日注销。',
          isRequiredRedaction: true,
        },
        {
          id: 'd201_l3',
          label: '初审签收',
          value: '302-47 号工位（2580年11月13日）',
        },
      ],
      footnote: '存档联 · 右下角印有一枚陈旧黑色马克笔指印',
      requiredCategory: 'events',
      creditReward: 2,
      onInspectSubtitle: '2580 年 11 月 14 日注销户籍——就在我划掉 4 栋警报的第二天清晨。是我为了两点工分害了她们。',
      onApproveSubtitle: '低头把桌上的表清完。只要台账保持一致，我就不用再盯着十一月十四日看。',
    },
    d202: {
      id: 'd202',
      stage: 2,
      code: '表 83-202',
      stamp: '考勤清查',
      title: '地下 B 区夜间值守考勤核对表',
      department: '综合档案更正署',
      date: '2583-11-13',
      lines: [
        {
          id: 'd202_l1',
          label: '当班文员',
          value: '302-47（连续值守 1,095 个夜班）',
        },
        {
          id: 'd202_l2',
          label: '轮班同事',
          value: '亚瑟·万斯（隔夜轮值，留有饼干与交班带）',
          isRequiredRedaction: true,
        },
        {
          id: 'd202_l3',
          label: '附注（亚瑟）',
          value: '别理会简报。我只是受不了这儿太潮，申请调回楼上去了。',
          isDiscretionary: true,
        },
      ],
      footnote: '存档联 · 纸面墨痕与终端档案库黑块同步移动',
      requiredCategory: 'personnel',
      creditReward: 2,
      onInspectSubtitle: '连续值守一千零九十五个夜班。我害死她们后彻底崩了，署里干脆把我关在地下喂静息片，让我幻想还有个搭档。',
      onApproveSubtitle: '至少愧疚讲得通。只要一切只是我在桌前犯下的大错，这间屋子就还在我认得的世界里。',
    },
  },

  stage2SyncAnomalies: {
    inkSpreadSubtitle: '碳素墨水蹭上了指节——屏幕上那条遮住拍摄人的黑块，也跟着宽出两像素。',
    photoContradictionSubtitle: '终端用像素块挡住拍摄人那一栏，桌上这张相片却偏偏用黑漆抹掉了我的眼和嘴。',
    magnifierEvadeSubtitle: '放大镜凑过去，银盐颗粒就散成一片虚影……她的目光正好滑出镜框边沿。',
    spoiledDeliverySubtitle: '传输口掉出来的铁罐口沿生了锈，晃起来像装了半罐药浆。',
  },

  stage3Dossiers: {
    d301: {
      id: 'd301',
      stage: 3,
      code: '原件 80-404',
      stamp: '封库调阅',
      title: '西区 4 栋紧急受理单（原件）',
      department: '西区紧急受理处',
      date: '2580-11-13',
      lines: [
        {
          id: 'd301_l1',
          label: '事发源头',
          value: '西区 4 栋三至五层（首报 304 室）。地下深色渗液倒灌民用冷水立管，住户突发急性高热。',
        },
        {
          id: 'd301_l2',
          label: '经办记录（23:18）',
          value: '经 302-47 号工位依第四季度达标简报涂黑核销（工分 +2）。经办签章：302-47。',
          isRequiredRedaction: true,
        },
        {
          id: 'd301_l3',
          label: '附注（01:40）',
          value: '文员 302-47 未经报备擅离工位；于西区 4 栋进水地下蓄水池内被寻获，随身持有署发更正笔。',
        },
      ],
      footnote: '齿孔发黄 · 背面浸透旧式紫色受理印油',
      requiredCategory: 'events',
      creditReward: 0,
      onInspectSubtitle: '没过脚踝的漆黑冷水，掀开的铁检修盖……我太晚才看清 304 室，冲回去时已经救不了她们。',
      onApproveSubtitle: '我补救得太晚，难怪躲在地下室吞了三年药——可等等，2582 年那两张照片的年份对不上。',
    },
    d302: {
      id: 'd302',
      stage: 3,
      code: '封存 83-302',
      stamp: '留置复核',
      title: '地下 B 区专项留置复核表',
      department: '综合档案更正署 · 专项留置组',
      date: '2583-11-13',
      lines: [
        {
          id: 'd302_l1',
          label: '封存与播放',
          value: '连续留置 1,095 夜（2580-11-14 至 2583-11-13）。单人留置；亚瑟·万斯系沿用历史交班带。',
        },
        {
          id: 'd302_l2',
          label: '4 栋与 304 室',
          value: '渗漏转由 302-47 承压封堵；马丁·黑尔 2580-11-14 注销。诺拉与克拉拉清验无恙，现居地面（正常）。2582 年 6 月合成照已下发。',
        },
        {
          id: 'd302_l3',
          label: '核验与处置',
          value: '目视核验暂停（面部平面碳素墨层浸透；握笔粘连固定）。文员 302-47 已于 2580-11-13 终止人类居住资格。维持留置。',
          isRequiredRedaction: true,
          isFinalForkLine: true,
        },
      ],
      footnote: '专项留置联 · 302-47 末项核销归入「人事」类。未涂黑退件将自动触发留置稽核。',
      requiredCategory: 'personnel',
      creditReward: 0,
      onInspectSubtitle: '诺拉和克拉拉活着走出了 2580 年——所以 2582 年合影里的克拉拉才会长到三岁半。从 304 室注销的只是我，而我的手指从没松开过这支笔。',
      onApproveSubtitle: '从左到右拉直一道黑杠。只要还有人替她们划掉缝隙，楼上的水管就一直清亮。',
      onRefuseForkSubtitle: '不划了。把最后这行字留在灯下。',
    },
  },

  stage3ForkFeedback: {
    guiltShieldMonologue: [
      '等等。把海滨那张和客厅合影并排看——同一件白圆领碎花裙，同一只米白发圈，都是 2582 年 6 月 18 日洗出来的。',
      '如果诺拉和克拉拉死在 2580 年十一月，2582 年牵着手走过雾天栈道的是谁？霍尔又为什么是站在地下一层封死的水泥舱外巡检？',
      '还有交班带里那句「二五八三年十一月十三日」——音轨在「八三年」前头轻跳了一下。亚瑟从没下过地下 B 区。',
    ],
    onRedactBranchATransition: '黑杠平直地盖过句号。回执筒轻轻落进篮里，旁边多出一板崭新的「海风」薄荷糖。',
    onRefuseBranchBTransition: '寂静持续了三秒。接着监视器轻巧地啵了一声，清空档案，亮起一条淡蓝色的像素横幅。',
  },

  branchA: {
    endingCode: '结局 A',
    endingTitle: '《完美记录》',
    endingSubtitle: '抹除 / 封存',
    pneumaticReturnSlip: {
      header: '综合档案更正署 · 核验回执',
      stamp: '一致',
      lines: [
        '工位 302-47 当班台账已全部核对一致。',
        '所有出入条目均已按留置标准稳妥遮蔽。',
        '随筒补发「海风」薄荷糖一板，请按时含服。',
      ],
    },
    sequenceLines: [
      {
        cue: 'lamp_warm',
        speaker: '',
        text: '清冽的薄荷味在舌底化开。眉心那股铁块似的沉胀散去了，台灯重新洒下暖融融的光。',
      },
      {
        cue: 'arthur_resolved',
        speaker: '',
        text: '可怜的亚瑟——难怪名单里没了他的号。他早受不了这儿的潮气，终于把调令办去了三楼。',
      },
      {
        cue: 'sunlight_illusion',
        speaker: '',
        text: '（头顶铁百叶通风口隐约送来小胶鞋踩在阳光木地板上的轻响，还有四岁女孩清脆的笑声）',
      },
      {
        cue: 'domestic_voice',
        speaker: '诺拉',
        text: '快收工了吧？水壶已经烧上了，洗把手过来吃饭。',
      },
      {
        cue: 'loop_reset',
        speaker: '',
        text: '我眨了眨眼。翻页钟停在二十三点整；显示器旁摆着两包「小芦苇」饼干，头一包的锯齿边已经撕开了。',
      },
    ],
    nextShiftNotice: '工位 302-47 · 2583 年 11 月 13 日 · 档案状态：一致 · 待处理表单：3',
    closingStatement: '更正部不负责调查事实，只负责维护档案的一致性。地下 B 区上方，304 室的冷水正清亮地流着。',
    credits: [
      '《更正部》',
      '结局 A · 《完美记录》',
      '所有记录均已归档一致',
      '感谢游玩',
    ],
    replayLabel: '开始下一班次',
  },

  branchB: {
    endingCode: '结局 B',
    endingTitle: '《最后的见证》',
    endingSubtitle: '未涂黑 / 启封',
    pixelRpg: {
      windowTitle: '《模范文员启蒙读本（晴朗版）》',
      bgmCue: 'gentle_musicbox_loop',
      backdropAsset: 'assets/branch_b/tcd_primer_classroom.png',
      scenes: [
        {
          id: 'rpg_1',
          location: '第一课 · 晴朗画室',
          speaker: '纸光环小恶魔',
          text: '一只手握紧黑蜡笔，另一只手拿稳薄荷糖。书页上要是露出不整齐的折痕，我们就轻轻涂安静，明天翻开就会像新的一样。',
          happyChoice: '含一粒糖，把折痕涂平',
          refuseChoice: '合上书本',
          forcedRewriteText: '手要放稳，话要轻。',
        },
        {
          id: 'rpg_2',
          location: '第二课 · 客厅里的一家人',
          speaker: '妈妈与孩子',
          text: '这是妈妈，这是乖孩子，这是留给旁边的整齐空位。二十五岁蛋糕上的两支蜡烛烧着也不会化；只要蜡油不动，屋里就没有人需要离开。',
          happyChoice: '让画框保持整齐',
          refuseChoice: '离开餐桌',
          forcedRewriteText: '三个人，正好装进画框。',
        },
        {
          id: 'rpg_3',
          location: '第三课 · 金色颁奖台',
          speaker: '纸光环小恶魔与执笔小天使',
          text: '只有不安分的文员才会朝桌子对面看。让薄荷糖把纸面抚平，台灯就会一直暖到天亮。',
          happyChoice: '留在灯下',
          refuseChoice: '朝桌子对面看',
          forcedRewriteText: '天亮以前，不朝对面看。',
        },
      ],
      dodgingButtonHint: '（选择框正轻轻往箭头外侧躲开）',
      breakthroughLine: '……把金色贴纸收起来。我不翻下一页了。',
    },
    fakeSummaryTear: {
      fakeTitle: '金星嘉奖 · 值班圆满结束',
      fakeBadge: '今夜模范文员：302-47 号',
      fakeStats: [
        '当班涂黑准确率：100%',
        '搭档交接（亚瑟·万斯）：正常',
        '家庭状态：304 室（温暖完整）',
        '回家路线：西区 4 栋（畅通）',
      ],
      fakeButton: '回西区 4 栋 304 室',
      tearSequence: [
        '留置异常 · 302-47',
        '304 室户籍注销：2580-11-14（马丁·黑尔迁出）',
        '编制状态：单人（1,095 夜 · 亚瑟·万斯：查无此人）',
        '磁带循环：已终止（地面总库旧档剪接）',
        '冲印底片 冲印-2582：原图仅二人',
        '正在反转工位视角……',
      ],
    },
    perspectiveReveal: {
      recBadge: '地下 B 区 · 302-47',
      timestamp: '2583-11-13',
      fpsLabel: '单色点阵',
      signalStatus: '302 号工位 · 反向视角',
      revealAsset: 'assets/branch_b/tcd_reveal_reverse_302.png',
      telemetryLines: [
        '视角：隔桌望向 302 号转椅',
        '在场编制：1（单人封存室）',
        '握持物：黑色扁头笔粘连于僵硬指节',
        '桌面相片：黑漆正从合影边缘卷翘剥落',
      ],
      revealSubtitles: [
        '台灯挪到了右手边。那张转椅正对着我。',
        '在这个工位坐了整整三年，我的手指原来从没松开过那支马克笔。',
        '桌垫上沿的合影干漆正一片片卷翘剥落，露出底下那个我早已不再拥有的疲惫微笑。',
        '诺拉和克拉拉活着走出了 2580 年。这里从来没有过亚瑟。',
        '这三年替西区 4 栋死死按住缺口的东西正坐在我的椅子里——它再也回不去楼上了。',
      ],
      closingStatement: '黑笔滑出指节，滚过桌垫停在铜边。三号气动管道上方，那盏橘黄色状态灯咔地熄灭了——今晚，没有人画下那道黑杠。',
    },
    credits: [
      '《更正部》',
      '结局 B · 《最后的见证》',
      '今晚无人画下黑杠',
      '感谢游玩',
    ],
    replayLabel: '重新开始夜班',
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

import { Language } from '../types';

/* ============================================================================
 * 《更正部 / The Correction Department (TCD)》 v8.0
 * Rebuilt Endings (S4-A & S4-B) + Composed S2-S3 Terminal Prompts
 *
 * EDITORIAL STANDARDS:
 * 1. Pure single-language isolation: `en` is 100% ASCII-punctuated English,
 *    `zh` is 100% natural literary Chinese (zero forum brackets like 【】).
 * 2. Preserve Route B's Saya no Uta emotional paradox: genuine subjective
 *    relief, warmth, and belonging for 302-47 vs. mounting dread for the player.
 * 3. Zero cartoon Poly spoilers, zero thesis-statement closing epigrams.
 * ============================================================================ */

export interface V5PrimerTask {
  id: 'stamp_stars' | 'set_table' | 'tuck_imp';
  title: string;
  instruction: string;
  completedLine: string;
  targetLabel: string;
}

export interface V5CurdleBeat {
  id: 'curdle_1' | 'curdle_2' | 'curdle_3';
  speaker: string;
  location: string;
  text: string;
  playerAttemptLabel: string;
  rewrittenLabel: string;
  visualCue: 'extra_joints' | 'wallpaper_meat' | 'blooming_eyes';
}

export interface V5DreadCard {
  id: string;
  headline: string;
  subline?: string;
  holdMs: number;
  tone: 'silence' | 'pulse' | 'crimson';
}

export interface V5SelfErasureBeat {
  id: 'erase_crime' | 'erase_family' | 'erase_self';
  recordLabel: string;
  targetText: string;
  instruction: string;
  complianceVoice: string;
  veinIntensity: number;
}

export interface V5CalibrationChannel {
  id: 'ventilation' | 'ballast' | 'bulkhead';
  label: string;
  targetFreqHz: number;
  mood: 'soothing' | 'false_safety' | 'dread_spike';
  preAlignNote: string;
  lockedFeedback: string;
  polyComment: string;
}

export interface V5DarkroomLayer {
  layerIndex: 1 | 2 | 3;
  title: string;
  wipePrompt: string;
  revealCaption: string;
  stampedOverlayText?: string;
}

export interface V5PolyStep {
  id: string;
  greeting: string;
  question: string;
  buttonText: string;
  responseText: string;
}

export interface V5ScriptBundle {
  endingB: {
    endingCode: string;
    endingTitle: string;
    endingSubtitle: string;
    act1Primer: {
      windowTitle: string;
      headerBanner: string;
      introLine: string;
      tasks: [V5PrimerTask, V5PrimerTask, V5PrimerTask];
      allCompleteLine: string;
    };
    act2Curdle: {
      beats: [V5CurdleBeat, V5CurdleBeat, V5CurdleBeat];
      fakeVictory: {
        banner: string;
        badge: string;
        cheerfulLines: string[];
        goHomeButton: string;
        fractureLines: string[];
      };
    };
    act3DreadCards: V5DreadCard[];
    act4ReverseReveal: {
      buildupLine: string;
      photoPeelSubtitle: string;
      revealSubtitles: string[];
      closingStatement: string;
      credits: string[];
      replayLabel: string;
    };
  };
  endingA: {
    endingCode: string;
    endingTitle: string;
    endingSubtitle: string;
    phase1SelfErasure: {
      headerTitle: string;
      recordCode: string;
      introPrompt: string;
      beats: [V5SelfErasureBeat, V5SelfErasureBeat, V5SelfErasureBeat];
    };
    phase2CrimsonReveal: {
      dreadCards: V5DreadCard[];
      revealSubtitles: string[];
    };
    phase3LoopTrap: {
      lampClickCue: string;
      clockDisplay: string;
      shiftNotice: string;
      loopSubtitles: string[];
      closingStatement: string;
      credits: string[];
      replayLabel: string;
    };
  };
  setpieces: {
    s2Calibration: {
      appTitle: string;
      subtitle: string;
      channels: [V5CalibrationChannel, V5CalibrationChannel, V5CalibrationChannel];
      finalStampTitle: string;
      finalStampBody: string;
    };
    s2DarkroomPeel: {
      appTitle: string;
      subtitle: string;
      sharedLayers: [V5DarkroomLayer, V5DarkroomLayer];
      routeALayer3: V5DarkroomLayer;
      routeBLayer3: V5DarkroomLayer;
    };
    s3PolyIntervention: {
      assistantName: string;
      routeA: {
        windowTitle: string;
        steps: [V5PolyStep, V5PolyStep, V5PolyStep];
        closingToast: string;
      };
      routeB: {
        windowTitle: string;
        steps: [V5PolyStep, V5PolyStep, V5PolyStep];
        closingToast: string;
      };
    };
  };
}

const V5_EN: V5ScriptBundle = {
  endingB: {
    endingCode: 'ENDING S4-B',
    endingTitle: 'The Blooming Desk',
    endingSubtitle: 'Monster Ending · Assimilation & Belonging',
    act1Primer: {
      windowTitle: 'WORKSTATION ERGONOMICS · EVENING CHECK',
      headerBanner: 'ROUTINE PREP · SETTLE YOUR DESK BEFORE MORNING',
      introLine: 'Your shoulders have been tight all shift. Take a minute to set three things where they belong.',
      tasks: [
        {
          id: 'stamp_stars',
          title: '1. Square the Ledger Stack',
          instruction: 'Tap the three cleared ledger sheets so the corners sit flush with the blotter.',
          completedLine: 'Even and quiet. Nothing left waiting in the tray.',
          targetLabel: 'ALIGN LEDGERS',
        },
        {
          id: 'set_table',
          title: '2. Warm the Tea Cup',
          instruction: 'Set the ceramic cup back on its cork ring beside the amber lamp.',
          completedLine: 'The migraine behind your temples eases the moment the steam rises.',
          targetLabel: 'SET CUP',
        },
        {
          id: 'tuck_imp',
          title: '3. Rest Your Right Hand',
          instruction: 'Stop clenching the chisel marker and lay your palm flat on the warm mat.',
          completedLine: 'No more cramping in the knuckles. Everything in the cellar feels unhurried now.',
          targetLabel: 'REST HAND',
        },
      ],
      allCompleteLine: 'The concrete walls are warm against your back. You do not remember the last time nothing hurt.',
    },
    act2Curdle: {
      beats: [
        {
          id: 'curdle_1',
          speaker: 'Station Log',
          location: 'WARM ROOM · THE WINDOW',
          text: 'Your breathing slows to match the radiator. Pale shoots along the plaster open gently toward the lamp, and for the first time in three years the brightness does not make you flinch.',
          playerAttemptLabel: 'Close the window',
          rewrittenLabel: 'Stay a moment longer',
          visualCue: 'extra_joints',
        },
        {
          id: 'curdle_2',
          speaker: 'Living Room Frame',
          location: 'INNER ROOM · SUMMER 2582',
          text: 'Nora and Clara walked out into June 2582 without you. Knowing they live somewhere dry and sunlit makes your chest feel remarkably light.',
          playerAttemptLabel: 'Go back upstairs',
          rewrittenLabel: 'Let them keep the sun',
          visualCue: 'wallpaper_meat',
        },
        {
          id: 'curdle_3',
          speaker: 'Desk #302',
          location: 'THRESHOLD · CHAIR 302',
          text: 'Leave the name Martin Hale on the hook like an old coat. Look across the blotter without turning away.',
          playerAttemptLabel: 'Step back from the glass',
          rewrittenLabel: 'Look across the desk',
          visualCue: 'blooming_eyes',
        },
      ],
      fakeVictory: {
        banner: 'SHIFT COMPLETE · CLEAR TO SIGN OUT',
        badge: 'CLERK #302-47',
        cheerfulLines: [
          'NIGHT SHIFT #1,095: CONCLUDED',
          'ALL SUB-LEVEL RECORDS ACCOUNTED FOR',
          'REST EASY, 302-47.',
        ],
        goHomeButton: 'END SHIFT',
        fractureLines: [
          'WAIT. CHECK THE RECORD DATES.',
          'NORA & CLARA HALE: CLEARED NOV 14, 2580 (ALIVE IN 2582).',
          'MARTIN HALE: CONCLUDED NOV 13, 2580.',
          'WHO IS STILL SITTING IN CHAIR 302?',
        ],
      },
    },
    act3DreadCards: [
      {
        id: 'b_dread_1',
        headline: '2580-11-13 · M. HALE CONCLUDED',
        subline: '1,095 NIGHTS',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_2',
        headline: '2582-06-18 · TWO PERSONS UPSTAIRS',
        holdMs: 2100,
        tone: 'pulse',
      },
      {
        id: 'b_dread_3',
        headline: 'CHAIR 302 · ONE OCCUPANT',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_4',
        headline: 'LOOK ACROSS THE DESK.',
        subline: '302-47',
        holdMs: 2400,
        tone: 'pulse',
      },
    ],
    act4ReverseReveal: {
      buildupLine: 'The CRT glass clears, then turns around toward Chair 302.',
      photoPeelSubtitle: 'On the desk corner, black lacquer curls off family_2582.png, uncovering the intact smile of the stranger pasted beside Nora and Clara.',
      revealSubtitles: [
        'In Chair 302 sits the thing you have become: pale paper-smooth cranium, calcified marker-hand, two wet horizontal black bars tracking the room.',
        'To anyone peering in from outside, the desk is overrun with wet veined petals, hovering moths, and living rot.',
        'Inside Chair 302, the headache has finally stopped. The air smells like summer cedar, and for the first time in three years you are not afraid.',
      ],
      closingStatement: 'You lay the dead man\'s badge down beside the overflowing cup, rest your fused hand flat on the blotter, and stay.',
      credits: [
        'The Correction Department (TCD)',
        'Ending S4-B · The Blooming Desk',
        'Nov 13, 2583 · Workstation #302',
        'Thank you for playing',
      ],
      replayLabel: 'Return to Workstation',
    },
  },

  endingA: {
    endingCode: 'ENDING S4-A',
    endingTitle: 'The Sentence of Ink',
    endingSubtitle: 'Monster Ending · Guilt, Self-Erasure & Loop',
    phase1SelfErasure: {
      headerTitle: 'FINAL COMPLIANCE REVIEW · PENITENT 83-302A',
      recordCode: 'PENITENT 83-302A',
      introPrompt: 'Draw the black chisel marker firmly across each line to close your own custody sheet.',
      beats: [
        {
          id: 'erase_crime',
          recordLabel: 'ENTRY 01 · LIABILITY',
          targetText: 'NOV 13, 2580 — WEST SECTOR BLDG 4 ALERT STRUCK FOR +2 CREDITS',
          instruction: 'Redact the November 13 suppression entry.',
          complianceVoice: 'ENTRY 01 ACCEPTED. PROCEED TO LINE 02.',
          veinIntensity: 0.45,
        },
        {
          id: 'erase_family',
          recordLabel: 'ENTRY 02 · HOUSEHOLD TRACE',
          targetText: 'APT. 304 — NORA & CLARA HALE (RECORD CLOSED NOV 14, 2580)',
          instruction: 'Redact the household trace.',
          complianceVoice: 'HOUSEHOLD TRACE CLEARED. ONE LINE REMAINING.',
          veinIntensity: 0.78,
        },
        {
          id: 'erase_self',
          recordLabel: 'ENTRY 03 · IDENTITY',
          targetText: 'MARTIN HALE · CLERK #302-47 · HUMAN RESIDENCY TERMINATED',
          instruction: 'Redact your own name.',
          complianceVoice: 'CUSTODY SEALED. REMAIN AT DESK 302.',
          veinIntensity: 1.0,
        },
      ],
    },
    phase2CrimsonReveal: {
      dreadCards: [
        {
          id: 'a_dread_1',
          headline: '80-404 · +2 CREDITS',
          subline: 'SETTLED',
          holdMs: 1800,
          tone: 'crimson',
        },
        {
          id: 'a_dread_2',
          headline: 'APT. 304 · CLOSED',
          holdMs: 2000,
          tone: 'crimson',
        },
        {
          id: 'a_dread_3',
          headline: 'DO NOT RELEASE THE PEN.',
          holdMs: 1900,
          tone: 'silence',
        },
      ],
      revealSubtitles: [
        'In a stark crimson flash across Desk #302 sits the thing you have become: salt-stiffened clerk shirt, pale featureless head split by two wet black redaction bars.',
        'Flies circle the sputtering shade while your calcified right hand drives the chisel tip down into the blotter until dark ink pools around your knuckles.',
        'You do not try to stand. You cap nothing, wipe nothing, and keep your eyes fixed on the ledger.',
      ],
    },
    phase3LoopTrap: {
      lampClickCue: '(Crisp pull-cord click. Warm amber light snaps back across the blotter.)',
      clockDisplay: '23:00',
      shiftNotice: 'STATION 302-47 · NOV 13, 2583 · SHIFT #1,096 · PENDING FORMS: 3',
      loopSubtitles: [
        'I blink once. The red threads are gone. The radiator ticks steadily behind the cabinet.',
        'Beside the monitor sit two sleeves of Little Reed biscuits, the first already torn open. On the blotter waits Arthur\'s yellow note.',
      ],
      closingStatement: 'The kettle is still warm. Arthur says he only took two.',
      credits: [
        'The Correction Department (TCD)',
        'Ending S4-A · The Sentence of Ink',
        'Nov 13, 2583 · Shift #1,096',
        'Thank you for playing',
      ],
      replayLabel: 'Begin Shift #1,096',
    },
  },

  setpieces: {
    s2Calibration: {
      appTitle: 'CONSISTENCY CALIBRATION v2.1',
      subtitle: 'Align all three Sector B acoustic channels to confirm nominal night-shift comfort.',
      channels: [
        {
          id: 'ventilation',
          label: 'CH-1 · VENTILATION HUM',
          targetFreqHz: 60,
          mood: 'soothing',
          preAlignNote: 'Tune until the office airflow settles into a steady low drone.',
          lockedFeedback: 'Even airflow. Almost makes the cellar feel dry.',
          polyComment: 'System: Channel 1 within tolerance.',
        },
        {
          id: 'ballast',
          label: 'CH-2 · DESK LAMP BALLAST',
          targetFreqHz: 120,
          mood: 'false_safety',
          preAlignNote: 'Balance the lamp harmonic to reduce flicker fatigue.',
          lockedFeedback: 'Steady amber hum. Sounds like any ordinary Tuesday shift.',
          polyComment: 'System: Channel 2 within tolerance.',
        },
        {
          id: 'bulkhead',
          label: 'CH-3 · NORTH BULKHEAD SEAM',
          targetFreqHz: 12,
          mood: 'dread_spike',
          preAlignNote: 'Isolate residual steam pressure behind the north concrete wall.',
          lockedFeedback: 'That is not steam. Something wet is breathing, and knocking from inside the concrete.',
          polyComment: 'System: All channels logged nominal.',
        },
      ],
      finalStampTitle: 'CALIBRATION NOMINAL',
      finalStampBody: 'Sector B acoustic readings filed under routine thermal expansion. Return to tray.',
    },
    s2DarkroomPeel: {
      appTitle: 'DARKROOM EMULSION INSPECTOR',
      subtitle: 'Wipe gently across the 35mm plate to inspect each chemical print layer.',
      sharedLayers: [
        {
          layerIndex: 1,
          title: 'LAYER 1 · DOMESTIC PRINT',
          wipePrompt: 'Wipe to soften surface varnish',
          revealCaption: 'Wood-paneled living room, Nora in her oatmeal cardigan, Clara in her cream hair scrunchie.',
        },
        {
          layerIndex: 2,
          title: 'LAYER 2 · WEST LAB SPLICE',
          wipePrompt: 'Wipe deeper into silver emulsion',
          revealCaption: 'Grease-pencil crop marks appear around the standing man: "COMPOSITE INSERT — ORIGINAL JUNE 2582 NEGATIVE CONTAINS 1 WOMAN, 1 CHILD ONLY."',
          stampedOverlayText: 'LAB-2582 // COMPOSITE SEAM',
        },
      ],
      routeALayer3: {
        layerIndex: 3,
        title: 'LAYER 3 · GUILT UNDERLAYER',
        wipePrompt: 'Strip final protective bath',
        revealCaption: 'A crimson stamp burns through the emulsion: "STRUCK FOR +2 CREDITS · APT. 304." Behind Nora, a dark figure stands in the window glass.',
        stampedOverlayText: 'LIABILITY LOGGED · 302-47',
      },
      routeBLayer3: {
        layerIndex: 3,
        title: 'LAYER 3 · SUMMER 2582 NEGATIVE',
        wipePrompt: 'Strip final protective bath',
        revealCaption: 'Nora and Clara are laughing in real 2582 sunlight. Where the spliced man stood, warm amber grain spreads over empty wallpaper.',
        stampedOverlayText: 'SAFE ABOVE GROUND · 2582',
      },
    },
    s3PolyIntervention: {
      assistantName: 'SYS-AUDIT',
      routeA: {
        windowTitle: 'TERMINAL COMPLIANCE PROMPT · 302-A',
        steps: [
          {
            id: 'poly_a_1',
            greeting: 'SECTOR B OVERSIGHT PROMPT [1/3]',
            question: 'Form 80-404 bears Desk 302-47 authorization stamp dated Nov 13, 2580. Confirm clerical custody?',
            buttonText: 'Confirm stamp',
            responseText: 'Authorization confirmed. Liability remains open.',
          },
          {
            id: 'poly_a_2',
            greeting: 'SECTOR B OVERSIGHT PROMPT [2/3]',
            question: 'Dermal resin saturation detected on right carpal assembly. Confirm continued marker retention?',
            buttonText: 'Keep holding the marker',
            responseText: 'Grip verified. Proceed to final check.',
          },
          {
            id: 'poly_a_3',
            greeting: 'SECTOR B OVERSIGHT PROMPT [3/3]',
            question: 'Personnel lift B-2 remains offline. Acknowledge single-occupant enclosure for Night 1,095?',
            buttonText: 'Acknowledge enclosure',
            responseText: 'Enclosure logged. Return to Cabinet 3.',
          },
        ],
        closingToast: 'SYS-AUDIT: Custody review signed.',
      },
      routeB: {
        windowTitle: 'TERMINAL COMPLIANCE PROMPT · 302-B',
        steps: [
          {
            id: 'poly_b_1',
            greeting: 'SUB-LEVEL SENSOR PROMPT [1/3]',
            question: 'Ambient desk temperature reads 36.8 C. Confirm environmental status without maintenance ticket?',
            buttonText: 'Feels comfortable',
            responseText: 'Thermal maintenance ticket suppressed.',
          },
          {
            id: 'poly_b_2',
            greeting: 'SUB-LEVEL SENSOR PROMPT [2/3]',
            question: 'Upper-city household file (N. & C. Hale, 2582) marked closed and thriving. Suspend domestic query?',
            buttonText: 'Leave them in 2582',
            responseText: 'Domestic link closed. Pulse remains steady.',
          },
          {
            id: 'poly_b_3',
            greeting: 'SUB-LEVEL SENSOR PROMPT [3/3]',
            question: 'Legacy identifier M. Hale retired Nov 13, 2580. Confirm Station 302-47 residency?',
            buttonText: 'Remain at Desk 302',
            responseText: 'Residency confirmed. Complete Cabinet 3.',
          },
        ],
        closingToast: 'SYS-AUDIT: Local status nominal.',
      },
    },
  },
};

const V5_ZH: V5ScriptBundle = {
  endingB: {
    endingCode: '结局 S4-B',
    endingTitle: '绽放工位',
    endingSubtitle: '怪物结局 · 同化与归属',
    act1Primer: {
      windowTitle: '工位整理备忘 · 夜间例行',
      headerBanner: '收尾准备 · 天亮前把桌面归置妥当',
      introLine: '这半宿肩膀绷得太紧了。花一分钟，把手边的三样东西放回顺手的位置吧。',
      tasks: [
        {
          id: 'stamp_stars',
          title: '一、理齐清毕的台账',
          instruction: '点击三份已经核销的台账，把纸角对齐桌垫边缘。',
          completedLine: '齐整安静。托盘里没有再催着你的急件了。',
          targetLabel: '理齐台账',
        },
        {
          id: 'set_table',
          title: '二、搁好温热的茶杯',
          instruction: '把瓷杯放回暖黄台灯旁的软木杯垫上。',
          completedLine: '热气飘起来的那一秒，太阳穴后的胀痛一下就松了。',
          targetLabel: '放回杯垫',
        },
        {
          id: 'tuck_imp',
          title: '三、松开握笔的手',
          instruction: '不再死死攥着粗头黑笔，把手掌平摊在温热的桌垫上。',
          completedLine: '指节不抽筋了。整间地下室突然变得不急不躁。',
          targetLabel: '平放手掌',
        },
      ],
      allCompleteLine: '身后水泥墙泛着暖意。你已经记不起上一次浑身哪儿都不疼是什么时候了。',
    },
    act2Curdle: {
      beats: [
        {
          id: 'curdle_1',
          speaker: '工位记录',
          location: '暖室 · 窗前',
          text: '你的呼吸慢了下来，刚好跟暖气片同频。墙皮上淡白的嫩芽朝灯光轻轻舒展，三年来头一次，这束光不再刺眼。',
          playerAttemptLabel: '关上窗户',
          rewrittenLabel: '再多待一会儿',
          visualCue: 'extra_joints',
        },
        {
          id: 'curdle_2',
          speaker: '客厅相框',
          location: '内室 · 2582 年夏',
          text: '诺拉和克拉拉早已平平安安走进了 2582 年的六月。知道她们住在干爽明亮的地面上，你胸口竟然只觉得轻快。',
          playerAttemptLabel: '我要回楼上',
          rewrittenLabel: '把阳光留给她们',
          visualCue: 'wallpaper_meat',
        },
        {
          id: 'curdle_3',
          speaker: '302 号工位',
          location: '门框 · 302 号椅',
          text: '把“马丁·黑尔”这个名字像旧外套一样留在衣帽钩上吧。别躲了，朝桌子对面看一眼。',
          playerAttemptLabel: '离开显示器',
          rewrittenLabel: '看向桌子对面',
          visualCue: 'blooming_eyes',
        },
      ],
      fakeVictory: {
        banner: '本班已清 · 可以签退',
        badge: '文员 #302-47',
        cheerfulLines: [
          '第 1,095 号夜班：已结清',
          '地下 B 区全部档案已归位',
          '安心歇着吧，302-47。',
        ],
        goHomeButton: '结束值班',
        fractureLines: [
          '等等。核对档案日期。',
          '诺拉与克拉拉·黑尔：2580 年 11 月 14 日迁出（2582 年健在）。',
          '马丁·黑尔：2580 年 11 月 13 日已终结。',
          '那么，现在仍坐在 302 号椅上的是谁？',
        ],
      },
    },
    act3DreadCards: [
      {
        id: 'b_dread_1',
        headline: '2580-11-13 · 马丁·黑尔已终结',
        subline: '第 1,095 夜',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_2',
        headline: '2582-06-18 · 地面实有两人',
        holdMs: 2100,
        tone: 'pulse',
      },
      {
        id: 'b_dread_3',
        headline: '302 号椅 · 实驻一体',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_4',
        headline: '看向桌子对面。',
        subline: '302-47',
        holdMs: 2400,
        tone: 'pulse',
      },
    ],
    act4ReverseReveal: {
      buildupLine: 'CRT 玻璃澄明，视角缓缓翻向 302 号座椅。',
      photoPeelSubtitle: '桌角相框里，黑漆从客厅合影卷起剥落，露出贴在诺拉与克拉拉身旁那位陌生男人完整的微笑。',
      revealSubtitles: [
        '302 号椅上坐着你早已变成的东西：苍白平滑如纸的头颅、钙化融合的执笔之手、随视线微动的两道湿黑涂黑条。',
        '在玻璃外任何一双人类眼睛看来，整张工位早已爬满湿润肉质花瓣、悬停的飞蛾与活体增生。',
        '但在 302 号椅里面，折磨了三年的头痛终于停了。空气像夏雨浇过的雪松，你头一次感到了实实在在的安宁。',
      ],
      closingStatement: '你把死去男人的工牌搁在盛开的茶杯旁，将那只与笔长在一起的手平放在温热桌垫上，留了下来。',
      credits: [
        '《更正部》',
        '结局 S4-B · 《绽放工位》',
        '2583 年 11 月 13 日 · 302 号工位',
        '感谢游玩',
      ],
      replayLabel: '返回工位',
    },
  },

  endingA: {
    endingCode: '结局 S4-A',
    endingTitle: '墨刑',
    endingSubtitle: '怪物结局 · 愧疚、自我涂黑与循环',
    phase1SelfErasure: {
      headerTitle: '终审合规复核 · PENITENT 83-302A',
      recordCode: 'PENITENT 83-302A',
      introPrompt: '握紧粗头黑马克笔，依次划过三行条目，封死你自己的收容单。',
      beats: [
        {
          id: 'erase_crime',
          recordLabel: '条目 01 · 压案责任',
          targetText: '2580-11-13 —— 为领取 +2 工分划除西区 4 栋紧急警报',
          instruction: '涂黑 11 月 13 日的压案记录。',
          complianceVoice: '条目 01 已核销。继续处理条目 02。',
          veinIntensity: 0.45,
        },
        {
          id: 'erase_family',
          recordLabel: '条目 02 · 住户痕迹',
          targetText: '304 室 —— 诺拉与克拉拉·黑尔（2580-11-14 户籍注销）',
          instruction: '涂黑住户痕迹。',
          complianceVoice: '住户痕迹已清除。还剩最后一行。',
          veinIntensity: 0.78,
        },
        {
          id: 'erase_self',
          recordLabel: '条目 03 · 身份核销',
          targetText: '马丁·黑尔 · 工号 302-47 · 人类户籍已终止',
          instruction: '亲手涂黑你自己的名字。',
          complianceVoice: '收容档案已封口。留守 302 号工位。',
          veinIntensity: 1.0,
        },
      ],
    },
    phase2CrimsonReveal: {
      dreadCards: [
        {
          id: 'a_dread_1',
          headline: '80-404 · +2 工分',
          subline: '账目已结',
          holdMs: 1800,
          tone: 'crimson',
        },
        {
          id: 'a_dread_2',
          headline: '304 室 · 已注销',
          holdMs: 2000,
          tone: 'crimson',
        },
        {
          id: 'a_dread_3',
          headline: '不要松开黑笔。',
          holdMs: 1900,
          tone: 'silence',
        },
      ],
      revealSubtitles: [
        '刺目的暗红单色闪过，302 号工位对面坐着你早已变成的东西：泛着盐渍的灰工服，苍白无五官、被两道湿黑涂黑条横剖的头颅。',
        '黑蝇绕着发烫的灯罩打转，你那只钙化融合的右手把粗头笔狠狠压进桌垫，直到湿墨顺着指节洇开。',
        '你没有试图起身。什么也不擦，什么也不盖，只把目光死死钉在最后一页台账上。',
      ],
    },
    phase3LoopTrap: {
      lampClickCue: '（台灯拉绳清脆地咔哒一响。温暖的琥珀灯光重新铺满桌垫。）',
      clockDisplay: '23:00',
      shiftNotice: '302-47 号工位 · 2583 年 11 月 13 日 · 第 1,096 夜 · 待办台账：3',
      loopSubtitles: [
        '我眨了眨眼。暗红血丝散尽了，铁柜后面暖气管正稳稳作响。',
        '显示器旁摆着两包「小芦苇」饼干，第一包已经撕开了一角。桌垫上静静贴着亚瑟的黄色便签。',
      ],
      closingStatement: '暖壶还温着。亚瑟说他只拿了两块。',
      credits: [
        '《更正部》',
        '结局 S4-A · 《墨刑》',
        '2583 年 11 月 13 日 · 第 1,096 夜',
        '感谢游玩',
      ],
      replayLabel: '开始第 1,096 夜',
    },
  },

  setpieces: {
    s2Calibration: {
      appTitle: '一致性声波校准 v2.1',
      subtitle: '依次对齐地下 B 区三段环境音波形，以确认夜班舒适度正常。',
      channels: [
        {
          id: 'ventilation',
          label: '通道 1 · 通风道低鸣',
          targetFreqHz: 60,
          mood: 'soothing',
          preAlignNote: '微调滑块，让通风气流的底噪归于平稳。',
          lockedFeedback: '气流均匀平稳，地下室倒显得干爽了些。',
          polyComment: '系统：通道 1 读数位于容差范围内。',
        },
        {
          id: 'ballast',
          label: '通道 2 · 台灯镇流器',
          targetFreqHz: 120,
          mood: 'false_safety',
          preAlignNote: '校准台灯电流谐波，消除灯光闪烁疲劳。',
          lockedFeedback: '平稳的琥珀微鸣，听起来像任何一个寻常周二夜班。',
          polyComment: '系统：通道 2 读数位于容差范围内。',
        },
        {
          id: 'bulkhead',
          label: '通道 3 · 北侧隔墙缝隙',
          targetFreqHz: 12,
          mood: 'dread_spike',
          preAlignNote: '分离北侧混凝土墙后的暖气余压波动。',
          lockedFeedback: '那不是暖气。有什么湿漉漉的东西在喘气，还从水泥墙里面一下一下敲着壁面。',
          polyComment: '系统：全部通道已归档为正常。',
        },
      ],
      finalStampTitle: '校准正常',
      finalStampBody: '地下 B 区声学读数已按常规热胀归档。请返回处理待办托盘。',
    },
    s2DarkroomPeel: {
      appTitle: '暗房乳剂图层检视器',
      subtitle: '轻拭 35mm 底片表面，逐层检视化学乳剂下的痕迹。',
      sharedLayers: [
        {
          layerIndex: 1,
          title: '第一层 · 客厅生活照',
          wipePrompt: '轻拭软化表层保护漆',
          revealCaption: '木护墙客厅里，诺拉穿着燕麦色开衫，克拉拉扎着乳白发圈。',
        },
        {
          layerIndex: 2,
          title: '第二层 · 照相馆合成缝',
          wipePrompt: '继续擦拭银盐乳剂层',
          revealCaption: '站立男性周身浮现红蜡笔裁剪线：“合成补入 —— 2582 年 6 月原始底片仅含一名女性与一名幼童。”',
          stampedOverlayText: 'LAB-2582 // 合成接缝',
        },
      ],
      routeALayer3: {
        layerIndex: 3,
        title: '第三层 · 愧疚底印',
        wipePrompt: '剥离最后一层显影膜',
        revealCaption: '一枚暗红印戳烧穿相纸：“为 +2 工分划除 · 304 室。”诺拉身后的窗玻璃里立着一道发黑的影子。',
        stampedOverlayText: '责任在案 · 302-47',
      },
      routeBLayer3: {
        layerIndex: 3,
        title: '第三层 · 2582 年夏日原片',
        wipePrompt: '剥离最后一层显影膜',
        revealCaption: '诺拉与克拉拉在 2582 年真实的阳光下笑着。原本合成男人的空位上，只剩暖黄色底片颗粒覆在空白墙纸上。',
        stampedOverlayText: '地面平安 · 2582',
      },
    },
    s3PolyIntervention: {
      assistantName: '系统核查',
      routeA: {
        windowTitle: '终端合规核查 · 302-A',
        steps: [
          {
            id: 'poly_a_1',
            greeting: 'B 区监督室例行提示 [1/3]',
            question: '表 80-404 留有 302-47 号于 2580 年 11 月 13 日之核销签章。确认文员归属？',
            buttonText: '确认签章',
            responseText: '签章已核实。过失条目维持未结。',
          },
          {
            id: 'poly_a_2',
            greeting: 'B 区监督室例行提示 [2/3]',
            question: '右腕关节检测到重度碳脂渗蚀。确认继续保持执笔姿态？',
            buttonText: '继续握紧黑笔',
            responseText: '握持状态已确认。进入末项核查。',
          },
          {
            id: 'poly_a_3',
            greeting: 'B 区监督室例行提示 [3/3]',
            question: 'B-2 号电梯仍处于停运状态。确认第 1,095 夜单人封闭值守？',
            buttonText: '确认封闭值守',
            responseText: '封闭记录已登记。请返回 3 号柜。',
          },
        ],
        closingToast: '系统核查：收容复核已签收。',
      },
      routeB: {
        windowTitle: '终端合规核查 · 302-B',
        steps: [
          {
            id: 'poly_b_1',
            greeting: '地下环境传感提示 [1/3]',
            question: '工位环境温度稳定在 36.8℃。确认跳过设施报修单？',
            buttonText: '温度正合适',
            responseText: '热力报修单已压下。',
          },
          {
            id: 'poly_b_2',
            greeting: '地下环境传感提示 [2/3]',
            question: '地面住户档案（诺拉与克拉拉·黑尔，2582）核定健在。中止亲属去向检索？',
            buttonText: '让她们留在 2582 年',
            responseText: '外部检索已关闭。工位脉搏平稳。',
          },
          {
            id: 'poly_b_3',
            greeting: '地下环境传感提示 [3/3]',
            question: '旧名牌“马丁·黑尔”已于 2580-11-13 注销。确认 302-47 现行驻留？',
            buttonText: '留在 302 号工位',
            responseText: '驻留已确认。请完成 3 号柜最后两份档案。',
          },
        ],
        closingToast: '系统核查：本地状态正常。',
      },
    },
  },
};

export const V5_SCRIPTS: Record<Language, V5ScriptBundle> = {
  en: V5_EN,
  zh: V5_ZH,
};

export function getV5Script(lang: Language): V5ScriptBundle {
  return V5_SCRIPTS[lang];
}

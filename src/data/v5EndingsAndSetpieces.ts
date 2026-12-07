import { Language } from '../types';

/* ============================================================================
 * 《更正部 / The Correction Department (TCD)》 v5.0
 * Rebuilt Interactive Endings (S4-A & S4-B) + S2–S4 Interactive Setpieces
 *
 * Strict Editorial Standards (tcd12.7.md v5.0):
 * 1. Pure single-language isolation: `en` is 100% ASCII-punctuated English,
 *    `zh` is 100% natural literary Chinese.
 * 2. Rollercoaster pacing: warmth -> dread -> false safety -> spike.
 * 3. Zero premature S1 spoilers, zero real-world psychiatric drug cop-out,
 *    zero AI clichés, zero legacy v2 terms.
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
      windowTitle: "THE GOOD CLERK'S FIRST PRIMER (SUNNY EDITION)",
      headerBanner: 'LESSON ONE · A TIDY DESK IS A HAPPY HOME',
      introLine: 'Good evening, friend! Let us tidy up three little things together before morning comes.',
      tasks: [
        {
          id: 'stamp_stars',
          title: '1. Gold Stars for Neat Records',
          instruction: 'Click the three clean ledger cards to press a sunny gold star on each one.',
          completedLine: 'Wonderful! Not a single smudged margin anywhere.',
          targetLabel: 'STAMP GOLD STAR',
        },
        {
          id: 'set_table',
          title: '2. Set the Living-Room Table',
          instruction: 'Place the warm teacup and cream hair ribbon neatly beside the twenty-five cake.',
          completedLine: 'Just like summer 2582—warm, bright, and safe.',
          targetLabel: 'PLACE NEATLY',
        },
        {
          id: 'tuck_imp',
          title: '3. Tuck the Desk Helper In',
          instruction: 'Set the little pixel imp gently into the brass tray beside your lamp.',
          completedLine: 'There! Everything is breathing in the right place now.',
          targetLabel: 'TUCK INTO TRAY',
        },
      ],
      allCompleteLine: 'You did so well! Stay just a moment longer—the wallpaper is warming up.',
    },
    act2Curdle: {
      beats: [
        {
          id: 'curdle_1',
          speaker: 'Imp Host (Petal Halo)',
          location: 'GARDEN ONE · WARM DESK',
          text: 'Your hand moves so smoothly across the glass. Notice how the plaster behind the shelf is opening like a rose?',
          playerAttemptLabel: 'Close the Primer',
          rewrittenLabel: 'Let the desk breathe',
          visualCue: 'extra_joints',
        },
        {
          id: 'curdle_2',
          speaker: 'Poly & The Living Lamp',
          location: 'GARDEN TWO · PEELING FRAME',
          text: 'Nora and Clara walked into sunlit 2582 without you—and that is fine! Why keep wearing a dead clerk\'s coat when the cellar grew soft just for you?',
          playerAttemptLabel: 'I want to go home',
          rewrittenLabel: 'I am already home',
          visualCue: 'wallpaper_meat',
        },
        {
          id: 'curdle_3',
          speaker: 'The Blooming Cup',
          location: 'GARDEN THREE · CHAIR 302',
          text: 'Stop hiding behind Martin Hale\'s badge. Every petal on your mug and every dark bar across your face grew from the same gentle ink.',
          playerAttemptLabel: 'Step away from the monitor',
          rewrittenLabel: 'Look across the desk',
          visualCue: 'blooming_eyes',
        },
      ],
      fakeVictory: {
        banner: 'SHIFT COMPLETE! GO HOME!',
        badge: 'GOLD STAR CLERK · 302-47',
        cheerfulLines: [
          'ALL LEDGERS CONSISTENT: 100%',
          'NORA & CLARA WAITING UPSTAIRS',
          'THANK YOU FOR BEING SO GOOD!',
        ],
        goHomeButton: 'CLOCK OUT & GO HOME',
        fractureLines: [
          'WAIT — CHECK THE DATE.',
          'NORA & CLARA HALE: CLEARED NOV 14, 2580 (SAFE IN 2582).',
          'MARTIN HALE: CONCLUDED NOV 13, 2580.',
          'SO WHO IS STILL SITTING IN CHAIR 302?',
        ],
      },
    },
    act3DreadCards: [
      {
        id: 'b_dread_1',
        headline: 'WHO IS HOLDING THE PEN?',
        subline: '1,095 NIGHTS',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_2',
        headline: 'THE NAME ON THE BADGE IS EMPTY.',
        holdMs: 2100,
        tone: 'pulse',
      },
      {
        id: 'b_dread_3',
        headline: 'LOOK ACROSS THE DESK.',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_4',
        headline: 'DO NOT LOOK AWAY.',
        subline: 'WELCOME HOME, 302-47.',
        holdMs: 2400,
        tone: 'pulse',
      },
    ],
    act4ReverseReveal: {
      buildupLine: 'The CRT glass clears—and turns around to face Chair 302.',
      photoPeelSubtitle: 'On the desk corner, black lacquer curls off family_2582.png, uncovering the intact smile of the stranger beside Nora and Clara.',
      revealSubtitles: [
        'In Chair 302 sits the exact same nonhuman thing—pale paper-smooth cranium, calcified marker-hand, two wet horizontal black bars tracking your cursor.',
        'Yet warm golden light pours from the living lamp, velvety fleshy petals bloom out of the coffee mug, and paper-winged butterflies drift lazily past its shoulders.',
        'Horrifying to any human eye beyond the glass—yet to 302-47, the cellar is fragrant, tender, and unmistakably home.',
      ],
      closingStatement: 'You lay Martin Hale\'s name down beside the blooming cup, rest your fused hand on the warm blotter, and stay where you belong.',
      credits: [
        'The Correction Department (TCD)',
        'Ending S4-B · The Blooming Desk',
        'Decay and blooming are two perceptions of the same living Archive',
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
      introPrompt: 'Drag the black chisel marker firmly across each line to seal your own record.',
      beats: [
        {
          id: 'erase_crime',
          recordLabel: 'ENTRY 01 · LIABILITY',
          targetText: 'NOV 13, 2580 — WEST SECTOR BLDG 4 ALERT STRUCK FOR +2 CREDITS',
          instruction: 'Redact the November 13 suppression entry.',
          complianceVoice: 'Good. Clean stroke, 302-47. Two credits settled cleanly.',
          veinIntensity: 0.45,
        },
        {
          id: 'erase_family',
          recordLabel: 'ENTRY 02 · HOUSEHOLD TRACE',
          targetText: 'APT. 304 — NORA & CLARA HALE (RECORD CLOSED NOV 14, 2580)',
          instruction: 'Redact the household trace so no grief remains on the page.',
          complianceVoice: 'Very tidy. Keep your hand steady—one last line left.',
          veinIntensity: 0.78,
        },
        {
          id: 'erase_self',
          recordLabel: 'ENTRY 03 · IDENTITY',
          targetText: 'MARTIN HALE · CLERK #302-47 · HUMAN RESIDENCY TERMINATED',
          instruction: 'Redact your own name to accept permanent custody.',
          complianceVoice: 'Consistency restored. Look at what serves this sentence.',
          veinIntensity: 1.0,
        },
      ],
    },
    phase2CrimsonReveal: {
      dreadCards: [
        {
          id: 'a_dread_1',
          headline: 'CONSISTENCY RESTORED.',
          subline: '+2 CREDITS',
          holdMs: 1800,
          tone: 'crimson',
        },
        {
          id: 'a_dread_2',
          headline: 'YOU EARNED THIS CELL.',
          holdMs: 2000,
          tone: 'crimson',
        },
        {
          id: 'a_dread_3',
          headline: 'HOLD THE PEN.',
          holdMs: 1900,
          tone: 'silence',
        },
      ],
      revealSubtitles: [
        'In a stark crimson flash across Desk #302 sits the thing you have become—salt-stiffened clerk shirt, pale featureless cranium split by two wet black redaction bars.',
        'Flies orbit the sputtering lamp while your calcified right hand presses the black marker hard into the blotter, sealing your own guilt beneath wet ink.',
        'You do not try to stand. If this rotting cellar and this monstrous body are the sentence for November 13, 2580, you will serve it forever.',
      ],
    },
    phase3LoopTrap: {
      lampClickCue: '(Crisp pull-cord click. Warm amber light snaps back across the blotter.)',
      clockDisplay: '23:00',
      shiftNotice: 'STATION 302-47 · NOV 13, 2583 · SHIFT #1,096 · PENDING FORMS: 3',
      loopSubtitles: [
        'I blink once. The red veins are gone. The radiator is ticking quietly.',
        'Beside the monitor sit two sleeves of Little Reed biscuits, the first already torn open. On the blotter waits a yellow note from Arthur.',
      ],
      closingStatement: 'Guilt gave the anomaly a human story—and locked the monster behind its own desk for night 1,096.',
      credits: [
        'The Correction Department (TCD)',
        'Ending S4-A · The Sentence of Ink',
        'Dual Monster Ending A · Pathology, Guilt & Eternal Shift',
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
          lockedFeedback: 'Warm, even airflow. Almost makes the cellar feel cozy.',
          polyComment: 'Poly: Nice and smooth! Your ears are sharp tonight, 302-47.',
        },
        {
          id: 'ballast',
          label: 'CH-2 · DESK LAMP BALLAST',
          targetFreqHz: 120,
          mood: 'false_safety',
          preAlignNote: 'Balance the lamp harmonic to eliminate flicker fatigue.',
          lockedFeedback: 'Soft amber hum. For a second it feels like any ordinary shift.',
          polyComment: 'Poly: Exemplary shift rhythm! Just one more channel and you pass.',
        },
        {
          id: 'bulkhead',
          label: 'CH-3 · NORTH BULKHEAD SEAM',
          targetFreqHz: 12,
          mood: 'dread_spike',
          preAlignNote: 'Isolate residual steam pressure behind the north concrete wall.',
          lockedFeedback: '...That is not steam. Something wet is breathing—and knocking from INSIDE the concrete.',
          polyComment: 'Poly: CALIBRATION NOMINAL! Have a productive, smiling night!',
        },
      ],
      finalStampTitle: 'CALIBRATION NOMINAL',
      finalStampBody: 'All Sector B acoustic anomalies reclassified as routine thermal comfort. Please return to your tray.',
    },
    s2DarkroomPeel: {
      appTitle: 'DARKROOM EMULSION INSPECTOR',
      subtitle: 'Wipe gently across the 35mm plate to inspect each chemical print layer.',
      sharedLayers: [
        {
          layerIndex: 1,
          title: 'LAYER 1 · DOMESTIC PRINT',
          wipePrompt: 'Wipe to soften surface varnish',
          revealCaption: 'Warm wood-paneled living room, Nora in her oatmeal cardigan, Clara in her cream hair scrunchie. Everything looks whole.',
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
        revealCaption: 'A crimson stamp burns through the emulsion—"STRUCK FOR +2 CREDITS · APT. 304"—while a dark, hollow reflection stands in the window behind Nora.',
        stampedOverlayText: 'LIABILITY LOGGED · 302-47',
      },
      routeBLayer3: {
        layerIndex: 3,
        title: 'LAYER 3 · SUMMER 2582 NEGATIVE',
        wipePrompt: 'Strip final protective bath',
        revealCaption: 'Nora and Clara are laughing in real 2582 sunlight—unmistakably alive. Where the spliced man stood, warm golden veins bloom gently: "You do not need to borrow his coat anymore."',
        stampedOverlayText: 'SAFE ABOVE GROUND · 2582',
      },
    },
    s3PolyIntervention: {
      assistantName: 'Poly',
      routeA: {
        windowTitle: 'POLY WELLNESS CHECK · SECTOR B',
        steps: [
          {
            id: 'poly_a_1',
            greeting: 'Hiya, 302-47! Poly noticed your pulse spiking!',
            question: 'Tip #1: Good clerks never cross out their own apartment for two credits—oops! Ready to own up to November 13?',
            buttonText: 'I made a mistake',
            responseText: 'Honesty is the first step to permanent confinement!',
          },
          {
            id: 'poly_a_2',
            greeting: 'Look how steady your ink hand is getting!',
            question: 'Tip #2: Keep your fingers wrapped tight around the marker so nobody sees what is growing under the fingernails.',
            buttonText: 'Keep holding the pen',
            responseText: 'Great job! The flies like it much better when you sit still.',
          },
          {
            id: 'poly_a_3',
            greeting: 'Almost done with your self-audit!',
            question: 'Tip #3: Do not look at the walls—every red vein is just a reminder of who belongs in a locked basement.',
            buttonText: 'Close Wellness Check',
            responseText: 'Logged! Poly will be right here for Shift #1,096!',
          },
        ],
        closingToast: 'Poly: Self-indictment saved! Have a penitent shift!',
      },
      routeB: {
        windowTitle: 'POLY CONSERVATORY GREETING · SECTOR B',
        steps: [
          {
            id: 'poly_b_1',
            greeting: 'Hello again, 302-47! Look how warm the lamp is tonight!',
            question: 'Tip #1: Notice how sweet the coffee mug smells now that the petals opened? You do not have to flinch anymore.',
            buttonText: 'It feels warm',
            responseText: 'Poly knew you would recognize it! Decay is just an outsider\'s word.',
          },
          {
            id: 'poly_b_2',
            greeting: 'Poly sprouted two new eyes just to smile wider at you!',
            question: 'Tip #2: Nora and Clara are safe in the sunlit world—so you can finally stop pretending to be Martin Hale when it is just us.',
            buttonText: 'Put the old name down',
            responseText: 'Does that not feel lighter? The whole desk is breathing with you.',
          },
          {
            id: 'poly_b_3',
            greeting: 'One last tiny question from your desk!',
            question: 'Tip #3: When Cabinet 3 finishes, will you look across the blotter and meet yourself without fear?',
            buttonText: 'I belong here',
            responseText: 'Welcome home, 302-47. Poly saved your favorite seat!',
          },
        ],
        closingToast: 'Poly: Conservatory harmony at 100%! Stay as long as you like!',
      },
    },
  },
};

const V5_ZH: V5ScriptBundle = {
  endingB: {
    endingCode: '结局 S4-B',
    endingTitle: '绽放工位',
    endingSubtitle: '怪物结局 · 同化与宇宙归属',
    act1Primer: {
      windowTitle: '好文员第一课（晴朗版）',
      headerBanner: '第一课 · 整齐的工位就是温暖的家',
      introLine: '晚上好，老朋友！在天亮之前，我们一起动手收拾好三件小事吧。',
      tasks: [
        {
          id: 'stamp_stars',
          title: '一、给整齐的台账贴上金星',
          instruction: '点击三张干干净净的台账卡片，为每一张盖上一枚暖金色的小星星。',
          completedLine: '太棒了！一处晕开的脏边也没有。',
          targetLabel: '盖上金星',
        },
        {
          id: 'set_table',
          title: '二、摆好客厅的小餐桌',
          instruction: '把温热的茶杯和乳白色发带整齐摆在“25”字样生日蛋糕旁边。',
          completedLine: '就像 2582 年的夏天一样——温暖、明亮、安稳。',
          targetLabel: '摆放整齐',
        },
        {
          id: 'tuck_imp',
          title: '三、把桌角小帮手安顿好',
          instruction: '把像素小恶魔轻轻放进台灯旁的黄铜托盘里。',
          completedLine: '好了！现在屋里的每一样东西，都在合适的位置上呼吸了。',
          targetLabel: '放进托盘',
        },
      ],
      allCompleteLine: '做得真好！再多留一会儿吧——墙纸正慢慢暖起来呢。',
    },
    act2Curdle: {
      beats: [
        {
          id: 'curdle_1',
          speaker: '花冠小恶魔',
          location: '第一园 · 温热的工位',
          text: '你的手滑过玻璃的样子真顺畅。看见书架后面的墙皮像玫瑰一样舒展开了吗？',
          playerAttemptLabel: '合上启蒙书',
          rewrittenLabel: '听着工位呼吸',
          visualCue: 'extra_joints',
        },
        {
          id: 'curdle_2',
          speaker: 'Poly 与活体台灯',
          location: '第二园 · 剥落的画框',
          text: '诺拉和克拉拉早已平安走进了 2582 年的阳光里——这多好啊！既然地下室专门为你长软了，何必还披着死去文员的外套呢？',
          playerAttemptLabel: '我要回家',
          rewrittenLabel: '我已经到家了',
          visualCue: 'wallpaper_meat',
        },
        {
          id: 'curdle_3',
          speaker: '盛开的咖啡杯',
          location: '第三园 · 302 号座椅',
          text: '别再躲在马丁·黑尔的工牌后面了。杯口盛开的每一片花瓣，和你脸上那两道湿润的黑条，原本就长自同一滴温柔的墨。',
          playerAttemptLabel: '离开显示器',
          rewrittenLabel: '看向桌子对面',
          visualCue: 'blooming_eyes',
        },
      ],
      fakeVictory: {
        banner: '值班完成！可以回家了！',
        badge: '金星模范文员 · 302-47',
        cheerfulLines: [
          '全部台账一致性：100%',
          '诺拉与克拉拉正在楼上等你',
          '谢谢你一直这么乖巧！',
        ],
        goHomeButton: '打卡下班 · 回家',
        fractureLines: [
          '等等 —— 核对日期。',
          '诺拉与克拉拉·黑尔：2580 年 11 月 14 日平安迁出（2582 年安好）。',
          '马丁·黑尔：2580 年 11 月 13 日已终结。',
          '那么，现在仍坐在 302 号椅上的究竟是谁？',
        ],
      },
    },
    act3DreadCards: [
      {
        id: 'b_dread_1',
        headline: '是谁握着那支笔？',
        subline: '第 1,095 夜',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_2',
        headline: '工牌上的名字早就空了。',
        holdMs: 2100,
        tone: 'pulse',
      },
      {
        id: 'b_dread_3',
        headline: '看向桌子对面。',
        holdMs: 2200,
        tone: 'silence',
      },
      {
        id: 'b_dread_4',
        headline: '别移开视线。',
        subline: '欢迎回家，302-47。',
        holdMs: 2400,
        tone: 'pulse',
      },
    ],
    act4ReverseReveal: {
      buildupLine: 'CRT 玻璃缓缓澄明——视角翻转，直直望向 302 号座椅。',
      photoPeelSubtitle: '桌角相框上，黑漆从客厅合影缓缓卷起剥落，露出诺拉与克拉拉身旁那位陌生人类完整而平静的微笑。',
      revealSubtitles: [
        '302 号椅上坐着完全相同的非人存在——苍白如纸的平滑头颅、钙化融合的执笔之手、随光标微动的两道湿润黑条。',
        '可活体台灯垂下暖金柔光，天鹅绒般的肉质花瓣正从咖啡杯口盛开，纸翼蝴蝶在它肩侧悠然起落。',
        '隔着屏幕的人类会感到毛骨悚然；但在 302-47 自己的感知里，这间地下室芬芳、温柔、终于回家了。',
      ],
      closingStatement: '你把“马丁·黑尔”这个早已死去的名字轻轻搁在盛开的咖啡杯旁，将手平放在温热的桌垫上，留在了本就属于你的地方。',
      credits: [
        '《更正部》',
        '结局 S4-B · 《绽放工位》',
        '腐烂与盛开，本就是同一座活体档案室的两种知觉',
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
      introPrompt: '握紧粗头黑马克笔，依次亲手涂黑以下三行，封死你自己的记录。',
      beats: [
        {
          id: 'erase_crime',
          recordLabel: '条目 01 · 压案责任',
          targetText: '2580-11-13 —— 为领取 +2 工分划除西区 4 栋紧急警报',
          instruction: '涂黑 11 月 13 日的压案记录。',
          complianceVoice: '很好，干脆利落，302-47。那两枚工分的账算清了。',
          veinIntensity: 0.45,
        },
        {
          id: 'erase_family',
          recordLabel: '条目 02 · 住户痕迹',
          targetText: '304 室 —— 诺拉与克拉拉·黑尔（2580-11-14 户籍注销）',
          instruction: '涂黑住户痕迹，别在台账上留下多余的悲痛。',
          complianceVoice: '非常整齐。手稳住——还剩最后一行。',
          veinIntensity: 0.78,
        },
        {
          id: 'erase_self',
          recordLabel: '条目 03 · 身份核销',
          targetText: '马丁·黑尔 · 工号 302-47 · 人类户籍已终止',
          instruction: '亲手涂黑你自己的名字，接受永久地下监禁。',
          complianceVoice: '一致性已恢复。看看是谁在执行这场刑罚。',
          veinIntensity: 1.0,
        },
      ],
    },
    phase2CrimsonReveal: {
      dreadCards: [
        {
          id: 'a_dread_1',
          headline: '一致性已恢复。',
          subline: '+2 工分',
          holdMs: 1800,
          tone: 'crimson',
        },
        {
          id: 'a_dread_2',
          headline: '这间牢房是你挣来的。',
          holdMs: 2000,
          tone: 'crimson',
        },
        {
          id: 'a_dread_3',
          headline: '握紧黑笔。',
          holdMs: 1900,
          tone: 'silence',
        },
      ],
      revealSubtitles: [
        '一片刺目的暗红单色闪过，302 号工位对面坐着你早已变成的东西——泛着盐渍的灰工服、苍白无五官却被两道湿黑涂黑条横剖的头颅。',
        '黑蝇绕着闪烁的灯罩焦躁打转，你那只钙化融合的右手把黑马克笔狠狠压进桌垫，把自己的罪责永远封进湿墨之下。',
        '你没有试图起身。既然这间腐烂地下室与这副怪物躯壳是对 2580 年 11 月 13 日的刑罚，那你就坐在这里服刑到尽头。',
      ],
    },
    phase3LoopTrap: {
      lampClickCue: '（台灯拉绳清脆地咔哒一响。温暖的琥珀灯光瞬间重新铺满桌垫。）',
      clockDisplay: '23:00',
      shiftNotice: '302-47 号工位 · 2583 年 11 月 13 日 · 第 1,096 夜 · 待办台账：3',
      loopSubtitles: [
        '我眨了眨眼。暗红血丝消失了，暖气管正安静地微微作响。',
        '显示器旁重新摆着两包「小芦苇」饼干，第一包已经撕开了一角。桌垫上静静贴着亚瑟留的黄色便签。',
      ],
      closingStatement: '愧疚为异常套上了一个人类悲剧的壳——并把椅子里的怪物永远反锁进了第 1,096 夜。',
      credits: [
        '《更正部》',
        '结局 S4-A · 《墨刑》',
        '双怪物结局 A · 病理、愧疚与永夜闭环',
        '感谢游玩',
      ],
      replayLabel: '开始第 1,096 夜',
    },
  },

  setpieces: {
    s2Calibration: {
      appTitle: '一致性声波校准 v2.1',
      subtitle: '请依次对齐地下 B 区三段环境音波形，以确认夜班舒适度正常。',
      channels: [
        {
          id: 'ventilation',
          label: '通道 1 · 通风道低鸣',
          targetFreqHz: 60,
          mood: 'soothing',
          preAlignNote: '微调滑块，让通风气流的底噪归于平稳。',
          lockedFeedback: '平稳柔和的气流声，竟让这间地下室显得有点安稳。',
          polyComment: 'Poly：调得真顺手！302-47 今晚耳朵很灵嘛。',
        },
        {
          id: 'ballast',
          label: '通道 2 · 台灯镇流器',
          targetFreqHz: 120,
          mood: 'false_safety',
          preAlignNote: '校准台灯电流谐波，消除灯光闪烁疲劳。',
          lockedFeedback: '温暖的琥珀微鸣。有那么一秒，真像任何一个寻常夜班。',
          polyComment: 'Poly：值班节律堪称模范！只剩最后一个通道就能通过啦。',
        },
        {
          id: 'bulkhead',
          label: '通道 3 · 北侧隔墙缝隙',
          targetFreqHz: 12,
          mood: 'dread_spike',
          preAlignNote: '分离北侧混凝土墙后的暖气余压波动。',
          lockedFeedback: '……那根本不是暖气。有什么湿漉漉的东西在呼吸——正从水泥墙【里面】一下一下敲着壁面。',
          polyComment: 'Poly：校准正常！祝您度过一个高效而微笑的夜晚！',
        },
      ],
      finalStampTitle: '校准正常',
      finalStampBody: '地下 B 区全部声学异常已归类为常规热胀舒适音。请返回处理待办托盘。',
    },
    s2DarkroomPeel: {
      appTitle: '暗房乳剂图层检视器',
      subtitle: '轻拭 35mm 底片表面，逐层检视冲印化学乳剂下的痕迹。',
      sharedLayers: [
        {
          layerIndex: 1,
          title: '第一层 · 客厅生活照',
          wipePrompt: '轻拭软化表层保护漆',
          revealCaption: '温暖的木护墙客厅，穿着燕麦色开衫的诺拉，扎着乳白发圈的克拉拉。一切看起来完整如初。',
        },
        {
          layerIndex: 2,
          title: '第二层 · 照相馆合成缝',
          wipePrompt: '继续擦拭银盐乳剂层',
          revealCaption: '站立男性周身浮现出红蜡笔裁剪线：“合成补入 —— 2582 年 6 月原始底片仅含一名女性与一名幼童。”',
          stampedOverlayText: 'LAB-2582 // 合成接缝',
        },
      ],
      routeALayer3: {
        layerIndex: 3,
        title: '第三层 · 愧疚底印',
        wipePrompt: '剥离最后一层显影膜',
        revealCaption: '一枚暗红印戳烧穿了相纸——“为 +2 工分划除 · 304 室”——诺拉身后的窗玻璃里，立着一道空洞发黑的影子。',
        stampedOverlayText: '责任在案 · 302-47',
      },
      routeBLayer3: {
        layerIndex: 3,
        title: '第三层 · 2582 年夏日原片',
        wipePrompt: '剥离最后一层显影膜',
        revealCaption: '诺拉和克拉拉在 2582 年真实的阳光下开怀笑着——她们真切地活着。原本合成男人的空位上绽开温润金脉：“你早就不必借穿他的外套了。”',
        stampedOverlayText: '地面平安 · 2582',
      },
    },
    s3PolyIntervention: {
      assistantName: 'Poly',
      routeA: {
        windowTitle: 'Poly 身心关怀自查 · B 区',
        steps: [
          {
            id: 'poly_a_1',
            greeting: '嗨呀，302-47！Poly 监测到你的脉搏跳得好快！',
            question: '小贴士 #1：好文员绝不会为了两工分划掉自家门牌——哎呀！准备好承认 11 月 13 日的事了吗？',
            buttonText: '是我犯了错',
            responseText: '坦白就是永久监禁的第一步哦！',
          },
          {
            id: 'poly_a_2',
            greeting: '瞧你握笔的手越来越稳了呢！',
            question: '小贴士 #2：千万把手指紧紧扣在黑马克笔上，这样就没人会看见指甲缝里长出了什么。',
            buttonText: '继续握紧黑笔',
            responseText: '真棒！只要你一动不动，苍蝇们也会乖很多。',
          },
          {
            id: 'poly_a_3',
            greeting: '自查马上就要完成了！',
            question: '小贴士 #3：别总盯着墙看啦——每一根红血丝，只是在提醒谁该被反锁在地下室里。',
            buttonText: '关闭关怀窗口',
            responseText: '已归档！第 1,096 夜 Poly 也会准时陪着你哦！',
          },
        ],
        closingToast: 'Poly：自查悔过已保存！祝您服刑愉快！',
      },
      routeB: {
        windowTitle: 'Poly 温室问候 · B 区',
        steps: [
          {
            id: 'poly_b_1',
            greeting: '又见面啦，302-47！今晚的台灯是不是格外暖和？',
            question: '小贴士 #1：闻到咖啡杯开花后的甜香了吗？你再也不必往后缩了。',
            buttonText: '真的很暖和',
            responseText: 'Poly 就知道你会认出来的！“腐烂”只是外人瞎起的名字。',
          },
          {
            id: 'poly_b_2',
            greeting: 'Poly 专门多长了两只眼睛，好对着你笑得更开心！',
            question: '小贴士 #2：诺拉和克拉拉在楼上过得平平安安——现在屋里只有我们自己，终于不用再假装马丁·黑尔啦。',
            buttonText: '放下旧名字',
            responseText: '是不是一下子轻松多了？整张办公桌都在陪你一起呼吸呢。',
          },
          {
            id: 'poly_b_3',
            greeting: '工位还有最后一个小小的心愿！',
            question: '小贴士 #3：等 3 号柜处理完，你愿意抬起头望向桌子对面，不再害怕自己的样子吗？',
            buttonText: '我本就属于这里',
            responseText: '欢迎回家，302-47。Poly 一直替你留着最暖和的座位！',
          },
        ],
        closingToast: 'Poly：温室谐振度 100%！想留多久就留多久吧！',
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

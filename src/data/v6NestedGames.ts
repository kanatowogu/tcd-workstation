import { Language } from '../types';

/* ============================================================================
 * 《更正部 / The Correction Department (TCD)》 v6.0
 * Allegorical Nested Pixel-RPG Fables (4 Playable Short Games) + RULE_PATCH.EXE
 *
 * STRICT DESIGN RULES:
 * 1. Four distinct auteur voices (OMORI pastel loop, Corpse Party flashlight
 *    cellar, FAITH/liminal corridor as Arthur, Middens/Gingiva x Saya no Uta
 *    blooming house for Ending B Act 1-2).
 * 2. RULE_PATCH.EXE (Pony Island-style fixed 5-row rule-breaking puzzle)
 *    replaces the dry S2 PC A/B choice with real playful Poly interference.
 * 3. Zero EN curly quotes, zero banned terms, 100% EN/ZH literary parity.
 * ============================================================================ */

export type FableId =
  | 'fable_morning'
  | 'fable_meter_reader'
  | 'fable_arthur_handover'
  | 'fable_going_home';

export type FableVisualStyle =
  | 'omori_pastel'
  | 'corpse_flashlight'
  | 'faith_corridor'
  | 'middens_bloom';

export interface FableHotspot {
  id: string;
  x: number; // normalized 0..1 inside room stage
  y: number;
  w: number;
  h: number;
  icon: 'kettle' | 'shoe' | 'coat' | 'door' | 'meter' | 'valve' | 'cistern' | 'biscuits' | 'slot' | 'frame' | 'cup' | 'mirror';
  labelEn: string;
  labelZh: string;
  examineEn: string;
  examineZh: string;
  advancesRoom?: boolean;
  triggersFinale?: boolean;
}

export interface FableRoom {
  id: string;
  nameEn: string;
  nameZh: string;
  ambientCue: string;
  palette: {
    bg: string;
    floor: string;
    wall: string;
    accent: string;
    text: string;
  };
  entryLineEn: string;
  entryLineZh: string;
  hotspots: FableHotspot[];
}

export interface AllegoryFableSpec {
  id: FableId;
  stageUnlock: 1 | 2 | 3 | 4;
  visualStyle: FableVisualStyle;
  windowTitleEn: string;
  windowTitleZh: string;
  subtitleEn: string;
  subtitleZh: string;
  protagonistNameEn: string;
  protagonistNameZh: string;
  controlsHintEn: string;
  controlsHintZh: string;
  rooms: FableRoom[];
  finaleStampEn: string;
  finaleStampZh: string;
  finaleLinesEn: string[];
  finaleLinesZh: string[];
}

export interface RulePatchRow {
  rowIndex: 0 | 1 | 2 | 3 | 4;
  codeEn: string;
  codeZh: string;
  defaultAction: 'PASS_LEFT' | 'PASS_RIGHT' | 'POLY_LOCK' | 'SPLIT';
  patchable: boolean;
  polyQuipEn?: string;
  polyQuipZh?: string;
}

export interface RulePatchSpec {
  windowTitleEn: string;
  windowTitleZh: string;
  headerBannerEn: string;
  headerBannerZh: string;
  packetLabelEn: string;
  packetLabelZh: string;
  leftPortLabelEn: string;
  leftPortLabelZh: string;
  rightPortLabelEn: string;
  rightPortLabelZh: string;
  patchTools: Array<{
    id: 'REDIRECT_RIGHT' | 'INVERT_GATE' | 'BYPASS_LOCK';
    labelEn: string;
    labelZh: string;
    descEn: string;
    descZh: string;
  }>;
  rows: [RulePatchRow, RulePatchRow, RulePatchRow, RulePatchRow, RulePatchRow];
  polyInterferenceEn: string[];
  polyInterferenceZh: string[];
  outcomeSealAEn: string;
  outcomeSealAZh: string;
  outcomeLeakBEn: string;
  outcomeLeakBZh: string;
}

export const V6_FABLES: Record<FableId, AllegoryFableSpec> = {
  /* --------------------------------------------------------------------------
   * FABLE 1: A Good Clerk's Morning (S1/S2 — OMORI pastel domestic loop)
   * -------------------------------------------------------------------------- */
  fable_morning: {
    id: 'fable_morning',
    stageUnlock: 1,
    visualStyle: 'omori_pastel',
    windowTitleEn: "A GOOD CLERK'S MORNING.EXE",
    windowTitleZh: '好文员的早晨.EXE',
    subtitleEn: 'A sunny 3-room walk from breakfast to the front door.',
    subtitleZh: '一段从早餐桌走向家门的晴朗短途。',
    protagonistNameEn: 'Martin',
    protagonistNameZh: '马丁',
    controlsHintEn: 'Arrow keys / WASD to walk · Space / Click to inspect',
    controlsHintZh: '方向键 / WASD 移动 · 空格 / 点击交互',
    rooms: [
      {
        id: 'morning_kitchen',
        nameEn: 'APT. 304 · SUNNY KITCHEN',
        nameZh: '304 室 · 晴朗厨房',
        ambientCue: 'soft_kettle_chime',
        palette: {
          bg: '#f7efd8',
          floor: '#e6d3ad',
          wall: '#fff8e7',
          accent: '#c97b52',
          text: '#3b2c22',
        },
        entryLineEn: 'Morning light lies across the linoleum. Everything smells like toast and rain.',
        entryLineZh: '晨光铺在油毡地板上，屋里飘着烤面包和雨后的气味。',
        hotspots: [
          {
            id: 'm_kettle',
            x: 0.28,
            y: 0.42,
            w: 0.14,
            h: 0.16,
            icon: 'kettle',
            labelEn: 'Nora by the Kettle',
            labelZh: '水壶旁的诺拉',
            examineEn: 'Nora smiles without turning all the way around: "Do not forget your thermos. The basement radiator never works on Tuesdays."',
            examineZh: '诺拉没有完全转过身，笑着说：“别忘了保温杯。地下室的暖气一到周二就不灵。”',
          },
          {
            id: 'm_shoe',
            x: 0.62,
            y: 0.68,
            w: 0.12,
            h: 0.12,
            icon: 'shoe',
            labelEn: "Clara's Tiny Shoe",
            labelZh: '克拉拉的小鞋',
            examineEn: 'A tiny scuffed sneaker sits neatly beside the table leg. Inside the sole someone penciled "4" in neat block print.',
            examineZh: '一只磨破一点鞋头的小运动鞋整齐摆在桌腿旁，鞋垫里工整写着一个铅笔字“4”。',
          },
          {
            id: 'm_door_hall',
            x: 0.86,
            y: 0.48,
            w: 0.1,
            h: 0.24,
            icon: 'door',
            labelEn: 'Hallway Arch',
            labelZh: '通往玄关',
            examineEn: 'Step into the bright front hallway.',
            examineZh: '走进明亮的前门玄关。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'morning_hallway',
        nameEn: 'APT. 304 · FRONT HALLWAY',
        nameZh: '304 室 · 玄关走廊',
        ambientCue: 'warm_clock_tick',
        palette: {
          bg: '#efe5cc',
          floor: '#d8c298',
          wall: '#f6eedc',
          accent: '#7a8a68',
          text: '#2f2923',
        },
        entryLineEn: 'Your grey short-sleeve shirt hangs neatly on the coat peg. The hallway feels slightly longer than yesterday.',
        entryLineZh: '你的灰色短袖工服整整齐齐挂在衣帽钩上。这条玄关似乎比昨天稍微长了一点。',
        hotspots: [
          {
            id: 'm_coat',
            x: 0.34,
            y: 0.44,
            w: 0.14,
            h: 0.2,
            icon: 'coat',
            labelEn: 'Lanyard & Marker',
            labelZh: '工牌与黑笔',
            examineEn: 'Badge 302-47 feels warm in your palm. The fat chisel-tip black marker is already clipped to the breast pocket.',
            examineZh: '302-47 号工牌在掌心里微微发温，粗头黑马克笔已经别在胸口口袋上了。',
          },
          {
            id: 'm_front_door',
            x: 0.84,
            y: 0.46,
            w: 0.12,
            h: 0.28,
            icon: 'door',
            labelEn: 'Front Door to Work',
            labelZh: '出门上班',
            examineEn: 'You turn the brass knob to step outside into the morning air...',
            examineZh: '你拧开黄铜门把手，准备走进清晨的阳光里……',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'morning_desk_loop',
        nameEn: 'WORKSTATION #302 · 23:00',
        nameZh: '302 号工位 · 23:00',
        ambientCue: 'fluorescent_snap',
        palette: {
          bg: '#d9dfd2',
          floor: '#7f8776',
          wall: '#b8c2af',
          accent: '#3c5e42',
          text: '#1c241d',
        },
        entryLineEn: 'The front door opens directly onto concrete walls, a humming green lamp, and Chair 302. You never left the desk.',
        entryLineZh: '家门推开后，迎面却是水泥墙、嗡嗡低鸣的绿罩台灯和 302 号座椅。你一步也没离开过工位。',
        hotspots: [
          {
            id: 'm_desk_stamp',
            x: 0.5,
            y: 0.52,
            w: 0.2,
            h: 0.18,
            icon: 'frame',
            labelEn: 'Clock-In Sheet',
            labelZh: '考勤签收单',
            examineEn: 'A cheerful pastel banner drops from the ceiling: ATTENDANCE 100%!',
            examineZh: '一道明快的粉彩横幅从天花板垂了下来：全勤 100%！',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'ATTENDANCE: 100% · THANK YOU FOR ARRIVING ON TIME!',
    finaleStampZh: '出勤率：100% · 感谢您准时到岗！',
    finaleLinesEn: [
      'Shift #1,095 logged with zero tardiness.',
      'Good clerks never waste time on the commute.',
    ],
    finaleLinesZh: [
      '第 1,095 夜班已登记，零迟到。',
      '好文员从不在通勤路上浪费时间。',
    ],
  },

  /* --------------------------------------------------------------------------
   * FABLE 2: The Basement Meter Reader (S2 — Corpse Party flashlight cellar)
   * Replaces the utilitarian S2 Oscilloscope Calibration!
   * -------------------------------------------------------------------------- */
  fable_meter_reader: {
    id: 'fable_meter_reader',
    stageUnlock: 2,
    visualStyle: 'corpse_flashlight',
    windowTitleEn: 'BASEMENT_METER_80.EXE',
    windowTitleZh: '地下抄表员_80.EXE',
    subtitleEn: 'Sweep your flashlight through the flooded cellar of Building 4.',
    subtitleZh: '举起手电筒，走过 2580 年西区 4 栋积水的地下管廊。',
    protagonistNameEn: 'Meter Reader',
    protagonistNameZh: '抄表员',
    controlsHintEn: 'Move with WASD / Arrows · Aim flashlight with mouse · Inspect 3 meters',
    controlsHintZh: 'WASD / 方向键行走 · 鼠标控制手电光束 · 核验三只水表',
    rooms: [
      {
        id: 'cellar_corridor',
        nameEn: 'WEST BLDG 4 · SUB-TANK CORRIDOR',
        nameZh: '西区 4 栋 · 地下管廊',
        ambientCue: 'dripping_pipe_echo',
        palette: {
          bg: '#080c10',
          floor: '#131b22',
          wall: '#1b262e',
          accent: '#c25444',
          text: '#d7e2e8',
        },
        entryLineEn: 'Cold black water laps at your ankles. Somebody upstairs crossed out the leak ticket for two credits.',
        entryLineZh: '冰凉发黑的积水漫过脚踝。楼上有人为了两枚工分，把这里的报修单划掉了。',
        hotspots: [
          {
            id: 'mr_meter1',
            x: 0.25,
            y: 0.45,
            w: 0.14,
            h: 0.16,
            icon: 'meter',
            labelEn: 'Riser Gauge #1',
            labelZh: '一号立管水表',
            examineEn: 'The rusted needle trembles over a scratched brass dial: YEAR 2580. Dark silt drips from the glass.',
            examineZh: '生锈的指针在划花铜盘上微颤：2580 年。深色黑泥顺着表蒙往下滴落。',
          },
          {
            id: 'mr_valve',
            x: 0.56,
            y: 0.54,
            w: 0.14,
            h: 0.16,
            icon: 'valve',
            labelEn: 'Pressure Valve #2',
            labelZh: '二号泄压阀',
            examineEn: 'Stamped across the iron wheel: NOV 13 — APT. 304. The pipe behind it beats slowly, like a throat swallowing.',
            examineZh: '铸铁手轮上压着钢印：11 月 13 日 —— 304 室。背后的管壁缓慢搏动，像喉咙在吞咽。',
          },
          {
            id: 'mr_hatch',
            x: 0.86,
            y: 0.48,
            w: 0.11,
            h: 0.24,
            icon: 'door',
            labelEn: 'Open Iron Hatch',
            labelZh: '敞开的铁舱门',
            examineEn: 'Step through into the flooded sub-tank cistern.',
            examineZh: '跨过门槛，进入积水深处的地下蓄水池。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'cellar_cistern',
        nameEn: 'FLOODED CISTERN · BREACH POINT',
        nameZh: '积水蓄水池 · 渗漏点',
        ambientCue: 'subsurface_breathing',
        palette: {
          bg: '#06080b',
          floor: '#0d1318',
          wall: '#141c24',
          accent: '#b83232',
          text: '#e6edf2',
        },
        entryLineEn: 'Your flashlight beam hits dark standing water. Something tall in a wet grey shirt is standing motionless beside Gauge #3.',
        entryLineZh: '手电光束扫过静止的黑水。三号水表旁，一个穿着湿透灰工服的高大身影一动不动地立在那里。',
        hotspots: [
          {
            id: 'mr_meter3',
            x: 0.34,
            y: 0.42,
            w: 0.14,
            h: 0.16,
            icon: 'meter',
            labelEn: 'Cistern Gauge #3',
            labelZh: '三号蓄水池总表',
            examineEn: 'The dial stopped cleanly at 80 / 14 — the morning Building 4 ran clear again.',
            examineZh: '表盘干脆地停在 80 / 14——西区 4 栋自来水重新变清澈的那天早晨。',
          },
          {
            id: 'mr_shadow',
            x: 0.68,
            y: 0.5,
            w: 0.18,
            h: 0.28,
            icon: 'cistern',
            labelEn: 'Figure Holding a Marker',
            labelZh: '握着黑笔的身影',
            examineEn: 'You raise the beam to check its face. The bulb pops—and in the black water at your feet glows your own clerk badge: 302-47.',
            examineZh: '你抬起光束想看清它的脸。灯泡啪地灭了——脚下黑水里，缓缓浮起你自己的工牌编号：302-47。',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'METER LOGGED: 80 / 14 · BREACH SEALED IN WITNESS',
    finaleStampZh: '抄表归档：80 / 14 · 渗漏已封入目击者体内',
    finaleLinesEn: [
      'Upstairs, the cold-water tap in Apartment 304 ran clear by dawn.',
      'Downstairs, the ink never washed off.',
    ],
    finaleLinesZh: [
      '天亮时，楼上 304 室的冷水龙头重新流出了清水。',
      '而楼下的黑墨，再也没有洗掉过。',
    ],
  },

  /* --------------------------------------------------------------------------
   * FABLE 3: Arthur's Last Handover (S2/S3 optional hidden reel — FAITH corridor)
   * -------------------------------------------------------------------------- */
  fable_arthur_handover: {
    id: 'fable_arthur_handover',
    stageUnlock: 2,
    visualStyle: 'faith_corridor',
    windowTitleEn: 'REEL_ARTHUR_B302.EXE',
    windowTitleZh: '亚瑟的最后一次交班.EXE',
    subtitleEn: 'Walk the long Sector B corridor carrying two sleeves of biscuits.',
    subtitleZh: '捧着两包「小芦苇」饼干，走过漫长的地下 B 区长廊。',
    protagonistNameEn: 'Arthur Vance',
    protagonistNameZh: '亚瑟·万斯',
    controlsHintEn: 'Walk right down the corridor · Deliver the handover to B-302',
    controlsHintZh: '沿走廊向右前行 · 向 B-302 完成最后一次交班',
    rooms: [
      {
        id: 'arthur_hall_1',
        nameEn: 'SUB-LEVEL B · DOORS B-299 TO B-301',
        nameZh: '地下 B 层 · B-299 至 B-301 走廊',
        ambientCue: 'hollow_footsteps',
        palette: {
          bg: '#090b0e',
          floor: '#161b21',
          wall: '#0f141a',
          accent: '#c9a66b',
          text: '#e6e1d3',
        },
        entryLineEn: 'You are Arthur Vance. The lift behind you only descends on Maintenance override. Room B-301 is bricked solid.',
        entryLineZh: '你是亚瑟·万斯。身后的电梯只有在维修权限下才会下行。B-301 室的门早已被砖砌死。',
        hotspots: [
          {
            id: 'art_biscuits',
            x: 0.32,
            y: 0.56,
            w: 0.14,
            h: 0.16,
            icon: 'biscuits',
            labelEn: 'Little Reed Biscuits',
            labelZh: '「小芦苇」饼干',
            examineEn: 'Arthur checks the wax sleeve: "They told me to record one handover tape before I transfer upstairs. Just keep it cheerful, they said."',
            examineZh: '亚瑟低头看了看防潮纸包：“调往地面前，他们让我多录一盘交班带。他们说，语气尽量轻松点就行。”',
          },
          {
            id: 'art_next',
            x: 0.86,
            y: 0.48,
            w: 0.11,
            h: 0.24,
            icon: 'door',
            labelEn: 'Toward Bulkhead B-302',
            labelZh: '前往 B-302 隔离门',
            examineEn: 'Walk toward the heavy steel door at the dead end.',
            examineZh: '走向走廊尽头那扇厚重的钢制隔离门。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'arthur_bulkhead',
        nameEn: 'SEALED BULKHEAD · B-302',
        nameZh: '密封隔离舱门 · B-302',
        ambientCue: 'marker_scratch_behind_steel',
        palette: {
          bg: '#07090c',
          floor: '#12161b',
          wall: '#1a2028',
          accent: '#d9b066',
          text: '#f0ead8',
        },
        entryLineEn: 'There is no handle on B-302—only an iron bolt welded from the outside and a brass pneumatic drop slot.',
        entryLineZh: 'B-302 的门上没有把手——只有一道从外侧焊死的铁栓，和一只黄铜气动投递口。',
        hotspots: [
          {
            id: 'art_slot',
            x: 0.62,
            y: 0.46,
            w: 0.18,
            h: 0.22,
            icon: 'slot',
            labelEn: 'Pneumatic Drop Slot',
            labelZh: '气动投递口',
            examineEn: 'Arthur slips the biscuits and SHIFT-01 cassette through the slot. Behind the steel, a fat marker scratches slowly across paper. Arthur whispers: "See you after, Martin."',
            examineZh: '亚瑟把饼干和交班带 01 推进投递口。钢门另一侧，一支粗头黑笔正缓慢刮过纸面。亚瑟轻声说：“后天见，马丁。”',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'SHIFT-01 ARCHIVED · BULKHEAD LOCKED FROM OUTSIDE',
    finaleStampZh: '交班带 01 已归档 · 隔离门自外侧反锁',
    finaleLinesEn: [
      'Arthur Vance transferred to Ground Archive on November 15, 2580.',
      'His voice stayed behind to keep you company for 1,095 nights.',
    ],
    finaleLinesZh: [
      '亚瑟·万斯已于 2580 年 11 月 15 日调往地面档案室。',
      '只有他的声音留了下来，陪了你整整 1,095 个夜班。',
    ],
  },

  /* --------------------------------------------------------------------------
   * FABLE 4: The First Primer: Going Home (S4-B Ending B Act 1-2 — Middens/Gingiva x Saya)
   * -------------------------------------------------------------------------- */
  fable_going_home: {
    id: 'fable_going_home',
    stageUnlock: 4,
    visualStyle: 'middens_bloom',
    windowTitleEn: 'THE FIRST PRIMER: GOING HOME',
    windowTitleZh: '第一课：回家',
    subtitleEn: 'Walk through the blooming house where decay and tenderness are the same room.',
    subtitleZh: '穿过那座腐烂与温柔合二为一的盛开屋舍。',
    protagonistNameEn: 'Keeper 302-47',
    protagonistNameZh: '守档者 302-47',
    controlsHintEn: 'Walk through the warm rooms · Meet what grew around you',
    controlsHintZh: '走过温热的房间 · 遇见围绕你生长的一切',
    rooms: [
      {
        id: 'home_classroom',
        nameEn: 'LESSON ONE · SUNLIT BLOOMING ROOM',
        nameZh: '第一课 · 暖光盛开教室',
        ambientCue: 'musicbox_bloom',
        palette: {
          bg: '#381e2c',
          floor: '#5c3142',
          wall: '#7a3e52',
          accent: '#f5c396',
          text: '#fff2e6',
        },
        entryLineEn: 'Pastel wallpaper peels back like rose petals. Every desk chair breathes slowly in golden dust.',
        entryLineZh: '粉彩墙纸像玫瑰花瓣一样温柔卷开，每把木椅都在金色浮尘里缓缓呼吸。',
        hotspots: [
          {
            id: 'gh_cup',
            x: 0.3,
            y: 0.52,
            w: 0.16,
            h: 0.18,
            icon: 'cup',
            labelEn: 'The Teacup That Remembers Summer',
            labelZh: '记得夏天的茶杯',
            examineEn: 'Velvet rose-ivory petals unfurl from the rim: "Do not call us rot, little clerk. Only strangers call a warm garden ugly."',
            examineZh: '天鹅绒般的玫瑰象牙花瓣从杯口舒展开来：“别把我们叫作腐烂呀，小文员。只有外人才会觉得温暖的花园丑陋。”',
          },
          {
            id: 'gh_arch',
            x: 0.84,
            y: 0.48,
            w: 0.12,
            h: 0.24,
            icon: 'door',
            labelEn: 'Petal Archway',
            labelZh: '花瓣拱门',
            examineEn: 'Step into the living room where the composite photo hangs.',
            examineZh: '步入挂着客厅合影的暖光起居室。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'home_conservatory',
        nameEn: 'LESSON TWO · THE CONSERVATORY MIRROR',
        nameZh: '第二课 · 温室之镜',
        ambientCue: 'warm_pollen_choir',
        palette: {
          bg: '#2b1622',
          floor: '#4c2638',
          wall: '#663047',
          accent: '#ffd89c',
          text: '#fff5ea',
        },
        entryLineEn: 'Nora and Clara\'s portrait glows warmly—safe in summer 2582. Ahead waits a tall gilded frame with no glass at all.',
        entryLineZh: '诺拉与克拉拉的相片泛着暖光——她们在 2582 年的夏天里平平安安。前方立着一座没有玻璃的镀金画框。',
        hotspots: [
          {
            id: 'gh_frame',
            x: 0.32,
            y: 0.44,
            w: 0.16,
            h: 0.2,
            icon: 'frame',
            labelEn: 'Empty Coat of Martin Hale',
            labelZh: '马丁·黑尔的空外套',
            examineEn: 'A neat paper cutout of a smiling man flutters softly on a brass pin. "Thank you for wearing me," it whispers. "You may put me down now."',
            examineZh: '一枚微笑男人的纸人剪影在黄铜大头针上轻轻颤动。“谢谢你借穿了我这么久，”它轻声说，“现在可以放下我了。”',
          },
          {
            id: 'gh_mirror',
            x: 0.72,
            y: 0.46,
            w: 0.18,
            h: 0.28,
            icon: 'mirror',
            labelEn: 'Door Marked: CHAIR 302',
            labelZh: '写着“302 号椅”的门',
            examineEn: 'You step toward the sunlit exit—and the doorway folds gently inward until you are looking straight across Desk #302.',
            examineZh: '你走向洒满阳光的出口——门框却温柔地向内折叠，直到你直直望向 302 号工位对面。',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'YOU WERE NEVER AN INTRUDER HERE.',
    finaleStampZh: '你从来都不是这里的闯入者。',
    finaleLinesEn: [
      'The wallpaper falls away into dead silence.',
      'Look across Desk #302.',
    ],
    finaleLinesZh: [
      '粉彩墙纸褪入彻底的寂静。',
      '看向 302 号工位对面。',
    ],
  },
};

/* ============================================================================
 * RULE_PATCH.EXE — Pony Island-style Fixed 5-Row Rule-Breaking Puzzle (S2)
 * Replaces dry S2 PC A/B text menu with playful Poly interference!
 * ============================================================================ */

export const V6_RULE_PATCH: RulePatchSpec = {
  windowTitleEn: 'RULE_PATCH.EXE — SECTOR B ROUTER',
  windowTitleZh: 'RULE_PATCH.EXE — B 区规则路由',
  headerBannerEn: 'ROUTE PACKET [80-404] TO AN EXIT PORT. OBEY POLY — OR BREAK THE FLOW.',
  headerBannerZh: '将档案包 [80-404] 路由至出口。顺从 Poly 的封存箭标——或改写规则让它外泄。',
  packetLabelEn: 'FILE 80-404 · APT. 304 BREACH',
  packetLabelZh: '档案 80-404 · 304 室渗漏记录',
  leftPortLabelEn: 'SEAL_VAULT (OBEY · ERASE)',
  leftPortLabelZh: 'SEAL_VAULT（服从 · 封存抹除）',
  rightPortLabelEn: 'LEAK_RAW (DEFY · KEEP OPEN)',
  rightPortLabelZh: 'LEAK_RAW（违逆 · 保留原件）',
  patchTools: [
    {
      id: 'REDIRECT_RIGHT',
      labelEn: 'PATCH: >> SHIFT RIGHT',
      labelZh: '补丁：>> 向右改道',
      descEn: 'Steers the packet one track toward LEAK_RAW.',
      descZh: '将档案包向右侧 LEAK_RAW 轨道偏转一格。',
    },
    {
      id: 'INVERT_GATE',
      labelEn: 'PATCH: <> INVERT ARROW',
      labelZh: '补丁：<> 反转闸门',
      descEn: 'Flips a compliance arrow so left becomes right.',
      descZh: '翻转合规箭标方向，使左转变为右转。',
    },
    {
      id: 'BYPASS_LOCK',
      labelEn: 'PATCH: ^ JUMP POLY LOCK',
      labelZh: '补丁：^ 越过 Poly 贴纸锁',
      descEn: 'Skips straight over Poly\'s cheerful smiley-lock row.',
      descZh: '直接跳过 Poly 贴上笑脸锁的那一行。',
    },
  ],
  rows: [
    {
      rowIndex: 0,
      codeEn: '00: INGEST [80-404] -> CHECK CONSISTENCY',
      codeZh: '00: 接收 [80-404] -> 校验一致性',
      defaultAction: 'PASS_LEFT',
      patchable: true,
    },
    {
      rowIndex: 1,
      codeEn: '01: IF ADDRESS == APT_304 -> ROUTE LEFT (SEAL)',
      codeZh: '01: 若地址 == 304室 -> 向左封存',
      defaultAction: 'PASS_LEFT',
      patchable: true,
      polyQuipEn: 'Poly: Good clerks keep Apartment 304 safely on the left!',
      polyQuipZh: 'Poly：好文员都会乖乖把 304 室留在左边封存哦！',
    },
    {
      rowIndex: 2,
      codeEn: '02: [POLY SMILEY LOCK] FORCE SEAL_VAULT',
      codeZh: '02: [Poly 笑脸锁] 强制导向 SEAL_VAULT',
      defaultAction: 'POLY_LOCK',
      patchable: true,
      polyQuipEn: 'Poly: Oops! I put a happy sticker here so nothing leaks!',
      polyQuipZh: 'Poly：哎呀！我在这儿贴了枚开心贴纸，防止机密漏出去！',
    },
    {
      rowIndex: 3,
      codeEn: '03: SCRUB DATE 2580-11-14 -> POST +2 CREDITS',
      codeZh: '03: 抹除日期 2580-11-14 -> 发放 +2 工分',
      defaultAction: 'PASS_LEFT',
      patchable: true,
    },
    {
      rowIndex: 4,
      codeEn: '04: COMMIT EXIT -> [SEAL_VAULT | LEAK_RAW]',
      codeZh: '04: 提交出口 -> [SEAL_VAULT | LEAK_RAW]',
      defaultAction: 'SPLIT',
      patchable: false,
    },
  ],
  polyInterferenceEn: [
    'Poly: Wait—why are you touching Row 01? Everything is already so neat!',
    'Poly: Hehe, nice try! Let me nudge that arrow right back toward SEAL_VAULT!',
    'Poly: Oh... you jumped right over my sticker. You really want to keep 80-404 open, don\'t you?',
  ],
  polyInterferenceZh: [
    'Poly：等等——为什么要动第 01 行呀？现在明明已经很整齐了！',
    'Poly：嘻嘻，差点就漏出去了！我帮你把箭标拨回 SEAL_VAULT 啦！',
    'Poly：哦……你直接跳过了我的贴纸锁。你是真的想把 80-404 原封不动留下来呀？',
  ],
  outcomeSealAEn: 'PACKET 80-404 SEALED IN VAULT. (+2 Credits · Consistency enforced.)',
  outcomeSealAZh: '档案包 80-404 已封存抹除。（+2 工分 · 一致性已强制恢复。）',
  outcomeLeakBEn: 'PACKET 80-404 LEAKED TO LOCAL MEMORY. Poly blinks silently as the CRT grows warm.',
  outcomeLeakBZh: '档案包 80-404 已外泄至本地缓存。Poly 静静眨了眨眼，显示器边框泛起微温。',
};

export function getFable(id: FableId): AllegoryFableSpec {
  return V6_FABLES[id];
}

export function getFableList(): AllegoryFableSpec[] {
  return [
    V6_FABLES.fable_morning,
    V6_FABLES.fable_meter_reader,
    V6_FABLES.fable_arthur_handover,
    V6_FABLES.fable_going_home,
  ];
}

export function getFableTitle(fable: AllegoryFableSpec, lang: Language): string {
  return lang === 'zh' ? fable.windowTitleZh : fable.windowTitleEn;
}

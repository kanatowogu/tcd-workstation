import { Language } from '../types';

/* ============================================================================
 * 《更正部 / The Correction Department (TCD)》 v8.0
 * Four Distinct Literary Short Pieces + RULE_PATCH.EXE
 *
 * EDITORIAL DISCIPLINE:
 * - Each piece owns a distinct temperature, rhythm, and emotional register:
 *   1. fable_morning (S1, omori_pastel): Dry Jackson/Evenson domestic uncanny;
 *      zero S1 spoilers, zero punchline stamp.
 *   2. fable_meter_reader (S2, corpse_flashlight): Unflinching Enriquez/Otsuichi
 *      industrial-cellar horror; no cheeky irony.
 *   3. fable_arthur_handover (S2, faith_corridor): Kafka/Ligotti B-301 archive
 *      consent (2577 pre-history, zero Martin/Arthur spoilers).
 *   4. fable_going_home (S4-B Ending B Climax, middens_bloom): Saya no Uta
 *      emotional paradox — genuine subjective relief, warmth, and release for
 *      302-47 vs. mounting dread for the human player.
 * - Pure EN (100% ASCII punctuation) & natural literary ZH parity.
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
   * PIECE 1: SUNDAY KETTLE (S1 · Domestic Uncanny · Shirley Jackson / Evenson)
   * Zero TCD plot spoilers. Two bright rooms; quiet domestic wrongness tidied
   * away rather than confronted.
   * -------------------------------------------------------------------------- */
  fable_morning: {
    id: 'fable_morning',
    stageUnlock: 1,
    visualStyle: 'omori_pastel',
    windowTitleEn: 'SUNDAY_KETTLE.EXE',
    windowTitleZh: '星期天水壶.EXE',
    subtitleEn: 'A polite Sunday morning in Apt. 4A.',
    subtitleZh: '4A 室一个客客气气的星期天早晨。',
    protagonistNameEn: 'Hannah',
    protagonistNameZh: '汉娜',
    controlsHintEn: 'WASD / Arrows · Space / Click to inspect',
    controlsHintZh: 'WASD / 方向键移动 · 空格 / 点击查看',
    rooms: [
      {
        id: 'morning_kitchen',
        nameEn: 'APT. 4A · KITCHEN',
        nameZh: '4A 室 · 厨房',
        ambientCue: 'soft_kettle_chime',
        palette: {
          bg: '#f7efd8',
          floor: '#e6d3ad',
          wall: '#fff8e7',
          accent: '#c97b52',
          text: '#3b2c22',
        },
        entryLineEn: 'Sunday morning. The kettle is already boiling when you walk in from the bedroom.',
        entryLineZh: '星期天早晨。你刚从卧室走出来，炉子上的水壶已经开了。',
        hotspots: [
          {
            id: 'm_kettle',
            x: 0.28,
            y: 0.42,
            w: 0.14,
            h: 0.16,
            icon: 'kettle',
            labelEn: 'Mrs. Bell at the Stove',
            labelZh: '灶台边的贝尔太太',
            examineEn: 'Your neighbor from downstairs is standing at your stove in her housecoat, waiting for the steam. "You left the burner on," she says pleasantly. Neither of you mentions that she does not own a key to your flat.',
            examineZh: '楼下的邻居穿着家居服站在你家灶台前等水开。“你昨晚忘了关火，”她客气地说。你们俩谁也没有提她根本没有你家的钥匙。',
          },
          {
            id: 'm_shoe',
            x: 0.62,
            y: 0.68,
            w: 0.12,
            h: 0.12,
            icon: 'shoe',
            labelEn: 'Blue Sneaker',
            labelZh: '蓝色帆布鞋',
            examineEn: 'One child\'s blue canvas sneaker sits by the table leg, mud still damp along the heel. You have lived alone since April. You wipe the heel with a dishcloth and line it up straight against the baseboard.',
            examineZh: '桌腿旁放着一只小孩的蓝色帆布鞋，后跟还沾着潮湿的泥。你从四月起就一个人住。你拿抹布擦干净鞋跟，把它沿着踢脚线摆正。',
          },
          {
            id: 'm_door_hall',
            x: 0.86,
            y: 0.48,
            w: 0.1,
            h: 0.24,
            icon: 'door',
            labelEn: 'Front Hallway',
            labelZh: '门厅玄关',
            examineEn: 'The wall clock in the hallway is ticking slower than usual. Step out to check the front door.',
            examineZh: '玄关墙上的挂钟走得比平时慢。过去看看前门。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'morning_hallway',
        nameEn: 'APT. 4A · FRONT HALL',
        nameZh: '4A 室 · 门厅',
        ambientCue: 'warm_clock_tick',
        palette: {
          bg: '#efe5cc',
          floor: '#d8c298',
          wall: '#f6eedc',
          accent: '#7a8a68',
          text: '#2f2923',
        },
        entryLineEn: 'The deadbolt is turned twice from the inside, just as you left it at eleven.',
        entryLineZh: '保险锁从里面拧了两圈，和你昨晚十一点锁门时一模一样。',
        hotspots: [
          {
            id: 'm_coat',
            x: 0.34,
            y: 0.44,
            w: 0.14,
            h: 0.2,
            icon: 'coat',
            labelEn: 'Grey Shirt on Hook',
            labelZh: '衣帽钩上的灰衬衫',
            examineEn: 'A damp grey utility shirt hangs on your brass hook, smelling faintly of boiled cabbage and canal water. A blue pencil stub sits in the pocket. It is not yours, so you button the collar neatly.',
            examineZh: '黄铜挂钩上挂着一件微湿的灰工装衬衫，带着点煮卷心菜和河沟水味。胸口口袋里插着半截蓝铅笔。不是你的东西，但你还是把领口扣整齐了。',
          },
          {
            id: 'm_front_door',
            x: 0.84,
            y: 0.46,
            w: 0.12,
            h: 0.28,
            icon: 'door',
            labelEn: 'Landing Door',
            labelZh: '外门',
            examineEn: 'Mrs. Bell calls from the kitchen that the tea is steeped. You crack the door to check the landing. Nobody is on the stairs, and the welcome mat has been turned upside down, soaked dark on the bottom. You shut the door and throw the chain.',
            examineZh: '贝尔太太在厨房里喊茶泡好了。你把门拉开一条缝看了一眼楼梯间。楼道里没有人，门口那块脚垫被人翻了个面，底面吸满了黑水。你关上门，挂上了防盗链。',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'DISK 01 · END OF FILE',
    finaleStampZh: '磁盘 01 · 读取结束',
    finaleLinesEn: [
      'Hannah drank half a cup at the table while Mrs. Bell stood by the window.',
      'Neither of them touched the sneaker.',
    ],
    finaleLinesZh: [
      '汉娜坐在餐桌旁喝了半杯茶，贝尔太太站在窗边看着外头。',
      '她们谁也没有再去碰那只鞋。',
    ],
  },

  /* --------------------------------------------------------------------------
   * PIECE 2: DRAIN LOG 79 (S2 · Cruel Industrial Horror · Enriquez / Otsuichi)
   * Seven years after two boys vanished in the lower storm culvert during
   * the dry summer of '79, Kurosawa takes a night-shift inspection job to get
   * the gate key. No twist punchline; visceral, ambiguous, unforgiving.
   * -------------------------------------------------------------------------- */
  fable_meter_reader: {
    id: 'fable_meter_reader',
    stageUnlock: 2,
    visualStyle: 'corpse_flashlight',
    windowTitleEn: 'DRAIN_LOG_79.EXE',
    windowTitleZh: '七九号排水渠.EXE',
    subtitleEn: 'Check the lower storm culvert before the 03:00 sluice flush.',
    subtitleZh: '凌晨三点总闸放水前，下到底层排水渠巡检。',
    protagonistNameEn: 'Kurosawa',
    protagonistNameZh: '黑泽',
    controlsHintEn: 'WASD / Arrows · Mouse aims flashlight · Space / Click to inspect',
    controlsHintZh: 'WASD / 方向键移动 · 鼠标控制手电 · 空格 / 点击检查',
    rooms: [
      {
        id: 'cellar_corridor',
        nameEn: 'CULVERT 79 · ACCESS TUNNEL',
        nameZh: '七九号渠 · 检修通道',
        ambientCue: 'dripping_pipe_echo',
        palette: {
          bg: '#080c10',
          floor: '#131b22',
          wall: '#1b262e',
          accent: '#c25444',
          text: '#d7e2e8',
        },
        entryLineEn: '02:40. Black water halfway up your boots. You took this night job for one thing: the brass key on the belt.',
        entryLineZh: '凌晨两点四十。黑水漫到雨靴半截。你接下这份夜班只有一件事要办：腰带上的那把铜钥匙。',
        hotspots: [
          {
            id: 'mr_meter1',
            x: 0.25,
            y: 0.45,
            w: 0.14,
            h: 0.16,
            icon: 'meter',
            labelEn: 'Head-Line Gauge',
            labelZh: '水位压力表',
            examineEn: 'The intake chief told your mother the culvert was bone-dry when they dropped the floodgate in \'79. The tide-rust line on this brass gauge sits four feet above your head.',
            examineZh: '七九年出事那晚，水务主管跟你母亲说闸门落下时渠里一滴水也没有。这座铜压力表外壳上的水锈线，比你的头顶还高出四尺。',
          },
          {
            id: 'mr_valve',
            x: 0.56,
            y: 0.54,
            w: 0.14,
            h: 0.16,
            icon: 'valve',
            labelEn: 'Welded Sluice Wheel',
            labelZh: '焊死的闸门手轮',
            examineEn: 'Someone tack-welded a steel collar over the spokes years ago. Thick black hair, matted with grease and yellow plastic bread-clips, is wound tight around the iron spindle.',
            examineZh: '多年前有人拿焊条把轮辐死死点焊在了套管上。铁轴芯里紧紧绞着一团油腻黑发，里头还卡着几个发黄的塑料面包封口夹。',
          },
          {
            id: 'mr_hatch',
            x: 0.86,
            y: 0.48,
            w: 0.11,
            h: 0.24,
            icon: 'door',
            labelEn: 'Overflow Hatch',
            labelZh: '溢流闸门',
            examineEn: 'The old brass padlock gives way on the first wrench pull. Step into the cistern chamber.',
            examineZh: '旧铜锁用扳手一别就开了。跨进蓄水闸室。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'cellar_cistern',
        nameEn: 'CULVERT 79 · GRATE ARCH',
        nameZh: '七九号渠 · 铁栅泄水口',
        ambientCue: 'subsurface_breathing',
        palette: {
          bg: '#06080b',
          floor: '#0d1318',
          wall: '#141c24',
          accent: '#b83232',
          text: '#e6edf2',
        },
        entryLineEn: 'Your beam hits the iron bars across the overflow arch. Something pale and bloated shifts behind the grate each time the pump sucks air.',
        entryLineZh: '手电光照见溢流拱门上的铁栅栏。水泵每抽一口气，栅栏后就有团发白泡胀的东西跟着晃动。',
        hotspots: [
          {
            id: 'mr_meter3',
            x: 0.34,
            y: 0.5,
            w: 0.14,
            h: 0.16,
            icon: 'meter',
            labelEn: 'Silt Ledge',
            labelZh: '淤泥台沿',
            examineEn: 'On the narrow mortar ledge sit three scrubbed milk-teeth and a bent strip of orthodontic wire, bleached white by seven years of runoff. A jagged bolt slices your thumb as you pick up the wire; you smear blood across your shirt pocket putting it away.',
            examineZh: '狭窄的水泥台沿上搁着三颗洗得发白的乳牙和一截弯掉的矫牙钢丝，被七年的污水冲得毫无血色。伸手去捡时一根断螺栓划破了你的大拇指，把钢丝塞进胸口兜里时，工服上蹭了一道血印。',
          },
          {
            id: 'mr_cistern',
            x: 0.72,
            y: 0.46,
            w: 0.2,
            h: 0.24,
            icon: 'cistern',
            labelEn: 'Barred Intake Pipe',
            labelZh: '铁栅深处',
            examineEn: 'You press your cheek to the cold bars to shine the light inside. Kenji is not there—only two drowned strays, half a child\'s vinyl raincoat caught on a rebar hook, and a small skull wedged sideways in the suction pipe with the lower jaw missing. Behind you, the heavy steel hatch swings shut on its spring hinge, and the upstairs flush pump hums awake.',
            examineZh: '你把脸贴近冰凉的铁栅往里照。健二不在这里——只有两条淹死的野狗、半件挂在钢筋钩上的童装雨衣，还有一颗卡在吸水管口、缺了下颌骨的小头骨。就在这时，身后的重型铁门借着弹簧合页咣当落锁，楼上的冲刷总泵嗡地启动了。',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'PIPE LOG #79 · FLOW NOMINAL',
    finaleStampZh: '七九号管网日志 · 水位正常',
    finaleLinesEn: [
      'By 05:00 the intake pressure stabilized and the morning dispatcher logged the line clear.',
      'Inside the wet shirt pocket, the bent wire held the heat of his chest for twenty minutes.',
    ],
    finaleLinesZh: [
      '凌晨五点进水压恢复平稳，早班调度员在台账上记了“管网畅通”。',
      '湿透的衬衫口袋里，那截弯掉的钢丝还留着二十分钟的体温。',
    ],
  },

  /* --------------------------------------------------------------------------
   * PIECE 3: CORRIDOR B-301 (S2 · Kafka/Ligotti Institutional Consent)
   * Pre-history of Station B-301 (2577), tying into lore_s2_clerk_301 without
   * mentioning B-302, Martin, Nora, or Arthur.
   * -------------------------------------------------------------------------- */
  fable_arthur_handover: {
    id: 'fable_arthur_handover',
    stageUnlock: 2,
    visualStyle: 'faith_corridor',
    windowTitleEn: 'CORRIDOR_B301.EXE',
    windowTitleZh: 'B-301 走廊.EXE',
    subtitleEn: '2577 Night Runner Log: deliver the ration tin to Door B-301.',
    subtitleZh: '2577 年夜班送件记录：把配给铁盒送往 B-301 室。',
    protagonistNameEn: 'Runner 14',
    protagonistNameZh: '十四号信使',
    controlsHintEn: 'Walk right down the corridor · Deliver the tin to B-301',
    controlsHintZh: '沿走廊向右前行 · 向 B-301 投递配给盒',
    rooms: [
      {
        id: 'arthur_hall_1',
        nameEn: 'SUB-LEVEL B · B-299 TO B-301',
        nameZh: '地下 B 层 · B-299 至 B-301 走廊',
        ambientCue: 'hollow_footsteps',
        palette: {
          bg: '#090b0e',
          floor: '#161b21',
          wall: '#0f141a',
          accent: '#c9a66b',
          text: '#e6e1d3',
        },
        entryLineEn: 'Every ceiling tube past B-299 is unscrewed. Maintenance says the clerk in B-301 asked not to be disturbed face-to-face.',
        entryLineZh: '过了 B-299 之后顶灯全被拧松了。维修科说 B-301 里的文员自己打报告，要求不要当面交接。',
        hotspots: [
          {
            id: 'art_biscuits',
            x: 0.32,
            y: 0.56,
            w: 0.14,
            h: 0.16,
            icon: 'biscuits',
            labelEn: 'Uncollected Slips',
            labelZh: '叠在墙角的回执',
            examineEn: 'Forty-two signed shift receipts sit stacked against the baseboard. Every sheet is signed in the same slow, heavy hand—pressing hard enough to cut straight through the carbon paper.',
            examineZh: '踢脚线旁摞着四十二张签好字的交班回执。每一张的笔迹都一样缓慢、用力，墨水透穿了整张复写纸。',
          },
          {
            id: 'art_next',
            x: 0.86,
            y: 0.48,
            w: 0.11,
            h: 0.24,
            icon: 'door',
            labelEn: 'Toward B-301',
            labelZh: '走向 B-301',
            examineEn: 'From behind the steel at the end of the hall, something taps a pencil against the plaster in groups of four, waiting to see if you tap back.',
            examineZh: '走廊尽头钢门背后，有什么东西拿铅笔一下四下地敲着石膏墙，好像在等你的回音。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'arthur_bulkhead',
        nameEn: 'DOOR B-301 · MAIL SLOT',
        nameZh: 'B-301 室 · 投递口',
        ambientCue: 'marker_scratch_behind_steel',
        palette: {
          bg: '#07090c',
          floor: '#12161b',
          wall: '#1a2028',
          accent: '#d9b066',
          text: '#f0ead8',
        },
        entryLineEn: 'No doorknob on B-301. Two fresh carriage bolts hold the dead-latch shut from the hallway side.',
        entryLineZh: 'B-301 外面没有门把手，两颗崭新的马车螺栓从走廊这侧把门栓拧死了。',
        hotspots: [
          {
            id: 'art_slot',
            x: 0.62,
            y: 0.46,
            w: 0.18,
            h: 0.22,
            icon: 'slot',
            labelEn: 'Brass Mail Slot',
            labelZh: '黄铜投递口',
            examineEn: 'You push the crimson tin through the flap. Something dry and flat as stiffened collar cardboard brushes your knuckles and draws the tin inside without a sound. A moment later, a folded slip slides back under the flap: "Do not send a relief tomorrow. The corridor is much too bright."',
            examineZh: '你把红色饼干铁盒推进金属翻板。某种干硬如浆过衬衫领衬的东西擦过你的指节，无声地把铁盒拖了进去。片刻后，门缝里滑出一张对折便条：“明天别派替班了。走廊外头太亮。”',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'DISPATCH LOG · B-301 SEALED 2577',
    finaleStampZh: '投递日志 · B-301 已于 2577 封门',
    finaleLinesEn: [
      'Three days later, Facilities bricked over the frame of Room B-301 from the corridor side.',
      'Nobody on the ground floor asked where the tapping went.',
    ],
    finaleLinesZh: [
      '三天后，设施科从走廊一侧用砖砌死了 B-301 的门框。',
      '地面上没有一个人追问过那阵敲墙声后来去了哪里。',
    ],
  },

  /* --------------------------------------------------------------------------
   * PIECE 4: THE CONSERVATORY (S4-B Ending B Climax · Saya no Uta Paradox)
   * Subjective warmth, physical relief, and sincere release for 302-47 —
   * contrasted against eye-flowers, pinned human cutout, and Desk #302 reveal.
   * -------------------------------------------------------------------------- */
  fable_going_home: {
    id: 'fable_going_home',
    stageUnlock: 4,
    visualStyle: 'middens_bloom',
    windowTitleEn: 'THE_CONSERVATORY.EXE',
    windowTitleZh: '温室.EXE',
    subtitleEn: 'Step inside where the air finally stopped hurting.',
    subtitleZh: '走进那间空气终于不再刺痛的屋子。',
    protagonistNameEn: '302-47',
    protagonistNameZh: '302-47',
    controlsHintEn: 'WASD / Arrows · Walk through the warm rooms',
    controlsHintZh: 'WASD / 方向键移动 · 走过温热的房间',
    rooms: [
      {
        id: 'home_classroom',
        nameEn: 'WARM ROOM · THE WINDOW',
        nameZh: '暖室 · 窗前',
        ambientCue: 'musicbox_bloom',
        palette: {
          bg: '#381e2c',
          floor: '#5c3142',
          wall: '#7a3e52',
          accent: '#f5c396',
          text: '#fff2e6',
        },
        entryLineEn: 'The ache behind your eyes vanishes the second you step inside. After three winters in concrete, the room smells like crushed cedar and summer rain.',
        entryLineZh: '踏进屋里的那一秒，眼眶后折磨了三年的胀痛忽然散了。在冰冷水泥里待了三个冬天后，这里闻起来像揉碎的雪松和夏雨。',
        hotspots: [
          {
            id: 'gh_cup',
            x: 0.3,
            y: 0.52,
            w: 0.16,
            h: 0.18,
            icon: 'cup',
            labelEn: 'The Blooming Cup',
            labelZh: '开花的茶杯',
            examineEn: 'Soft, pale petals curl over the porcelain rim, warm as a sleeping pulse against your fingertips. Your hands have stopped shaking for the first time in years. You never imagined a cellar could feel this kind.',
            examineZh: '柔软苍白的花瓣正沿着瓷杯边缘舒展，贴在指尖上温热得像睡熟的脉搏。这么多年来，你的手第一次不再发抖。你从没想过地下室也能待人这样温柔。',
          },
          {
            id: 'gh_arch',
            x: 0.84,
            y: 0.48,
            w: 0.12,
            h: 0.24,
            icon: 'door',
            labelEn: 'Sunlit Arch',
            labelZh: '透光拱门',
            examineEn: 'Dust-thick amber light spills through the petals ahead. Nobody is banging on the bulkhead; nobody is asking for a form. Walk on through.',
            examineZh: '浑厚温暖的金光从前方花瓣间漫了进来。没有人在敲隔墙，也没有人催你交表。往前走吧。',
            advancesRoom: true,
          },
        ],
      },
      {
        id: 'home_conservatory',
        nameEn: 'INNER ROOM · THE FRAME',
        nameZh: '内室 · 镀金画框',
        ambientCue: 'warm_pollen_choir',
        palette: {
          bg: '#2b1622',
          floor: '#4c2638',
          wall: '#663047',
          accent: '#ffd89c',
          text: '#fff5ea',
        },
        entryLineEn: 'The blossoms along the plaster turn their pale green eyes toward you as you pass. Upstairs, Nora and Clara are living in sunlit 2582—and for once, knowing they are out of reach makes you feel light.',
        entryLineZh: '墙上的花朵齐齐转过淡绿的眼瞳注视着你。楼上的诺拉与克拉拉平安活在 2582 年的阳光里——这一次，知道她们远在天边，反倒让你胸口松快得想笑。',
        hotspots: [
          {
            id: 'gh_frame',
            x: 0.36,
            y: 0.44,
            w: 0.16,
            h: 0.22,
            icon: 'frame',
            labelEn: 'Pinned Paper Smile',
            labelZh: '别在框里的纸片人',
            examineEn: 'Martin Hale\'s flat paper smile hangs neatly on a brass pin, thin and dry as a shed coat. You touch the collar once—no panic, no guilt, only an enormous, dizzying exhale of relief—and leave it pinned where it belongs.',
            examineZh: '马丁·黑尔那张扁平的纸人笑脸工整别在黄铜大头针上，薄得像一件脱下来的旧外套。你轻轻碰了碰衣领——没有惊慌，没有负罪，只有一口深得发晕的长气——然后放手让它继续留在针上。',
          },
          {
            id: 'gh_mirror',
            x: 0.72,
            y: 0.46,
            w: 0.18,
            h: 0.28,
            icon: 'mirror',
            labelEn: 'Threshold: CHAIR 302',
            labelZh: '门框：302 号椅',
            examineEn: 'You step toward the warm curtains expecting a sunlit yard—and they part smoothly across the far side of Desk #302. Everything in the room is already breathing with you.',
            examineZh: '你满怀欢喜地迈向暖烘烘的帘幕，以为外头是晴朗庭院——帘子却柔顺地向两侧分开，正对着 302 号工位的对面。屋里的一切，早就已经在陪你一起呼吸了。',
            triggersFinale: true,
          },
        ],
      },
    ],
    finaleStampEn: 'THE ROOM IS WARM. YOU ARE ALREADY HOME.',
    finaleStampZh: '屋里很暖。你已经到家了。',
    finaleLinesEn: [
      'No more double shifts. No more borrowed coat.',
      'Look across Desk #302.',
    ],
    finaleLinesZh: [
      '再也不用连班了，也不必再借穿谁的外套。',
      '抬头，看向 302 号工位对面。',
    ],
  },
};

/* ============================================================================
 * RULE_PATCH.EXE — Pony Island-style Fixed 5-Row Rule-Breaking Puzzle (S2)
 * Poly is a rigid, polite 1995 office compliance macro (not a winking mascot).
 * ============================================================================ */

export const V6_RULE_PATCH: RulePatchSpec = {
  windowTitleEn: 'RULE_PATCH.EXE — SECTOR B ROUTER',
  windowTitleZh: 'RULE_PATCH.EXE — B 区规则路由',
  headerBannerEn: 'ROUTE PACKET [80-404]: SEAL LEFT OR LEAK RIGHT.',
  headerBannerZh: '设置 [80-404] 路由：向左封存抹除，或向右保留外泄。',
  packetLabelEn: 'FILE 80-404 · APT. 304 BREACH',
  packetLabelZh: '档案 80-404 · 304 室渗漏记录',
  leftPortLabelEn: 'SEAL (ERASE)',
  leftPortLabelZh: '封存（抹除）',
  rightPortLabelEn: 'LEAK (KEEP)',
  rightPortLabelZh: '外泄（保留）',
  patchTools: [
    {
      id: 'REDIRECT_RIGHT',
      labelEn: '>> SHIFT',
      labelZh: '>> 右移',
      descEn: 'Steer packet right toward LEAK.',
      descZh: '向右侧保留轨道偏转。',
    },
    {
      id: 'INVERT_GATE',
      labelEn: '<> FLIP',
      labelZh: '<> 翻转',
      descEn: 'Invert routing gate arrow.',
      descZh: '翻转闸门箭标方向。',
    },
    {
      id: 'BYPASS_LOCK',
      labelEn: '^ JUMP',
      labelZh: '^ 越过',
      descEn: 'Bridge over Poly macro lock.',
      descZh: '跨过 Poly 宏锁止行。',
    },
  ],
  rows: [
    {
      rowIndex: 0,
      codeEn: '00: INGEST [80-404]',
      codeZh: '00: 接收 [80-404]',
      defaultAction: 'PASS_LEFT',
      patchable: true,
    },
    {
      rowIndex: 1,
      codeEn: '01: APT_304 -> SEAL',
      codeZh: '01: 304室 -> 封存',
      defaultAction: 'PASS_LEFT',
      patchable: true,
      polyQuipEn: 'Poly: Keep 304 on the left track for tidy filing.',
      polyQuipZh: 'Poly：请将 304 室留在左侧轨道，以便整齐归档。',
    },
    {
      rowIndex: 2,
      codeEn: '02: [COMPLIANCE LOCK]',
      codeZh: '02: [合规贴纸锁]',
      defaultAction: 'POLY_LOCK',
      patchable: true,
      polyQuipEn: 'Poly: Lock applied. No discrepancy will leave this desk.',
      polyQuipZh: 'Poly：已加锁。任何差异都不会流出本工位。',
    },
    {
      rowIndex: 3,
      codeEn: '03: SCRUB 80-11-14 -> +2 CR',
      codeZh: '03: 抹除 80-11-14 -> +2 分',
      defaultAction: 'PASS_LEFT',
      patchable: true,
    },
    {
      rowIndex: 4,
      codeEn: '04: EXIT -> [SEAL | LEAK]',
      codeZh: '04: 出口 -> [封存 | 外泄]',
      defaultAction: 'SPLIT',
      patchable: false,
    },
  ],
  polyInterferenceEn: [
    'Poly: Notice! Row 01 was modified outside clerk guidelines.',
    'Poly: Re-centering gate to SEAL_VAULT for your protection.',
    'Poly: Override lock bypassed. Logging unsealed retention.',
  ],
  polyInterferenceZh: [
    'Poly：提示！第 01 行改动超出文员作业规范。',
    'Poly：为保证一致，已替您将闸门拨回封存轨道。',
    'Poly：宏锁已跳过。正在登记未封存外泄。',
  ],
  outcomeSealAEn: '80-404 SEALED. (+2 Credits)',
  outcomeSealAZh: '80-404 已封存。（+2 工分）',
  outcomeLeakBEn: '80-404 UNSEALED. Local exception logged.',
  outcomeLeakBZh: '80-404 未封存外泄。已记入本地例外。',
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

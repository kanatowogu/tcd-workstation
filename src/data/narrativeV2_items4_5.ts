import { EndingARedactId, Language, PropId } from '../types';

/* ============================================================================
 * TCD 叙事资产：桌面 4 处实物三阶段动态台词 & 阶段四离职博弈与双结局台词
 * 字幕规范：所有底部字幕短句控制在 中文 <= 32 字 / 英文 <= 16 words
 * ============================================================================ */

export type V2PropId = PropId | 'polaroid';

export interface ThreeStagePropNarrative {
  id: V2PropId;
  title: string;
  shortLabel: string;
  code: string;
  phase1_routine: {
    description: string;
    subtitleLines: string[];
  };
  phase2_doubt: {
    description: string;
    subtitle: string;
  };
  phase3_disco: {
    corruptedSourceTag: string;
    description: string;
    subtitleLines: string[];
  };
}

export interface ResignationCorpus {
  stage0_mundane: string[];
  stage1_deflection: string[];
  stage2_viscous: string[];
  longPressButtonIdle: string;
  longPressStages: {
    pct25: string;
    pct55: string;
    pct75_rebound: string;
  };
  systemRejection: string;
  protagonistRealization: string;
  proceedToFinalButton: string;
}

export interface EndingABranchData {
  branchName: string;
  branchSubtitle: string;
  instruction: string;
  activeRedactionLines: {
    id: EndingARedactId;
    text: string;
    onRedactLightCue: string;
    onRedactSubtitle: string;
  }[];
  systemHeader: string;
  finalMonologue: string;
  finalSubtitle: string;
  newFilePrompt: string;
  epilogueNote: string;
  replayButton: string;
}

export interface EndingBBranchData {
  branchName: string;
  branchSubtitle: string;
  systemHeader: string;
  uiPeelDescription: string;
  rawMatrixLines: string[];
  finalMonologue: string;
  finalSubtitle: string;
  statusFooter: string;
  replayButton: string;
}

export interface ExpandedItem4And5Assets {
  asset4_props: ThreeStagePropNarrative[];
  asset5_resignation: ResignationCorpus;
  asset6_endings: {
    choiceLead: string;
    endingA: EndingABranchData;
    endingB: EndingBBranchData;
  };
}

export const EXPANDED_SCRIPT_ITEMS_4_5: Record<Language, ExpandedItem4And5Assets> = {
  zh: {
    asset4_props: [
      {
        id: 'prop_glass',
        title: '后上方磨砂隔断玻璃',
        shortLabel: '磨砂玻璃',
        code: '实体-01',
        phase1_routine: {
          description:
            '竖纹磨砂玻璃将值班位与外侧检修走道隔开，玻璃蒙着一层地下室特有的水汽。',
          subtitleLines: [
            '隔断玻璃起了层薄雾，地下室一到半夜总是这么潮。',
            '外头走道静悄悄的，暖气管总算通了热气。',
          ],
        },
        phase2_doubt: {
          description:
            '竖纹玻璃右下角有一道细小的灰尘划痕，外侧通道没有任何走动声。',
          subtitle: 'B-2 货梯停运之后，整条外侧走廊就再没见过人影。',
        },
        phase3_disco: {
          corruptedSourceTag: '空间索引 · 隔断外侧：封堵',
          description:
            '磨砂玻璃斜裂到底部卡槽，外侧只有封死的混凝土隔舱墙与生锈的蒸汽管。',
          subtitleLines: [
            '裂纹后面没有通道，只有从一层外侧封死的水泥墙。',
            '这三年压根没人下过地下 B 区。',
          ],
        },
      },
      {
        id: 'prop_lunchbox',
        title: '铝制便当盒',
        shortLabel: '铝制便当盒',
        code: '实体-02',
        phase1_routine: {
          description:
            '一只磕掉漆皮的铝制餐盒，里头垫着蜡纸，装着早上出门前带的全麦茶点。',
          subtitleLines: [
            '先清完手头这两份台账，再把夜宵垫一垫。',
            '桌角那两包「小芦苇」饼干够顶到天亮了。',
          ],
        },
        phase2_doubt: {
          description:
            '铝盒内侧压着一层受潮发灰的碎屑，带着地下室陈年硬纸板的味道。',
          subtitle: '箱底的蜡纸袋印着 2580-10……整整三年前的批次。',
        },
        phase3_disco: {
          corruptedSourceTag: '配给留存 · 2580 报废批号',
          description:
            '生锈的铝盒里没有食物，只有受潮结块的陈年饼干碎渣与几张撕开的 Quiet-Tab 47 锡箔空板。',
          subtitleLines: [
            '全是三年前的陈年碎渣和撕空的镇定剂锡箔。',
            '配给科从来没有往楼下送过新鲜吃食。',
          ],
        },
      },
      {
        id: 'prop_mug',
        title: '带茶渍的陶瓷马克杯',
        shortLabel: '陶瓷马克杯',
        code: '实体-03',
        phase1_routine: {
          description:
            '一只白瓷马克杯，杯口内壁圈着一圈深褐色的咖啡渍，半杯黑咖啡还温着。',
          subtitleLines: [
            '苦了点，不过夜班下半场全靠它顶着眼皮。',
            '杯底好像沉了点咖啡渣，喝完记得涮一下。',
          ],
        },
        phase2_doubt: {
          description:
            '杯壁摸起来微凉，液面在灯下显得有些浑浊，杯底沉着一层灰白药粉。',
          subtitle: '那不是咖啡渣。是「猫猫牌」铁罐里倒出来的白色药粉。',
        },
        phase3_disco: {
          corruptedSourceTag: '药物沉降 · 302-47 处方',
          description:
            '冷透的褐红色药液底下沉着厚厚一层未化开的口服安定粉渣，杯沿沾着一道黑墨水指印。',
          subtitleLines: [
            '冷透的药渣底下压着一圈黑墨水指印。',
            '我这三年喝下去的，全是为了稳住桌前画杠的手。',
          ],
        },
      },
      {
        id: 'polaroid',
        title: '贴屏家庭照片',
        shortLabel: '家庭照片',
        code: '实体-04',
        phase1_routine: {
          description:
            '一张用胶带轻贴在桌边的 2582 年客厅合影。诺拉穿着燕麦色开衫，克拉拉扎着米白发圈。',
          subtitleLines: [
            '等七点半交了班，回家时克拉拉大概已经醒了。',
            '胶带边角有点翘起来了，抽空换两条新的粘牢。',
          ],
        },
        phase2_doubt: {
          description:
            '仔细看，炭灰毛衣男人的眼睛与嘴巴上涂着两道与桌面马克笔同宽的乌黑油漆。',
          subtitle: '眼嘴上那两道黑漆……是什么时候抹上去的？',
        },
        phase3_disco: {
          corruptedSourceTag: '冲印核验 · LAB-2582',
          description:
            '2582 年的原底片里只有诺拉和克拉拉。左边那名站立男性系依据 2580 年前的证件照后期合成。',
          subtitleLines: [
            '2582 年的底片里本来只有她们母女俩。',
            '站在旁边的那个男人，早在 2580 年就留在蓄水池里了。',
          ],
        },
      },
    ],

    asset5_resignation: {
      stage0_mundane: [
        '现在离职就拿不到季末夜班津贴了，再忍忍把本月做完。',
        '外头冬天冷得要命，地下室好歹暖气管通着。',
        '手头才清了两份表就走人，主管明天准得扣我半星绩效。',
      ],
      stage1_deflection: [
        '亚瑟明早还要来接班呢，我不能半途丢下搭档先撤。',
        '桌上的核销表还没清完，值完这班再回家看克拉拉。',
        '那张合影贴得好好的，我总得留在这儿把今天份的文字更正完。',
      ],
      stage2_viscous: [
        '离职？可我的手指已经握在马克笔杆上松不开了。',
        '如果我离开这把椅子，谁去替我把西区 4 栋的记录按住？',
        '纸页贴在袖口里又干又硬，我实在想不出外面有什么地方好去。',
      ],

      longPressButtonIdle: '长按申请离职与自我注销',
      longPressStages: {
        pct25: '正在检索工位 302 人事离职权限……',
        pct55: '警告：302-47 号单人封存留置协议尚在有效期内。',
        pct75_rebound: '别松手——只要按住这一页，楼上的水管就一直清亮。',
      },
      systemRejection:
        '注销申请驳回：单人封存工位 302-47 无法由内部解除留置。请复核桌面留置复核表。',
      protagonistRealization:
        '等等……我为什么要按这个按钮？诺拉和克拉拉还住在楼上。只要我继续坐在这盏台灯底下画黑杠，304 室的自来水就会一直清亮。',
      proceedToFinalButton: '进入最终归档裁决协议',
    },

    asset6_endings: {
      choiceLead:
        '302 号终端监测到不可逆的索引分歧。请选择第 3 号铁皮柜内现存记录的最终归档方式：',

      endingA: {
        branchName: '协议甲｜抹除异常 · 维持常规记录（《完美记录》）',
        branchSubtitle: '逐行点击涂黑以下三份底层真相，恢复 302 号工位标准作业秩序',
        instruction: '操作要求：请操作员亲手点击涂黑下方 3 条临床与工程真相记录。',
        activeRedactionLines: [
          {
            id: 'endA_1',
            text: '临床诊断档案 302：确认长期处于重度解离性精神障碍及孤立性家庭投射妄想状态。',
            onRedactLightCue: '品红迪斯科灯束熄灭；炭灰监视器抖动的扫描线恢复平稳。',
            onRedactSubtitle: '诊断表打错了工号吧。我每个月心理体检都合格。',
          },
          {
            id: 'endA_2',
            text: '工程封存记录：地下 B 区已于三年前（2580年11月14日）因坍塌风险彻底断水断电并焊死入口。',
            onRedactLightCue: '冷青迪斯科灯束熄灭；系统右上角“合并索引点”标签恢复为“档案员 302”。',
            onRedactSubtitle: '无稽之谈。要真断水断电，我刚才喝的热咖啡哪来的？',
          },
          {
            id: 'endA_3',
            text: '失联人员结案卷宗：209 号（亚瑟）与丙-14（林恩）失踪前最后目击地点均为 302 号工位及 3 号柜。',
            onRedactLightCue: '琥珀迪斯科灯束彻底熄灭；头顶暖白吸顶灯重新亮起，照片退回柔和褪色拍立得。',
            onRedactSubtitle: '他们只是调去三楼和一楼了。现在全清净了。',
          },
        ],
        systemHeader: '全部异常索引已规范化清除。认知滤镜恢复率：100%。',
        finalMonologue:
          '呼……今晚这堆打字错漏可真够乱的。好在全都改顺了。妻子的炖肉吃完了，明天带点水果回来吧。不过说起来……隔壁 209 号工位空荡荡的，那里以前有坐过人吗？',
        finalSubtitle: '呼，错别字全改完了。奇怪……隔壁 209 以前坐过人吗？',
        newFilePrompt: '收到新派发卷宗：83-1115（第 1,096 天）。请开始常规脱敏作业。',
        epilogueNote:
          '（无论 302 号是一名借涂黑掩埋血腥罪行的解离症文员，还是正在重置人类伪装的信息异常——此刻档案已洁白无瑕，而正是你亲手替他扣上了第 3 号柜的锁。）',
        replayButton: '开启下一班次（重回第一天）',
      },

      endingB: {
        branchName: '协议乙｜保留矛盾 · 重构档案母体（《最后的见证》）',
        branchSubtitle: '拒绝涂黑，剥离日常办公界面表皮，直面 3 号铁皮柜底层索引',
        systemHeader: '规范化协议已中止。办公界面表皮已解除挂载。',
        uiPeelDescription:
          '炭灰监视器上原本工整的窗口边框、滚动条与行政表格线像受潮的墙皮一样向下剥落，露出纯黑底色下密密麻麻、由重叠编号与纸纤维纹理织成的裸露索引树。品红与冷青两束彩灯定格在静止的桌面。',
        rawMatrixLines: [
          '索引根节点 · 3号柜归并体（状态：恒温 · 已装订）',
          '├── 节点 01（父亲）：操作员 302（原工位已报废 1,095 日）',
          '├── 节点 02（母亲）：保洁组 丙-14 林恩（胸牌与围裙纤维已归并）',
          '├── 节点 03（女儿）：失踪案卷 04号（证件照已贴合）',
          '├── 节点 04（挚友）：档案员 209 亚瑟（塑料工牌齿痕匹配完毕）',
          '└── 节点 05（预留空位）：当前审阅终端操作员 —— 等待订书机压合',
        ],
        finalMonologue:
          '谢谢你没有再拿黑墨水划掉我们。父亲、母亲、女儿，还有最好的朋友亚瑟——我们四个人的名字终于压在同一张纸上了。铁皮柜里其实很暖和，一点也不潮。告诉我，坐在屏幕外面的同事……要我用那把带笑脸贴纸的红订书机，把你的名字也钉在照片旁边吗？',
        finalSubtitle: '柜子里一点也不冷。屏幕外的同事，要把你的名字也钉上去吗？',
        statusFooter: '终端状态：等待新任档案员入职',
        replayButton: '开启下一班次（重回第一天）',
      },
    },
  },

  en: {
    asset4_props: [
      {
        id: 'prop_glass',
        title: 'Ribbed Frosted Partition',
        shortLabel: 'Partition Glass',
        code: 'PROP-01',
        phase1_routine: {
          description:
            'Ribbed frosted glass separating Workstation #302 from the outer service corridor, beaded with basement condensation.',
          subtitleLines: [
            'Glass is fogged up again. Basement winters always stay this damp.',
            'Corridor outside is dead quiet. At least the north radiator is ticking.',
          ],
        },
        phase2_doubt: {
          description:
            'A faint dust scratch cuts across the lower corner of the ribbed pane. Not a single footstep sounds beyond it.',
          subtitle: 'Since the B-2 freight lift went out of service, nobody walks past this partition.',
        },
        phase3_disco: {
          corruptedSourceTag: 'SPACE INDEX · OUTER BULKHEAD: SEALED',
          description:
            'A jagged crack runs down to the frame latch; behind it sits only the sealed Level-1 concrete bulkhead and cold steam pipe.',
          subtitleLines: [
            'Nothing behind the crack except concrete sealed from Level 1.',
            'No human clerk has walked down into Sector B in three years.',
          ],
        },
      },
      {
        id: 'prop_lunchbox',
        title: 'Aluminum Tin Lunchbox',
        shortLabel: 'Tin Lunchbox',
        code: 'PROP-02',
        phase1_routine: {
          description:
            'A dented tin lunchbox lined with wax paper, holding dry tea biscuits packed for the night shift.',
          subtitleLines: [
            'Two more folders to clear, then I will finish the rest of the biscuits.',
            'Two sleeves of Little Reed by the monitor should last until morning.',
          ],
        },
        phase2_doubt: {
          description:
            'Damp gray crumbs coat the bottom of the tin, smelling faintly of wet cellar cardboard.',
          subtitle: 'The wax sleeve seam reads PACKED 2580-10... three years out of date.',
        },
        phase3_disco: {
          corruptedSourceTag: 'RATION LOG · 2580 CONDEMNED STOCK',
          description:
            'Inside the rusted tin sit damp gray crumbs beside torn foil strips stamped QT-47.',
          subtitleLines: [
            'Three-year-old condemned crumbs and empty Quiet-Tab 47 blister strips.',
            'Supply has not sent fresh rations down here since November 2580.',
          ],
        },
      },
      {
        id: 'prop_mug',
        title: 'Stained Ceramic Mug',
        shortLabel: 'Coffee Mug',
        code: 'PROP-03',
        phase1_routine: {
          description:
            'A white ceramic cup ringed inside with old brown coffee stains. Half a mug of black coffee still sits lukewarm.',
          subtitleLines: [
            'Bitter as ever, though it keeps my eyelids up past midnight.',
            'Little coffee silt at the bottom—better rinse it out later.',
          ],
        },
        phase2_doubt: {
          description:
            'The liquid looks too thick and chalky to reflect the lamp; pale powder clings to the bottom.',
          subtitle: 'Not coffee grounds. Chalky stabilizer sediment from the Cat Brand tin.',
        },
        phase3_disco: {
          corruptedSourceTag: 'SEDIMENT · RX-83-302',
          description:
            'Beneath cold, bitter syrup settles a layer of oral stabilizer powder, with a dark resin ink smudge on the rim.',
          subtitleLines: [
            'A carbon-ink thumbprint on the rim above chalky stabilizer sludge.',
            'Everything I drank down here was just to keep my marker hand steady.',
          ],
        },
      },
      {
        id: 'polaroid',
        title: 'Taped Family Print',
        shortLabel: 'Family Photo',
        code: 'PROP-04',
        phase1_routine: {
          description:
            'A 35mm living-room print from 2582 taped above the blotter. Nora in her oatmeal cardigan; Clara in her cream scrunchie.',
          subtitleLines: [
            'By seven-thirty, Clara will already be awake on the living-room rug.',
            'Tape corners are curling. Need fresh strips before it drops.',
          ],
        },
        phase2_doubt: {
          description:
            'Across the eyes and mouth of the man in the charcoal sweater lie two thick strokes of glossy black lacquer.',
          subtitle: 'When did those two black bars get painted across my eyes and mouth?',
        },
        phase3_disco: {
          corruptedSourceTag: 'LAB RECORD · LAB-2582',
          description:
            'The original 2582 negative held only Nora and Clara. The standing man was spliced in from a pre-2580 archive plate.',
          subtitleLines: [
            'The 2582 negative held only Nora and Clara.',
            'The man standing beside them ended in the Building 4 sub-tank in 2580.',
          ],
        },
      },
    ],

    asset5_resignation: {
      stage0_mundane: [
        'Leaving now forfeits the quarterly night stipend. Better finish the month.',
        'Freezing outside anyway. At least the radiator is ticking down here.',
        'Quitting after two folders guarantees a half-star dock from my supervisor.',
      ],
      stage1_deflection: [
        'Arthur left this shift in my hands. Cannot walk out halfway through.',
        'Three forms still sit on the blotter. I will head home to Nora and Clara at seven-thirty.',
        'The family print sits right here. I ought to finish tonight’s redactions.',
      ],
      stage2_viscous: [
        'Resign? My fingers have already stiffened around the marker barrel.',
        'If I stand up from this chair, who keeps the Building 4 ledger closed?',
        'The dry paper against my cuffs feels steady. I have nowhere outside to go.',
      ],

      longPressButtonIdle: 'HOLD TO APPLY FOR RESIGNATION',
      longPressStages: {
        pct25: 'Querying Workstation 302 separation clearance...',
        pct55: 'WARNING: Single-occupant custody for 302-47 remains active.',
        pct75_rebound: 'Keep holding the line—the water upstairs stays clear while the ledger stays shut.',
      },
      systemRejection:
        'REQUEST DENIED: Single-occupant enclosure 302-47 cannot terminate custody from inside.',
      protagonistRealization:
        'Wait... why press that button? Nora and Clara are still upstairs. As long as I stay under this lamp and draw the line, Apartment 304 stays clear.',
      proceedToFinalButton: 'PROCEED TO FINAL ARCHIVE PROTOCOL',
    },

    asset6_endings: {
      choiceLead:
        'TERMINAL 302 DETECTED AN IRREVERSIBLE INDEX SPLIT. SELECT FINAL DISPOSITION FOR CABINET 3:',

      endingA: {
        branchName: 'PROTOCOL A · ERASE & CONTAIN — The Perfect Record',
        branchSubtitle: 'Manually black out all 3 underlying truth records to restore 302 shift order',
        instruction: 'ORDER: Click and redact all 3 clinical and facility records below.',
        activeRedactionLines: [
          {
            id: 'endA_1',
            text: 'CLINICAL FILE 302: Severe dissociative psychosis and solitary hallucinatory family projection confirmed.',
            onRedactLightCue: 'Magenta disco beam cuts out; trembling CRT scanlines lock steady.',
            onRedactSubtitle: 'Wrong desk number on that chart. My annual checkups were spotless.',
          },
          {
            id: 'endA_2',
            text: 'FACILITY SEAL LOG: Sub-Level Sector B was cut from power and welded shut three years ago (Nov 14, 2580).',
            onRedactLightCue: 'Cold cyan beam cuts out; "MERGER NODE" label snaps back to "ARCHIVIST 302".',
            onRedactSubtitle: 'Nonsense. If the power were cut, where did this hot coffee come from?',
          },
          {
            id: 'endA_3',
            text: 'MISSING PERSONS LEDGER: Staff 209 (Arthur) and C-14 (Lynn) were last seen beside Desk 302 and Cabinet 3.',
            onRedactLightCue: 'Amber beam extinguishes; warm overhead lamp hums back on and Polaroid softens.',
            onRedactSubtitle: 'They transferred upstairs to 1F and 3F. Everything is quiet again.',
          },
        ],
        systemHeader: 'ANOMALIES PURGED. COGNITIVE FILTER RESTORED TO 100%.',
        finalMonologue:
          'Phew... What a messy pile of typos tonight. Everything is finally back in order. Finished the stew already—ought to bring apples tomorrow. Though... Desk 209 next to me looks awfully bare. Did anyone ever sit there?',
        finalSubtitle: 'Typos cleared at last. Funny... did anyone ever sit at 209?',
        newFilePrompt: 'NEW QUEUE ITEM RECEIVED: LOG-83-1115 (DAY 1,096). BEGIN ROUTINE REDACTION.',
        epilogueNote:
          '(Whether 302 is a shattered clerk burying a crime behind black ink or an anomaly smoothing its human disguise, the record is spotless—and you turned the key on Cabinet 3.)',
        replayButton: 'START NEXT SHIFT (RETURN TO DAY 1)',
      },

      endingB: {
        branchName: 'PROTOCOL B · PRESERVE & RECONSTRUCT — The Last Witness',
        branchSubtitle: 'Refuse further redaction, peel the office UI skin, and face Cabinet 3',
        systemHeader: 'NORMALIZATION ABORTED. ADMINISTRATIVE SHELL UNMOUNTED.',
        uiPeelDescription:
          'Clean borders, scrollbars, and form tables peel off the charcoal CRT glass like damp wallpaper, exposing a bare black index tree woven from overlapping IDs and wet paper fibers while magenta and cyan beams freeze across the desk.',
        rawMatrixLines: [
          'ROOT INDEX · CABINET 03 MERGER (TEMP: WARM · BOUND)',
          '├── NODE 01 (FATHER): Operator 302 (Workstation written off 1,095 days ago)',
          '├── NODE 02 (MOTHER): Janitor C-14 Lynn (Apron tag & fibers merged)',
          '├── NODE 03 (DAUGHTER): Case M-04 (2.1cm × 2.8cm clipping aligned)',
          '├── NODE 04 (FRIEND): Archivist 209 Arthur (Plastic badge bite-matched)',
          '└── NODE 05 (OPEN SLOT): Active Terminal Viewer — Awaiting No. 12 staple',
        ],
        finalMonologue:
          'Thank you for leaving the ink off us. Father, Mother, Daughter, and my best friend Arthur—every line finally sits on the same sheet. It is dry and warm inside the steel cabinet, not damp at all. Tell me, colleague behind the glass... shall I use the red stapler with the smiley sticker to pin your badge beside ours?',
        finalSubtitle: 'Warm inside the cabinet. Shall I staple your name beside ours?',
        statusFooter: 'TERMINAL STATUS: AWAITING NEW ARCHIVIST',
        replayButton: 'START NEXT SHIFT (RETURN TO DAY 1)',
      },
    },
  },
};

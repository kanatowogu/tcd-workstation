import { ActStage, Language } from '../types';

/* ============================================================================
 * 《更正部 / The Correction Department (TCD)》 v6.0
 * Non-Utilitarian Optional Worldbuilding Lore (12 Bilingual Documents)
 *
 * STRICT DESIGN RULES:
 * 1. ZERO puzzle gating, ZERO progression gating, ZERO route-score weight.
 * 2. Pure atmospheric texture across MyDocs, ArchiveDB, and Intranet.
 * 3. S1 docs are 100% grounded mundane comedy & warm domestic anchors.
 * 4. Pure EN (ASCII punctuation) & pure ZH literary parity.
 * ============================================================================ */

export type OptionalLoreApp = 'mydocs' | 'archivedb' | 'intranet';

export interface OptionalLoreDoc {
  id: string;
  app: OptionalLoreApp;
  minStage: ActStage;
  routeFilter?: 'A' | 'B';
  routeWeight: 0;
  isOptional: true;
  codeEn: string;
  codeZh: string;
  categoryEn: string;
  categoryZh: string;
  date: string;
  titleEn: string;
  titleZh: string;
  authorEn: string;
  authorZh: string;
  bodyEn: string[];
  bodyZh: string[];
  marginNoteEn?: string;
  marginNoteZh?: string;
}

export const V6_OPTIONAL_LORE: OptionalLoreDoc[] = [
  /* ===================== STAGE 1: MUNDANE COMEDY & WARMTH ===================== */
  {
    id: 'lore_s1_shopping_list',
    app: 'mydocs',
    minStage: 1,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'NOTE-HOME',
    codeZh: '便条-家用',
    categoryEn: 'PERSONAL',
    categoryZh: '私人备忘',
    date: '2583-11-12',
    titleEn: 'Shopping_List.txt',
    titleZh: '采买清单.txt',
    authorEn: 'M. Hale',
    authorZh: '马丁·黑尔',
    bodyEn: [
      '- Half loaf dark rye (the corner bakery, not the dry commissary bricks)',
      '- Wool mittens for Clara (size 4, the blue pair lost a thumb on the bus)',
      '- Two D-cell batteries for the hallway torch',
      '- Tinned peaches if West Market still has them',
      '- DO NOT buy the sour brand of biscuits again — Arthur ate half a sleeve and complained for three nights',
    ],
    bodyZh: [
      '- 半条黑麦面包（街角面包房的，别买配给科那种硬砖头）',
      '- 给克拉拉买副毛线连指手套（4 岁码，蓝色那副在公交车上磨破了大拇指）',
      '- 两节一号干电池，换走廊手电筒',
      '- 西区集市如果还有黄桃罐头，顺手带两听',
      '- 千万别再买那种发酸的粗粮饼干——亚瑟啃了半包，连着吐槽了三个夜班',
    ],
    marginNoteEn: 'Nora wrote at the bottom: "Bring your thermos home so I can scrub the lid."',
    marginNoteZh: '诺拉在最底下添了一行：“把保温杯带回家，我给你把盖子刷刷。”',
  },
  {
    id: 'lore_s1_dried_fish',
    app: 'intranet',
    minStage: 1,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'FAC-MEMO-88',
    codeZh: '设施通告-88',
    categoryEn: 'FACILITIES',
    categoryZh: '设施纪律',
    date: '2583-10-24',
    titleEn: 'Radiator_Dried_Fish_Notice',
    titleZh: '严禁在暖气片烘烤鱼干通告',
    authorEn: 'Sector B Facilities Desk',
    authorZh: 'B 区设施科',
    bodyEn: [
      'TO: All Sub-Level Sector B Night Personnel',
      'Following three separate odor tickets from Level 1 ventilation, night clerks are reminded that cast-iron steam radiators are NOT approved food-drying racks.',
      'Whoever laid two salted herring fillets on the north pipe on Tuesday night is requested to collect the grease tray from Maintenance before Friday.',
      'This is the second notice since August.',
    ],
    bodyZh: [
      '致地下 B 区全体夜班人员：',
      '鉴于一层通风口已连续收到三起异味投诉，特此重申：铸铁暖气片并非合规食品烘干架。',
      '请本周二晚在北侧蒸汽管上摊晾两条咸青鱼干的值班员，于周五前自行前往维修室领回滴油铁盘。',
      '此为八月以来第二次书面提醒。',
    ],
    marginNoteEn: 'Handwritten reply pinned to board: "It was mackerel, not herring."',
    marginNoteZh: '布告栏角落贴着一张手写回条：“那是鲭鱼，不是青鱼。”',
  },
  {
    id: 'lore_s1_14_markers',
    app: 'archivedb',
    minStage: 1,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'SUP-83-019',
    codeZh: '耗材-83-019',
    categoryEn: 'SUPPLY',
    categoryZh: '耗材核查',
    date: '2583-11-04',
    titleEn: '14_Black_Markers_Query',
    titleZh: '关于 302 工位月领 14 支黑笔的问询',
    authorEn: 'West Sector Supply Audit',
    authorZh: '西区配给科审计组',
    bodyEn: [
      'STATION: Workstation #302 (Clerk 302-47)',
      'QUERY: Requisition slips show fourteen (14) broad chisel-tip carbon-resin markers issued in October. Neighboring Desk #209 consumed two (2) during the same period.',
      'CLERK RESPONSE: "The plastic caps split in basement air and the felt dries out overnight. Also Arthur keeps pocketing mine."',
      'AUDIT RULING: Approved. Issue sturdier caps next quarter.',
    ],
    bodyZh: [
      '核查工位：302 号工位（文员 302-47）',
      '问询事项：十月领用单显示本工位共申领粗头碳脂黑马克笔十四（14）支；同期相邻 209 工位仅消耗两（2）支。',
      '文员说明：“地下室空气太干，塑料笔帽老开裂，过一夜笔头就干了。另外亚瑟老顺手揣走我的笔。”',
      '核查结论：准予核销。下季度配发加厚笔帽。',
    ],
  },
  {
    id: 'lore_s1_canteen_menu',
    app: 'mydocs',
    minStage: 1,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'MENU-B2',
    codeZh: '食谱-B2',
    categoryEn: 'COMMISSARY',
    categoryZh: '食堂菜单',
    date: '2583-11-11',
    titleEn: 'Canteen_Soup_Schedule_Nov',
    titleZh: '十一月夜班热汤排期表',
    authorEn: 'Sub-Level Night Canteen',
    authorZh: '地下夜班配餐间',
    bodyEn: [
      'MONDAY: Turnip & potato broth (extra pepper on request)',
      'TUESDAY: Split-pea potage (thick enough to stand a spoon in)',
      'WEDNESDAY: Barley & smoked bone soup',
      'THURSDAY: Cabbage stew (bring your own crust)',
      'FRIDAY: Chef\'s Surprise — bring your own salt and do not ask what the bay leaf is floating in.',
    ],
    bodyZh: [
      '周一：芜菁土豆清汤（要胡椒粉请提前说）',
      '周二：浓豌豆糊（稠得能立住勺子）',
      '周三：大麦熏骨汤',
      '周四：炖卷心菜（面包边请自备）',
      '周五：厨师特供——请自带食盐，别追问香叶底下飘着的是什么。',
    ],
  },

  /* ===================== STAGE 2: SUBTERRANEAN FOLKLORE ===================== */
  {
    id: 'lore_s2_clerk_301',
    app: 'archivedb',
    minStage: 2,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'ARC-77-301',
    codeZh: '档-77-301',
    categoryEn: 'LEGACY',
    categoryZh: '旧档残页',
    date: '2577-09-18',
    titleEn: 'Clerk_301_Handover_2577',
    titleZh: '301 号工位旧交班备忘（2577）',
    authorEn: 'Clerk 301-12 (Reassigned)',
    authorZh: '文员 301-12（已调离）',
    bodyEn: [
      'Leaving this in the archive before Facilities bricks up the doorway to Room 301.',
      'Whoever takes 302 next door: if you hear a steady typewriter tapping from behind the west plaster at three in the morning, do not knock back. It matches your rhythm.',
      'Also, I left my blue ceramic mug on the saucer overnight and came back to find tiny pale shoots curling up the handle. Kept the saucer; threw the mug down the trash chute.',
    ],
    bodyZh: [
      '趁设施科还没把 301 室的门砌死，在档案库里留一段话。',
      '接手隔壁 302 工位的同事：如果凌晨三点听见西侧石膏墙后有均匀的打字机敲击声，千万别回敲。它会学你的节拍。',
      '还有，我前晚把蓝瓷杯忘在杯垫上过夜，第二天回来发现杯把上爬着几根苍白的嫩芽。杯垫留着了，杯子我直接扔进了垃圾井。',
    ],
  },
  {
    id: 'lore_s2_west_drainage',
    app: 'archivedb',
    minStage: 2,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'GEO-79-W4',
    codeZh: '水文-79-W4',
    categoryEn: 'SURVEY',
    categoryZh: '地下勘测',
    date: '2579-04-06',
    titleEn: 'West_Drainage_2579',
    titleZh: '西区地下排水层勘测纪要（2579）',
    authorEn: 'Subsurface Drainage Unit',
    authorZh: '地下排水勘测科',
    bodyEn: [
      'Core samples pulled beneath West Sector Buildings 3, 4, and 5 show an unmapped pocket of fine black silt suspended in warm groundwater (34.2 C).',
      'Sample slips accidentally dropped into the sump dried stiff and velvety rather than brittle; ink markings on those sheets resisted solvent erasure.',
      'Recommendation: Flush risers quarterly and keep public water bulletins strictly nominal.',
    ],
    bodyZh: [
      '西区 3、4、5 栋地基下方取出的岩芯样本显示，存在一处未入图的温热地下水囊（34.2℃），水中悬浮着细腻黑泥。',
      '不慎落入积水坑的记录单晾干后并未发脆，反而呈现天鹅绒般的微温韧性；纸面墨迹无法以常规溶剂洗去。',
      '建议：每季度冲洗立管，对外供水公报维持“正常”口径。',
    ],
  },
  {
    id: 'lore_s2_sea_breeze_packaging',
    app: 'intranet',
    minStage: 2,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'PROC-81-B2',
    codeZh: '采购-81-B2',
    categoryEn: 'LOGISTICS',
    categoryZh: '后勤疑点',
    date: '2581-03-19',
    titleEn: 'Sea_Breeze_B2_Packaging_2581',
    titleZh: '关于「海风」铁盒薄荷糖货源的内部备查',
    authorEn: 'Commissary Intake Clerk',
    authorZh: '配给科收货员',
    bodyEn: [
      'Flagging an inventory oddity: the confectionery workshop that pressed "Sea Breeze" enamel mint tins closed in December 2580.',
      'Despite zero open purchase orders, sealed cartons of seafoam tins continue arriving at Sub-Level B2 intake on the first of every month, warm from the lower pneumatic shaft.',
      'Supervisor margin note: "Stock counts as nominal. Do not open a vendor trace. Route tins directly to Workstation #302."',
    ],
    bodyZh: [
      '登记一处入库异常：生产「海风」海蓝烤漆铁盒薄荷糖的糖果工坊已于 2580 年 12 月停业。',
      '尽管我科从未续签采购单，每月一日仍有密封纸箱经由下层气动井送抵 B2 收货口，拆箱时铁盒尚带余温。',
      '主管批示：“库存按正常计账，勿追查供货商。铁盒直接派发至 302 号工位。”',
    ],
  },
  {
    id: 'lore_s2_lost_and_found',
    app: 'mydocs',
    minStage: 2,
    routeWeight: 0,
    isOptional: true,
    codeEn: 'LNF-82-B2',
    codeZh: '失物-82-B2',
    categoryEn: 'LEDGER',
    categoryZh: '失物台账',
    date: '2582-07-02',
    titleEn: 'Lost_And_Found_B2_2582',
    titleZh: 'B2 层失物招领台账（2582）',
    authorEn: 'Mailroom Night Desk',
    authorZh: '收发室夜班台',
    bodyEn: [
      'ITEM 01: Three identical brass-rimmed magnifiers found in Pneumatic Line 3 catch basket (unclaimed).',
      'ITEM 02: One cream fabric hair scrunchie found wedged inside a West Photo Lab delivery sleeve (returned upstairs to West Sector).',
      'ITEM 03: One unmarked black cassette shell with clean label, containing zero magnetic tape inside—yet still warm when ejected from Deck B.',
    ],
    bodyZh: [
      '物品 01：三枚一模一样的黄铜边放大镜，检出于三号气动管道接件篮（无人认领）。',
      '物品 02：一枚乳白色布艺发圈，夹在西区照相馆送件袋内（已转交地面西区）。',
      '物品 03：一盘无编号黑色磁带壳，外壳干净，内部却没有一寸磁带——从 B 卡座弹出时壳体依然微温。',
    ],
  },

  /* ===================== STAGE 3-A: GUILT & PATHOLOGY ECHOES ===================== */
  {
    id: 'lore_s3a_sleep_study',
    app: 'archivedb',
    minStage: 3,
    routeFilter: 'A',
    routeWeight: 0,
    isOptional: true,
    codeEn: 'OVS-83-90A',
    codeZh: '监督-83-90A',
    categoryEn: 'OBSERVATION',
    categoryZh: '值守观测',
    date: '2583-11-10',
    titleEn: 'Oversight_Routine_Note_A',
    titleZh: '长期单人值守行为观测摘录',
    authorEn: 'Oversight Archive',
    authorZh: '监督室档案组',
    bodyEn: [
      'Clerks who believe they caused a fatal clerical error rarely require mechanical locks.',
      'Even after the elevator is decommissioned and the biscuit tins rust at the seams, Subject 302-47 continues aligning the blotter, checking tag categories, and re-blacking Form 83-101 margins after 03:00 to confirm the ink remains opaque.',
      'Door bolt remains unlatched from inside. No flight risk.',
    ],
    bodyZh: [
      '深信自己酿成致命过失的文员，通常不需要额外的机械门锁。',
      '即使电梯早已停运、饼干盒接缝生锈，302-47 依然会在凌晨三点后反复抚平桌垫、核对分类卡，并重涂表 83-101 边缘以确认墨迹彻底不透字。',
      '门栓自内侧未锁。无逃逸风险。',
    ],
  },
  {
    id: 'lore_s3a_unsent_apology',
    app: 'mydocs',
    minStage: 3,
    routeFilter: 'A',
    routeWeight: 0,
    isOptional: true,
    codeEn: 'DRAFT-304',
    codeZh: '草稿-304',
    categoryEn: 'UNSENT',
    categoryZh: '未寄草稿',
    date: '2580-11-14',
    titleEn: 'Unsent_Apology_Draft_A',
    titleZh: '未寄出的字条草稿',
    authorEn: '302-47',
    authorZh: '302-47',
    bodyEn: [
      'Nora,',
      'Do not wait by the West gate tonight. They sealed the valve and the riser cleared, did it not?',
      'I crossed out the block number before I read the street line. [STRUCK WITH HEAVY FELT MARKER]',
      'Write down whether Clara\'s fever broke. Leave the note with the mail clerk if you do not want to come down.',
    ],
    bodyZh: [
      '诺拉：',
      '今晚别在西区门口等我了。总阀关上了，冷水立管应该已经清澈了吧？',
      '我没看清街名就把楼栋号划掉了。[被粗头黑笔反复涂抹覆盖]',
      '告诉我克拉拉的烧退了没有。如果不方便下来，把字条留在收发室就行。',
    ],
  },

  /* ===================== STAGE 3-B: COSMIC BELONGING ECHOES ===================== */
  {
    id: 'lore_s3b_botanical_damp',
    app: 'intranet',
    minStage: 3,
    routeFilter: 'B',
    routeWeight: 0,
    isOptional: true,
    codeEn: 'CONS-83-14B',
    codeZh: '环境-83-14B',
    categoryEn: 'ENVIRONMENT',
    categoryZh: '环境纪要',
    date: '2583-11-12',
    titleEn: 'Botanical_Damp_Memo_B',
    titleZh: 'B 区恒温层湿度与气味监测',
    authorEn: 'Sub-Level Facilities',
    authorZh: '地下设施监测组',
    bodyEn: [
      'Thermostats outside Sector B bulkhead stabilize at 36.8 C whenever Workstation #302 is active.',
      'Exhaust air from the upper louver carries heavy sweet cedar and damp summer concrete. Tissue samples along the desk legs show zero rot necrosis—cellular division matches healthy perennial rootstock.',
      'Maintenance order canceled. Subject appears calm.',
    ],
    bodyZh: [
      '每当 302 号工位处于活动状态，B 区隔墙外侧温控表便稳定在 36.8℃。',
      '上层百叶排出的气流带有浓郁的雪松与夏日湿水泥气味。桌腿周边取样未见腐坏性坏死，细胞分裂速率与健康多年生根茎相近。',
      '维修工单已取消。对象情绪平稳。',
    ],
  },
  {
    id: 'lore_s3b_lullaby',
    app: 'mydocs',
    minStage: 3,
    routeFilter: 'B',
    routeWeight: 0,
    isOptional: true,
    codeEn: 'NOTE-302B',
    codeZh: '便条-302B',
    categoryEn: 'SCRIBBLE',
    categoryZh: '随手记',
    date: '2583-11-13',
    titleEn: 'Margin_Notes_On_Comfort_B',
    titleZh: '写在分类卡背面的几行字',
    authorEn: '302-47',
    authorZh: '302-47',
    bodyEn: [
      '1. The lamp glare stopped hurting my eyes around 01:30.',
      '2. Looked at the June 2582 living-room print for ten minutes. Clara got her mother\'s chin. Glad they moved somewhere dry.',
      '3. Left my boots under the chair because the concrete feels better against bare skin.',
      '4. Tried to feel sorry for the man who drowned in Building 4, and found I mostly just feel rested.',
    ],
    bodyZh: [
      '1. 凌晨一点半左右，台灯的光终于不刺眼了。',
      '2. 盯着 2582 年六月那张客厅照片看了十分钟。克拉拉的下巴很像她妈妈。真好，她们搬去干爽的地面上了。',
      '3. 把鞋脱在椅子底下，光脚踩在温热的水泥地上舒服得多。',
      '4. 试着替 2580 年淹死在 4 栋水池里的那个男人难过了一下，结果心里只觉得松快。',
    ],
  },
];

export function getOptionalLoreDocs(
  stage: ActStage,
  lockedRoute: 'A' | 'B' | null,
  app?: OptionalLoreApp
): OptionalLoreDoc[] {
  return V6_OPTIONAL_LORE.filter((doc) => {
    if (doc.minStage > stage) return false;
    if (doc.routeFilter && lockedRoute && doc.routeFilter !== lockedRoute) return false;
    if (doc.routeFilter && !lockedRoute && stage < 3) return false;
    if (app && doc.app !== app) return false;
    return true;
  });
}

export function getOptionalLoreTitle(doc: OptionalLoreDoc, lang: Language): string {
  return lang === 'zh' ? doc.titleZh : doc.titleEn;
}

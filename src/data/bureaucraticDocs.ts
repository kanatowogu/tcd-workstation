import { DeskFileId, Language, TransferableItemId } from '../types';

export interface TransferableItemMeta {
  id: TransferableItemId;
  kind: 'document' | 'prop' | 'pocket';
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
}

export const TRANSFERABLE_ITEMS_CATALOG: Record<TransferableItemId, TransferableItemMeta> = {
  prop_magnifier: {
    id: 'prop_magnifier',
    kind: 'prop',
    titleZh: '放大镜',
    titleEn: 'Magnifying Glass',
    descZh: '黄铜包边光学玻璃放大镜。',
    descEn: 'Brass-rimmed optical glass magnifier.',
  },
  prop_cassette: {
    id: 'prop_cassette',
    kind: 'pocket',
    titleZh: '旧录音磁带',
    titleEn: 'Old Audio Cassette',
    descZh: '标有夜班交接日期的盒式录音带。',
    descEn: 'A magnetic audio cassette labeled for the night shift.',
  },
  prop_photo_scrap: {
    id: 'prop_photo_scrap',
    kind: 'pocket',
    titleZh: '旧照片残片',
    titleEn: 'Photo Scrap',
    descZh: '半张发黄的拍立得照片边角，背面写着模糊墨迹。',
    descEn: 'A torn corner of an old sepia instant photograph.',
  },
  prop_stamp: {
    id: 'prop_stamp',
    kind: 'prop',
    titleZh: '归档印章',
    titleEn: 'Rubber Stamp',
    descZh: '木柄方形橡皮印章。',
    descEn: 'Turned-wood archival rubber stamp.',
  },
  item_biscuits: {
    id: 'item_biscuits',
    kind: 'pocket',
    titleZh: '「小芦苇」饼干',
    titleEn: '"Little Reed" Biscuits',
    descZh: '微甜粗粮方饼干，独立防潮纸包。',
    descEn: 'Crisp whole-grain tea biscuits in a waxed paper sleeve.',
  },
  item_mints: {
    id: 'item_mints',
    kind: 'pocket',
    titleZh: '「海风」薄荷糖盒',
    titleEn: '"Sea Breeze" Mint Tin',
    descZh: '海蓝色压纹铁盒薄荷含片，盒盖严密。',
    descEn: 'Seafoam enamel pocket tin of crisp peppermint lozenges.',
  },
  item_coffee: {
    id: 'item_coffee',
    kind: 'pocket',
    titleZh: '「猫猫牌」罐装咖啡',
    titleEn: '"Cat Brand" Canned Coffee',
    descZh: '微甜黑咖啡铁罐饮品，略带烘焙焦香。',
    descEn: 'Sweetened dark roast coffee in a steel pull-tab can.',
  },
  manual: {
    id: 'manual',
    kind: 'document',
    titleZh: '操作手册',
    titleEn: 'Operating Manual',
    descZh: '2583 年修订版值守手册。',
    descEn: '2583 Revision night-shift manual.',
  },
  file01: {
    id: 'file01',
    kind: 'document',
    titleZh: '锅炉检修单',
    titleEn: 'Boiler Notice',
    descZh: '地下供暖管网例行检修通知。',
    descEn: 'Basement heating pipe maintenance notice.',
  },
  file02: {
    id: 'file02',
    kind: 'document',
    titleZh: '耗材领用单',
    titleEn: 'Supply Sheet',
    descZh: '十一月份办公文具季度核销清单。',
    descEn: 'November stationery requisition sheet.',
  },
  file03: {
    id: 'file03',
    kind: 'document',
    titleZh: '信使签收表',
    titleEn: 'Courier Log',
    descZh: 'B区收发室夜间邮袋交接记录。',
    descEn: 'Sector B mailroom night pouch handover log.',
  },
  file04: {
    id: 'file04',
    kind: 'document',
    titleZh: '夜班排班表',
    titleEn: 'Shift Roster',
    descZh: '十一月第二周轮班排表。',
    descEn: 'November Week 2 shift roster.',
  },
  file05: {
    id: 'file05',
    kind: 'document',
    titleZh: '资产清点表',
    titleEn: 'Asset Ledger',
    descZh: '三层钢制档案柜年度盘点记录。',
    descEn: 'Annual steel filing cabinet inventory ledger.',
  },
  memo_requisition: {
    id: 'memo_requisition',
    kind: 'document',
    titleZh: '领用便笺',
    titleEn: 'Supply Slip',
    descZh: '油墨与牛皮纸胶带补充核准单。',
    descEn: 'Ink and masking tape supply slip.',
  },
  memo_archive_index: {
    id: 'memo_archive_index',
    kind: 'document',
    titleZh: '销毁登记卡',
    titleEn: 'Purge Card',
    descZh: '过期票据碎纸登记卡。',
    descEn: 'Expired voucher shredding clearance card.',
  },
};

export interface BureaucraticSection {
  id: string;
  text: string;
  redactTargetId?: string;
}

export interface BureaucraticDoc {
  id: DeskFileId;
  code: string;
  stampLabel: string;
  title: string;
  department: string;
  dateLine: string;
  preamble: string;
  sections: BureaucraticSection[];
  finePrintFootnote: string;
}

export function getBureaucraticDocs(lang: Language): Record<DeskFileId, BureaucraticDoc> {
  if (lang === 'zh') {
    return {
      manual: {
        id: 'manual',
        code: '2583 版',
        stampLabel: '内部文件',
        title: '更正署工位标准作业手册',
        department: '综合档案更正署 · 地下二层',
        dateLine: '2583 年修订版',
        preamble: '本手册规定了夜间值守文员对纸质卷宗的核对、保密遮蔽及钢制档案柜保管规程。',
        sections: [
          {
            id: 'm1',
            text: '一、保密归档准则：凡涉及外勤代号、内部结算账号及夜间门禁口令之涉密行文，须在归档前以黑色油性记号笔彻底涂黑遮蔽，不得留存可辨识字迹。',
          },
          {
            id: 'm2',
            text: '二、文具与光学器具：值班台配备粗头黑色记号笔及黄铜框放大镜，用以核验旧版表格页脚之微缩印刷编号与印章批注。',
          },
          {
            id: 'm3',
            text: '三、档案柜保管：1 号柜（上层）无锁，存放日常文具与手册；2 号柜（中层）与 3 号柜（底层）均加装四位黄铜密码挂锁，密码不得抄录于纸面。',
          },
        ],
        finePrintFootnote:
          '印刷批注：设施科夜间值班分机 402；地下室防潮箱每季度巡检一次。',
      },
      file01: {
        id: 'file01',
        code: '设施-112',
        stampLabel: '设施检修',
        title: '地下供暖管道周四检修通知',
        department: 'B区设施科 → 档案值班室',
        dateLine: '2583 年 11 月 12 日',
        preamble: '致各夜班值守人员：本周四凌晨 01:30 至 03:00 将对走廊主蒸汽阀进行例行排气。',
        sections: [
          {
            id: 'f1_s1',
            text: '检修期间，地下二层档案室暖气片可能出现短暂水锤声或轻微降压，属正常机械现象，无需报修。',
          },
          {
            id: 'f1_s2',
            text: '维修负责人临时联络暗号与门禁备用口令：【锅炉-774 · 夜间东侧通道】，归档副本不得保留上述门禁信息。',
            redactTargetId: 'doc_f1_gate',
          },
          {
            id: 'f1_s3',
            text: '茶水间热水壶供电不受影响，离岗前请确认关闭桌面台灯电源。',
          },
        ],
        finePrintFootnote:
          '核准签章：维修主管霍尔 · 复核登记号 83-11-B · 存档周期：30 个工作日。',
      },
      file02: {
        id: 'file02',
        code: '配给-09',
        stampLabel: '耗材核销',
        title: '十一月份办公耗材领用核销单',
        department: '西区配给科',
        dateLine: '2583 年 11 月 13 日',
        preamble: '核对本月工位领用的日常文具消耗情况，核销后归入档案柜留存。',
        sections: [
          {
            id: 'f2_s1',
            text: '1. 油性粗头黑色记号笔 4 支；2. 黄色便利贴便签本 3 本；3. 镀铜回形针一盒（100 枚）。',
          },
          {
            id: 'f2_s2',
            text: '经办人内部结算账户及领用签字代号：【结算-302-9914 · 财务备查】，依财务保密条例该账号不得在公开副本中显露。',
            redactTargetId: 'doc_f2_acct',
          },
        ],
        finePrintFootnote:
          '注：本单据第三联需留存备查；旧磁带如有消磁需要请送交 B-04 室。',
      },
      file03: {
        id: 'file03',
        code: '转运-302',
        stampLabel: '夜间转运',
        title: '夜间外勤信使邮袋签收记录',
        department: 'B区收发室 · 夜班转运组',
        dateLine: '2583 年 11 月 13 日',
        preamble: '记录当晚 22:00 班次从一层收发室转送至地下档案室的牛皮纸公文袋。',
        sections: [
          {
            id: 'f3_s1',
            text: '邮袋封口铅印完好，内含常规核销回执 14 份及档案总库退回的过期表格 2 份。',
          },
          {
            id: 'f3_s2',
            text: '信使证件核验编号与押运路线代码：【信使-08 · 北门至货梯】，转交归档前须遮蔽处理。',
            redactTargetId: 'doc_f3_courier',
          },
          {
            id: 'f3_s3',
            text: '如发现邮袋内附有未拆封的加急便笺，请锁入中层抽屉保管。',
          },
        ],
        finePrintFootnote:
          '锁具交接微缩备注：中层铜质挂锁已由工位文员自行重设密码，不再书面留档。',
      },
      file04: {
        id: 'file04',
        code: '排班-112',
        stampLabel: '值班排表',
        title: '十一月第二周夜班轮值核对表',
        department: '综合档案部排班室',
        dateLine: '2583 年 11 月 10 日',
        preamble: '用于核对相邻工位夜班交接班时间及值守职责。',
        sections: [
          {
            id: 'f4_s1',
            text: '轮值搭档（亚瑟·万斯）：11 月 12 日、15 日 23:00–07:00（14 日轮休）；本工位（302-47）：11 月 13 日、14 日 23:00–07:00 连续夜班。',
          },
          {
            id: 'f4_s2',
            text: '紧急代班联络分机与收发信箱：【内线-8841 · 地面收发室 14 号信箱】，依内部管理条例须予以遮蔽封存。',
            redactTargetId: 'doc_f4_contact',
          },
        ],
        finePrintFootnote:
          '排班室微缩附注：中层铜锁密码由当班文员自行保管；底层抽屉密钥见《资产清点表》。',
      },
      file05: {
        id: 'file05',
        code: '资产-05',
        stampLabel: '资产清点',
        title: '三层钢制档案柜资产清点表',
        department: '固定资产登记处',
        dateLine: '2583 年 10 月 28 日',
        preamble: '对值班室左侧三层钢制档案柜进行年度盘点与锁具登记。',
        sections: [
          {
            id: 'f5_s1',
            text: '上层抽屉（无锁）：存放放大镜、排班表及交接磁带。中层抽屉（铜质挂锁）：存放个人备查卷宗与领用便笺。',
          },
          {
            id: 'f5_s2',
            text: '底层抽屉（黑铁挂锁）：存放旧档销毁登记卡与归档橡皮章。资产核销批准码：【核销-519】。',
            redactTargetId: 'doc_f5_asset',
          },
        ],
        finePrintFootnote:
          '资产处微缩钢印：底层黑铁挂锁密码登记为 0 - 4 - 5 - 1，年度盘点后归档。',
      },
      memo_requisition: {
        id: 'memo_requisition',
        code: '领用-19',
        stampLabel: '已核准',
        title: '油墨与封口胶带申领单',
        department: '西区配给科文具库房',
        dateLine: '2583 年 11 月 08 日',
        preamble: '核准申领黑色印台油墨 1 瓶、牛皮纸封口胶带 2 卷。',
        sections: [
          {
            id: 'mr1',
            text: '请凭此单据于工作日上午 09:00–11:30 前往一楼库房领取，过期作废。',
          },
        ],
        finePrintFootnote: '库房回执编号：领用-19-8311 · 经办人：科瓦尔斯基。',
      },
      memo_archive_index: {
        id: 'memo_archive_index',
        code: '销毁-83丙',
        stampLabel: '待销毁',
        title: '过期票据碎纸登记卡',
        department: '综合档案部销毁复核组',
        dateLine: '2583 年 11 月 01 日',
        preamble: '确认 2580 年第三季度已结清之办公杂费凭据共 3 捆，已列入本月碎纸计划。',
        sections: [
          {
            id: 'ma1',
            text: '销毁前须加盖部门归档橡皮章并留存本登记卡。',
          },
        ],
        finePrintFootnote: '复核微缩码：销毁-83丙 · 监督员签章已备案。',
      },
    };
  }

  return {
    manual: {
      id: 'manual',
      code: '2583 ED.',
      stampLabel: 'INTERNAL',
      title: 'Workstation Standard Operating Manual',
      department: 'General Archive & Correction Office · Sub-Level 2',
      dateLine: '2583 Revision',
      preamble:
        'Standard procedures for physical dossier review, confidentiality redaction, and filing cabinet custody.',
      sections: [
        {
          id: 'm1',
          text: '1. CONFIDENTIALITY: Courier codes, internal billing accounts, and night-access passphrases must be blacked out with permanent felt-tip ink prior to archival filing.',
        },
        {
          id: 'm2',
          text: '2. DESK IMPLEMENTS: The desk is outfitted with a chisel-tip felt marker and a brass-rimmed optical magnifier for verifying micro-printed ledger footnotes.',
        },
        {
          id: 'm3',
          text: '3. CABINET CUSTODY: Cabinet 1 (top drawer) stays unlocked for daily stationery and manuals. Cabinets 2 and 3 (middle and bottom drawers) use 4-dial brass padlocks—never write combinations on paper.',
        },
      ],
      finePrintFootnote:
        'PRINT NOTE: Facilities night desk ext. 402; basement dehumidifier inspected quarterly.',
    },
    file01: {
      id: 'file01',
      code: 'FAC-112',
      stampLabel: 'FACILITY',
      title: 'Boiler & Steam Pipe Maintenance Notice',
      department: 'Sector B Facilities → Archive Desk',
      dateLine: 'Nov 12, 2583',
      preamble:
        'Notice to night-shift staff: Routine steam valve bleeding will occur Thursday between 01:30 and 03:00.',
      sections: [
        {
          id: 'f1_s1',
          text: 'Brief radiator knocking or pressure drops in Basement Level 2 are normal mechanical effects and do not require trouble tickets.',
        },
        {
          id: 'f1_s2',
          text: 'Temporary maintenance access code & service gate: (BOILER-774 · EAST SERVICE CORRIDOR). This access line must not remain visible on filed copies.',
          redactTargetId: 'doc_f1_gate',
        },
        {
          id: 'f1_s3',
          text: 'Pantry kettle power remains unaffected. Switch off the desk lamp before leaving your station.',
        },
      ],
      finePrintFootnote:
        'Approved: Maint. Lead Hall (Facilities) · Reg 83-11-B · Retention: 30 business days.',
    },
    file02: {
      id: 'file02',
      code: 'SUP-09',
      stampLabel: 'SUPPLY',
      title: 'November Stationery Requisition',
      department: 'West Sector Supply Unit',
      dateLine: 'Nov 13, 2583',
      preamble: 'Monthly reconciliation of expendable desk supplies.',
      sections: [
        {
          id: 'f2_s1',
          text: '1. Heavy black felt-tip markers (4); 2. Yellow sticky-note pads (3); 3. Brass paperclips (box of 100).',
        },
        {
          id: 'f2_s2',
          text: 'Internal cost-center billing code: (ACCT-302-9914 · AUDIT COPY). Per accounting rules, obscure this billing code before archiving.',
          redactTargetId: 'doc_f2_acct',
        },
      ],
      finePrintFootnote:
        'Triplicate copy for top tray; degauss spent cassettes in Room B-04.',
    },
    file03: {
      id: 'file03',
      code: 'DSP-302',
      stampLabel: 'DISPATCH',
      title: 'Night Courier Pouch Handover Log',
      department: 'Sector B Mailroom · Night Transit',
      dateLine: 'Nov 13, 2583',
      preamble:
        'Chain-of-custody log for the 22:00 manila pouch delivered from Ground Mailroom.',
      sections: [
        {
          id: 'f3_s1',
          text: 'Lead pouch seal intact. Contains 14 routine settlement receipts and 2 returned vault forms.',
        },
        {
          id: 'f3_s2',
          text: 'Courier badge & freight-lift route: (COURIER-08 · NORTH GATE TO B-LIFT). Route details are restricted and must be obscured prior to filing.',
          redactTargetId: 'doc_f3_courier',
        },
        {
          id: 'f3_s3',
          text: 'Store any unsealed rush memos inside the middle steel drawer.',
        },
      ],
      finePrintFootnote:
        'LOCK MICRO-NOTE: Middle brass padlock combination was privately reset by the desk clerk and is not logged on paper.',
    },
    file04: {
      id: 'file04',
      code: 'RST-112',
      stampLabel: 'ROSTER',
      title: 'November Week 2 Night Shift Roster',
      department: 'Archive Scheduling Office',
      dateLine: 'Nov 10, 2583',
      preamble: 'Shift handover schedule between adjacent basement desks.',
      sections: [
        {
          id: 'f4_s1',
          text: 'Relief Partner (A. Vance): Nov 12 & Nov 15, 23:00–07:00 (off Nov 14). Desk 302-47: Nov 13 & Nov 14, 23:00–07:00 night coverage.',
        },
        {
          id: 'f4_s2',
          text: 'Emergency relief extension & mail locker: (EXT-8841 · GROUND MAILBOX 14). Internal contact details must be obscured before filing.',
          redactTargetId: 'doc_f4_contact',
        },
      ],
      finePrintFootnote:
        'SCHEDULING NOTE: Middle brass lock code is held privately by the clerk; bottom keycode is logged on Asset Ledger.',
    },
    file05: {
      id: 'file05',
      code: 'AST-05',
      stampLabel: 'LEDGER',
      title: 'Steel Filing Cabinet Asset Ledger',
      department: 'Fixed Asset Registry',
      dateLine: 'Oct 28, 2583',
      preamble:
        'Annual inventory and lock registry for the 3-tier olive-green steel cabinet.',
      sections: [
        {
          id: 'f5_s1',
          text: 'Top Drawer (Unlocked): Magnifying glass, shift roster, cassette tape. Middle Drawer (Brass padlock): Station review folder & supply slip.',
        },
        {
          id: 'f5_s2',
          text: 'Bottom Drawer (Blackened iron padlock): Purge card & rubber stamp. Clearance code: (ASSET-CLEAR-519).',
          redactTargetId: 'doc_f5_asset',
        },
      ],
      finePrintFootnote:
        'ASSET MICRO-STAMP: Bottom 4-dial iron padlock combination registered as 0 - 4 - 5 - 1.',
    },
    memo_requisition: {
      id: 'memo_requisition',
      code: 'R-19',
      stampLabel: 'APPROVED',
      title: 'Ink & Masking Tape Supply Slip',
      department: 'West Sector Supply Room',
      dateLine: 'Nov 08, 2583',
      preamble:
        'Authorizes 1 bottle black stamp ink and 2 rolls kraft masking tape.',
      sections: [
        {
          id: 'mr1',
          text: 'Present this slip at the Ground Floor Supply Window between 09:00 and 11:30.',
        },
      ],
      finePrintFootnote: 'Receipt ID: R-19-8311 · Clerk: E. Kowalski.',
    },
    memo_archive_index: {
      id: 'memo_archive_index',
      code: '83-C',
      stampLabel: 'PURGE',
      title: 'Expired Voucher Shredding Card',
      department: 'Archive Disposal Review Board',
      dateLine: 'Nov 01, 2583',
      preamble:
        'Confirms 3 bundles of settled Q3 2580 petty-cash vouchers are cleared for monthly shredding.',
      sections: [
        {
          id: 'ma1',
          text: 'Stamp with the department rubber stamp prior to disposal and retain card.',
        },
      ],
      finePrintFootnote: 'Micro-code: PURGE-83-C · Supervisor sign-off on file.',
    },
  };
}

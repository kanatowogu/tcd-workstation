import { ActStage, Language } from '../types';

export interface ArchiveRecord {
  id: string;
  codeZh: string;
  codeEn: string;
  categoryZh: string;
  categoryEn: string;
  date: string;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  bodyZh: string[];
  bodyEn: string[];
}

export const ARC_83_104_STAGE2_REDACTED: ArchiveRecord = {
  id: 'ARC-83-104',
  codeZh: '档 83-104',
  codeEn: 'ARC-83-104',
  categoryZh: '工位备案',
  categoryEn: 'STATION',
  date: '2583-11-13',
  titleZh: '地下 B 区值班文员登记表',
  titleEn: 'Sector B Duty Clerk Registry',
  summaryZh: '姓名字段已遮蔽 · 需复核',
  summaryEn: 'Name field obscured · Review pending',
  bodyZh: [
    '档案编号：83-104',
    '--------------------------------------------------',
    '所属科室：综合档案更正署 · B 区值班组',
    '文员姓名：████████████',
    '行政工号：302-47',
    '连续值守：1,095 夜（自 2580-11-14 起）',
    '当前状态：在岗（未核对底层页脚）',
  ],
  bodyEn: [
    'RECORD NO.: 83-104',
    '--------------------------------------------------',
    'DIVISION: General Archive & Correction Office — Sector B',
    'CLERK NAME: ████████████',
    'ADMIN ID: 302-47',
    'CONTINUOUS DUTY: 1,095 nights (since 2580-11-14)',
    'STATUS: Active (unindexed margin note present)',
  ],
};

export const ARC_80_404_S2: ArchiveRecord = {
  id: 'ARC-80-404',
  codeZh: '档 80-404',
  codeEn: 'ARC-80-404',
  categoryZh: '历史封存',
  categoryEn: 'HISTORICAL',
  date: '2580-11-14',
  titleZh: '西区 4 栋地下管网事故结案摘录',
  titleEn: 'West Sector Building 4 Sub-Tank Closure Extract',
  summaryZh: '304 室单人注销 · 2580-11-14',
  summaryEn: 'Apt. 304 single-occupant closure · 2580-11-14',
  bodyZh: [
    '档案编号：80-404',
    '归档日期：2580 年 11 月 14 日',
    '--------------------------------------------------',
    '西区 4 栋地下积水池于 2580-11-13 晚发生管网渗漏。',
    '304 室住户经西区诊所清检后恢复正常；原登记文员马丁·黑尔于现场失踪。',
    '次日（80 年 14 日）地下 B 区 302 工位启用单人封闭值守。',
  ],
  bodyEn: [
    'RECORD NO.: 80-404',
    'FILED: Nov 14, 2580',
    '--------------------------------------------------',
    'Subsurface seepage entered the West Sector Building 4 sub-tank on Nov 13, 2580.',
    'Apt. 304 household cleared at West Clinic; duty clerk M. Hale listed missing at site.',
    'Single-occupant Sector B enclosure activated the following day (80 / 14).',
  ],
};

export const ARC_S3A_PENITENT: ArchiveRecord = {
  id: 'ARC-83-302A',
  codeZh: '档 83-302A',
  codeEn: 'ARC-83-302A',
  categoryZh: '收容复核',
  categoryEn: 'CUSTODY',
  date: '2583-11-13',
  titleZh: '302-47 压案过失与封闭值守复核表',
  titleEn: 'Desk 302-47 Suppression & Enclosure Review',
  summaryZh: '西区 4 栋压案核实 · 躯体钙化',
  summaryEn: 'Bldg. 4 redaction verified · Carpal fusion',
  bodyZh: [
    '档案编号：83-302A',
    '核查对象：302-47',
    '--------------------------------------------------',
    '2580-11-13 23:18，302-47 划除西区 4 栋紧急警报并领取 +2 工分。',
    '此后对象拒绝调离地下 B 区，连续 1,095 夜重复调取 2580 年前配给表与旧录音。',
    '观测记录：右腕骨与碳脂马克笔钙化粘连；局部渗蚀呈持续性，未采取外力约束。',
  ],
  bodyEn: [
    'RECORD NO.: 83-302A',
    'SUBJECT: 302-47',
    '--------------------------------------------------',
    'At 23:18 on Nov 13, 2580, Clerk 302-47 struck Building 4 emergency alert for +2 credits.',
    'Subject declined upper transfer; logged 1,095 consecutive nights cycling pre-2580 logs and reels.',
    'Physical note: right carpal fusion around carbon-resin marker; localized dermal necrosis steady. No restraint required.',
  ],
};

export const ARC_S3B_CONSERVATORY: ArchiveRecord = {
  id: 'ARC-83-302B',
  codeZh: '档 83-302B',
  codeEn: 'ARC-83-302B',
  categoryZh: '基底观测',
  categoryEn: 'SUBSTRATE',
  date: '2583-11-13',
  titleZh: '地下 B 区 302 工位生物共生与状态简报',
  titleEn: 'Sector B Desk 302 Symbiosis & Status Log',
  summaryZh: '恒温 36.8℃ · 对象无排异反应',
  summaryEn: 'Ambient 36.8 C · Zero subject distress',
  bodyZh: [
    '档案编号：83-302B',
    '观测位号：地下 B 区 302 号工位',
    '--------------------------------------------------',
    '地面核验：原住户诺拉与克拉拉·黑尔于 2580-11-14 迁出，2582 年 6 月底片确认母女健康。',
    '积水池接触记录：马丁·黑尔于 2580-11-13 终止；现存守档体 302-47 与室内增生孢囊及飞虫呈稳定共生。',
    '生理读数：心率平稳，皮质醇读数接近零，未见逃离或自毁倾向。维持单人封门，无需干预。',
  ],
  bodyEn: [
    'RECORD NO.: 83-302B',
    'STATION: Sub-Level Sector B, Desk 302',
    '--------------------------------------------------',
    'Upper verification: Nora and Clara Hale cleared Nov 14, 2580; June 2582 negatives confirm both thriving.',
    'Sub-tank record: M. Hale concluded Nov 13, 2580; resident organism 302-47 exhibits non-hostile symbiosis with desk flora and winged vectors.',
    'Vitals: resting pulse steady, stress markers near zero, zero exit attempts logged. Maintain sealed door. No intervention.',
  ],
};

export const ARCHIVE_DB_RECORDS: ArchiveRecord[] = [
  {
    id: 'ARC-83-103',
    codeZh: '档 83-103',
    codeEn: 'ARC-83-103',
    categoryZh: '人事通报',
    categoryEn: 'PERSONNEL',
    date: '2583-10-29',
    titleZh: '地下 B 区夜间值班主管调任通报',
    titleEn: 'Sector B Night Supervisor Reassignment',
    summaryZh: '林德奎斯特调离，亚瑟·万斯接任',
    summaryEn: 'H. Lindqvist reassigned; A. Vance appointed',
    bodyZh: [
      '档案编号：83-103',
      '发布部门：综合档案更正署',
      '生效日期：2583 年 10 月 29 日',
      '--------------------------------------------------',
      '原地下 B 区夜间值班主管林德奎斯特已于十月调往地面档案总库，',
      '其名下 B 区主管职务自十一月一日起正式终止。',
      '',
      '现由亚瑟·万斯接任地下 B 区夜班值班主管，通行许可 CL-2583-B2 维持有效。',
    ],
    bodyEn: [
      'RECORD NO.: 83-103',
      'ISSUER: General Archive & Correction Office',
      'EFFECTIVE: Oct 29, 2583',
      '--------------------------------------------------',
      'Former Sector B Night Shift Supervisor H. Lindqvist was reassigned to',
      'Ground Central Vault in October 2583 and is no longer active in Sector B.',
      '',
      'A. Vance has assumed Night Shift Supervisor duties. Clearance permit',
      'CL-2583-B2 remains valid.',
    ],
  },
  {
    id: 'ARC-83-101',
    codeZh: '档 83-101',
    codeEn: 'ARC-83-101',
    categoryZh: '仓储配给',
    categoryEn: 'SUPPLY',
    date: '2583-11-12',
    titleZh: '十一月地下库房罐头配给核减记录',
    titleEn: 'November Canned Ration Adjustment',
    summaryZh: '配给罐头实存 180 听',
    summaryEn: 'Verified stock: 180 tins',
    bodyZh: [
      '档案编号：83-101',
      '发布部门：西区配给科',
      '核验日期：2583 年 11 月 12 日',
      '--------------------------------------------------',
      '地下 B 区第三批配给罐头原计划调拨 240 听，因地面冷库检修实际入库 180 听。',
      '黑麦面粉（340 公斤）与锅炉燃煤（12.5 吨）实盘无误。',
    ],
    bodyEn: [
      'RECORD NO.: 83-101',
      'ISSUER: West Sector Supply Unit',
      'VERIFIED: Nov 12, 2583',
      '--------------------------------------------------',
      'Batch 3 canned rations adjusted from 240 tins to 180 tins.',
      'Rye flour (340 kg) and coal reserve (12.5 t) verified nominal.',
    ],
  },
  {
    id: 'ARC-83-102',
    codeZh: '档 83-102',
    codeEn: 'ARC-83-102',
    categoryZh: '设施检修',
    categoryEn: 'FACILITIES',
    date: '2583-11-12',
    titleZh: '锅炉排气例行检修改期通知',
    titleEn: 'Boiler Exhaust Inspection Reschedule',
    summaryZh: '检修顺延至 2583-11-18 02:00',
    summaryEn: 'Moved to Nov 18, 2583 02:00',
    bodyZh: [
      '档案编号：83-102',
      '发布部门：B 区设施科',
      '--------------------------------------------------',
      '原定于 11 月 12 日凌晨 02:00 进行的地下 B 区锅炉排气检修顺延至',
      '2583 年 11 月 18 日 02:00。信使入口仍为北侧货梯通道。',
    ],
    bodyEn: [
      'RECORD NO.: 83-102',
      'ISSUER: Sector B Facilities Unit',
      '--------------------------------------------------',
      'Boiler exhaust inspection originally set for Nov 12, 2583 02:00',
      'is rescheduled to Nov 18, 2583 02:00. Courier entry unchanged.',
    ],
  },
  {
    id: 'ARC-83-104',
    codeZh: '档 83-104',
    codeEn: 'ARC-83-104',
    categoryZh: '工位备案',
    categoryEn: 'STATION',
    date: '2583-11-13',
    titleZh: '地下 B 区值班文员登记表',
    titleEn: 'Sector B Duty Clerk Registry',
    summaryZh: '马丁·黑尔 · 302-47 · 在岗',
    summaryEn: 'M. Hale · 302-47 · Active',
    bodyZh: [
      '档案编号：83-104',
      '--------------------------------------------------',
      '所属科室：综合档案更正署 · B 区值班组',
      '文员姓名：马丁·黑尔',
      '行政工号：302-47',
      '入职年份：2578 年',
      '当前状态：在岗',
    ],
    bodyEn: [
      'RECORD NO.: 83-104',
      '--------------------------------------------------',
      'DIVISION: General Archive & Correction Office — Sector B',
      'CLERK NAME: M. Hale',
      'ADMIN ID: 302-47',
      'HIRE YEAR: 2578',
      'STATUS: Active',
    ],
  },
];

export function getArchiveRecords(stage: ActStage): ArchiveRecord[] {
  if (stage === 1) return ARCHIVE_DB_RECORDS;
  const base = ARCHIVE_DB_RECORDS.map((rec) =>
    rec.id === 'ARC-83-104' ? ARC_83_104_STAGE2_REDACTED : rec
  );
  return [ARC_80_404_S2, ...base];
}

export function getArchiveRecordsV4(
  stage: ActStage,
  lockedRoute: 'A' | 'B' | null
): ArchiveRecord[] {
  if (stage === 1) return ARCHIVE_DB_RECORDS;
  const stage2List = getArchiveRecords(2);
  if (stage === 2 || !lockedRoute) return stage2List;
  const routeRec = lockedRoute === 'A' ? ARC_S3A_PENITENT : ARC_S3B_CONSERVATORY;
  return [routeRec, ...stage2List];
}

export function getArchiveTitle(rec: ArchiveRecord, lang: Language) {
  return lang === 'zh' ? rec.titleZh : rec.titleEn;
}

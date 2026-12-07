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
  summaryZh: '姓名字段已遮蔽',
  summaryEn: 'Name field obscured',
  bodyZh: [
    '档案编号：83-104',
    '--------------------------------------------------',
    '所属科室：综合档案更正署 · B 区值班组',
    '文员姓名：████████████',
    '行政工号：██████',
    '入职年份：257█ 年',
    '当前状态：在岗',
  ],
  bodyEn: [
    'RECORD NO.: 83-104',
    '--------------------------------------------------',
    'DIVISION: General Archive & Correction Office — Sector B',
    'CLERK NAME: ████████████',
    'ADMIN ID: ██████',
    'HIRE YEAR: 257█',
    'STATUS: Active',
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
  return ARCHIVE_DB_RECORDS.map((rec) =>
    rec.id === 'ARC-83-104' ? ARC_83_104_STAGE2_REDACTED : rec
  );
}

export function getArchiveTitle(rec: ArchiveRecord, lang: Language) {
  return lang === 'zh' ? rec.titleZh : rec.titleEn;
}

import { Language } from '../types';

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

export const ARCHIVE_DB_RECORDS: ArchiveRecord[] = [
  {
    id: 'ARC-84-103',
    codeZh: '档 84-103',
    codeEn: 'ARC-84-103',
    categoryZh: '人事通报',
    categoryEn: 'PERSONNEL',
    date: '1984-10-29',
    titleZh: '地下 B 区夜间值班主管调任通报',
    titleEn: 'Sector B Night Supervisor Reassignment',
    summaryZh: 'H. Lindqvist 调离，A. Vance 接任',
    summaryEn: 'H. Lindqvist reassigned; A. Vance appointed',
    bodyZh: [
      '档案编号：84-103',
      '发布部门：市政人事与档案总署',
      '生效日期：1984 年 10 月 29 日',
      '--------------------------------------------------',
      '原地下 B 区夜间值班主管 H. Lindqvist 已于十月调往地面档案总库，',
      '其名下 B 区主管职务自十一月一日起正式终止。',
      '',
      '现由 A. Vance 接任地下 B 区夜班值班主管，通行许可 CL-1984-B2 维持有效。',
    ],
    bodyEn: [
      'RECORD NO.: 84-103',
      'ISSUER: Personnel & Archive Directorate',
      'EFFECTIVE: Oct 29, 1984',
      '--------------------------------------------------',
      'Former Sector B Night Shift Supervisor H. Lindqvist was reassigned to',
      'Ground Central Vault in October 1984 and is no longer active in Sector B.',
      '',
      'A. Vance has assumed Night Shift Supervisor duties. Clearance permit',
      'CL-1984-B2 remains valid.',
    ],
  },
  {
    id: 'ARC-84-101',
    codeZh: '档 84-101',
    codeEn: 'ARC-84-101',
    categoryZh: '仓储配给',
    categoryEn: 'SUPPLY',
    date: '1984-11-12',
    titleZh: '十一月地下库房罐头配给核减记录',
    titleEn: 'November Canned Ration Adjustment',
    summaryZh: '军用罐头实存 180 听',
    summaryEn: 'Verified stock: 180 tins',
    bodyZh: [
      '档案编号：84-101',
      '核验日期：1984 年 11 月 12 日',
      '--------------------------------------------------',
      '地下 B 区第三批军用罐头原计划调拨 240 听，因地面冷库检修实际入库 180 听。',
      '黑麦面粉（340 公斤）与锅炉燃煤（12.5 吨）实盘无误。',
    ],
    bodyEn: [
      'RECORD NO.: 84-101',
      'VERIFIED: Nov 12, 1984',
      '--------------------------------------------------',
      'Batch 3 canned rations adjusted from 240 tins to 180 tins.',
      'Rye flour (340 kg) and coal reserve (12.5 t) verified nominal.',
    ],
  },
  {
    id: 'ARC-84-102',
    codeZh: '档 84-102',
    codeEn: 'ARC-84-102',
    categoryZh: '工程检修',
    categoryEn: 'FACILITIES',
    date: '1984-11-12',
    titleZh: '锅炉排气例行检修改期通知',
    titleEn: 'Boiler Exhaust Inspection Reschedule',
    summaryZh: '检修顺延至 1984-11-18 02:00',
    summaryEn: 'Moved to Nov 18, 1984 02:00',
    bodyZh: [
      '档案编号：84-102',
      '--------------------------------------------------',
      '原定于 11 月 12 日凌晨 02:00 进行的地下 B 区锅炉排气检修顺延至',
      '1984 年 11 月 18 日 02:00。信使入口仍为北侧货梯通道。',
    ],
    bodyEn: [
      'RECORD NO.: 84-102',
      '--------------------------------------------------',
      'Boiler exhaust inspection originally set for Nov 12, 1984 02:00',
      'is rescheduled to Nov 18, 1984 02:00. Courier entry unchanged.',
    ],
  },
  {
    id: 'ARC-84-104',
    codeZh: '档 84-104',
    codeEn: 'ARC-84-104',
    categoryZh: '工位备案',
    categoryEn: 'STATION',
    date: '1984-11-13',
    titleZh: '地下 B 区值班文员登记表',
    titleEn: 'Sector B Duty Clerk Registry',
    summaryZh: '姓名字段损坏',
    summaryEn: 'Name field corrupted',
    bodyZh: [
      '档案编号：84-104',
      '--------------------------------------------------',
      '所属科室：地下 B 区档案更正组',
      '文员姓名：████████████',
      '行政工号：██████',
      '入职年份：198█ 年',
      '当前状态：在岗',
    ],
    bodyEn: [
      'RECORD NO.: 84-104',
      '--------------------------------------------------',
      'DIVISION: Sub-Level Sector B Archive Unit',
      'CLERK NAME: ████████████',
      'ADMIN ID: ██████',
      'HIRE YEAR: 198█',
      'STATUS: Active',
    ],
  },
];

export function getArchiveTitle(rec: ArchiveRecord, lang: Language) {
  return lang === 'zh' ? rec.titleZh : rec.titleEn;
}

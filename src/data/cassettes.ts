import { CassetteId, Language } from '../types';

export interface CassetteTapeSpec {
  id: CassetteId;
  shellColor: string;
  labelAccent: string;
  codeZh: string;
  codeEn: string;
  titleZh: string;
  titleEn: string;
  durationSec: number;
  linesZh: string[];
  linesEn: string[];
}

export const CASSETTE_TAPES: Record<CassetteId, CassetteTapeSpec> = {
  tape_handover: {
    id: 'tape_handover',
    shellColor: '#3c464f',
    labelAccent: '#c49a52',
    codeZh: '交班带 01',
    codeEn: 'SHIFT-01',
    titleZh: '夜班交接录音',
    titleEn: 'Night Shift Handover',
    durationSec: 28,
    linesZh: [
      '（磁带沙沙走了两秒）试一下音。2583 年——11 月 13 日，302 号工位交班备忘，亚瑟·万斯。',
      '今晚桌上留了三份核销表。配给和排班对着纸质简报划就行，人事名录去终端档案库核一下。',
      '设施科总算把气动管道的密封圈换了，传输筒再也不会卡在半截。送件前记得夹分类标签卡，省得楼上挑刺。',
      '配给科新补了「小芦苇」饼干，我留了两包在显示器边上。下半夜湿冷，配口咖啡正好压压胃。',
      '收工前别忘了关台灯。我明天轮休，后天见。',
    ],
    linesEn: [
      '(Steady tape hiss settles) ...Testing. November thirteenth, twenty-five — eighty-three, Workstation 302 handover. Arthur Vance speaking.',
      'Three forms left on the desk tonight. Rations and schedules match the paper bulletins; verify the personnel roll against Archive DB.',
      'Facilities finally swapped the pneumatic chute gasket, so canisters stop jamming halfway up the shaft. Clip a tag card before dropping them, or upstairs gets testy.',
      'Commissary brought back "Little Reed" Biscuits—left two sleeves by the monitor. Good with coffee once the damp gets into your knees.',
      'Switch off the desk lamp before you head out. I am off tomorrow—catch you after.',
    ],
  },
  tape_ambient: {
    id: 'tape_ambient',
    shellColor: '#3b4a3e',
    labelAccent: '#7da184',
    codeZh: '设备巡检',
    codeEn: 'MAINT-B2',
    titleZh: 'B区设施例行巡检带',
    titleEn: 'Sector B Facilities Check',
    durationSec: 26,
    linesZh: [
      '（上层通风道低沉的嗡鸣，夹杂一声短促的校准音）',
      'B 区设施科例行巡检，维修主管霍尔。2583 年 11 月 12 日凌晨。已于地下一层外侧核验隔舱密封门。',
      'B-2 号人员电梯待配给科补发配件，仍暂停使用。回风风阀锁定单人值守标准。三号气动管道气压平稳，承担本工位全部往来投递。',
      '（隔墙后传来均匀、极轻的金属敲击声，持续三秒）',
      '走廊四号镇流器轻微低鸣，暂不更换。北侧暖气管余压在隔墙后释放，属正常热胀。记录完毕。',
    ],
    linesEn: [
      '(Low upper-shaft ventilation drone, followed by a brief calibration tone)',
      'Sector B Facilities check, Maintenance Lead Hall. Early hours of November 12, 2583. Outer bulkhead seal inspected from Level 1.',
      'Personnel lift B-2 remains out of service pending parts from Supply. Air damper locked to single-occupant spec. Pneumatic Line 3 holds steady pressure and handles all station exchange.',
      '(A faint, even metallic tapping carries for three seconds from behind the bulkhead)',
      'Corridor ballast four hums—leave in service. North steam line bleeding residual pressure behind the bulkhead; knocking is normal thermal expansion. End of log.',
    ],
  },
  tape_personal: {
    id: 'tape_personal',
    shellColor: '#2a2623',
    labelAccent: '#b35c44',
    codeZh: '私人录音',
    codeEn: 'PERSONAL',
    titleZh: '个人备忘磁带',
    titleEn: 'Personal Memo Tape',
    durationSec: 32,
    linesZh: [
      '（轻微的按键咔哒声，随后是缓慢平稳的走带底噪）',
      '把中层抽屉的铜锁换了新密码。前两天连班脑子发木，老记不清前一晚锁没锁柜子，干脆在这儿留一句。',
      '前两位是她今年的岁数——照着桌上的台历，从相册里 2580 年那张二十五岁蜡烛照往后算就行。',
      '后两位省事，就是我工号最末那两个数，客厅合影白边上随手写过的那个。',
      '（磁带安静转了两秒）……别抄在纸上，心里记着。',
    ],
    linesEn: [
      '(Soft plastic click, then slow steady reel hiss)',
      'Reset the brass padlock on the middle drawer. After a couple double shifts my head gets foggy and I cannot remember whether I locked it the night before, so I am leaving this here.',
      'First two digits are how old she is this year—count forward from the twenty-five candle photo in the album using the desk calendar.',
      'Last two are easy: the last two digits of my clerk number, the same ones penciled on the white border of the living-room print.',
      '(Quiet pause over turning spools) ...Do not write it on paper. Keep it in your head.',
    ],
  },
};

export const CASSETTE_S3_ECHOES: Record<
  'A' | 'B',
  Record<CassetteId, { en: string; zh: string }>
> = {
  A: {
    tape_handover: {
      en: 'A clean splice click right before "eighty-three." You have been replaying a dead partner\'s voice to avoid sitting alone with what you did.',
      zh: '在“八三年”之前有一声极干脆的剪接咔哒。你一直反复放着旧搭档的录音，只是不敢独自面对自己犯下的事。',
    },
    tape_ambient: {
      en: 'Hall stood outside the concrete bulkhead. That slow knocking on the tape was coming from inside your own room.',
      zh: '霍尔一直站在水泥隔离舱壁外面。磁带里那阵缓慢的敲击声，是从你这间屋子里传出去的。',
    },
    tape_personal: {
      en: 'Your own voice sounds thinner on the second listen, like someone practicing a lie until the syllables stick.',
      zh: '再听一遍，你自己的声音听起来单薄发虚，像在把一句谎话背到舌头发麻。',
    },
  },
  B: {
    tape_handover: {
      en: 'Arthur\'s old voice feels like a polite postcard from another climate—warm enough to keep, no longer needed to explain this room.',
      zh: '亚瑟当年的声音像一张从另一种气候寄来的明信片——值得留作纪念，却已不再需要它来解释这间屋子。',
    },
    tape_ambient: {
      en: 'Behind the bulkhead, the steady tapping keeps the exact rhythm of the warm lamp and the petals opening on the cup.',
      zh: '隔离墙后那阵均匀的轻响，与温热的台灯和杯口舒展的花瓣踩着同一个节拍。',
    },
    tape_personal: {
      en: 'That voice belonged to Martin Hale in November 2580. It sounds kind, distant, and small—like a shell left neatly on the shore.',
      zh: '那是 2580 年 11 月马丁·黑尔留下的声音。温和、遥远、轻巧，像一枚工整留在岸边的旧壳。',
    },
  },
};

export function getCassetteS3Echo(
  route: 'A' | 'B',
  cassetteId: CassetteId,
  lang: Language
): string {
  return CASSETTE_S3_ECHOES[route][cassetteId][lang];
}

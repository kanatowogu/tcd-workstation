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
      en: 'Past "eighty-three," the motor drags. Beneath Arthur\'s sign-off, a drier voice—yours—whispers "plus two credits" until the leader tape snaps tight.',
      zh: '念过“八三年”后走带忽然变慢。在亚瑟的道别声底下，另一个干涩的嗓音——你自己的声音——低声重复着“加两工分”，直到磁带拉紧绷断。',
    },
    tape_ambient: {
      en: 'Hall\'s voice cuts out at 00:11. Fourteen seconds of wet scratching follow from inside the sealed room, then breathing right against the grille.',
      zh: '霍尔的巡检声在第 11 秒突然掐断。紧接着是十四秒潮湿的抓挠声，是从这间反锁的屋子里面贴着话筒录进去的。',
    },
    tape_personal: {
      en: 'The oxide flakes mid-sentence over Nora\'s age. Only the last line plays cleanly, twice in a row: "Do not write it on paper."',
      zh: '提到诺拉岁数那段磁粉剥落了，只剩最后一句异常清晰地连播了两遍：“别抄在纸上。”',
    },
  },
  B: {
    tape_handover: {
      en: 'The tape hiss softens into the hum of a warm refrigerator. Arthur sounds distant and small, like a neighbor talking across a fence while you finally sit down indoors.',
      zh: '磁带沙沙声柔化成了温热冰箱般的低鸣。亚瑟的声音变得很轻、很远，像隔着院墙在说话，而你终于安安稳稳坐进了屋里。',
    },
    tape_ambient: {
      en: 'The knocking behind the bulkhead slows to match your pulse. Steady, unhurried, like warm rain tapping a glass roof while the lamp dries your sleeves.',
      zh: '隔墙后的轻响慢了下来，正好跟上你的脉搏。平稳，不急不躁，像暖雨敲在玻璃棚顶，台灯正把你的袖口烘暖。',
    },
    tape_personal: {
      en: 'The tired voice reciting the lock code sounds like someone who packed up and moved out years ago. You listen without flinching, and let the spool run out in silence.',
      zh: '磁带里那个疲惫念出密码的男声，听起来像一个几年前就搬走的老熟人。你心平气和地听完，任由空带在安静里转到头。',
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

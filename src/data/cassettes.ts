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
    durationSec: 22.3,
    linesZh: [
      '（磁带沙沙走了两秒）试一下音。2583 年——11 月 13 日，302 号工位交班备忘，亚瑟·万斯。',
      '今晚桌上留了三份核销表。配给和排班对着纸质简报划就行，人事名录去终端档案库核一下。',
      '对了，送件前记得夹分类标签卡。上回漏夹一张，楼上把三份全退回来了。',
      '显示器边上那两包「小芦苇」我没拆……右边那包没拆。',
      '走的时候帮我关一下台灯。后天见。',
    ],
    linesEn: [
      '(Steady tape hiss settles) ...Testing. November thirteenth, twenty-five — eighty-three, Workstation 302 handover. Arthur Vance speaking.',
      'Three forms on the desk tonight. Check the rations and the rota against the paper bulletins. The staff list’s in the terminal archives.',
      'Oh, clip a category card to each form. I missed one last time and they sent all three back.',
      'Those two packs of Little Reed biscuits by the monitor are still sealed… Well, the one on the right is.',
      'Switch the lamp off for me on your way out. See you in two days.',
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
      'B-2 号人员电梯还在等配给科送配件，继续停用。',
      '三号气动管道压力正常，本站收发件都走这条管道。',
      '走廊四号灯的镇流器有点响，先用着。巡检完毕。',
    ],
    linesEn: [
      '(Low upper-shaft ventilation drone, followed by a brief calibration tone)',
      'Sector B Facilities check, Maintenance Lead Hall. Early hours of November 12, 2583. Outer bulkhead seal inspected from Level 1.',
      'Personnel lift B-2 is still out of service. Waiting on parts from Supply.',
      'Pressure on Pneumatic Line 3 is steady. All station mail goes through that line.',
      'The ballast on corridor light four hums a bit. Leave it in for now. End of rounds.',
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
      '她今年过几岁生日，就用几。那张吹蜡烛的照片还在相册里。',
      '后头还是我工号末两位。',
      '（磁带安静转了两秒）……别抄在纸上，心里记着。',
    ],
    linesEn: [
      '(Soft plastic click, then slow steady reel hiss)',
      'Reset the brass padlock on the middle drawer. After a couple double shifts my head gets foggy and I cannot remember whether I locked it the night before, so I am leaving this here.',
      'How old she turns this year. That photo of her blowing out the candles is still in the album.',
      'Then the last two digits of my staff number, same as before.',
      '(Quiet pause over turning spools) ...Do not write it on paper. Keep it in your head.',
    ],
  },
};

const handover = CASSETTE_TAPES.tape_handover;
export const CASSETTE_LINE_MS = 4300;
const extendedHandover: CassetteTapeSpec = {
  ...handover,
  linesZh: [...handover.linesZh,
    '马丁，你不必涂黑他们要求你涂黑的一切。',
    '系统也接受未经修改的档案，我以前试过。',
    '有时候，矛盾本身就值得被保留下来。',
    '他们更正了记录，却没有更正已经发生的事实。',
    '房间号码，以及原始报告中的失踪人数。',
  ],
  linesEn: [...handover.linesEn,
    "Martin, you don't have to black out everything they tell you to.",
    "The system accepts unaltered records, too. I've tried it before.",
    'Sometimes, a contradiction is worth keeping.',
    'They corrected the record. They did not correct what happened.',
    'The room number, and the number of missing persons in the original report.',
  ],
  durationSec: handover.durationSec + 5 * CASSETTE_LINE_MS / 1000,
};

export function playbackTape(id: CassetteId, stage: number) {
  return id === 'tape_handover' && stage >= 2 ? extendedHandover : CASSETTE_TAPES[id];
}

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
      en: 'Under the hiss there’s a low hum, like a fridge kicking on. Arthur’s voice fades halfway through his goodbye.',
      zh: '沙沙声底下响起一阵低鸣，像冰箱刚启动。亚瑟那句“后天见”说到一半，声音就轻了下去。',
    },
    tape_ambient: {
      en: 'The taps behind the wall get farther apart. For a few beats they fall in time with your pulse.',
      zh: '隔墙传来的轻敲声间隔越来越长。有那么几下，正好跟脉搏合上了。',
    },
    tape_personal: {
      en: 'That’s all he says. The tape keeps running.',
      zh: '话说完了。空带还转了好一阵。',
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

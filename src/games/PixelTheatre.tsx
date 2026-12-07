import { useEffect, useRef, type ReactNode } from 'react';
import type { V5CurdleBeat, V5PrimerTask } from '../data/v5EndingsAndSetpieces';

const WIDTH = 480;
const HEIGHT = 270;
const ASSET_DIR = 'assets/branch_b/';
const MANIFEST_PATH = `${ASSET_DIR}sprite_manifest.json`;

export type Sprite = {
  sheet: string;
  frameWidth: number;
  frameHeight: number;
  idle: number[];
  react?: number[];
  refuse?: number[];
  blink?: number[];
  talk?: number[];
  x: number;
  y: number;
  scale?: number;
  mirror?: boolean;
  anchor?: Point;
  eyes?: Point[];
  paperFace?: RevealRect;
};

export type SceneArt = {
  backdrop?: string;
  actors?: Sprite[];
  candles?: Point[];
};

type Point = { x: number; y: number };
export type RevealRect = { x: number; y: number; width: number; height: number };
type Manifest = {
  scenes: Record<string, SceneArt>;
  stagePresets?: SceneArt[];
  reveal?: {
    asset?: string;
    eyeBar?: RevealRect;
    pinpoints?: Point[];
    gazeLimit?: Point;
    mouthBar?: RevealRect;
    slit?: RevealRect;
    deskPhotoRect?: RevealRect;
    deskPhotoInk?: RevealRect[];
  };
};
type ShowState = 'idle' | 'accept' | 'refuse' | 'collapse';

export function endingAsset(path: string) {
  if (path.startsWith(import.meta.env.BASE_URL) || path.startsWith('/@fs/')) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

function isAsset(path: unknown): path is string {
  return typeof path === 'string' && /^(?:assets|textures)\/[\w./-]+$/.test(path) && !path.includes('..');
}

function isActor(sprite: unknown): sprite is Sprite {
  if (!sprite || typeof sprite !== 'object') return false;
  const { sheet, frameWidth, frameHeight, idle, react, refuse, blink, talk, x, y, scale } = sprite as Sprite;
  const frameList = (value: unknown) =>
    Array.isArray(value) && value.length > 0 && value.every((frame) => Number.isInteger(frame) && frame >= 0);
  return isAsset(sheet) && [frameWidth, frameHeight].every((n) => Number.isInteger(n) && n > 0) &&
    [x, y].every(Number.isFinite) && (scale === undefined || (Number.isFinite(scale) && scale > 0 && scale <= 16)) &&
    frameList(idle) && [react, refuse, blink, talk].every((frames) => frames === undefined || frameList(frames));
}

let manifest: Promise<Manifest> | undefined;

function point(value: unknown): value is Point {
  const p = value as Point | undefined;
  return Boolean(p && Number.isFinite(p.x) && Number.isFinite(p.y));
}

function rectangle(raw: unknown) {
  const rect = raw as (RevealRect & { w?: number; h?: number }) | undefined;
  if (!rect) return;
  const result = { x: rect.x, y: rect.y, width: rect.width ?? rect.w ?? 0, height: rect.height ?? rect.h ?? 0 };
  if (point(result) && result.width > 0 && result.height > 0) return result;
}

type ArtSprite = {
  file?: string; x?: number; y?: number; w?: number; h?: number; sheetWidth?: number; cellWidth?: number; cellHeight?: number;
  anchor?: Point; defaultScale?: number; frames?: Record<string, { col: number; row: number }>; eyeAnchors?: Point[]; paperFaceRect?: unknown;
};

function stagePresets(config: {
  sprites?: Record<string, ArtSprite>;
  backdrops?: Record<string, { file?: string; cakeCandlePositions?: Point[] }>;
}) {
  if (!config.sprites || !config.backdrops) return;
  const cast = [
    [['arthur', 134, 233], ['cutout_father', 263, 226], ['imp_host', 357, 244]],
    [['cutout_father', 79, 230], ['nora', 320, 226], ['clara', 381, 249]],
    [['marker_cherub', 79, 130], ['marker_cherub', 401, 124], ['nora', 306, 222], ['clara', 350, 232], ['imp_host', 189, 226]],
  ] as const;
  return ['classroom', 'livingroom', 'award_stage'].map((name, step) => {
    const background = config.backdrops?.[name];
    const actors = cast[step].flatMap(([id, x, y], index): Sprite[] => {
      const source = config.sprites?.[id];
      if (!source || !isAsset(source.file)) return [];
      const frameWidth = source.cellWidth ?? source.w ?? 0;
      const frameHeight = source.cellHeight ?? source.h ?? 0;
      const columns = Math.floor((source.sheetWidth ?? frameWidth) / frameWidth);
      if (frameWidth < 1 || frameHeight < 1 || columns < 1) return [];
      const fromCell = (pose: string) => {
        const cell = source.frames?.[pose];
        return cell ? cell.row * columns + cell.col : 0;
      };
      return [{
        sheet: source.file,
        frameWidth,
        frameHeight,
        idle: [id === 'imp_host' ? fromCell(step === 0 ? 'welcome' : 'polite_still') : Math.floor((source.x ?? 0) / frameWidth)],
        react: id === 'imp_host' ? [fromCell('offer_mint')] : undefined,
        refuse: id === 'imp_host' ? [fromCell('deadpan_halo')] : undefined,
        x, y,
        scale: (source.defaultScale ?? 1) * (step === 2 ? .82 : 1),
        mirror: id === 'marker_cherub' && index === 1,
        anchor: point(source.anchor) ? source.anchor : undefined,
        eyes: source.eyeAnchors?.filter(point),
        paperFace: rectangle(source.paperFaceRect),
      }];
    });
    return {
      backdrop: isAsset(background?.file) ? background.file : undefined,
      actors: actors.length ? actors : undefined,
      candles: background?.cakeCandlePositions?.filter(point),
    };
  });
}

export function loadBranchBManifest() {
  manifest ??= fetch(endingAsset(MANIFEST_PATH))
    .then(async (response) => response.ok ? response.json() : null)
    .then((config) => {
      if (config?.version !== 1 && config?.version !== '1.0') return { scenes: {} };
      const scenes = Object.fromEntries(Object.entries(config.scenes ?? {}).flatMap(([id, value]) => {
        if (!value || typeof value !== 'object') return [];
        const scene = value as SceneArt;
        return [[id, {
          backdrop: isAsset(scene.backdrop) ? scene.backdrop : undefined,
          actors: Array.isArray(scene.actors) ? scene.actors.filter(isActor) : undefined,
        }]];
      }));
      const reveal = config.reveal ?? {};
      const revealAsset = reveal.asset ?? reveal.file;
      const mouth = reveal.mouthBar;
      const gazeLimit = { x: reveal.eyeBar?.maxShiftX, y: reveal.eyeBar?.maxShiftY };
      return {
        scenes, stagePresets: stagePresets(config), reveal: {
          asset: isAsset(revealAsset) ? revealAsset : undefined,
          eyeBar: rectangle(reveal.eyeBar),
          pinpoints: [reveal.eyeBar?.leftPinpoint ?? reveal.leftPinpoint, reveal.eyeBar?.rightPinpoint ?? reveal.rightPinpoint].filter(point),
          gazeLimit: point(gazeLimit) ? gazeLimit : undefined,
          mouthBar: rectangle(mouth),
          slit: rectangle(mouth && { x: mouth.slitXStart, y: mouth.slitY, width: mouth.slitXEnd - mouth.slitXStart + 1, height: 1 }),
          deskPhotoRect: rectangle(reveal.deskPhotoRect),
          deskPhotoInk: Array.isArray(reveal.deskPhotoInk)
            ? reveal.deskPhotoInk
                .map((item: unknown) => rectangle(item))
                .filter((rect: RevealRect | undefined): rect is RevealRect => Boolean(rect))
            : undefined,
        }
      };
    }).catch(() => ({ scenes: {} }));
  return manifest;
}

type SpriteSource = HTMLImageElement | HTMLCanvasElement;

function prepareSheet(image: HTMLImageElement, magenta: boolean) {
  const sheet = document.createElement('canvas');
  sheet.width = image.naturalWidth;
  sheet.height = image.naturalHeight;
  const ctx = sheet.getContext('2d', { willReadFrequently: true });
  if (!ctx) return image;
  ctx.drawImage(image, 0, 0);
  const picture = ctx.getImageData(0, 0, sheet.width, sheet.height);
  const rgba = picture.data;
  if (rgba[3] < 128) return image;
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    if (magenta ? r > 95 && b > 80 && r > g * 1.55 && b > g * 1.25 && Math.abs(r - b) < 75
      : g > 88 && g > r * 1.55 && g > b * 1.45) rgba[i + 3] = 0;
  }
  ctx.putImageData(picture, 0, 0);
  return sheet;
}

const actors = [
  { hair: '#7b372b', highlights: '#bc6247', cloth: '#5066a0', shade: '#31315b', light: '#a0b7df', skin: '#ffcb8c', cheeks: '#e58572', size: 2 },
  { hair: '#3e2347', highlights: '#774969', cloth: '#b04a7e', shade: '#76365f', light: '#f5aece', skin: '#d99b73', cheeks: '#bb645c', size: 2 },
  { hair: '#694142', highlights: '#a76952', cloth: '#48a4a7', shade: '#316c80', light: '#b8ede1', skin: '#ffd294', cheeks: '#ec9175', size: 1.65 },
];

function drawActor(ctx: CanvasRenderingContext2D, step: number, x: number, y: number, tick: number, state: ShowState) {
  const variant = actors[step % actors.length];
  const dark = '#251829';
  const blink = tick % 34 === 31;
  const confused = state === 'refuse' || state === 'collapse';
  const bounce = state === 'accept' ? [0, -4, -7, -4][tick % 4] : [0, 0, -1, -2, -2, -1][tick % 6];
  const brokenShift = state === 'collapse' && tick % 4 === 2 ? 3 : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(variant.size, variant.size);
  const px = (ink: string, a: number, b: number, w: number, h: number) => {
    ctx.fillStyle = ink;
    ctx.fillRect(a, b, w, h);
  };
  px('#57305b63', -11, 0, 22, 3);
  ctx.translate(brokenShift, bounce);
  px(dark, -8, -6, 6, 7);
  px(dark, 2, -6, 6, 7);
  px(variant.shade, -7, -5, 4, 4);
  px(variant.shade, 3, -5, 4, 4);
  px(dark, -9, -15, 18, 10);
  px(variant.cloth, -8, -14, 16, 8);
  px(variant.shade, -7, -8, 14, 2);
  px(variant.light, -2, -14, 4, 4);
  px(variant.shade, -1, -12, 2, 5);
  const hand = (side: -1 | 1, raised: boolean) => {
    ctx.save();
    ctx.scale(side, 1);
    const height = raised ? -21 : -13;
    px(dark, 8, height, 5, raised ? 10 : 8);
    px(variant.cloth, 8, height + 1, 4, raised ? 8 : 6);
    px(variant.skin, 10, raised ? height : height + 6, 3, 3);
    ctx.restore();
  };
  hand(-1, state === 'accept' || (step === 2 && tick % 8 < 3));
  hand(1, (!confused && tick % 12 < 6) || state === 'accept');
  px(dark, -8, -31, 16, 17);
  px(dark, -10, -27, 20, 10);
  px(variant.hair, -7, -30, 14, 15);
  px(variant.hair, -9, -26, 18, 8);
  px(variant.highlights, -5, -29, 9, 2);
  px(variant.skin, -7, -24, 14, 8);
  px(variant.skin, -5, -16, 10, 2);
  px(variant.hair, -8, -26, 7, 3);
  px(variant.hair, 5, -25, 3, 3);
  if (step === 1) {
    px(variant.hair, -9, -24, 3, 10);
    px(variant.hair, 7, -24, 2, 10);
  }
  if (step === 2) {
    px(dark, 5, -33, 5, 5);
    px(variant.light, 5, -32, 4, 3);
  }
  px(dark, -4, -22, 2, blink ? 1 : 3);
  px(dark, 3, -22 - Number(confused), 2, blink ? 1 : 3);
  px(variant.cheeks, -6, -19, 2, 1);
  px(variant.cheeks, 5, -19, 2, 1);
  px(dark, confused ? -1 : -2, -18, confused ? 2 : 5, 1 + Number(tick % 5 > 1));
  if (!confused && tick % 5 > 1) px('#fff2d6', -1, -18, 3, 1);
  ctx.restore();
}

function drawSheetActor(ctx: CanvasRenderingContext2D, actor: Sprite, image: SpriteSource, tick: number,
  state: ShowState, offset: number, stretch: number, eyeMotion: Point | undefined, speaking: boolean) {
  const blink = state === 'idle' && !eyeMotion && tick > 0 && tick % 23 === 19;
  const frames = state === 'refuse' || state === 'collapse'
    ? actor.refuse ?? actor.react ?? actor.idle
    : state === 'accept' ? actor.react ?? actor.idle
      : (blink && actor.blink) || (speaking && actor.talk) || actor.idle;
  const frame = frames[tick % frames.length];
  const columns = Math.floor(image.width / actor.frameWidth);
  const rows = Math.floor(image.height / actor.frameHeight);
  if (!columns || frame >= columns * rows) return false;
  const width = Math.round(actor.frameWidth * (actor.scale ?? 1) / stretch);
  const height = Math.round(actor.frameHeight * (actor.scale ?? 1) * stretch);
  const ratioX = width / actor.frameWidth;
  const ratioY = height / actor.frameHeight;
  const sx = (frame % columns) * actor.frameWidth;
  const sy = Math.floor(frame / columns) * actor.frameHeight;
  const ax = Math.round((actor.anchor?.x ?? actor.frameWidth / 2) * ratioX);
  const ay = Math.round((actor.anchor?.y ?? actor.frameHeight) * ratioY);
  const blinking = blink && !actor.blink;
  ctx.save();
  ctx.translate(Math.round(actor.x), Math.round(actor.y + offset));
  if (actor.mirror) ctx.scale(-1, 1);
  ctx.drawImage(image, sx, sy, actor.frameWidth, actor.frameHeight, -ax, -ay, width, height);
  if (eyeMotion || blinking) {
    ctx.fillStyle = '#23182a';
    for (const eye of actor.eyes ?? []) {
      const x = Math.round(eye.x * ratioX) - ax;
      const y = Math.round(eye.y * ratioY) - ay;
      ctx.drawImage(image, sx + eye.x - 1, sy + eye.y + 3, 3, 1, x - 1, y - 1, 3, 4);
      ctx.fillRect(x - 1 + Math.round(eyeMotion?.x ?? 0), y + Math.round(eyeMotion?.y ?? 0), 2, blinking ? 1 : 2);
    }
  }
  if (eyeMotion && actor.paperFace) {
    const { x, y, width: faceWidth, height: faceHeight } = actor.paperFace;
    ctx.translate(Math.round(x * ratioX) - ax, Math.round(y * ratioY) - ay);
    ctx.fillStyle = '#ded5ba';
    ctx.fillRect(1, 1, Math.round(faceWidth * ratioX) - 1, Math.round(faceHeight * ratioY));
    ctx.rotate(.09);
    ctx.drawImage(image, sx + x, sy + y, faceWidth, faceHeight, -1, 0,
      Math.round(faceWidth * ratioX), Math.round(faceHeight * ratioY));
  }
  ctx.restore();
  return true;
}

type PrimerTarget = RevealRect & { id: string; accepts?: string };

export const PRIMER_TARGETS: Record<V5PrimerTask['id'], PrimerTarget[]> = {
  stamp_stars: [
    { id: 'stamp', x: 32, y: 135, width: 70, height: 49 },
    { id: 'ledger-1', accepts: 'stamp', x: 135, y: 49, width: 54, height: 48 },
    { id: 'ledger-2', accepts: 'stamp', x: 209, y: 49, width: 54, height: 48 },
    { id: 'ledger-3', accepts: 'stamp', x: 283, y: 49, width: 54, height: 48 },
  ],
  set_table: [
    { id: 'cup', x: 99, y: 181, width: 58, height: 48 },
    { id: 'ribbon', x: 322, y: 181, width: 58, height: 48 },
    { id: 'cup-place', accepts: 'cup', x: 174, y: 117, width: 38, height: 34 },
    { id: 'ribbon-place', accepts: 'ribbon', x: 268, y: 117, width: 38, height: 34 },
  ],
  tuck_imp: [
    { id: 'helper', x: 137, y: 140, width: 84, height: 95 },
    { id: 'brass-tray', accepts: 'helper', x: 253, y: 178, width: 92, height: 48 },
  ],
};

type PrimerArt = { task: V5PrimerTask['id']; placed: string[]; selected: string | null; wink: boolean };
type Mutation = V5CurdleBeat['visualCue'];
const PRIMER_ROOMS = ['classroom', 'livingroom', 'award_stage'];

function star(ctx: CanvasRenderingContext2D, x: number, y: number, shade: string) {
  ctx.fillStyle = '#a9573e';
  ctx.fillRect(x - 3, y - 11, 6, 21);
  ctx.fillRect(x - 11, y - 4, 22, 7);
  ctx.fillRect(x - 7, y + 5, 14, 4);
  ctx.fillStyle = shade;
  ctx.fillRect(x - 2, y - 9, 4, 16);
  ctx.fillRect(x - 9, y - 3, 18, 4);
  ctx.fillRect(x - 5, y + 1, 10, 5);
}

function drawPrimer(ctx: CanvasRenderingContext2D, primer: PrimerArt, since: number, tick: number) {
  const { task, placed, selected, wink } = primer;
  for (const target of PRIMER_TARGETS[task]) {
    const { id, x, y, width, height, accepts } = target;
    const filled = placed.includes(id);
    if (!accepts && PRIMER_TARGETS[task].some((slot) => slot.accepts === id && placed.includes(slot.id))) continue;
    const cx = Math.round(x + width / 2);
    const cy = Math.round(y + height / 2);
    ctx.save();
    ctx.translate(cx, cy);
    if (id === placed[placed.length - 1] && since < 180) {
      const squash = 1 - Math.sin(since / 180 * Math.PI) * .12;
      ctx.scale(1 / squash, squash);
    }
    if (id.startsWith('ledger')) {
      ctx.fillStyle = '#493048';
      ctx.fillRect(-21, -16, 46, 36);
      ctx.fillStyle = '#fff7dc';
      ctx.fillRect(-23, -19, 45, 36);
      ctx.fillStyle = '#dfb88e';
      for (let line = -10; line < 12; line += 7) ctx.fillRect(-18, line, 33, 2);
      if (filled) star(ctx, 0, 1, '#ffcf48');
    } else if (id === 'stamp') {
      ctx.fillStyle = '#512e48';
      ctx.fillRect(-18, 9, 36, 8);
      ctx.fillStyle = '#cc694b';
      ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#ffd180';
      ctx.fillRect(-12, -13, 24, 9);
      star(ctx, 0, 13, '#ffdd73');
    } else if (id === 'brass-tray') {
      ctx.fillStyle = '#6c3b36';
      ctx.fillRect(-42, -8, 84, 25);
      ctx.fillStyle = '#d99a46';
      ctx.fillRect(-40, -12, 80, 24);
      ctx.fillStyle = '#f4c16a';
      ctx.fillRect(-34, -8, 68, 15);
      if (filled) {
        ctx.fillStyle = '#e29486';
        ctx.fillRect(-28, -4, 56, 15);
        ctx.fillStyle = '#ffcfab';
        ctx.fillRect(-25, -5, 52, 4);
        if (wink && tick % 12 < 6) star(ctx, 34, -17, '#ffdd73');
      }
    } else if (id !== 'helper') {
      if (accepts && !filled) {
        ctx.fillStyle = '#fff0ab88';
        ctx.fillRect(-14, 5, 28, 6);
      } else if ((accepts ?? id) === 'cup') {
        ctx.fillStyle = '#743e57';
        ctx.fillRect(-12, -6, 24, 15);
        ctx.fillRect(9, -4, 8, 8);
        ctx.fillStyle = '#fa9d78';
        ctx.fillRect(-11, -5, 21, 11);
        ctx.fillStyle = '#fff4cf';
        ctx.fillRect(-11, -6, 21, 3);
      } else {
        ctx.fillStyle = '#f7e5c3';
        ctx.fillRect(-15, -6, 12, 11);
        ctx.fillRect(3, -6, 12, 11);
        ctx.fillRect(-5, -2, 10, 6);
        ctx.fillRect(-5, 5, 3, 6);
        ctx.fillRect(3, 5, 3, 6);
      }
    }
    if (id === selected) {
      ctx.strokeStyle = '#ffe16b';
      ctx.lineWidth = 2;
      ctx.strokeRect(-width / 2 + 2, -height / 2 + 2, width - 4, height - 4);
    }
    ctx.restore();
  }
}

function drawCurdlingWall(ctx: CanvasRenderingContext2D, mutation: Mutation, elapsed: number, cursor: Point) {
  const level = mutation === 'extra_joints' ? 0 : mutation === 'wallpaper_meat' ? 1 : 2;
  ctx.fillStyle = ['#f393811c', '#b7495945', '#8c253c72'][level];
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (!level) return;
  for (let row = 0; row < 7; row++) {
    for (let column = 0; column < 12; column++) {
      const x = WIDTH - (column + 1) * 16;
      const y = row * 16;
      const proximity = Math.max(0, 90 - Math.hypot((cursor.x + 1) * WIDTH / 2 - x,
        (cursor.y + 1) * HEIGHT / 2 - y));
      if (column + row * 1.6 > elapsed / 460 + proximity / 18 + (level - 1) * 10) continue;
      const tile = (row * 5 + column * 7) % 3;
      ctx.fillStyle = ['#8c1d35', '#a23849', '#b75261'][tile];
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#e78580';
      ctx.fillRect(x + 2 + tile, y + 2, 8, 2);
      ctx.fillRect(x + 7, y + 4, 6, 2);
      ctx.fillStyle = '#611a32';
      ctx.fillRect(x + 10, y + 6, 2, 5);
      ctx.fillRect(x + 6, y + 11, 5, 2);
    }
  }
}

function drawMutation(ctx: CanvasRenderingContext2D, actor: Sprite, mutation: Mutation, tick: number, offset: number) {
  ctx.save();
  ctx.translate(actor.x, Math.round(actor.y + offset));
  if (actor.sheet.includes('imp')) {
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? '#c86d77' : '#652640';
      ctx.fillRect(14 + i, -26 - i + tick % 3, 5, 4 + i);
    }
  }
  if (mutation === 'blooming_eyes') {
    const eyeY = actor.sheet.includes('cherub') ? -46 : -24;
    for (const x of [-12, 0, 12]) {
      ctx.fillStyle = '#cf647b';
      ctx.fillRect(x - 5, eyeY - 4, 11, 8);
      ctx.fillRect(x - 2, eyeY - 7, 5, 14);
      ctx.fillStyle = '#ffddbe';
      ctx.fillRect(x - 4, eyeY - 2, 9, 5);
      ctx.fillStyle = '#561633';
      ctx.fillRect(x - 1 + tick % 3, eyeY - 1, 2, 3);
    }
  }
  ctx.restore();
}

export function PixelTheatre({ sceneId, step, backdrop, state, interference = 0, previewArt, speaking = false,
  primer, mutation, children }: {
  sceneId: string;
  step: number;
  backdrop: string;
  state: ShowState;
  interference?: number;
  previewArt?: SceneArt;
  speaking?: boolean;
  primer?: PrimerArt;
  mutation?: Mutation;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reaction = useRef(state);
  const input = useRef(interference);
  const dialogue = useRef(speaking);
  const primerCue = useRef(primer);
  useEffect(() => { primerCue.current = primer; }, [primer]);
  const pointer = useRef<Point>({ x: 0, y: 0 });
  useEffect(() => { reaction.current = state; }, [state]);
  useEffect(() => { input.current = interference; }, [interference]);
  useEffect(() => { dialogue.current = speaking; }, [speaking]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let active = true;
    let art: SceneArt = previewArt ?? {};
    const start = performance.now();
    let phaseChangedAt = start;
    let previousState = reaction.current;
    let lastPlacement = 0;
    let placedCount = 0;
    let previousInterference = input.current;
    let spring = 0;
    let velocity = 0;
    let lastTime = start;
    let frameId = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const images = new Map<string, HTMLImageElement>();
    const prepared = new Map<HTMLImageElement, SpriteSource>();
    const imageAt = (path: string) => {
      let img = images.get(path);
      if (!img) {
        img = new Image();
        img.src = endingAsset(path);
        images.set(path, img);
      }
      return img.complete && img.naturalWidth > 0 ? img : undefined;
    };
    const spriteImage = (path: string) => {
      const image = imageAt(path);
      if (!image) return;
      let sheet = prepared.get(image);
      if (!sheet) {
        sheet = path.includes('nora') || path.includes('clara') ? prepareSheet(image, true) : prepareSheet(image, false);
        prepared.set(image, sheet);
      }
      return sheet;
    };
    const draw = (time: number) => {
      const current = reaction.current;
      const lesson = primerCue.current;
      if (lesson && placedCount !== lesson.placed.length) {
        placedCount = lesson.placed.length;
        lastPlacement = time;
      }
      const hover = input.current;
      const delta = Math.min(1 / 30, (time - lastTime) / 1000);
      const tick = reduced ? 0 : Math.floor((time - start) / (lesson ? 250 : 170));
      lastTime = time;
      if (current !== previousState || hover !== previousInterference) {
        phaseChangedAt = time;
        if (current === 'accept' || step === 0) velocity = -33;
        previousState = current;
        previousInterference = hover;
      }
      const freeze = !reduced && step >= 1 && (hover > 0 || current === 'refuse');
      if (!reduced && !freeze) {
        velocity += (-spring * 210 - velocity * 22) * delta;
        spring += velocity * delta;
      }
      const stretch = reduced ? 1 : Math.max(.85, Math.min(1.16, 1 - spring * .07));
      const offset = reduced ? 0 : spring * 2 + (freeze ? 0 : Math.sin(tick * .7) * 1.5);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = lesson ? '#fff8e2' : '#27203d';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      const alternate = backdrop ? imageAt(backdrop) : undefined;
      const room = (art.backdrop && imageAt(art.backdrop)) || alternate;
      if (room) ctx.drawImage(room, 0, 0, WIDTH, HEIGHT);
      if (mutation) drawCurdlingWall(ctx, mutation, reduced ? 9000 : time - start, pointer.current);
      if (room && !freeze && !reduced && tick % 3 !== 0) {
        ctx.fillStyle = '#fff3a4';
        for (const candle of art.candles ?? []) ctx.fillRect(candle.x, candle.y - 2 - tick % 2, 1, 3);
      }
      if (!lesson && !mutation && step >= 2 && (hover || current === 'refuse' || current === 'collapse')) {
        ctx.fillStyle = '#0c0a10';
        const bars = Math.min(3, hover + Number(current === 'refuse' || current === 'collapse'));
        const redactions = [[70, 56, 111], [294, 76, 110], [213, 59, 57]];
        for (const [x, y, width] of redactions.slice(0, bars)) ctx.fillRect(x, y, width, 10);
      }
      const onStage = art.actors?.flatMap((actor) => {
        const image = spriteImage(actor.sheet);
        return image ? [{ actor, image }] : [];
      });
      const visibleActors = onStage?.map(({ actor, image }, index) => {
        const hover = actor.sheet.includes('cherub') && current === 'idle' && !freeze && !reduced
          ? Math.round(Math.sin(tick * .44 + index) * 5) : 0;
        return drawSheetActor(ctx, actor, image, tick, current, offset + hover, stretch, freeze ? pointer.current : undefined,
          dialogue.current && !freeze && !reduced);
      });
      if (!visibleActors?.some(Boolean) && art.actors?.length !== 0) {
        drawActor(ctx, step, 251, 231, tick, current);
      }
      if (lesson) drawPrimer(ctx, lesson, reduced ? Infinity : time - lastPlacement, tick);
      if (current === 'collapse') {
        const elapsed = time - phaseChangedAt;
        if (elapsed < 450 && !reduced) {
          for (let i = 0; i < 7; i++) {
            const row = Math.round((i + 1) * HEIGHT / 8 + Math.sin(elapsed / 55 + i) * 6);
            ctx.drawImage(canvas, 0, row, WIDTH, 15, i % 2 ? -17 : 13, row, WIDTH, 15);
          }
        } else {
          const blocks = [[0, 0, 123, 75], [315, 0, 165, 94], [0, 156, 126, 67], [351, 74, 129, 128], [120, 0, 139, 57], [268, 114, 94, 55]];
          ctx.fillStyle = '#181c19';
          for (const [x, y, width, height] of blocks.slice(0, Math.min(6, Math.floor(elapsed / 130)))) {
            ctx.fillRect(x, y, width, height);
          }
        }
      }
      frameId = window.requestAnimationFrame(draw);
    };
    if (!previewArt) {
      loadBranchBManifest().then(({ scenes, stagePresets }) => {
        if (!active) return;
        const staged = primerCue.current || mutation;
        art = { ...stagePresets?.[step], ...scenes[staged ? `rpg_${step + 1}` : sceneId] };
        if (staged) {
          if (sceneId === 'curdle' && mutation === 'blooming_eyes') {
            const nora = scenes.rpg_2?.actors?.find((actor) => actor.sheet.includes('nora'));
            const cherub = scenes.rpg_3?.actors?.find((actor) => actor.sheet.includes('cherub'));
            art.actors = [...(art.actors ?? []),
              ...(nora ? [{ ...nora, x: 302, y: 236 }] : []),
              ...(cherub ? [{ ...cherub, x: 421, y: 153 }] : []),
            ];
          }
          art.backdrop ??= `${ASSET_DIR}tcd_primer_${PRIMER_ROOMS[step]}.png`;
          if (primerCue.current?.task === 'tuck_imp') {
            const helper = art.actors?.find((actor) => actor.sheet.includes('imp'));
            if (helper) art.actors = [{ ...helper, x: 178, y: 225 }];
          }
        }
      });
    }
    frameId = window.requestAnimationFrame(draw);
    return () => { active = false; window.cancelAnimationFrame(frameId); };
  }, [sceneId, step, backdrop, previewArt, mutation]);

  const stage = <canvas className="rpg-stage" ref={ref} width={WIDTH} height={HEIGHT} aria-hidden="true" data-testid="pixel-theatre"
    onPointerMove={(event) => {
      const box = event.currentTarget.getBoundingClientRect();
      pointer.current = { x: (event.clientX - box.left) / box.width * 2 - 1, y: (event.clientY - box.top) / box.height * 2 - 1 };
    }}
    onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; }} />;
  return children ? <div className="primer-stage">{stage}{children}</div> : stage;
}

// The low-resolution interlude reuses the reverse plate's hand as a cropped silhouette.
const BAYER_8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];

export function DreadPlate({ variant, index }: { variant: 'A' | 'B'; index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const gaze = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const { width, height } = canvas;
    const light = variant === 'A' ? [196, 30, 58] : [232, 220, 192];
    const dark = variant === 'A' ? [11, 2, 4] : [5, 5, 5];
    const image = new Image();
    image.src = endingAsset(`${ASSET_DIR}tcd_reveal_reverse_302.png`);
    ctx.imageSmoothingEnabled = false;
    const start = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cached: ImageData | undefined;
    const chair = variant === 'B' && index >= 2;
    const draw = () => {
      const elapsed = performance.now() - start;
      if (!cached && image.naturalWidth) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, width, height);
        if (chair) {
          ctx.drawImage(image, 365, 22, 96, 235, 0, 0, width, height);
          ctx.fillStyle = '#282828';
          ctx.fillRect(66, 34, 60, 80);
          ctx.fillStyle = '#525252';
          ctx.fillRect(64, 40, 4, 67);
          ctx.fillRect(70, 31, 52, 3);
          ctx.fillRect(124, 41, 4, 66);
          ctx.fillRect(62, 111, 68, 9);
          ctx.fillRect(94, 120, 4, 18);
          ctx.fillRect(72, 137, 48, 3);
        } else {
          const crop = index === 0 ? [301, 198, 151, 126] : index === 1 ? [190, 192, 128, 107] : [107, 18, 333, 245];
          ctx.drawImage(image, crop[0], crop[1], crop[2], crop[3], 0, 0, width, height);
        }
        cached = ctx.getImageData(0, 0, width, height);
        const pixels = cached.data;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const offset = (y * width + x) * 4;
            const tone = pixels[offset] * .67 - 14;
            const rgb = tone > BAYER_8[y % 8 * 8 + x % 8] * 3.3 ? light : dark;
            pixels.set(rgb, offset);
          }
        }
      }
      ctx.fillStyle = `rgb(${dark.join(',')})`;
      ctx.fillRect(0, 0, width, height);
      if (cached) ctx.putImageData(cached, !reduced && index === 0 && elapsed >= 3000 ? 1 : 0, 0);
      if (chair && (reduced || elapsed % 2000 < 1730)) {
        ctx.fillStyle = '#e8dcc0';
        ctx.fillRect(89 + gaze.current.x, 57 + gaze.current.y, 1, 1);
        ctx.fillRect(101 + gaze.current.x, 57 + gaze.current.y, 1, 1);
      }
    };
    draw();
    const timer = window.setInterval(draw, 125);
    return () => window.clearInterval(timer);
  }, [index, variant]);
  return <canvas className="dread-plate" ref={ref} width={variant === 'A' ? 320 : 192} height={variant === 'A' ? 180 : 160}
    aria-hidden="true" onPointerMove={(event) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      gaze.current = { x: Math.round(4 * (event.clientX - bounds.left) / bounds.width - 2),
        y: Math.round(4 * (event.clientY - bounds.top) / bounds.height - 2) };
    }} onPointerLeave={() => { gaze.current = { x: 0, y: 0 }; }} />;
}

import { useEffect, useRef } from 'react';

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
          pinpoints: [reveal.eyeBar?.leftPinpoint, reveal.eyeBar?.rightPinpoint].filter(point),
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

export function PixelTheatre({ sceneId, step, backdrop, state, interference = 0, previewArt, speaking = false }: {
  sceneId: string;
  step: number;
  backdrop: string;
  state: ShowState;
  interference?: number;
  previewArt?: SceneArt;
  speaking?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reaction = useRef(state);
  const input = useRef(interference);
  const dialogue = useRef(speaking);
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
      const hover = input.current;
      const delta = Math.min(1 / 30, (time - lastTime) / 1000);
      const tick = reduced ? 0 : Math.floor((time - start) / 170);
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
      ctx.fillStyle = '#27203d';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      const alternate = backdrop ? imageAt(backdrop) : undefined;
      const room = (art.backdrop && imageAt(art.backdrop)) || alternate;
      if (room) ctx.drawImage(room, 0, 0, WIDTH, HEIGHT);
      if (room && !freeze && !reduced && tick % 3 !== 0) {
        ctx.fillStyle = '#fff3a4';
        for (const candle of art.candles ?? []) ctx.fillRect(candle.x, candle.y - 2 - tick % 2, 1, 3);
      }
      if (step >= 2 && (hover || current === 'refuse' || current === 'collapse')) {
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
        if (active) art = { ...stagePresets?.[step], ...scenes[sceneId] };
      });
    }
    frameId = window.requestAnimationFrame(draw);
    return () => { active = false; window.cancelAnimationFrame(frameId); };
  }, [sceneId, step, backdrop, previewArt]);

  return <canvas className="rpg-stage" ref={ref} width={WIDTH} height={HEIGHT} aria-hidden="true" data-testid="pixel-theatre"
    onPointerMove={(event) => {
      const box = event.currentTarget.getBoundingClientRect();
      pointer.current = { x: (event.clientX - box.left) / box.width * 2 - 1, y: (event.clientY - box.top) / box.height * 2 - 1 };
    }}
    onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; }} />;
}

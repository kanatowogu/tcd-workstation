import './ponyStg.css';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActStage, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface PonyStgAppProps {
  lang: Language;
  actStage?: ActStage;
  routeBias?: 'neutral' | 'A' | 'B';
  isActive?: boolean;
  onTriggerBossCrash: () => void;
}

const FIELD_W = 384;
const FIELD_H = 468;
const PLAYER_HITBOX_R = 2.6;
const PREP_DURATION = 4.0; // 4 seconds opening preparation grace period
const FIXED_DT = 1 / 60; // Strict 60Hz fixed simulation step (16.6667ms)
const MAX_FRAME_DT = 0.05;
const MAX_SUBSTEPS = 3;

type StgScreen = 'title' | 'controls' | 'difficulty' | 'playing';
type StgDifficulty = 'easy' | 'normal' | 'hard';
type BulletColor = 'red' | 'cyan' | 'gold' | 'magenta' | 'blue';
type BulletShape = 'orb' | 'rice' | 'star';

interface DifficultyProfile {
  id: StgDifficulty;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  startingLives: number;
  startingBombs: number;
  bulletSpeedMult: number;
  bulletCountMult: number;
  fireIntervalMult: number;
  enemyHpMult: number;
  deathbombWindow: number;
}

const DIFFICULTY_PROFILES: Record<StgDifficulty, DifficultyProfile> = {
  easy: {
    id: 'easy',
    nameZh: '初阶',
    nameEn: 'EASY',
    descZh: '弹幕疏朗、节奏舒缓，适合初次踏入天国长廊的小恶魔。',
    descEn: 'Spacious patterns and gentle speed for first-time imps.',
    startingLives: 5,
    startingBombs: 4,
    bulletSpeedMult: 0.62,
    bulletCountMult: 0.52,
    fireIntervalMult: 1.35,
    enemyHpMult: 0.75,
    deathbombWindow: 0.26,
  },
  normal: {
    id: 'normal',
    nameZh: '常规',
    nameEn: 'NORMAL',
    descZh: '攻势紧凑有序，兼具闪避张力与清晰安全的通道。',
    descEn: 'Brisk, structured patterns with tense yet readable gaps.',
    startingLives: 4,
    startingBombs: 3,
    bulletSpeedMult: 0.80,
    bulletCountMult: 0.75,
    fireIntervalMult: 1.15,
    enemyHpMult: 0.88,
    deathbombWindow: 0.12,
  },
  hard: {
    id: 'hard',
    nameZh: '险境',
    nameEn: 'HARD',
    descZh: '全密度炽天使弹幕倾泻，面向老练的深渊先锋。',
    descEn: 'Full-density seraphic barrage for seasoned hellions.',
    startingLives: 3,
    startingBombs: 3,
    bulletSpeedMult: 1.0,
    bulletCountMult: 1.0,
    fireIntervalMult: 1.0,
    enemyHpMult: 1.0,
    deathbombWindow: 0.08,
  },
};

const DIFFICULTY_ORDER: StgDifficulty[] = ['easy', 'normal', 'hard'];

interface PlayerBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  kind: 'bolt' | 'needle';
}

interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  color: BulletColor;
  shape: BulletShape;
  age: number;
  grazed?: boolean;
}

interface Enemy {
  id: number;
  kind: 'cherub' | 'ophanim' | 'midboss' | 'boss';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  hp: number;
  maxHp: number;
  age: number;
  fireTimer: number;
  subTimer: number;
  volleyCount: number;
  phaseAngle: number;
  inDecree?: boolean;
}

interface PickupItem {
  x: number;
  y: number;
  vy: number;
  kind: 'malice' | 'soul';
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface SpawnFlash {
  x: number;
  y: number;
  r: number;
  color: string;
  life: number;
}

interface GameOverStats {
  outcome: 'lost' | 'clear' | 'survived';
  score: number;
  graze: number;
  timeText: string;
}

const BULLET_PALETTE: Record<
  BulletColor,
  { outer: string; mid: string; glow: string }
> = {
  red: { outer: '#ff2855', mid: '#ff7092', glow: 'rgba(255, 40, 85, 0.55)' },
  cyan: { outer: '#00d2ff', mid: '#7cecff', glow: 'rgba(0, 210, 255, 0.55)' },
  gold: { outer: '#ffb400', mid: '#ffe473', glow: 'rgba(255, 196, 30, 0.55)' },
  magenta: {
    outer: '#d838ff',
    mid: '#f09cff',
    glow: 'rgba(216, 56, 255, 0.55)',
  },
  blue: { outer: '#3377ff', mid: '#8cb8ff', glow: 'rgba(51, 119, 255, 0.55)' },
};

function scaleFanCount(baseCount: number, mult: number): number {
  const scaled = Math.max(1, Math.round(baseCount * mult));
  // Preserve odd/even aiming parity when baseCount >= 3 so aimed/gap patterns stay fair
  if (baseCount >= 3 && baseCount % 2 === 1 && scaled % 2 === 0) {
    return Math.max(1, scaled - 1);
  }
  if (baseCount >= 4 && baseCount % 2 === 0 && scaled % 2 === 1) {
    return Math.max(2, scaled + 1);
  }
  return scaled;
}

function scaleRingCount(baseCount: number, mult: number): number {
  return Math.max(8, Math.round((baseCount * mult) / 2) * 2);
}

// Pre-rendered offscreen sprite atlas for locked 60 FPS bullet rendering
function buildBulletAtlas(garden=false): Record<string, HTMLCanvasElement> {
  const atlas: Record<string, HTMLCanvasElement> = {};
  const colors: BulletColor[] = ['red', 'cyan', 'gold', 'magenta', 'blue'];

  for (const col of colors) {
    const pal = BULLET_PALETTE[col];

    // 1. Glowing Orb — 20x20
    const orb = document.createElement('canvas');
    orb.width = 20;
    orb.height = 20;
    const octx = orb.getContext('2d')!;
    const og = octx.createRadialGradient(10, 10, 1.5, 10, 10, 9.5);
    og.addColorStop(0, '#ffffff');
    og.addColorStop(0.38, '#ffffff');
    og.addColorStop(0.62, pal.mid);
    og.addColorStop(0.84, pal.outer);
    og.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = og;
    octx.beginPath();
    octx.arc(10, 10, 9.5, 0, Math.PI * 2);
    octx.fill();
    octx.strokeStyle = '#190f32';
    octx.lineWidth = 1.4;
    octx.beginPath();
    octx.arc(10, 10, 8.6, 0, Math.PI * 2);
    octx.stroke();
    atlas[`orb_${col}`] = orb;

    // 2. Angelic Feather / Spear Shard — 22x14 (pointing right at angle 0)
    const rice = document.createElement('canvas');
    rice.width = 22;
    rice.height = 14;
    const rctx = rice.getContext('2d')!;
    rctx.translate(11, 7);
    rctx.fillStyle = pal.glow;
    rctx.beginPath();
    rctx.ellipse(0, 0, 9.8, 5.2, 0, 0, Math.PI * 2);
    rctx.fill();
    rctx.fillStyle = pal.outer;
    rctx.beginPath();
    rctx.moveTo(9, 0);
    if (garden) {
      // A split petal, still with the bright centre and dark border of hostile fire.
      rctx.bezierCurveTo(4,-3,-5,-6,-8,-2);
      rctx.lineTo(-6,0);
      rctx.bezierCurveTo(-11,5,0,6,9,0);
    } else {
      rctx.quadraticCurveTo(2, -6.6, -7.5, 0);
      rctx.quadraticCurveTo(2, 6.6, 9, 0);
    }
    rctx.fill();
    rctx.strokeStyle = '#1c0c2e';
    rctx.lineWidth = 1.45;
    rctx.stroke();
    rctx.fillStyle = '#ffffff';
    rctx.beginPath();
    rctx.moveTo(6.2, 0);
    rctx.quadraticCurveTo(1.2, -2.4, -4.8, 0);
    rctx.quadraticCurveTo(1.2, 2.4, 6.2, 0);
    rctx.fill();
    atlas[`rice_${col}`] = rice;

    // 3. Radiant Seal Star — 22x22
    const star = document.createElement('canvas');
    star.width = 22;
    star.height = 22;
    const sctx = star.getContext('2d')!;
    sctx.translate(11, 11);
    const drawCrossStar = (outerR: number, innerR: number) => {
      sctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 4;
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (i === 0) sctx.moveTo(sx, sy);
        else sctx.lineTo(sx, sy);
      }
      sctx.closePath();
    };
    sctx.fillStyle = pal.glow;
    drawCrossStar(10.2, 4.2);
    sctx.fill();
    sctx.fillStyle = pal.outer;
    drawCrossStar(8.6, 3.4);
    sctx.fill();
    sctx.strokeStyle = '#1c0c2e';
    sctx.lineWidth = 1.5;
    sctx.stroke();
    sctx.fillStyle = '#ffffff';
    drawCrossStar(5.0, 2.0);
    sctx.fill();
    atlas[`star_${col}`] = star;
  }

  return atlas;
}

// Cache the illustration at two display pixels per texel. No per-frame
// gradients or procedural sprite construction during the denser patterns.
type Sky = 'dawn'|'dusk'|'rot'|'garden';
function skyFor(stage:ActStage,route:PonyStgAppProps['routeBias']):Sky {
  if(stage>=3 && route==='A') return 'rot';
  if(stage>=3 && route==='B') return 'garden';
  return stage===2?'dusk':'dawn';
}
function buildSkyBackdrops(sky:Sky): {
  normal: HTMLCanvasElement;
  decree: HTMLCanvasElement;
  lancet: HTMLCanvasElement;
} {
  const normal = document.createElement('canvas');
  normal.width = FIELD_W;
  normal.height = FIELD_H;
  const nctx = normal.getContext('2d')!;
  const ng = nctx.createLinearGradient(0, 0, 0, FIELD_H);
  ng.addColorStop(0, sky==='dawn' ? '#3d587d' : '#070c1e');
  ng.addColorStop(0.45, sky==='dawn' ? '#203767' : '#101d3c');
  ng.addColorStop(0.85, '#182b56');
  ng.addColorStop(1, '#203666');
  nctx.fillStyle = ng;
  nctx.fillRect(0, 0, FIELD_W, FIELD_H);

  // Distant heavenly gate glow on the horizon
  const mg = nctx.createRadialGradient(
    FIELD_W * 0.5,
    78,
    12,
    FIELD_W * 0.5,
    78,
    84
  );
  mg.addColorStop(0, 'rgba(255, 232, 170, 0.22)');
  mg.addColorStop(0.42, 'rgba(148, 186, 255, 0.10)');
  mg.addColorStop(1, 'rgba(12, 22, 48, 0)');
  nctx.fillStyle = mg;
  nctx.beginPath();
  nctx.arc(FIELD_W * 0.5, 78, 84, 0, Math.PI * 2);
  nctx.fill();

  for (let i = 0; i < 44; i++) {
    const sx = (i * 97 + 19) % FIELD_W;
    const sy = (i * 53 + 11) % (FIELD_H * 0.65);
    const alpha = 0.14 + (i % 5) * 0.045;
    nctx.fillStyle = `rgba(224, 236, 255, ${alpha})`;
    nctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
  }

  // The actual gates at the vanishing point, with layered cloud banks.
  const strip = document.createElement('canvas');
  strip.width=192; strip.height=60;
  const horizon=strip.getContext('2d')!;
  function ink(x:number,y:number,w:number,h:number,c:string) {
    horizon.fillStyle=c; horizon.fillRect(x,y,w,h);
  }
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=94+side*(17+6*i), y=14+2*i;
      ink(x,y,5,33-y,'#30365a'); ink(x,y,1,33-y,'#958677');
      ink(x-1,y,7,2,'#645877'); ink(x+2,y-5,1,5,'#c7a670');
      ink(x+1,y-3,3,1,'#c7a670');
    }
    for(let i=0;i<13;i++){
      const x=96+side*i, y=4+Math.floor(i*i/16);
      ink(x,y,1,25-y,'#725576'); ink(x,y+3,1,22-y,'#b38373');
      ink(x,y+4,1,21-y,'#394161'); ink(x,y+1,1,1,'#d7ad75');
      if(i%3===0) ink(x,y+5,1,20-y,'#927b6c');
    }
    for(let i=0;i<12;i++){
      const x=96+side*(26+i*7), y=20+Math.floor(Math.sin(i*3+side)*4);
      for(let j=-11;j<=11;j++){
        const d=Math.floor(Math.sqrt(121-j*j)*.6);
        ink(x+j,y-d,1,14+d,'#4e5e8a');
        ink(x+j,y-d,1,1,'#9b8a96');
        ink(x+j,y-d+3,1,2,'#646992');
      }
    }
  }
  ink(95,5,2,21,'#be9c76');ink(93,16,6,1,'#f3c383');
  ink(81,26,30,1,'#ccb181');ink(78,28,36,1,'#806474');
  nctx.imageSmoothingEnabled=false;
  nctx.drawImage(strip,0,0,FIELD_W,120);
  // Archangel Judgment Decree backdrop (deep crimson-gold sanctuary)
  const decree = document.createElement('canvas');
  decree.width = FIELD_W;
  decree.height = FIELD_H;
  const dctx = decree.getContext('2d')!;
  const dg = dctx.createLinearGradient(0, 0, 0, FIELD_H);
  dg.addColorStop(0, '#180614');
  dg.addColorStop(0.5, '#2b0b20');
  dg.addColorStop(1, '#140616');
  dctx.fillStyle = dg;
  dctx.fillRect(0, 0, FIELD_W, FIELD_H);

  // A single, pre-baked arcade tile. Leaded lights repeat at the sides of
  // the nave, leaving the central flight line free of bright fragments.
  const lancet = document.createElement('canvas');
  lancet.width = 27;
  lancet.height = 90;
  const tile = lancet.getContext('2d')!;
  function span(x: number, y: number, w: number, h: number, c: string) {
    tile.fillStyle = c;
    tile.fillRect(x,y,w,h);
  }
  span(2, 0, 23, 90, '#09132b');
  for (const x of [3, 21]) {
    span(x, 6, 3, 80, '#243456');
    span(x + 1, 4, 1, 82, '#4d5364');
    span(x - 1, 4, 5, 2, '#877657');
    span(x - 1, 10, 5, 1, '#636072');
    span(x - 1, 78, 5, 2, '#877657');
    span(x - 1, 82, 5, 1, '#636072');
  }
  for (const y of [0,86]) {
    span(0,y,27,4,'#101932');
    span(1,y+1,25,1,'#80705e');
    span(3,y+2,21,1,'#46475a');
  }
  for (let y=0;y<63;y++) {
    const half = Math.min(7, Math.floor(Math.sqrt(y * 4)));
    span(13-half,9+y,2*half+1,1,'#776854');
    span(14-half,9+y,Math.max(0,2*half-1),1,'#12162f');
    for (let x=2;x<half-1;x++) {
      const row = y % 14;
      const lead = x === Math.abs(7-row);
      const color = lead ? '#101527' : x < Math.abs(7-row) ? '#574669' : '#314779';
      span(13+x,9+y,1,1,color);
      span(13-x,9+y,1,1,color);
    }
    if (y%14===7) span(13,9+y,1,1,'#aa8752');
  }
  for (let i=0;i<5;i++) {
    const w=4-Math.abs(2-i);
    span(13-w,18+i,w*2+1,1,'#17213a');
    span(14-w,18+i,w*2-1,1,'#7c6452');
  }
  span(13,16,1,9,'#b49a65');
  span(10,20,7,1,'#b49a65');
  for (let i=0;i<6;i++) span(8+i*2,74,1,3,'#495573');
  if(sky==='garden'||sky==='rot'){
    const garden=sky==='garden';
    const dark=garden?'#4f2e4a':'#210f22';
    const leaf=garden?'#aa6963':'#6d2939';
    const light=garden?'#efaa78':'#ac6358';
    span(2,0,23,90,dark);
    for(let y=0;y<90;y++){
      const fold=Math.round(4*Math.sin(y*Math.PI/45));
      for(const side of [-1,1]){
        const x=12+side*(9-fold);
        span(x-1,y,4,1,leaf); span(x,y,1,1,light);
      }
    }
    if(garden){
      for(const y of [15,45,75]){
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          for(let d=3;d<12;d++){
            const x=13+Math.round(Math.cos(a)*d);
            const h=y+Math.round(Math.sin(a)*d);
            const r=d>6&&d<10?2:1;
            span(x-r,h-r,r*2,r*2,leaf);
            span(x,h,1,1,light);
          }
        }
        span(10,y-2,6,4,dark);span(11,y-1,4,2,light);
      }
    } else {
      for(const y of [14,60]){
        for(let i=-9;i<=9;i++){
          const depth=Math.floor(6*(1-(i/10)**2));
          span(13+i,y-depth-1,1,2*depth+3,leaf);
          span(13+i,y-depth+1,1,depth*2-1,light);
        }
        span(10,y-4,7,9,dark);span(11,y-3,2,2,light);
      }
      span(4,28,19,15,'#2c101d');span(5,29,17,13,'#58303a');
      tile.font='bold 8px monospace';tile.fillStyle='#be8b6a';tile.fillText('304',6,38);
    }
  }
  return { normal, decree, lancet };
}

function drawRoseWindowHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  t: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(t * 0.55);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.28, Math.sin(a) * radius * 0.28);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.rotate(-t * 1.1);
  ctx.strokeRect(-radius * 0.45, -radius * 0.45, radius * 0.9, radius * 0.9);
  ctx.restore();
}

function drawScrollingBackground(
  ctx: CanvasRenderingContext2D,
  backdrops: ReturnType<typeof buildSkyBackdrops>,
  t: number,
  decreeAlpha: number
) {
  ctx.drawImage(backdrops.normal, 0, 0);

  // Scrolling celestial avenue approaching the Pearly Gates
  const vanishX = FIELD_W / 2;
  const horizonY = 54;
  const roadBottomHalf = 150;
  const roadTopHalf = 34;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(vanishX - roadTopHalf, horizonY);
  ctx.lineTo(vanishX + roadTopHalf, horizonY);
  ctx.lineTo(vanishX + roadBottomHalf, FIELD_H);
  ctx.lineTo(vanishX - roadBottomHalf, FIELD_H);
  ctx.closePath();
  ctx.fillStyle = 'rgba(12, 22, 48, 0.64)';
  ctx.fill();

  ctx.strokeStyle = 'rgba(214, 192, 138, 0.16)';
  ctx.lineWidth = 1;
  for (const frac of [-1, -0.5, 0, 0.5, 1]) {
    ctx.beginPath();
    ctx.moveTo(vanishX + roadTopHalf * frac, horizonY);
    ctx.lineTo(vanishX + roadBottomHalf * frac, FIELD_H);
    ctx.stroke();
  }

  const scrollPhase = (t * 0.85) % 1;
  for (let i = 0; i < 11; i++) {
    const depth = (i + scrollPhase) / 11;
    const eased = depth * depth;
    const y = horizonY + eased * (FIELD_H - horizonY);
    const halfW = roadTopHalf + eased * (roadBottomHalf - roadTopHalf);
    ctx.strokeStyle = `rgba(218, 202, 158, ${0.06 + eased * 0.15})`;
    ctx.beginPath();
    ctx.moveTo(vanishX - halfW, y);
    ctx.lineTo(vanishX + halfW, y);
    ctx.stroke();
  }

  ctx.imageSmoothingEnabled = false;
  const offset = Math.floor(t * 48) % 180;
  for (let i=-1; i<3; i++) {
    const py = 180 * i + offset;
    ctx.drawImage(backdrops.lancet, -6, py, 54, 180);
    ctx.drawImage(backdrops.lancet, FIELD_W - 48, py, 54, 180);
  }

  // Drifting heavenly clouds
  const cloudFar = (t * 32) % 210;
  ctx.fillStyle = 'rgba(56, 82, 138, 0.22)';
  for (let c = -1; c < 4; c++) {
    const cy = c * 210 + cloudFar;
    const cx = ((c + 3) * 131) % (FIELD_W - 110);
    ctx.beginPath();
    ctx.ellipse(cx + 55, cy, 68, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const cloudNear = (t * 76) % 240;
  ctx.fillStyle = 'rgba(72, 102, 166, 0.14)';
  for (let c = -1; c < 3; c++) {
    const cy = c * 240 + cloudNear;
    const cx = ((c + 2) * 167 + 40) % (FIELD_W - 120);
    ctx.beginPath();
    ctx.ellipse(cx + 60, cy, 84, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting golden feathers & embers
  ctx.fillStyle = 'rgba(255, 226, 152, 0.24)';
  for (let d = 0; d < 18; d++) {
    const dy = ((d * 61 + t * (26 + (d % 3) * 14)) % (FIELD_H + 20)) - 10;
    const dx =
      (((d * 83 + Math.sin(t * 0.9 + d) * 18) % FIELD_W) + FIELD_W) % FIELD_W;
    ctx.fillRect(dx, dy, 1.8, 1.8);
  }
  ctx.restore();

  if (decreeAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = decreeAlpha * 0.88;
    ctx.drawImage(backdrops.decree, 0, 0);
    ctx.globalAlpha = decreeAlpha * 0.22;
    drawRoseWindowHalo(ctx, FIELD_W / 2, 152, 140, t * 0.5, '#ffd466');
    ctx.restore();
  }
}

/**
 * Cute winged little demon protagonist invading Heaven!
 * Crimson/deep-violet hair & tunic, pair of cute curved devil horns,
 * tiny fluttering bat wings, flicking imp tail, and twin crimson wisps.
 */
function drawDemonPlayerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bank: number,
  t: number,
  precision: boolean,
  invuln: boolean,
  optOffset: number,
  deathbombActive = false
) {
  // Twin orbiting crimson-magenta imp wisps
  const optX = 24 - optOffset * 13;
  const optY = 2 - optOffset * 17;
  for (const side of [-1, 1]) {
    const ox = x + side * optX;
    const oy = y + optY;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(t * 4.2 * side);
    ctx.fillStyle = 'rgba(255, 56, 134, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff66b2';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 5.0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe0f2';
    ctx.beginPath();
    ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (invuln && Math.floor(t * 18) % 2 === 0) {
    drawDemonHitbox(ctx, x, y, t, precision);
    return;
  }

  const wingFlap = Math.sin(t * 18) * 3.4;
  const tailWag = Math.sin(t * 11) * 3.2;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * 0.18);

  // Brief crimson warning ring during deathbomb grace window
  if (deathbombActive) {
    ctx.strokeStyle = 'rgba(255, 110, 180, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(t * 48) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cute pointed little devil tail peeking below tunic
  ctx.strokeStyle = '#8a143c';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(tailWag * 0.9, 15, tailWag, 19);
  ctx.stroke();
  ctx.fillStyle = '#ff3878';
  ctx.beginPath();
  ctx.moveTo(tailWag, 21.5);
  ctx.lineTo(tailWag - 3.2, 17.5);
  ctx.lineTo(tailWag + 3.2, 17.5);
  ctx.closePath();
  ctx.fill();

  // Tiny fluttering bat wings (left & right)
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#360d2d';
    ctx.strokeStyle = '#d93272';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(s * 5, -2);
    ctx.quadraticCurveTo(s * 14, -12 + wingFlap, s * 22, -7 + wingFlap);
    ctx.quadraticCurveTo(s * 18, -1 + wingFlap * 0.7, s * 17, 4 + wingFlap * 0.5);
    ctx.quadraticCurveTo(s * 13, 1 + wingFlap * 0.4, s * 11, 6 + wingFlap * 0.3);
    ctx.quadraticCurveTo(s * 8, 3, s * 5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 110, 174, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(s * 6, -1);
    ctx.lineTo(s * 16, 1 + wingFlap * 0.5);
    ctx.stroke();
  }

  // Deep-violet & crimson flared imp tunic
  ctx.fillStyle = '#5c1238';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(9.5, 11);
  ctx.quadraticCurveTo(0, 14, -9.5, 11);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#b01c52';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(6.2, 6);
  ctx.lineTo(-6.2, 6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ff6aa8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-9, 10.5);
  ctx.quadraticCurveTo(0, 13.2, 9, 10.5);
  ctx.stroke();

  // Cute crimson-violet bob hair & round head
  ctx.fillStyle = '#8f1848';
  ctx.beginPath();
  ctx.arc(0, -9, 7.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#df3a78';
  ctx.beginPath();
  ctx.ellipse(0, -11.5, 5.4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute curved little devil horns
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#ffccd8';
    ctx.strokeStyle = '#8a1438';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(s * 3.5, -14);
    ctx.quadraticCurveTo(s * 9.5, -18.5, s * 7.2, -23.5);
    ctx.quadraticCurveTo(s * 4.2, -19.5, s * 1.6, -15.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  drawDemonHitbox(ctx, x, y, t, precision);
}

function drawDemonHitbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  precision: boolean
) {
  if (precision) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 2.4);
    ctx.strokeStyle = 'rgba(255, 72, 152, 0.82)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
      ctx.stroke();
    }

    ctx.rotate(-t * 4.0);
    ctx.strokeStyle = 'rgba(218, 96, 255, 0.78)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const pulse = 1 + Math.sin(t * 16) * 0.09;
    ctx.beginPath();
    ctx.arc(x, y, 7.2 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 36, 128, 0.42)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff2878';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 48, 132, 0.62)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 1.9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 240, 248, 0.92)';
    ctx.fill();
  }
}

function drawEnemySprite(ctx: CanvasRenderingContext2D, en: Enemy, t: number) {
  const { x, y } = en;

  if (en.kind === 'cherub') {
    const flap = Math.sin(t * 15 + en.id) * 2.5;
    ctx.fillStyle = 'rgba(255, 224, 128, 0.20)';
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.ellipse(x - 11, y - 1 + flap, 7, 4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + 11, y - 1 + flap, 7, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e8b648';
    ctx.beginPath();
    ctx.arc(x, y, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4e0';
    ctx.beginPath();
    ctx.arc(x, y - 5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe570';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y - 11, 6, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (en.kind === 'ophanim') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 210, 80, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(t * 2.2);
    ctx.strokeStyle = '#ffd859';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#a8ecff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d42048';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (en.kind === 'midboss') {
    drawRoseWindowHalo(ctx, x, y, 36, t, 'rgba(255, 210, 96, 0.45)');
    const ratio = Math.max(0, en.hp / en.maxHp);
    ctx.beginPath();
    ctx.arc(x, y, 31, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.strokeStyle = '#ff5988';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    const flap = Math.sin(t * 11) * 3;
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.ellipse(x - 21, y - 3 + flap, 12, 6, -0.25, 0, Math.PI * 2);
    ctx.ellipse(x + 21, y - 3 + flap, 12, 6, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a838';
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x + 13, y + 12);
    ctx.lineTo(x - 13, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2855';
    ctx.beginPath();
    ctx.arc(x, y + 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stage 1 Archangel Boss · Six-Winged Seraphim
    drawRoseWindowHalo(
      ctx,
      x,
      y,
      54,
      t,
      en.inDecree ? 'rgba(255, 72, 128, 0.58)' : 'rgba(255, 218, 108, 0.50)'
    );

    const flap = Math.sin(t * 9) * 3.5;
    ctx.fillStyle = en.inDecree ? '#ffe6f0' : '#f4f8ff';
    for (const [ox, oy, rx, ry, ang] of [
      [-34, -14 + flap, 20, 7, -0.35],
      [34, -14 + flap, 20, 7, 0.35],
      [-30, 0 - flap * 0.7, 17, 6, -0.1],
      [30, 0 - flap * 0.7, 17, 6, 0.1],
      [-22, 12 + flap * 0.5, 13, 5, 0.28],
      [22, 12 + flap * 0.5, 13, 5, -0.28],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x + ox, y + oy, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f2be44';
    ctx.beginPath();
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x + 17, y + 18);
    ctx.lineTo(x - 17, y + 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2e7ed6';
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 10, y + 16);
    ctx.lineTo(x - 10, y + 16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff5e6';
    ctx.beginPath();
    ctx.arc(x, y - 14, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2052';
    ctx.fillRect(x - 4.5, y - 15, 2.5, 3);
    ctx.fillRect(x + 2, y - 15, 2.5, 3);

    ctx.strokeStyle = '#ffe588';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y - 26, 15, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

const DemonEmblemSvg: React.FC = () => (
  <svg
    viewBox="0 0 96 68"
    width="86"
    height="61"
    className="hc-demon-emblem"
    aria-hidden="true"
  >
    {/* Bat Wings */}
    <path
      d="M 42 36 Q 22 14 6 24 Q 14 34 15 44 Q 24 38 28 48 Q 35 42 42 44 Z"
      fill="#4c1038"
      stroke="#ff5c9e"
      strokeWidth="2"
    />
    <path
      d="M 54 36 Q 74 14 90 24 Q 82 34 81 44 Q 72 38 68 48 Q 61 42 54 44 Z"
      fill="#4c1038"
      stroke="#ff5c9e"
      strokeWidth="2"
    />
    {/* Little Imp Tunic */}
    <path
      d="M 48 34 L 61 56 Q 48 61 35 56 Z"
      fill="#7c1646"
      stroke="#ff88bc"
      strokeWidth="1.6"
    />
    {/* Curved Devil Horns */}
    <path
      d="M 41 21 Q 30 12 34 4 Q 40 11 45 18 Z"
      fill="#ffd4e0"
      stroke="#8a1438"
      strokeWidth="1.5"
    />
    <path
      d="M 55 21 Q 66 12 62 4 Q 56 11 51 18 Z"
      fill="#ffd4e0"
      stroke="#8a1438"
      strokeWidth="1.5"
    />
    {/* Head & Hair */}
    <circle cx="48" cy="28" r="11" fill="#a81d54" stroke="#ff70ab" strokeWidth="1.5" />
    <ellipse cx="48" cy="24" rx="7.5" ry="4" fill="#e64082" />
    {/* Glowing Imp Eyes */}
    <ellipse cx="44" cy="30" rx="2" ry="2.4" fill="#ffe680" />
    <ellipse cx="52" cy="30" rx="2" ry="2.4" fill="#ffe680" />
    {/* Forked Tail Accent */}
    <path
      d="M 56 54 Q 70 58 75 49"
      fill="none"
      stroke="#c82866"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <polygon points="78,44 71,48 76,53" fill="#ff3878" />
  </svg>
);

export const PonyStgApp: React.FC<PonyStgAppProps> = ({
  lang,
  actStage = 1,
  routeBias = 'neutral',
  isActive = true,
  onTriggerBossCrash,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const crash = useRef(onTriggerBossCrash);
  const pause = useRef(false);
  const [paused, setPaused] = useState(false);
  const setPause = useCallback((value: boolean) => {
    pause.current = value;
    setPaused(value);
  }, []);
  useEffect(() => { crash.current = onTriggerBossCrash; }, [onTriggerBossCrash]);
  const isActiveRef = useRef(isActive);
  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  // Direct DOM refs for zero-React-re-render 60 FPS HUD updates
  const scoreElRef = useRef<HTMLDivElement>(null);
  const impLifeElRef = useRef<HTMLDivElement>(null);
  const hellfireElRef = useRef<HTMLDivElement>(null);
  const maliceElRef = useRef<HTMLDivElement>(null);
  const grazeElRef = useRef<HTMLDivElement>(null);
  const timeElRef = useRef<HTMLDivElement>(null);

  const [screen, setScreen] = useState<StgScreen>('title');
  const [titleCursor, setTitleCursor] = useState<0 | 1>(0);
  const chooserOpened = useRef(-Infinity);
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<StgDifficulty>('normal');
  const [runId, setRunId] = useState(0);
  const [banner, setBanner] = useState<'prep' | 'none' | 'boss' | 'decree'>(
    'prep'
  );
  const [gameOver, setGameOver] = useState<GameOverStats | null>(null);

  const activeProfile = DIFFICULTY_PROFILES[selectedDifficulty];

  const startRunWithDifficulty = useCallback((diff: StgDifficulty) => {
    soundEngine.playCreditChime();
    setPause(false);
    setSelectedDifficulty(diff);
    setGameOver(null);
    setBanner('prep');
    setScreen('playing');
    setRunId((v) => v + 1);
  }, [setPause]);

  useEffect(() => {
    if (!isActive && screen === 'playing' && !gameOver) setPause(true);
  }, [isActive, screen, gameOver, setPause]);

  const returnToTitle = useCallback(() => {
    soundEngine.playKeyClick();
    setGameOver(null);
    setBanner('prep');
    setScreen('title');
  }, []);

  // Reset sidebar preview values cleanly when navigating Title / Difficulty menus
  useEffect(() => {
    if (screen === 'playing') return;
    const prof = DIFFICULTY_PROFILES[selectedDifficulty];
    if (scoreElRef.current) scoreElRef.current.textContent = '00000000';
    if (impLifeElRef.current)
      impLifeElRef.current.textContent = '♦ '.repeat(prof.startingLives).trim();
    if (hellfireElRef.current)
      hellfireElRef.current.textContent = '✦ '.repeat(prof.startingBombs).trim();
    if (maliceElRef.current) maliceElRef.current.textContent = '1.00 / 4.00';
    if (grazeElRef.current) grazeElRef.current.textContent = '0';
    if (timeElRef.current) timeElRef.current.textContent = '0:00';
  }, [screen, selectedDifficulty]);

  // Keyboard navigation for Title, Controls, and Difficulty Selection screens
  useEffect(() => {
    if (screen === 'playing') return;

    const onMenuKeyDown = (e: KeyboardEvent) => {
      if (!isActiveRef.current || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat) return;
      if (e.target instanceof Element && e.target.closest('.hc-stg-shell button:focus-visible') && ['Enter', ' '].includes(e.key)) return;
      const k = e.key.toLowerCase();

      if (screen === 'title') {
        if (k === 'arrowup' || k === 'w' || k === 'arrowdown' || k === 's') {
          e.preventDefault();
          e.stopPropagation();
          soundEngine.playKeyClick();
          setTitleCursor((prev) => (prev === 0 ? 1 : 0));
          return;
        }
        if (k === 'z' || k === 'enter' || k === ' ') {
          e.preventDefault();
          e.stopPropagation();
          soundEngine.playKeyClick();
          if (titleCursor === 0) {
            setScreen('difficulty');
          } else {
            setScreen('controls');
          }
        }
        return;
      }

      if (screen === 'controls') {
        if (k === 'x' || k === 'escape' || k === 'z' || k === 'enter' || k === ' ') {
          e.preventDefault();
          e.stopPropagation();
          soundEngine.playKeyClick();
          setScreen('title');
        }
        return;
      }

      if (screen === 'difficulty') {
        const idx = DIFFICULTY_ORDER.indexOf(selectedDifficulty);
        if (k === 'arrowup' || k === 'w') {
          e.preventDefault();
          e.stopPropagation();
          soundEngine.playKeyClick();
          const next = (idx + DIFFICULTY_ORDER.length - 1) % DIFFICULTY_ORDER.length;
          setSelectedDifficulty(DIFFICULTY_ORDER[next]);
          return;
        }
        if (k === 'arrowdown' || k === 's') {
          e.preventDefault();
          e.stopPropagation();
          soundEngine.playKeyClick();
          const next = (idx + 1) % DIFFICULTY_ORDER.length;
          setSelectedDifficulty(DIFFICULTY_ORDER[next]);
          return;
        }
        if (k === 'z' || k === 'enter' || k === ' ') {
          e.preventDefault();
          e.stopPropagation();
          startRunWithDifficulty(selectedDifficulty);
          return;
        }
        if (k === 'x' || k === 'escape') {
          e.preventDefault();
          e.stopPropagation();
          soundEngine.playKeyClick();
          setScreen('title');
        }
      }
    };

    window.addEventListener('keydown', onMenuKeyDown, true);
    return () => window.removeEventListener('keydown', onMenuKeyDown, true);
  }, [screen, titleCursor, selectedDifficulty, startRunWithDifficulty]);

  // Subtle animated celestial gate attract backdrop while on Title / Controls / Difficulty
  useEffect(() => {
    if (screen === 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const backdrops = buildSkyBackdrops(skyFor(actStage,routeBias));
    let raf = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let attractTime = 0;
    let hasRendered = false;

    const loop = (now: number) => {
      const rawDt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;
      if (!isActiveRef.current && hasRendered) {
        raf = window.requestAnimationFrame(loop);
        return;
      }
      accumulator += Math.min(MAX_FRAME_DT, rawDt);

      let steps = 0;
      while (accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
        attractTime += FIXED_DT * 0.55;
        accumulator -= FIXED_DT;
        steps += 1;
      }
      if (accumulator > FIXED_DT * MAX_SUBSTEPS) accumulator = 0;

      if (steps > 0 || !hasRendered) {
        drawScrollingBackground(ctx, backdrops, attractTime, 0);
        // Subtle floating demon silhouette drifting gently in the lower sky
        drawDemonPlayerSprite(
          ctx,
          FIELD_W * 0.5 + Math.sin(attractTime * 1.1) * 44,
          FIELD_H - 54 + Math.cos(attractTime * 1.6) * 5,
          Math.cos(attractTime * 1.1) * 0.45,
          attractTime * 1.4,
          false,
          false,
          0
        );
        hasRendered = true;
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [screen,actStage,routeBias]);

  // Core Gameplay Loop — ONLY active when screen === 'playing'
  useEffect(() => {
    if (screen !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const profile = DIFFICULTY_PROFILES[selectedDifficulty];
    const atlas = buildBulletAtlas(skyFor(actStage,routeBias)==='garden');
    const backdrops = buildSkyBackdrops(skyFor(actStage,routeBias));

    const keys = new Set<string>();
    const player = {
      x: FIELD_W / 2,
      y: FIELD_H - 68,
      bank: 0,
      optOffset: 0,
      shootCd: 0,
      invuln: 0,
      hellfireFlash: 0,
      deathbombTimer: 0,
    };

    let score = 0;
    let impLife = profile.startingLives;
    let hellfire = profile.startingBombs;
    let malice = 1.0;
    let graze = 0;
    let nextEnemyId = 1;
    let midbossSpawned = false;
    let bossSpawned = false;
    let bossEnteredAt = 0;
    let decreeTriggered = false;
    let decreeSince = 0;
    let bossDue = 85;
    let nextPickupChime = 0;
    let decreeAlpha = 0;
    let waveTimer = 0;
    let waveIndex = 0;
    let hudSyncTimer = 0;
    let shakeTimer = 0;
    let stageTime = 0;
    let isGameOver = false;

    let currentBanner: 'prep' | 'none' | 'boss' | 'decree' = 'prep';
    setBanner('prep');
    setGameOver(null);

    const pBullets: PlayerBullet[] = [];
    const eBullets: EnemyBullet[] = [];
    const enemies: Enemy[] = [];
    const pickups: PickupItem[] = [];
    const sparks: Spark[] = [];
    const flashes: SpawnFlash[] = [];

    const formatTime = (t: number) => {
      const m = Math.floor(t / 60);
      const s = String(Math.floor(t % 60)).padStart(2, '0');
      return `${m}:${s}`;
    };

    const spawnBullet = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      color: BulletColor,
      shape: BulletShape,
      radius = shape === 'orb' ? 5.2 : shape === 'star' ? 5.0 : 3.6
    ) => {
      if (eBullets.length >= 360) return;
      const svx = vx * profile.bulletSpeedMult;
      const svy = vy * profile.bulletSpeedMult;
      eBullets.push({
        x,
        y,
        vx: svx,
        vy: svy,
        angle: Math.atan2(svy, svx),
        radius,
        color,
        shape,
        age: 0,
      });
      if (flashes.length < 48) {
        flashes.push({
          x,
          y,
          r: radius * 2.2,
          color: BULLET_PALETTE[color].mid,
          life: 0.14,
        });
      }
    };

    const fireAimedFan = (
      x: number,
      y: number,
      baseCount: number,
      stepRad: number,
      speed: number,
      color: BulletColor,
      shape: BulletShape
    ) => {
      const count = scaleFanCount(baseCount, profile.bulletCountMult);
      // Slightly widen angular spacing on lower densities so corridors remain spacious
      const adjustedStep =
        count < baseCount ? stepRad * (1 + (baseCount - count) * 0.08) : stepRad;
      const base = Math.atan2(player.y - y, player.x - x);
      const half = (count - 1) / 2;
      for (let i = 0; i < count; i++) {
        const a = base + (i - half) * adjustedStep;
        spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, color, shape);
      }
    };

    const fireRing = (
      x: number,
      y: number,
      baseCount: number,
      startAngle: number,
      speed: number,
      color: BulletColor,
      shape: BulletShape
    ) => {
      const count = scaleRingCount(baseCount, profile.bulletCountMult);
      for (let i = 0; i < count; i++) {
        const a = startAngle + (Math.PI * 2 * i) / count;
        spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, color, shape);
      }
    };

    const destroyEnemy = (en: Enemy) => {
      score +=
        en.kind === 'midboss' ? 8000 : en.kind === 'ophanim' ? 1200 : 400;
      if (en.kind === 'midboss') {
        shakeTimer = 0.35;
        // Keep a short collection window instead of an empty 25-second runway.
        bossDue = Math.min(bossDue, stageTime - PREP_DURATION + 3.5);
      }
      const drops =
        en.kind === 'midboss' ? 8 : en.kind === 'ophanim' ? 3 : 2;
      for (let d = 0; d < drops; d++) {
        pickups.push({
          x: en.x + (Math.random() - 0.5) * 32,
          y: en.y + (Math.random() - 0.5) * 18,
          vy: -75 - Math.random() * 35,
          kind: d % 2 === 0 ? 'malice' : 'soul',
        });
      }
      for (let s = 0; s < 10; s++) {
        const a = (Math.PI * 2 * s) / 10;
        sparks.push({
          x: en.x,
          y: en.y,
          vx: Math.cos(a) * 110,
          vy: Math.sin(a) * 110,
          life: 0.35,
          maxLife: 0.35,
          color: '#ff8cc8',
          size: 3,
        });
      }
    };

    const triggerHellfire = () => {
      if (isGameOver || hellfire <= 0 || player.hellfireFlash > 0.2) return;
      hellfire -= 1;
      player.deathbombTimer = 0; // Cancels pending hit if deathbombed in time!
      player.hellfireFlash = 1.0;
      player.invuln = Math.max(player.invuln, 2.8);
      shakeTimer = 0.35;
      soundEngine.playStgBossAlarm();
      for (const b of eBullets) {
        pickups.push({ x: b.x, y: b.y, vy: -35, kind: 'soul' });
        score += 120;
      }
      eBullets.length = 0;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.hp -= 120;
        if (en.hp <= 0 && en.kind !== 'boss') {
          destroyEnemy(en);
          enemies.splice(i, 1);
        }
      }
    };

    const commitPlayerHit = () => {
      player.deathbombTimer = 0;
      impLife -= 1;
      shakeTimer = 0.4;
      soundEngine.playStgHit();

      for (let s = 0; s < 14; s++) {
        const a = (Math.PI * 2 * s) / 14;
        sparks.push({
          x: player.x,
          y: player.y,
          vx: Math.cos(a) * 140,
          vy: Math.sin(a) * 140,
          life: 0.42,
          maxLife: 0.42,
          color: '#ff4898',
          size: 3.2,
        });
      }

      if (impLife <= 0) {
        impLife = 0;
        isGameOver = true;
        if (impLifeElRef.current) impLifeElRef.current.textContent = '—';
        setGameOver({
          outcome: 'lost',
          score,
          graze,
          timeText: formatTime(stageTime),
        });
        return;
      }

      player.invuln = 2.6;
      hellfire = Math.max(hellfire, Math.min(2, profile.startingBombs));
      for (let k = eBullets.length - 1; k >= 0; k--) {
        const eb = eBullets[k];
        if (Math.hypot(eb.x - player.x, eb.y - player.y) < 88) {
          eBullets.splice(k, 1);
        }
      }
    };

    const handlePlayerCollision = () => {
      if (player.invuln > 0 || player.deathbombTimer > 0) return;
      if (hellfire > 0 && profile.deathbombWindow > 0) {
        player.deathbombTimer = profile.deathbombWindow;
        soundEngine.playStgHit();
      } else {
        commitPlayerHit();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isActiveRef.current || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) {
        keys.clear();
        return;
      }
      const k = e.key.toLowerCase();
      if (isGameOver) {
        if (e.repeat || (e.target instanceof Element && e.target.closest('.hc-gameover-overlay button') && ['enter', ' '].includes(k))) return;
        if (k === 'enter' || k === 'r' || k === 'z') {
          e.preventDefault();
          e.stopPropagation();
          startRunWithDifficulty(selectedDifficulty);
          return;
        }
        if (k === 'x' || k === 'escape') {
          e.preventDefault();
          e.stopPropagation();
          returnToTitle();
          return;
        }
        return;
      }
      if (pause.current && e.target instanceof Element && e.target.closest('.hc-pause button') && (k === 'enter' || k === ' ')) return;
      if (k === 'p' || (pause.current && (k === 'enter' || k === ' '))) {
        e.preventDefault();
        if (!e.repeat) {
          keys.clear();
          setPause(!pause.current);
        }
        return;
      }
      if (pause.current) return;
      if (
        [
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
          'w',
          'a',
          's',
          'd',
          'z',
          'x',
          'shift',
          ' ',
        ].includes(k)
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
      keys.add(k);
      if (k === 'x' && !e.repeat && stageTime >= PREP_DURATION) triggerHellfire();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keys.clear();
      if (!isGameOver) setPause(true);
    };
    const onVisibility = () => { if (document.hidden) onBlur(); };
    document.addEventListener('visibilitychange', onVisibility);

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Strictly fixed 1/60s simulation step — guarantees identical speed on high-refresh monitors!
    const stepSimulation = (dt: number): boolean => {
      if (isGameOver) return false;

      stageTime += dt;
      const isPrecision = keys.has('shift');

      if (player.deathbombTimer > 0) {
        player.deathbombTimer -= dt;
        if (player.deathbombTimer <= 0) {
          commitPlayerHit();
          if (isGameOver) return false;
        }
      }

      const speed = isPrecision ? 104 : 235;
      let dx = 0;
      let dy = 0;
      if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
      if (keys.has('arrowright') || keys.has('d')) dx += 1;
      if (keys.has('arrowup') || keys.has('w')) dy -= 1;
      if (keys.has('arrowdown') || keys.has('s')) dy += 1;
      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      player.x = Math.max(14, Math.min(FIELD_W - 14, player.x + dx * speed * dt));
      player.y = Math.max(24, Math.min(FIELD_H - 18, player.y + dy * speed * dt));
      player.bank += (dx - player.bank) * Math.min(1, dt * 14);
      player.optOffset +=
        ((isPrecision ? 1 : 0) - player.optOffset) * Math.min(1, dt * 16);
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (player.hellfireFlash > 0)
        player.hellfireFlash = Math.max(0, player.hellfireFlash - dt * 1.4);
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

      // 1. Demonic Magic Fire (Z / Space or continuous auto-fire)
      player.shootCd -= dt;
      if (player.shootCd <= 0) {
        player.shootCd = 0.072;
        pBullets.push(
          { x: player.x - 5, y: player.y - 12, vx: 0, vy: -580, dmg: 6, kind: 'bolt' },
          { x: player.x + 5, y: player.y - 12, vx: 0, vy: -580, dmg: 6, kind: 'bolt' }
        );
        const optX = 24 - player.optOffset * 13;
        const optY = 2 - player.optOffset * 17;
        if (isPrecision) {
          pBullets.push(
            { x: player.x - optX, y: player.y + optY - 8, vx: 0, vy: -640, dmg: 5.5, kind: 'needle' },
            { x: player.x + optX, y: player.y + optY - 8, vx: 0, vy: -640, dmg: 5.5, kind: 'needle' }
          );
          if (malice >= 2.0) {
            pBullets.push({
              x: player.x,
              y: player.y - 16,
              vx: 0,
              vy: -660,
              dmg: 5,
              kind: 'needle',
            });
          }
        } else {
          pBullets.push(
            { x: player.x - optX, y: player.y + optY - 6, vx: -72, vy: -560, dmg: 4.5, kind: 'needle' },
            { x: player.x + optX, y: player.y + optY - 6, vx: 72, vy: -560, dmg: 4.5, kind: 'needle' }
          );
          if (malice >= 2.0) {
            pBullets.push(
              { x: player.x - optX, y: player.y + optY - 4, vx: -140, vy: -530, dmg: 3.5, kind: 'needle' },
              { x: player.x + optX, y: player.y + optY - 4, vx: 140, vy: -530, dmg: 3.5, kind: 'needle' }
            );
          }
        }
        if (Math.random() < 0.2) soundEngine.playStgShoot();
      }

      // 2. Stage Choreography (after 4.0s prep)
      const combatTime = stageTime - PREP_DURATION;
      const fireCadence = profile.fireIntervalMult;
      const hpMult = profile.enemyHpMult;

      if (combatTime >= 0) {
        waveTimer += dt;

        if (combatTime < 26) {
          if (waveTimer >= 1.15 * fireCadence) {
            waveTimer = 0;
            waveIndex += 1;
            const fromLeft = waveIndex % 2 === 0;
            const cherubCount = profile.id === 'easy' ? 2 : 3;
            for (let k = 0; k < cherubCount; k++) {
              const tx = fromLeft ? 70 + k * 66 : FIELD_W - 70 - k * 66;
              const hp = Math.round(24 * hpMult);
              enemies.push({
                id: nextEnemyId++,
                kind: 'cherub',
                x: fromLeft ? -16 - k * 24 : FIELD_W + 16 + k * 24,
                y: 48 + k * 22,
                targetX: tx,
                targetY: 88 + (waveIndex % 3) * 22,
                hp,
                maxHp: hp,
                age: 0,
                fireTimer: (0.35 + k * 0.22) * fireCadence,
                subTimer: 0,
                volleyCount: waveIndex + k,
                phaseAngle: 0,
              });
            }
          }
        } else if (combatTime < 55) {
          if (waveTimer >= 2.15 * fireCadence) {
            waveTimer = 0;
            waveIndex += 1;
            const sideX = waveIndex % 2 === 0 ? 84 : FIELD_W - 84;
            const oHp = Math.round(70 * hpMult);
            const cHp = Math.round(26 * hpMult);
            enemies.push({
              id: nextEnemyId++,
              kind: 'ophanim',
              x: sideX,
              y: -22,
              targetX: sideX,
              targetY: 112,
              hp: oHp,
              maxHp: oHp,
              age: 0,
              fireTimer: 0.6 * fireCadence,
              subTimer: 0.95 * fireCadence,
              volleyCount: waveIndex,
              phaseAngle: waveIndex * 0.4,
            });
            enemies.push({
              id: nextEnemyId++,
              kind: 'cherub',
              x: FIELD_W - sideX,
              y: -14,
              targetX: FIELD_W / 2 + (waveIndex % 2 === 0 ? 64 : -64),
              targetY: 82,
              hp: cHp,
              maxHp: cHp,
              age: 0,
              fireTimer: 0.55 * fireCadence,
              subTimer: 0,
              volleyCount: waveIndex + 1,
              phaseAngle: 0,
            });
          }
        } else if (combatTime < 85 && !midbossSpawned) {
          midbossSpawned = true;
          const mHp = Math.round(620 * hpMult);
          enemies.push({
            id: nextEnemyId++,
            kind: 'midboss',
            x: FIELD_W / 2,
            y: -44,
            targetX: FIELD_W / 2,
            targetY: 116,
            hp: mHp,
            maxHp: mHp,
            age: 0,
            fireTimer: 0.85 * fireCadence,
            subTimer: 1.5 * fireCadence,
            volleyCount: 0,
            phaseAngle: 0,
          });
          soundEngine.playStgBossAlarm();
        } else if (combatTime >= bossDue && !bossSpawned) {
          bossSpawned = true;
          bossEnteredAt = stageTime;
          for (let i = enemies.length - 1; i >= 0; i--) {
            if (enemies[i].kind !== 'boss') enemies.splice(i, 1);
          }
          eBullets.length = 0;
          const bHp = Math.round(1600 * hpMult);
          enemies.push({
            id: nextEnemyId++,
            kind: 'boss',
            x: FIELD_W / 2,
            y: -58,
            targetX: FIELD_W / 2,
            targetY: 112,
            hp: bHp,
            maxHp: bHp,
            age: 0,
            fireTimer: 0.95 * fireCadence,
            subTimer: 1.4 * fireCadence,
            volleyCount: 0,
            phaseAngle: 0,
            inDecree: false,
          });
          soundEngine.playStgBossAlarm();
        }
      }

      // 3. Update Enemies & Patterns (difficulty-calibrated)
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.age += dt;
        en.x += (en.targetX - en.x) * Math.min(1, dt * 3.4);
        en.y += (en.targetY - en.y) * Math.min(1, dt * 3.4);
        en.fireTimer -= dt;
        en.subTimer -= dt;

        const bodyR =
          en.kind === 'boss'
            ? 18
            : en.kind === 'midboss'
              ? 14
              : en.kind === 'ophanim'
                ? 11
                : 8;
        if (
          en.hp > 0 && player.invuln <= 0 &&
          Math.hypot(en.x - player.x, en.y - player.y) < bodyR + PLAYER_HITBOX_R
        ) {
          handlePlayerCollision();
          if (isGameOver) return false;
        }

        if (en.kind === 'cherub') {
          if (en.fireTimer <= 0 && en.age < 5.5) {
            en.fireTimer = 1.05 * fireCadence;
            en.volleyCount += 1;
            if (en.volleyCount % 2 === 1) {
              fireAimedFan(en.x, en.y + 6, 3, 0.22, 178, 'cyan', 'rice');
            } else {
              fireAimedFan(en.x, en.y + 6, 4, 0.19, 168, 'gold', 'rice');
            }
          }
          if (en.age > 6.5) en.targetY = -60;
          if (en.age > 8.5) {
            enemies.splice(i, 1);
            continue;
          }
        } else if (en.kind === 'ophanim') {
          if (en.fireTimer <= 0 && en.age < 7.5) {
            en.fireTimer = 1.25 * fireCadence;
            en.phaseAngle += 0.22;
            fireRing(en.x, en.y, 16, en.phaseAngle, 118, 'gold', 'orb');
          }
          if (en.subTimer <= 0 && en.age < 7.5) {
            en.subTimer = 1.55 * fireCadence;
            en.volleyCount += 1;
            const count = en.volleyCount % 2 === 0 ? 5 : 4;
            fireAimedFan(
              en.x,
              en.y,
              count,
              0.17,
              190,
              count === 5 ? 'blue' : 'cyan',
              'rice'
            );
          }
          if (en.age > 8.5) en.targetY = -65;
          if (en.age > 10.5) {
            enemies.splice(i, 1);
            continue;
          }
        } else if (en.kind === 'midboss') {
          en.targetX = FIELD_W / 2 + Math.sin(en.age * 1.15) * 98;
          en.targetY = 108 + Math.cos(en.age * 0.9) * 18;
          if (en.fireTimer <= 0) {
            en.fireTimer = 0.78 * fireCadence;
            en.volleyCount += 1;
            if (en.volleyCount % 2 === 1) {
              fireAimedFan(en.x, en.y + 10, 5, 0.16, 198, 'cyan', 'rice');
            } else {
              fireAimedFan(en.x, en.y + 10, 6, 0.145, 186, 'gold', 'rice');
            }
          }
          if (en.subTimer <= 0) {
            en.subTimer = 1.75 * fireCadence;
            en.phaseAngle += 0.31;
            fireRing(en.x, en.y, 20, en.phaseAngle, 108, 'gold', 'star');
          }
          if (en.age > 26) {
            enemies.splice(i, 1);
            continue;
          }
        } else if (en.kind === 'boss') {
          const hpRatio = en.hp / en.maxHp;
          if (!en.inDecree && hpRatio <= 0.55) {
            en.inDecree = true;
            decreeTriggered = true;
            decreeSince = stageTime;
            eBullets.length = 0;
            shakeTimer = 0.3;
            soundEngine.playStgBossAlarm();
          }

          en.targetX = FIELD_W / 2 + Math.sin(en.age * 0.9) * 112;
          en.targetY = 104 + Math.sin(en.age * 1.6) * 20;

          if (!en.inDecree) {
            if (en.fireTimer <= 0) {
              en.fireTimer = 0.72 * fireCadence;
              en.volleyCount += 1;
              if (en.volleyCount % 2 === 1) {
                fireAimedFan(en.x, en.y + 12, 7, 0.135, 206, 'gold', 'rice');
              } else {
                fireAimedFan(en.x, en.y + 12, 6, 0.145, 192, 'cyan', 'rice');
              }
            }
            if (en.subTimer <= 0) {
              en.subTimer = 1.15 * fireCadence;
              en.phaseAngle += 0.28;
              fireRing(en.x, en.y, 18, en.phaseAngle, 114, 'gold', 'star');
              if (profile.id !== 'easy') {
                fireRing(en.x, en.y, 18, -en.phaseAngle, 92, 'blue', 'orb');
              }
            }
          } else {
            if (en.fireTimer <= 0) {
              en.fireTimer = 0.22 * fireCadence;
              en.phaseAngle += 0.24;
              const aL = Math.PI / 2 + Math.sin(en.phaseAngle) * 0.95;
              const aR = Math.PI / 2 - Math.sin(en.phaseAngle) * 0.95;
              spawnBullet(en.x - 28, en.y, Math.cos(aL) * 145, Math.sin(aL) * 145, 'cyan', 'rice');
              spawnBullet(en.x + 28, en.y, Math.cos(aR) * 145, Math.sin(aR) * 145, 'gold', 'rice');
              if (profile.id !== 'easy') {
                spawnBullet(en.x - 28, en.y, Math.cos(aL + 0.36) * 120, Math.sin(aL + 0.36) * 120, 'blue', 'orb');
                spawnBullet(en.x + 28, en.y, Math.cos(aR - 0.36) * 120, Math.sin(aR - 0.36) * 120, 'gold', 'orb');
              }
            }
            if (en.subTimer <= 0) {
              en.subTimer = 1.45 * fireCadence;
              fireAimedFan(en.x, en.y + 10, 5, 0.15, 212, 'red', 'rice');
            }
          }

          // The stage-one arcade is mundane. Later victories alone break out to the OS.
          if (en.hp <= 0 || stageTime - bossEnteredAt >= 28) {
            isGameOver = true;
            if (actStage >= 2) {
              crash.current();
              return true;
            }
            score += 25000;
            soundEngine.playCreditChime();
            setGameOver({
              outcome: en.hp <= 0 ? 'clear' : 'survived',
              score, graze, timeText: formatTime(stageTime),
            });
            return false;
          }
        }
      }

      if (decreeTriggered && decreeAlpha < 1) {
        decreeAlpha = Math.min(1, decreeAlpha + dt * 1.4);
      }

      // 4. Update Player Bullets & Collisions
      for (let i = pBullets.length - 1; i >= 0; i--) {
        const b = pBullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < -20 || b.x < -20 || b.x > FIELD_W + 20) {
          pBullets.splice(i, 1);
          continue;
        }
        let hit = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const en = enemies[j];
          const hitR = en.kind === 'boss' ? 32 : en.kind === 'midboss' ? 24 : 16;
          if (Math.hypot(b.x - en.x, b.y - en.y) < hitR) {
            en.hp -= b.dmg;
            score += 20;
            hit = true;
            if (sparks.length < 70) {
              sparks.push({
                x: b.x,
                y: b.y,
                vx: (Math.random() - 0.5) * 90,
                vy: (Math.random() - 0.5) * 90,
                life: 0.16,
                maxLife: 0.16,
                color: '#ff66b2',
                size: 2.2,
              });
            }
            if (en.hp <= 0 && en.kind !== 'boss') {
              destroyEnemy(en);
              enemies.splice(j, 1);
            }
            break;
          }
        }
        if (hit) pBullets.splice(i, 1);
      }

      // 5. Update Enemy Bullets, Graze & Hitbox Collision
      for (let i = eBullets.length - 1; i >= 0; i--) {
        const b = eBullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.age += dt;
        if (
          b.x < -28 ||
          b.x > FIELD_W + 28 ||
          b.y < -28 ||
          b.y > FIELD_H + 28
        ) {
          eBullets.splice(i, 1);
          continue;
        }

        const dxP = b.x - player.x;
        const dyP = b.y - player.y;
        const distSq = dxP * dxP + dyP * dyP;
        const hitDist = PLAYER_HITBOX_R + b.radius * 0.55;
        if (!b.grazed && player.invuln <= 0 && distSq >= hitDist * hitDist && distSq < 400) {
          b.grazed = true;
          graze += 1;
          score += 80;
          if (sparks.length < 70) {
            sparks.push({
              x: (b.x + player.x) * 0.5,
              y: (b.y + player.y) * 0.5,
              vx: (Math.random() - 0.5) * 120,
              vy: (Math.random() - 0.5) * 120,
              life: 0.24,
              maxLife: 0.24,
              color: '#ff70c8',
              size: 2.4,
            });
          }
        }

        if (player.invuln <= 0 && distSq < hitDist * hitDist) {
          eBullets.splice(i, 1);
          handlePlayerCollision();
          if (isGameOver) return false;
        }
      }

      // 6. Update Pickups (Auto-gather above y=135)
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.vy = Math.min(125, p.vy + 210 * dt);
        if (player.y < 135) {
          const a = Math.atan2(player.y - p.y, player.x - p.x);
          p.x += Math.cos(a) * 320 * dt;
          p.y += Math.sin(a) * 320 * dt;
        } else {
          p.y += p.vy * dt;
        }
        if (Math.hypot(p.x - player.x, p.y - player.y) < 22) {
          const canChime = stageTime >= nextPickupChime;
          if (canChime) nextPickupChime = stageTime + 0.075;
          if (p.kind === 'malice') {
            malice = Math.min(4.0, Math.round((malice + 0.25) * 100) / 100);
            if (canChime) soundEngine.playCreditChime();
          } else {
            score += 400;
            if (canChime) soundEngine.playKeyClick();
          }
          pickups.splice(i, 1);
          continue;
        }
        if (p.y > FIELD_H + 20) pickups.splice(i, 1);
      }

      // 7. Update Sparks & Flashes
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) sparks.splice(i, 1);
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        flashes[i].life -= dt;
        if (flashes[i].life <= 0) flashes.splice(i, 1);
      }

      return false;
    };

    const renderScene = () => {
      const isPrecision = keys.has('shift');
      ctx.save();
      if (shakeTimer > 0 && !isGameOver) {
        const mag = shakeTimer * 11;
        ctx.translate(
          (Math.random() - 0.5) * mag,
          (Math.random() - 0.5) * mag
        );
      }

      drawScrollingBackground(ctx, backdrops, stageTime, decreeAlpha);

      const isClinical = actStage === 2 || (actStage >= 3 && routeBias === 'A');
      const isGarden = actStage >= 3 && routeBias === 'B';
      if (isClinical) {
        const isEarly = actStage === 2;
        ctx.fillStyle = isEarly ? 'rgba(14, 24, 22, 0.28)' : 'rgba(38, 6, 16, 0.45)';
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
        const scroll = (stageTime * 48) % 64;
        ctx.strokeStyle = isEarly ? 'rgba(139, 114, 120, 0.23)' : 'rgba(168, 32, 52, 0.42)';
        ctx.lineWidth = isEarly ? 2 : 4;
        for (let ry = -64 + scroll; ry < FIELD_H + 64; ry += 64) {
          ctx.beginPath();
          ctx.moveTo(0, ry);
          ctx.quadraticCurveTo(FIELD_W * 0.5, ry + 26 + Math.sin(stageTime * 2.2 + ry * 0.04) * 5, FIELD_W, ry);
          ctx.stroke();
        }
        ctx.fillStyle = isEarly ? 'rgba(46, 54, 54, 0.15)' : 'rgba(110, 14, 26, 0.25)';
        ctx.fillRect(0, 0, 26, FIELD_H);
        ctx.fillRect(FIELD_W - 26, 0, 26, FIELD_H);
      } else if (isGarden) {
        // S3-B: Saya no Uta luminous warm peach-gold / pastel-rose blooming garden
        const grad = ctx.createLinearGradient(0, 0, 0, FIELD_H);
        grad.addColorStop(0, 'rgba(77, 35, 52, 0.51)');
        grad.addColorStop(0.5, 'rgba(184, 93, 113, 0.61)');
        grad.addColorStop(1, 'rgba(231, 141, 108, 0.62)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
        // Drifting golden pollen motes & blush-rose petals behind bullets
        for (let p = 0; p < 20; p++) {
          const px = ((p * 67 + Math.sin(stageTime * 0.9 + p) * 32) % FIELD_W + FIELD_W) % FIELD_W;
          const py = ((p * 43 + stageTime * (20 + (p % 4) * 8)) % (FIELD_H + 24)) - 12;
          ctx.fillStyle =
            p % 3 === 0
              ? 'rgba(255, 244, 210, 0.72)'
              : p % 3 === 1
              ? 'rgba(255, 214, 196, 0.68)'
              : 'rgba(255, 178, 196, 0.64)';
          ctx.beginPath();
          ctx.ellipse(px, py, p % 3 === 0 ? 1 : 2.3, 1, stageTime * 0.8 + p, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (stageTime < PREP_DURATION) {
        const lineAlpha = Math.sin((stageTime / PREP_DURATION) * Math.PI) * 0.45;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 110, 178, ${lineAlpha})`;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(16, 135);
        ctx.lineTo(FIELD_W - 16, 135);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      for (const p of pickups) {
        ctx.fillStyle = p.kind === 'malice' ? '#c81c58' : '#5e2ca8';
        ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
        ctx.strokeStyle = p.kind === 'malice' ? '#ff94c8' : '#d2a8ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px serif';
        ctx.textAlign = 'center';
        const glyph =
          p.kind === 'malice'
            ? lang === 'zh'
              ? '魔'
              : 'M'
            : lang === 'zh'
              ? '魂'
              : 'S';
        ctx.fillText(glyph, p.x, p.y + 3);
      }

      ctx.save();
      ctx.globalAlpha = 0.84;
      for (const b of pBullets) {
        if (b.kind === 'bolt') {
          ctx.fillStyle = '#ff2868';
          ctx.fillRect(b.x - 2.4, b.y - 9, 4.8, 18);
          ctx.fillStyle = '#ffc2de';
          ctx.fillRect(b.x - 1.0, b.y - 8, 2.0, 13);
        } else {
          ctx.fillStyle = '#d038ff';
          ctx.fillRect(b.x - 1.5, b.y - 8, 3, 16);
          ctx.strokeStyle = '#ff88d4';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(b.x, b.y - 8, 3.2, 0.25 * Math.PI, 0.75 * Math.PI);
          ctx.stroke();
        }
      }
      ctx.restore();

      let activeBoss: Enemy | null = null;
      for (const en of enemies) {
        if (en.kind === 'boss') activeBoss = en;
        drawEnemySprite(ctx, en, stageTime);
      }
      if (!isGameOver) {
        drawDemonPlayerSprite(
          ctx,
          player.x,
          player.y,
          player.bank,
          stageTime,
          isPrecision,
          player.invuln > 0,
          player.optOffset,
          player.deathbombTimer > 0
        );
      }

      for (const f of flashes) {
        const k = f.life / 0.14;
        ctx.strokeStyle = f.color;
        ctx.globalAlpha = k * 0.75;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * (1.3 - k * 0.5), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const b of eBullets) {
        const sprite = atlas[`${b.shape}_${b.color}`];
        if (!sprite) continue;
        if (b.shape === 'orb') {
          ctx.drawImage(sprite, b.x - 10, b.y - 10);
        } else if (b.shape === 'rice') {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.angle);
          ctx.drawImage(sprite, -11, -7);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.age * 4.5);
          ctx.drawImage(sprite, -11, -11);
          ctx.restore();
        }
      }

      for (const sp of sparks) {
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      if (player.hellfireFlash > 0) {
        ctx.fillStyle = `rgba(255, 62, 136, ${player.hellfireFlash * 0.48})`;
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
      }

      // Keep the focus core legible over dense patterns, especially on the warm route.
      if (!isGameOver && (isPrecision || player.deathbombTimer > 0)) {
        ctx.beginPath();
        ctx.arc(player.x, player.y, PLAYER_HITBOX_R + 1, 0, Math.PI * 2);
        ctx.strokeStyle = '#1b0e2b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = player.deathbombTimer > 0 ? '#ff3468' : '#fffbea';
        ctx.fill();
      }

      if (activeBoss) {
        const ratio = Math.max(0, activeBoss.hp / activeBoss.maxHp);
        ctx.fillStyle = 'rgba(10, 12, 24, 0.84)';
        ctx.fillRect(14, 10, FIELD_W - 28, 8);
        ctx.fillStyle = activeBoss.inDecree ? '#ff3870' : '#ffe066';
        ctx.fillRect(16, 12, (FIELD_W - 32) * ratio, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(16 + (FIELD_W - 32) * 0.55, 10, 1.5, 8);

        ctx.fillStyle = '#ff6aa8';
        ctx.beginPath();
        ctx.moveTo(activeBoss.x, FIELD_H - 2);
        ctx.lineTo(activeBoss.x - 5, FIELD_H - 9);
        ctx.lineTo(activeBoss.x + 5, FIELD_H - 9);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    };

    let raf = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hasRendered = false;

    const loop = (now: number) => {
      const rawDt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;

      if (pause.current || !isActiveRef.current) {
        keys.clear();
        accumulator = 0;
        raf = window.requestAnimationFrame(loop);
        return;
      }
      const clampedDt = Math.min(MAX_FRAME_DT, rawDt);
      accumulator += clampedDt;

      let steps = 0;
      let triggeredCrash = false;
      while (accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
        triggeredCrash = stepSimulation(FIXED_DT);
        accumulator -= FIXED_DT;
        steps += 1;
        if (triggeredCrash) return;
      }

      if (accumulator > FIXED_DT * MAX_SUBSTEPS) {
        accumulator = 0;
      }

      if (steps > 0 || !hasRendered) {
        renderScene();
        hasRendered = true;
      }

      hudSyncTimer += clampedDt;
      if (hudSyncTimer >= 0.08 || isGameOver) {
        hudSyncTimer = 0;
        if (scoreElRef.current)
          scoreElRef.current.textContent = String(score).padStart(8, '0');
        if (impLifeElRef.current)
          impLifeElRef.current.textContent =
            impLife > 0 ? '♦ '.repeat(impLife).trim() : '—';
        if (hellfireElRef.current)
          hellfireElRef.current.textContent =
            hellfire > 0 ? '✦ '.repeat(hellfire).trim() : '—';
        if (maliceElRef.current)
          maliceElRef.current.textContent = `${malice.toFixed(2)} / 4.00`;
        if (grazeElRef.current) grazeElRef.current.textContent = String(graze);
        if (timeElRef.current) timeElRef.current.textContent = formatTime(stageTime);
        const nextBanner: 'prep' | 'none' | 'boss' | 'decree' =
          stageTime < PREP_DURATION - 0.3
            ? 'prep'
            : decreeTriggered && stageTime - decreeSince < 2.4
              ? 'decree'
              : bossSpawned && stageTime - bossEnteredAt < 2.6
                ? 'boss'
                : 'none';
        if (nextBanner !== currentBanner) {
          currentBanner = nextBanner;
          setBanner(nextBanner);
        }
      }

      if (!isGameOver) raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [screen, selectedDifficulty, runId, returnToTitle, startRunWithDifficulty, setPause, actStage, routeBias]);

  const stageSubtitle = lang === 'zh' ? '第一重天 · 珍珠圣门' : 'STAGE I · PEARLY GATES';

  return (
    <div
      className="hc-stg-shell"
      data-testid="heaven-conqueror-app"
    >
      {/* Left Symmetrical Arcade Cabinet Bezel Panel */}
      <aside className="hc-left-panel">
        <div className="hc-title-crest">
          {lang === 'zh' ? '天堂征服者' : 'HEAVEN CONQUEROR'}
        </div>
        <div className="hc-stage-tag">{stageSubtitle}</div>
        <div className="hc-left-controls">
          <div className="hc-left-ctrl-title">
            {lang === 'zh' ? '街机键位' : 'ARCADE CONTROLS'}
          </div>
          <div className="hc-left-ctrl-row"><kbd>AUTO</kbd><span>{lang === 'zh' ? '自动射击' : 'Auto fire'}</span></div>
          <div className="hc-left-ctrl-row"><kbd>WASD / ↑↓←→</kbd><span>{lang === 'zh' ? '移动' : 'Move'}</span></div>
          <div className="hc-left-ctrl-row"><kbd>P</kbd><span>{lang === 'zh' ? '暂停 / 继续' : 'Pause / Resume'}</span></div>
          <div className="hc-left-ctrl-row"><kbd>Shift</kbd><span>{lang === 'zh' ? '聚焦显核' : 'Focus Core'}</span></div>
          <div className="hc-left-ctrl-row"><kbd>X</kbd><span>{lang === 'zh' ? '劫火清屏' : 'Hellfire'}</span></div>
        </div>
        <div className="hc-left-footer">
          {lang === 'zh' ? '深渊先锋 · 投币免费' : 'ABYSS VANGUARD · FREE PLAY'}
          {actStage >= 2 && (
            <div className="hc-high-score">{lang === 'zh' ? '最高分 001095' : 'HI-SCORE 001095'}</div>
          )}
        </div>
      </aside>

      <div className="hc-playfield-wrap">
        <canvas
          ref={canvasRef}
          width={FIELD_W}
          height={FIELD_H}
          className="hc-playfield-canvas"
        />

        {/* TITLE SCREEN */}
        {screen === 'title' && (
          <div className="hc-menu-overlay" data-testid="stg-title-screen">
            <div className="hc-title-hero">
              <DemonEmblemSvg />
              <div className="hc-title-kicker">
                {lang === 'zh' ? '小恶魔天国奇袭录' : 'IMP INVASION OF HEAVEN'}
              </div>
              <h2 className="hc-title-main">
                {lang === 'zh' ? '天堂征服者' : 'HEAVEN CONQUEROR'}
              </h2>
            </div>

            <div className="hc-title-menu">
              <button
                type="button"
                data-testid="stg-start-btn"
                className={`hc-menu-btn ${titleCursor === 0 ? 'active' : ''}`}
                onMouseMove={() => setTitleCursor(0)}
                onClick={() => {
                  soundEngine.playKeyClick();
                  chooserOpened.current = performance.now();
                  setScreen('difficulty');
                }}
              >
                <span className="hc-menu-arrow" aria-hidden="true">
                  {titleCursor === 0 ? '▶' : ''}
                </span>
                <span>{lang === 'zh' ? '开始讨伐' : 'START'}</span>
              </button>

              <button
                type="button"
                data-testid="stg-controls-btn"
                className={`hc-menu-btn ${titleCursor === 1 ? 'active' : ''}`}
                onMouseMove={() => setTitleCursor(1)}
                onClick={() => {
                  soundEngine.playKeyClick();
                  setScreen('controls');
                }}
              >
                <span className="hc-menu-arrow" aria-hidden="true">
                  {titleCursor === 1 ? '▶' : ''}
                </span>
                <span>{lang === 'zh' ? '操作说明' : 'CONTROLS'}</span>
              </button>
            </div>

            <div className="hc-menu-footer-hint">
              {lang === 'zh'
                ? '↑↓ 选择 · Z / Enter 确认 · 鼠标点击可用'
                : '↑↓ Select · Z / Enter Confirm · Mouse Supported'}
            </div>
          </div>
        )}

        {/* INLINE CONTROLS PANEL */}
        {screen === 'controls' && (
          <div className="hc-menu-overlay" data-testid="stg-controls-panel">
            <div className="hc-panel-card">
              <div className="hc-panel-title">
                {lang === 'zh' ? '操作说明' : 'CONTROLS'}
              </div>
              <div className="hc-controls-list">
                <div className="hc-controls-row">
                  <kbd>{lang === 'zh' ? '方向键 / WASD' : 'Arrows / WASD'}</kbd>
                  <span>{lang === 'zh' ? '自由移动小恶魔' : 'Move Little Demon'}</span>
                </div>
                <div className="hc-controls-row">
                  <kbd>P</kbd>
                  <span>{lang === 'zh' ? '暂停 / 继续 · 自动连射' : 'Pause / Resume · Auto-fire'}</span>
                </div>
                <div className="hc-controls-row">
                  <kbd>Shift</kbd>
                  <span>
                    {lang === 'zh' ? '聚焦慢速 · 显示判定核心' : 'Focus Slow · Show Core'}
                  </span>
                </div>
                <div className="hc-controls-row">
                  <kbd>X</kbd>
                  <span>
                    {lang === 'zh' ? '释放劫火 · 清除全屏弹幕' : 'Hellfire · Clear Bullets'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="hc-back-btn"
                data-testid="stg-controls-back-btn"
                onClick={() => {
                  soundEngine.playKeyClick();
                  setScreen('title');
                }}
              >
                {lang === 'zh' ? '返回标题 (X / Esc)' : 'BACK TO TITLE (X / Esc)'}
              </button>
            </div>
          </div>
        )}

        {/* DIFFICULTY SELECTION SCREEN */}
        {screen === 'difficulty' && (
          <div className="hc-menu-overlay" data-testid="stg-difficulty-screen">
            <div className="hc-diff-header">
              <div className="hc-diff-kicker">
                {lang === 'zh' ? '选择讨伐难度' : 'SELECT DIFFICULTY'}
              </div>
              <div className="hc-diff-sub">
                {lang === 'zh' ? '第一重天 · 珍珠圣门' : 'STAGE I · PEARLY GATES'}
              </div>
            </div>

            <div className="hc-diff-list">
              {DIFFICULTY_ORDER.map((diffId) => {
                const prof = DIFFICULTY_PROFILES[diffId];
                const isSelected = selectedDifficulty === diffId;
                return (
                  <button
                    key={diffId}
                    type="button"
                    data-testid={`stg-diff-${diffId}`}
                    className={`hc-diff-card diff-${diffId} ${
                      isSelected ? 'active' : ''
                    }`}
                    onMouseMove={e => {
                      // Opening this chooser places HARD under the Start button.
                      // A stationary pointer must not override a keyboard choice.
                      if (e.movementX || e.movementY) setSelectedDifficulty(diffId);
                    }}
                    onClick={e => {
                      // Avoid a double-click on START falling through to the next screen.
                      if (e.detail && performance.now() - chooserOpened.current < 240) return;
                      startRunWithDifficulty(diffId);
                    }}
                  >
                    <div className="hc-diff-card-top">
                      <span className="hc-diff-name">
                        {isSelected ? '▶ ' : ''}
                        {lang === 'zh' ? prof.nameZh : prof.nameEn}
                      </span>
                      <span className="hc-diff-stats">
                        {lang === 'zh'
                          ? `魔躯 ${prof.startingLives} · 劫火 ${prof.startingBombs}`
                          : `LIFE ${prof.startingLives} · BOMB ${prof.startingBombs}`}
                      </span>
                    </div>
                    <div className="hc-diff-desc">
                      {lang === 'zh' ? prof.descZh : prof.descEn}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hc-diff-actions">
              <button
                type="button"
                className="hc-back-btn"
                data-testid="stg-diff-back-btn"
                onClick={() => {
                  soundEngine.playKeyClick();
                  setScreen('title');
                }}
              >
                {lang === 'zh' ? '返回标题 (X / Esc)' : 'BACK (X / Esc)'}
              </button>
            </div>
          </div>
        )}

        {/* IN-GAME BANNERS */}
        {screen === 'playing' && banner === 'prep' && !gameOver && (
          <div className="hc-prep-card" data-testid="stg-prep-card">
            <div className="hc-prep-psalm">
              {lang === 'zh' ? '小恶魔进军 · 第一重天' : 'IMP ASSAULT · STAGE I'}
            </div>
            <div className="hc-prep-title">
              {lang === 'zh' ? '珍珠圣门' : 'PEARLY GATES'}
            </div>
            <div className="hc-prep-keys">
              {lang === 'zh'
                ? '方向键 / WASD 移动 · Shift 聚焦显核 · X 释放劫火'
                : 'Arrows / WASD Move · Shift Focus · X Hellfire'}
            </div>
          </div>
        )}

        {screen === 'playing' && banner === 'boss' && !gameOver && (
          <div className="hc-boss-banner">
            {lang === 'zh'
              ? '第一守门天使 · 六翼炽天使'
              : 'GATEKEEPER I · ARCHANGEL SERAPHIM'}
          </div>
        )}

        {screen === 'playing' && banner === 'decree' && !gameOver && (
          <div className="hc-spell-banner">
            {lang === 'zh'
              ? '神谕 「圣光合围 · 六翼裁决」'
              : 'DECREE "SIX-WINGED JUDGMENT"'}
          </div>
        )}

        {screen === 'playing' && paused && !gameOver && (
          <div className="hc-gameover-overlay hc-pause">
            <div className="hc-gameover-title">{lang === 'zh' ? '暂停' : 'PAUSED'}</div>
            <button type="button" className="hc-retry-btn" onClick={() => setPause(false)}>
              {lang === 'zh' ? '继续 (P)' : 'RESUME (P)'}
            </button>
            <button type="button" className="hc-back-btn" onClick={returnToTitle}>
              {lang === 'zh' ? '返回标题' : 'RETURN TO TITLE'}
            </button>
          </div>
        )}
        {/* GAME OVER OVERLAY */}
        {screen === 'playing' && gameOver && (
          <div className="hc-gameover-overlay" data-testid="stg-gameover-overlay" data-result={gameOver.outcome}>
            <div className="hc-gameover-title">
              {gameOver.outcome === 'lost' ? (lang === 'zh' ? '魔躯溃散' : 'IMP DEFEATED')
                : (lang === 'zh' ? '圣门突破' : 'STAGE CLEAR')}
            </div>
            <div className="hc-gameover-sub">
              {gameOver.outcome === 'lost'
                ? (lang === 'zh' ? '小恶魔未能突破珍珠圣门。' : 'The little demon failed to breach the Pearly Gates.')
                : gameOver.outcome === 'clear'
                  ? (lang === 'zh' ? '炽天使击破  +25,000' : 'SERAPH DEFEATED  +25,000')
                  : (lang === 'zh' ? '守过最后一波  +25,000' : 'LAST WAVE SURVIVED  +25,000')}
            </div>
            <div className="hc-gameover-stats">
              <div>
                <span>{lang === 'zh' ? '难度' : 'RANK'}</span>
                <strong>
                  {lang === 'zh' ? activeProfile.nameZh : activeProfile.nameEn}
                </strong>
              </div>
              <div>
                <span>{lang === 'zh' ? '战果' : 'SCORE'}</span>
                <strong>{String(gameOver.score).padStart(8, '0')}</strong>
              </div>
              <div>
                <span>{lang === 'zh' ? '擦弹' : 'GRAZE'}</span>
                <strong>{gameOver.graze}</strong>
              </div>
              <div>
                <span>{lang === 'zh' ? '用时' : 'TIME'}</span>
                <strong>{gameOver.timeText}</strong>
              </div>
            </div>
            <div className="hc-gameover-actions">
              <button
                type="button"
                className="hc-retry-btn"
                data-testid="stg-retry-btn"
                onClick={() => startRunWithDifficulty(selectedDifficulty)}
              >
                {lang === 'zh' ? '重试当前难度 (Enter)' : 'RETRY (Enter)'}
              </button>
              <button
                type="button"
                className="hc-back-btn"
                data-testid="stg-return-title-btn"
                onClick={returnToTitle}
              >
                {lang === 'zh' ? '返回标题 (Esc)' : 'RETURN TO TITLE (Esc)'}
              </button>
            </div>
          </div>
        )}


      </div>

      <aside className="hc-sidebar-hud">
        <div className="hc-title-crest">
          {lang === 'zh' ? '战况统计' : 'BATTLE STATUS'}
        </div>
        <div className="hc-stage-tag">
          {stageSubtitle}
        </div>

        <div
          className={`hc-rank-badge rank-${selectedDifficulty}`}
          data-testid="stg-rank-badge"
        >
          <span className="hc-rank-label">
            {lang === 'zh' ? '难度' : 'RANK'}
          </span>
          <strong className="hc-rank-value">
            {lang === 'zh' ? activeProfile.nameZh : activeProfile.nameEn}
          </strong>
        </div>

        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '战果' : 'SCORE'}</div>
          <div className="hc-stat-val" ref={scoreElRef}>
            00000000
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '魔躯' : 'IMP LIFE'}</div>
          <div className="hc-stat-val vessels" ref={impLifeElRef}>
            {'♦ '.repeat(activeProfile.startingLives).trim()}
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '劫火' : 'HELLFIRE'}</div>
          <div className="hc-stat-val stars" ref={hellfireElRef}>
            {'✦ '.repeat(activeProfile.startingBombs).trim()}
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '魔力' : 'MALICE'}</div>
          <div className="hc-stat-val" ref={maliceElRef}>
            1.00 / 4.00
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '擦弹' : 'GRAZE'}</div>
          <div className="hc-stat-val" ref={grazeElRef}>
            0
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '用时' : 'TIME'}</div>
          <div className="hc-stat-val" ref={timeElRef}>
            0:00
          </div>
        </div>
      </aside>
    </div>
  );
};

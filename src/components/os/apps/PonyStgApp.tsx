import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface PonyStgAppProps {
  lang: Language;
  onTriggerBossCrash: () => void;
}

const FIELD_W = 384;
const FIELD_H = 468;
const PLAYER_HITBOX_R = 2.6;
const PREP_DURATION = 4.0; // 4 seconds opening preparation grace period

type BulletColor = 'red' | 'cyan' | 'gold' | 'magenta' | 'blue';
type BulletShape = 'orb' | 'rice' | 'star';

interface PlayerBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  kind: 'lance' | 'spear';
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
  brushed?: boolean;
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
  kind: 'dominion' | 'grace';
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
  score: number;
  brush: number;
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

// Pre-rendered offscreen sprite atlas for 60 FPS bullet rendering
function buildBulletAtlas(): Record<string, HTMLCanvasElement> {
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
    atlas[`orb_${col}`] = orb;

    // 2. Feather / Spear Shard — 22x14 (pointing right at angle 0)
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
    rctx.quadraticCurveTo(2, -4.4, -7.5, 0);
    rctx.quadraticCurveTo(2, 4.4, 9, 0);
    rctx.fill();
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
    sctx.fillStyle = '#ffffff';
    drawCrossStar(5.0, 2.0);
    sctx.fill();
    atlas[`star_${col}`] = star;
  }

  return atlas;
}

function buildSkyBackdrops(): {
  normal: HTMLCanvasElement;
  decree: HTMLCanvasElement;
} {
  const normal = document.createElement('canvas');
  normal.width = FIELD_W;
  normal.height = FIELD_H;
  const nctx = normal.getContext('2d')!;
  const ng = nctx.createLinearGradient(0, 0, 0, FIELD_H);
  ng.addColorStop(0, '#050a18');
  ng.addColorStop(0.45, '#0c1733');
  ng.addColorStop(0.85, '#13254c');
  ng.addColorStop(1, '#1a315e');
  nctx.fillStyle = ng;
  nctx.fillRect(0, 0, FIELD_W, FIELD_H);

  // Subtle eclipsed firmament halo in distant sky
  const mg = nctx.createRadialGradient(
    FIELD_W * 0.5,
    82,
    12,
    FIELD_W * 0.5,
    82,
    78
  );
  mg.addColorStop(0, 'rgba(180, 206, 255, 0.16)');
  mg.addColorStop(0.4, 'rgba(105, 148, 224, 0.08)');
  mg.addColorStop(1, 'rgba(12, 22, 48, 0)');
  nctx.fillStyle = mg;
  nctx.beginPath();
  nctx.arc(FIELD_W * 0.5, 82, 78, 0, Math.PI * 2);
  nctx.fill();

  for (let i = 0; i < 44; i++) {
    const sx = (i * 97 + 19) % FIELD_W;
    const sy = (i * 53 + 11) % (FIELD_H * 0.65);
    const alpha = 0.12 + (i % 5) * 0.045;
    nctx.fillStyle = `rgba(215, 232, 255, ${alpha})`;
    nctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
  }

  // Judgment Decree backdrop (deep cathedral crimson-obsidian)
  const decree = document.createElement('canvas');
  decree.width = FIELD_W;
  decree.height = FIELD_H;
  const dctx = decree.getContext('2d')!;
  const dg = dctx.createLinearGradient(0, 0, 0, FIELD_H);
  dg.addColorStop(0, '#140510');
  dg.addColorStop(0.5, '#26091b');
  dg.addColorStop(1, '#120614');
  dctx.fillStyle = dg;
  dctx.fillRect(0, 0, FIELD_W, FIELD_H);

  return { normal, decree };
}

// Biblical Rose-Window / Astrolabe Halo (replaces Eastern hexagrams)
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
  // 8 cathedral spokes & arches
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.28, Math.sin(a) * radius * 0.28);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }
  // Inner cardinal cross
  ctx.rotate(-t * 1.1);
  ctx.strokeRect(-radius * 0.45, -radius * 0.45, radius * 0.9, radius * 0.9);
  ctx.restore();
}

function drawScrollingBackground(
  ctx: CanvasRenderingContext2D,
  backdrops: { normal: HTMLCanvasElement; decree: HTMLCanvasElement },
  t: number,
  decreeAlpha: number
) {
  ctx.drawImage(backdrops.normal, 0, 0);

  // 3D-feel perspective scrolling celestial cathedral nave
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
  ctx.fillStyle = 'rgba(10, 18, 40, 0.66)';
  ctx.fill();

  ctx.strokeStyle = 'rgba(130, 162, 218, 0.16)';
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
    ctx.strokeStyle = `rgba(148, 174, 224, ${0.06 + eased * 0.15})`;
    ctx.beginPath();
    ctx.moveTo(vanishX - halfW, y);
    ctx.lineTo(vanishX + halfW, y);
    ctx.stroke();
  }

  // Flanking Gothic stone pillars (left & right parallax)
  const pillarSpeed = (t * 60) % 180;
  for (let p = -1; p < 4; p++) {
    const py = p * 180 + pillarSpeed;
    // Left column
    ctx.fillStyle = 'rgba(14, 24, 50, 0.82)';
    ctx.fillRect(10, py, 24, 96);
    ctx.fillStyle = 'rgba(155, 178, 228, 0.16)';
    ctx.fillRect(32, py, 2, 96);
    ctx.fillStyle = 'rgba(198, 168, 102, 0.24)';
    ctx.fillRect(6, py, 32, 7);
    ctx.fillRect(6, py + 89, 32, 7);

    // Right column
    const ry = py + 84;
    ctx.fillStyle = 'rgba(14, 24, 50, 0.82)';
    ctx.fillRect(FIELD_W - 34, ry, 24, 96);
    ctx.fillStyle = 'rgba(155, 178, 228, 0.16)';
    ctx.fillRect(FIELD_W - 34, ry, 2, 96);
    ctx.fillStyle = 'rgba(198, 168, 102, 0.24)';
    ctx.fillRect(FIELD_W - 38, ry, 32, 7);
    ctx.fillRect(FIELD_W - 38, ry + 89, 32, 7);
  }

  // Translucent dark-cerulean mist bands
  const cloudFar = (t * 32) % 210;
  ctx.fillStyle = 'rgba(32, 58, 112, 0.20)';
  for (let c = -1; c < 4; c++) {
    const cy = c * 210 + cloudFar;
    const cx = ((c + 3) * 131) % (FIELD_W - 110);
    ctx.beginPath();
    ctx.ellipse(cx + 55, cy, 68, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const cloudNear = (t * 76) % 240;
  ctx.fillStyle = 'rgba(44, 76, 138, 0.14)';
  for (let c = -1; c < 3; c++) {
    const cy = c * 240 + cloudNear;
    const cx = ((c + 2) * 167 + 40) % (FIELD_W - 120);
    ctx.beginPath();
    ctx.ellipse(cx + 60, cy, 84, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle drifting golden incense embers
  ctx.fillStyle = 'rgba(255, 222, 136, 0.22)';
  for (let d = 0; d < 18; d++) {
    const dy = ((d * 61 + t * (26 + (d % 3) * 14)) % (FIELD_H + 20)) - 10;
    const dx =
      (((d * 83 + Math.sin(t * 0.9 + d) * 18) % FIELD_W) + FIELD_W) % FIELD_W;
    ctx.fillRect(dx, dy, 1.8, 1.8);
  }
  ctx.restore();

  // Boss Judgment Decree backdrop transition
  if (decreeAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = decreeAlpha * 0.88;
    ctx.drawImage(backdrops.decree, 0, 0);
    ctx.globalAlpha = decreeAlpha * 0.22;
    drawRoseWindowHalo(ctx, FIELD_W / 2, 152, 140, t * 0.5, '#ff4d7a');
    ctx.restore();
  }
}

// Obsidian-Gold Fallen Seraph Knight (distinct silhouette & palette — ZERO shrine-maiden look!)
function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bank: number,
  t: number,
  precision: boolean,
  invuln: boolean,
  optOffset: number
) {
  // Twin Orbiting Brass Relics / Astrolabe Thuribles
  const optX = 25 - optOffset * 14;
  const optY = 3 - optOffset * 18;
  for (const side of [-1, 1]) {
    const ox = x + side * optX;
    const oy = y + optY;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(t * 3.8 * side);
    ctx.strokeStyle = 'rgba(56, 242, 200, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.stroke();
    // Tiny brass cross inside relic
    ctx.strokeStyle = '#f2cc68';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.restore();
  }

  if (invuln && Math.floor(t * 18) % 2 === 0) {
    drawPlayerHitbox(ctx, x, y, t, precision);
    return;
  }

  const wingFlap = Math.sin(t * 15) * 3.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * 0.16);

  // Swept-back tattered obsidian-steel angel wings with antique gold pinions
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#263047';
    ctx.beginPath();
    ctx.moveTo(s * 5, -4);
    ctx.lineTo(s * 23, -11 + wingFlap);
    ctx.lineTo(s * 19, -1 + wingFlap * 0.7);
    ctx.lineTo(s * 21, 5 + wingFlap * 0.5);
    ctx.lineTo(s * 12, 8 + wingFlap * 0.3);
    ctx.lineTo(s * 5, 5);
    ctx.closePath();
    ctx.fill();

    // Gold leading-edge wing trim
    ctx.strokeStyle = '#e8c05c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(s * 5, -4);
    ctx.lineTo(s * 23, -11 + wingFlap);
    ctx.stroke();
  }

  // Split obsidian-iron mantle tails
  ctx.fillStyle = '#1b2234';
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(-10, 15);
  ctx.lineTo(-2, 11);
  ctx.lineTo(0, 16);
  ctx.lineTo(2, 11);
  ctx.lineTo(10, 15);
  ctx.lineTo(6, 4);
  ctx.closePath();
  ctx.fill();

  // Armored slate-silver cuirass & gold cross breastplate
  ctx.fillStyle = '#5c6b8a';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, -2);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-8, -2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#e8c05c';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Pointed Gothic iron helm & fractured emerald halo behind head
  ctx.strokeStyle = 'rgba(56, 242, 200, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -11, 7.5, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();

  ctx.fillStyle = '#39445e';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(5.5, -10);
  ctx.lineTo(3.5, -5);
  ctx.lineTo(-3.5, -5);
  ctx.lineTo(-5.5, -10);
  ctx.closePath();
  ctx.fill();

  // Glowing emerald visor slit
  ctx.fillStyle = '#50ffcf';
  ctx.fillRect(-3.5, -10, 7, 2);

  ctx.restore();

  // Always draw high-visibility precision hitbox on top
  drawPlayerHitbox(ctx, x, y, t, precision);
}

function drawPlayerHitbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  precision: boolean
) {
  if (precision) {
    // Rotating Cathedral Astrolabe Compass Ring
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 2.0);
    ctx.strokeStyle = 'rgba(242, 204, 104, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();

    // 4 Cardinal compass ticks
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
      ctx.stroke();
    }

    ctx.rotate(-t * 3.8);
    ctx.strokeStyle = 'rgba(56, 242, 200, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Razor-sharp Emerald-White Core Hitbox (stands out against indigo bg & red/gold/blue bullets!)
    const pulse = 1 + Math.sin(t * 16) * 0.08;
    ctx.beginPath();
    ctx.arc(x, y, 7.2 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 255, 178, 0.36)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#00f2a8';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else {
    // Subtle always-on center indicator
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 242, 168, 0.55)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 2.0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fill();
  }
}

function drawEnemySprite(ctx: CanvasRenderingContext2D, en: Enemy, t: number) {
  const { x, y } = en;

  if (en.kind === 'cherub') {
    const flap = Math.sin(t * 15 + en.id) * 2.5;
    ctx.fillStyle = 'rgba(120, 198, 255, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2f8ff';
    ctx.beginPath();
    ctx.ellipse(x - 11, y - 1 + flap, 7, 4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + 11, y - 1 + flap, 7, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4ea8f5';
    ctx.beginPath();
    ctx.arc(x, y, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0dc';
    ctx.beginPath();
    ctx.arc(x, y - 5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y - 11, 6, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (en.kind === 'ophanim') {
    // Biblical Ophanim (nested spinning golden wheels with central eye)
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

    // Central golden eye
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
    // Throne Sentinel (座天使)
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
    // Gatekeeper I · Six-Winged Seraphim Boss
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

export const PonyStgApp: React.FC<PonyStgAppProps> = ({
  lang,
  onTriggerBossCrash,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const crashedRef = useRef(false);

  // Direct DOM refs for zero-React-re-render 60 FPS HUD updates
  const scoreElRef = useRef<HTMLDivElement>(null);
  const vesselsElRef = useRef<HTMLDivElement>(null);
  const wrathElRef = useRef<HTMLDivElement>(null);
  const dominionElRef = useRef<HTMLDivElement>(null);
  const brushElRef = useRef<HTMLDivElement>(null);
  const timeElRef = useRef<HTMLDivElement>(null);
  const fpsElRef = useRef<HTMLDivElement>(null);

  const [runId, setRunId] = useState(0);
  const [banner, setBanner] = useState<'prep' | 'none' | 'boss' | 'decree'>('prep');
  const [gameOver, setGameOver] = useState<GameOverStats | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const atlas = buildBulletAtlas();
    const backdrops = buildSkyBackdrops();

    const keys = new Set<string>();
    const player = {
      x: FIELD_W / 2,
      y: FIELD_H - 68,
      bank: 0,
      optOffset: 0,
      shootCd: 0,
      invuln: 0,
      wrathFlash: 0,
    };

    let score = 0;
    let vessels = 3;
    let wrath = 3;
    let dominion = 1.0;
    let brush = 0;
    let nextEnemyId = 1;
    let midbossSpawned = false;
    let bossSpawned = false;
    let bossEnteredAt = 0;
    let decreeTriggered = false;
    let decreeAlpha = 0;
    let waveTimer = 0;
    let waveIndex = 0;
    let hudSyncTimer = 0;
    let shakeTimer = 0;
    let stageTime = 0;
    let isGameOver = false;

    let fpsFrames = 0;
    let fpsClock = 0;
    let measuredFps = 60;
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
      eBullets.push({
        x,
        y,
        vx,
        vy,
        angle: Math.atan2(vy, vx),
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
      count: number,
      stepRad: number,
      speed: number,
      color: BulletColor,
      shape: BulletShape
    ) => {
      const base = Math.atan2(player.y - y, player.x - x);
      const half = (count - 1) / 2;
      for (let i = 0; i < count; i++) {
        const a = base + (i - half) * stepRad;
        spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, color, shape);
      }
    };

    const fireRing = (
      x: number,
      y: number,
      count: number,
      startAngle: number,
      speed: number,
      color: BulletColor,
      shape: BulletShape
    ) => {
      for (let i = 0; i < count; i++) {
        const a = startAngle + (Math.PI * 2 * i) / count;
        spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, color, shape);
      }
    };

    const triggerWrath = () => {
      if (isGameOver || wrath <= 0 || player.wrathFlash > 0.2) return;
      wrath -= 1;
      player.wrathFlash = 1.0;
      player.invuln = Math.max(player.invuln, 2.8);
      shakeTimer = 0.35;
      soundEngine.playStgBossAlarm();
      for (const b of eBullets) {
        pickups.push({ x: b.x, y: b.y, vy: -35, kind: 'grace' });
        score += 120;
      }
      eBullets.length = 0;
      for (const en of enemies) {
        en.hp -= 120;
      }
    };

    const handlePlayerHit = () => {
      vessels -= 1;
      shakeTimer = 0.4;
      soundEngine.playStgHit();

      // Burst of sparks on hit
      for (let s = 0; s < 14; s++) {
        const a = (Math.PI * 2 * s) / 14;
        sparks.push({
          x: player.x,
          y: player.y,
          vx: Math.cos(a) * 140,
          vy: Math.sin(a) * 140,
          life: 0.42,
          maxLife: 0.42,
          color: '#50ffcf',
          size: 3.2,
        });
      }

      if (vessels <= 0) {
        vessels = 0;
        isGameOver = true;
        if (vesselsElRef.current) vesselsElRef.current.textContent = '—';
        setGameOver({
          score,
          brush,
          timeText: formatTime(stageTime),
        });
        return;
      }

      player.invuln = 2.6;
      wrath = Math.max(wrath, 2); // Replenish minimum Wrath charges on new Vessel
      for (let k = eBullets.length - 1; k >= 0; k--) {
        const eb = eBullets[k];
        if (Math.hypot(eb.x - player.x, eb.y - player.y) < 88) {
          eBullets.splice(k, 1);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (isGameOver && (k === 'enter' || k === 'r')) {
        e.preventDefault();
        e.stopPropagation();
        setRunId((v) => v + 1);
        return;
      }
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
      if (k === 'x') triggerWrath();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let raf = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = Math.max(0.001, (now - lastTime) / 1000);
      const dt = Math.min(0.05, rawDt);
      lastTime = now;

      fpsFrames += 1;
      fpsClock += rawDt;
      if (fpsClock >= 0.4) {
        measuredFps = Math.min(240, Math.round((fpsFrames / fpsClock) * 10) / 10);
        fpsFrames = 0;
        fpsClock = 0;
      }

      if (!isGameOver) {
        stageTime += Math.min(0.1, rawDt);
      }

      const isPrecision = keys.has('shift');

      if (!isGameOver) {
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
        if (player.wrathFlash > 0)
          player.wrathFlash = Math.max(0, player.wrathFlash - dt * 1.4);
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

        // 1. Player Shooting (auto-fire enabled for comfort)
        player.shootCd -= dt;
        if (player.shootCd <= 0) {
          player.shootCd = 0.072;
          pBullets.push(
            { x: player.x - 5, y: player.y - 12, vx: 0, vy: -580, dmg: 6, kind: 'lance' },
            { x: player.x + 5, y: player.y - 12, vx: 0, vy: -580, dmg: 6, kind: 'lance' }
          );
          const optX = 25 - player.optOffset * 14;
          const optY = 3 - player.optOffset * 18;
          if (isPrecision) {
            pBullets.push(
              { x: player.x - optX, y: player.y + optY - 8, vx: 0, vy: -640, dmg: 5.5, kind: 'spear' },
              { x: player.x + optX, y: player.y + optY - 8, vx: 0, vy: -640, dmg: 5.5, kind: 'spear' }
            );
            if (dominion >= 2.0) {
              pBullets.push({
                x: player.x,
                y: player.y - 16,
                vx: 0,
                vy: -660,
                dmg: 5,
                kind: 'spear',
              });
            }
          } else {
            pBullets.push(
              { x: player.x - optX, y: player.y + optY - 6, vx: -72, vy: -560, dmg: 4.5, kind: 'spear' },
              { x: player.x + optX, y: player.y + optY - 6, vx: 72, vy: -560, dmg: 4.5, kind: 'spear' }
            );
            if (dominion >= 2.0) {
              pBullets.push(
                { x: player.x - optX, y: player.y + optY - 4, vx: -140, vy: -530, dmg: 3.5, kind: 'spear' },
                { x: player.x + optX, y: player.y + optY - 4, vx: 140, vy: -530, dmg: 3.5, kind: 'spear' }
              );
            }
          }
          if (Math.random() < 0.2) soundEngine.playStgShoot();
        }

        // 2. Stage Choreography (starts after 4.0s Opening Preparation Grace Period!)
        const combatTime = stageTime - PREP_DURATION;
        if (combatTime >= 0) {
          waveTimer += dt;

          if (combatTime < 26) {
            // Phase 1: Cherub formations with alternating 3-way Odd / 4-way Even aimed volleys
            if (waveTimer >= 1.15) {
              waveTimer = 0;
              waveIndex += 1;
              const fromLeft = waveIndex % 2 === 0;
              for (let k = 0; k < 3; k++) {
                const tx = fromLeft ? 58 + k * 62 : FIELD_W - 58 - k * 62;
                enemies.push({
                  id: nextEnemyId++,
                  kind: 'cherub',
                  x: fromLeft ? -16 - k * 24 : FIELD_W + 16 + k * 24,
                  y: 48 + k * 22,
                  targetX: tx,
                  targetY: 88 + (waveIndex % 3) * 22,
                  hp: 24,
                  maxHp: 24,
                  age: 0,
                  fireTimer: 0.3 + k * 0.2,
                  subTimer: 0,
                  volleyCount: waveIndex + k,
                  phaseAngle: 0,
                });
              }
            }
          } else if (combatTime < 55) {
            // Phase 2: Ophanim Wheels (orb rings) + fast Cherub odd/even aimed snipers
            if (waveTimer >= 2.15) {
              waveTimer = 0;
              waveIndex += 1;
              const sideX = waveIndex % 2 === 0 ? 84 : FIELD_W - 84;
              enemies.push({
                id: nextEnemyId++,
                kind: 'ophanim',
                x: sideX,
                y: -22,
                targetX: sideX,
                targetY: 112,
                hp: 70,
                maxHp: 70,
                age: 0,
                fireTimer: 0.55,
                subTimer: 0.9,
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
                hp: 26,
                maxHp: 26,
                age: 0,
                fireTimer: 0.5,
                subTimer: 0,
                volleyCount: waveIndex + 1,
                phaseAngle: 0,
              });
            }
          } else if (combatTime < 85 && !midbossSpawned) {
            // Phase 3: Midboss Throne Sentinel
            midbossSpawned = true;
            enemies.push({
              id: nextEnemyId++,
              kind: 'midboss',
              x: FIELD_W / 2,
              y: -44,
              targetX: FIELD_W / 2,
              targetY: 116,
              hp: 620,
              maxHp: 620,
              age: 0,
              fireTimer: 0.85,
              subTimer: 1.5,
              volleyCount: 0,
              phaseAngle: 0,
            });
            soundEngine.playStgBossAlarm();
          } else if (combatTime >= 85 && !bossSpawned) {
            // Phase 4: Gatekeeper I · Six-Winged Seraphim Boss
            bossSpawned = true;
            bossEnteredAt = stageTime;
            for (let i = enemies.length - 1; i >= 0; i--) {
              if (enemies[i].kind !== 'boss') enemies.splice(i, 1);
            }
            eBullets.length = 0;
            enemies.push({
              id: nextEnemyId++,
              kind: 'boss',
              x: FIELD_W / 2,
              y: -58,
              targetX: FIELD_W / 2,
              targetY: 112,
              hp: 1600,
              maxHp: 1600,
              age: 0,
              fireTimer: 0.95,
              subTimer: 1.4,
              volleyCount: 0,
              phaseAngle: 0,
              inDecree: false,
            });
            soundEngine.playStgBossAlarm();
          }
        }

        // 3. Update Enemies & Patterns
        for (let i = enemies.length - 1; i >= 0; i--) {
          const en = enemies[i];
          en.age += dt;
          en.x += (en.targetX - en.x) * Math.min(1, dt * 3.4);
          en.y += (en.targetY - en.y) * Math.min(1, dt * 3.4);
          en.fireTimer -= dt;
          en.subTimer -= dt;

          // Fair enemy body collision check
          const bodyR =
            en.kind === 'boss'
              ? 18
              : en.kind === 'midboss'
                ? 14
                : en.kind === 'ophanim'
                  ? 11
                  : 8;
          if (
            player.invuln <= 0 &&
            Math.hypot(en.x - player.x, en.y - player.y) < bodyR + PLAYER_HITBOX_R
          ) {
            handlePlayerHit();
            if (isGameOver) break;
          }

          if (en.kind === 'cherub') {
            if (en.fireTimer <= 0 && en.age < 5.5) {
              en.fireTimer = 1.05;
              en.volleyCount += 1;
              if (en.volleyCount % 2 === 1) {
                fireAimedFan(en.x, en.y + 6, 3, 0.22, 178, 'cyan', 'rice');
              } else {
                fireAimedFan(en.x, en.y + 6, 4, 0.19, 168, 'red', 'rice');
              }
            }
            if (en.age > 6.5) en.targetY = -60;
            if (en.age > 8.5) {
              enemies.splice(i, 1);
              continue;
            }
          } else if (en.kind === 'ophanim') {
            if (en.fireTimer <= 0 && en.age < 7.5) {
              en.fireTimer = 1.25;
              en.phaseAngle += 0.22;
              fireRing(en.x, en.y, 16, en.phaseAngle, 118, 'gold', 'orb');
            }
            if (en.subTimer <= 0 && en.age < 7.5) {
              en.subTimer = 1.55;
              en.volleyCount += 1;
              const count = en.volleyCount % 2 === 0 ? 5 : 4;
              fireAimedFan(
                en.x,
                en.y,
                count,
                0.17,
                190,
                count === 5 ? 'magenta' : 'cyan',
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
              en.fireTimer = 0.78;
              en.volleyCount += 1;
              if (en.volleyCount % 2 === 1) {
                fireAimedFan(en.x, en.y + 10, 5, 0.16, 198, 'cyan', 'rice');
              } else {
                fireAimedFan(en.x, en.y + 10, 6, 0.145, 186, 'magenta', 'rice');
              }
            }
            if (en.subTimer <= 0) {
              en.subTimer = 1.75;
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
              eBullets.length = 0;
              shakeTimer = 0.3;
              soundEngine.playStgBossAlarm();
            }

            en.targetX = FIELD_W / 2 + Math.sin(en.age * 0.9) * 112;
            en.targetY = 104 + Math.sin(en.age * 1.6) * 20;

            if (!en.inDecree) {
              if (en.fireTimer <= 0) {
                en.fireTimer = 0.72;
                en.volleyCount += 1;
                if (en.volleyCount % 2 === 1) {
                  fireAimedFan(en.x, en.y + 12, 7, 0.135, 206, 'red', 'rice');
                } else {
                  fireAimedFan(en.x, en.y + 12, 6, 0.145, 192, 'cyan', 'rice');
                }
              }
              if (en.subTimer <= 0) {
                en.subTimer = 1.15;
                en.phaseAngle += 0.28;
                fireRing(en.x, en.y, 18, en.phaseAngle, 114, 'gold', 'star');
                fireRing(en.x, en.y, 18, -en.phaseAngle, 92, 'blue', 'orb');
              }
            } else {
              if (en.fireTimer <= 0) {
                en.fireTimer = 0.22;
                en.phaseAngle += 0.24;
                const aL = Math.PI / 2 + Math.sin(en.phaseAngle) * 0.95;
                const aR = Math.PI / 2 - Math.sin(en.phaseAngle) * 0.95;
                spawnBullet(en.x - 28, en.y, Math.cos(aL) * 145, Math.sin(aL) * 145, 'cyan', 'rice');
                spawnBullet(en.x + 28, en.y, Math.cos(aR) * 145, Math.sin(aR) * 145, 'gold', 'rice');
                spawnBullet(en.x - 28, en.y, Math.cos(aL + 0.36) * 120, Math.sin(aL + 0.36) * 120, 'blue', 'orb');
                spawnBullet(en.x + 28, en.y, Math.cos(aR - 0.36) * 120, Math.sin(aR - 0.36) * 120, 'magenta', 'orb');
              }
              if (en.subTimer <= 0) {
                en.subTimer = 1.45;
                fireAimedFan(en.x, en.y + 10, 5, 0.15, 212, 'red', 'rice');
              }
            }

            if (
              !crashedRef.current &&
              (en.hp <= 0 || stageTime - bossEnteredAt >= 28)
            ) {
              crashedRef.current = true;
              onTriggerBossCrash();
              return;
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
                  color: '#ffe08a',
                  size: 2.2,
                });
              }
              if (en.hp <= 0 && en.kind !== 'boss') {
                score +=
                  en.kind === 'midboss' ? 8000 : en.kind === 'ophanim' ? 1200 : 400;
                if (en.kind === 'midboss') shakeTimer = 0.35;
                const drops =
                  en.kind === 'midboss' ? 8 : en.kind === 'ophanim' ? 3 : 2;
                for (let d = 0; d < drops; d++) {
                  pickups.push({
                    x: en.x + (Math.random() - 0.5) * 32,
                    y: en.y + (Math.random() - 0.5) * 18,
                    vy: -75 - Math.random() * 35,
                    kind: d % 2 === 0 ? 'dominion' : 'grace',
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
                    color: '#fff2b0',
                    size: 3,
                  });
                }
                enemies.splice(j, 1);
              }
              break;
            }
          }
          if (hit) pBullets.splice(i, 1);
        }

        // 5. Update Enemy Bullets, Near-Miss Brush & Hitbox Collision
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
          if (!b.brushed && distSq < 400) {
            b.brushed = true;
            brush += 1;
            score += 80;
            if (sparks.length < 70) {
              sparks.push({
                x: (b.x + player.x) * 0.5,
                y: (b.y + player.y) * 0.5,
                vx: (Math.random() - 0.5) * 120,
                vy: (Math.random() - 0.5) * 120,
                life: 0.24,
                maxLife: 0.24,
                color: '#80ffdd',
                size: 2.4,
              });
            }
          }

          const hitDist = PLAYER_HITBOX_R + b.radius * 0.55;
          if (player.invuln <= 0 && distSq < hitDist * hitDist) {
            eBullets.splice(i, 1);
            handlePlayerHit();
            if (isGameOver) break;
          }
        }

        // 6. Update Pickups (Auto-gather above sanctuary line y=135)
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
            if (p.kind === 'dominion') {
              dominion = Math.min(4.0, Math.round((dominion + 0.25) * 100) / 100);
              soundEngine.playCreditChime();
            } else {
              score += 400;
              soundEngine.playKeyClick();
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
      }

      // ================= RENDERING =================
      ctx.save();
      if (shakeTimer > 0 && !isGameOver) {
        const mag = shakeTimer * 11;
        ctx.translate(
          (Math.random() - 0.5) * mag,
          (Math.random() - 0.5) * mag
        );
      }

      drawScrollingBackground(ctx, backdrops, stageTime, decreeAlpha);

      // Show faint auto-gather sanctuary line during 4s opening prep
      if (stageTime < PREP_DURATION) {
        const lineAlpha = Math.sin((stageTime / PREP_DURATION) * Math.PI) * 0.45;
        ctx.save();
        ctx.strokeStyle = `rgba(242, 204, 104, ${lineAlpha})`;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(16, 135);
        ctx.lineTo(FIELD_W - 16, 135);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Pickups (Biblical Dominion / Grace sigils)
      for (const p of pickups) {
        ctx.fillStyle = p.kind === 'dominion' ? '#b82442' : '#246ec8';
        ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
        ctx.strokeStyle = '#f2d074';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px serif';
        ctx.textAlign = 'center';
        const glyph =
          p.kind === 'dominion'
            ? lang === 'zh'
              ? '权'
              : 'D'
            : lang === 'zh'
              ? '恩'
              : 'G';
        ctx.fillText(glyph, p.x, p.y + 3);
      }

      // Player Bullets (emerald-silver spears & antique gold lances)
      ctx.save();
      ctx.globalAlpha = 0.72;
      for (const b of pBullets) {
        if (b.kind === 'lance') {
          ctx.fillStyle = '#e8c468';
          ctx.fillRect(b.x - 2.2, b.y - 9, 4.4, 18);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(b.x - 0.9, b.y - 7, 1.8, 12);
        } else {
          ctx.fillStyle = '#38f2c8';
          ctx.fillRect(b.x - 1.5, b.y - 8, 3, 16);
        }
      }
      ctx.restore();

      // Enemies & Player
      let activeBoss: Enemy | null = null;
      for (const en of enemies) {
        if (en.kind === 'boss') activeBoss = en;
        drawEnemySprite(ctx, en, stageTime);
      }
      if (!isGameOver) {
        drawPlayerSprite(
          ctx,
          player.x,
          player.y,
          player.bank,
          stageTime,
          isPrecision,
          player.invuln > 0,
          player.optOffset
        );
      }

      // Spawn Flash Rings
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

      // Danmaku Bullets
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

      // Sparks & Wrath Flash
      for (const sp of sparks) {
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      if (player.wrathFlash > 0) {
        ctx.fillStyle = `rgba(255, 240, 200, ${player.wrathFlash * 0.52})`;
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
      }

      // Boss Top HP Bar + Bottom Position Marker
      if (activeBoss) {
        const ratio = Math.max(0, activeBoss.hp / activeBoss.maxHp);
        ctx.fillStyle = 'rgba(10, 12, 24, 0.84)';
        ctx.fillRect(14, 10, FIELD_W - 28, 8);
        ctx.fillStyle = activeBoss.inDecree ? '#ff3870' : '#ffe066';
        ctx.fillRect(16, 12, (FIELD_W - 32) * ratio, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(16 + (FIELD_W - 32) * 0.55, 10, 1.5, 8);

        ctx.fillStyle = '#f2cc68';
        ctx.beginPath();
        ctx.moveTo(activeBoss.x, FIELD_H - 2);
        ctx.lineTo(activeBoss.x - 5, FIELD_H - 9);
        ctx.lineTo(activeBoss.x + 5, FIELD_H - 9);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();

      // Direct DOM HUD update
      hudSyncTimer += rawDt;
      if (hudSyncTimer >= 0.08) {
        hudSyncTimer = 0;
        if (scoreElRef.current)
          scoreElRef.current.textContent = String(score).padStart(8, '0');
        if (vesselsElRef.current)
          vesselsElRef.current.textContent =
            vessels > 0 ? '✝ '.repeat(vessels).trim() : '—';
        if (wrathElRef.current)
          wrathElRef.current.textContent =
            wrath > 0 ? '☀ '.repeat(wrath).trim() : '—';
        if (dominionElRef.current)
          dominionElRef.current.textContent = `${dominion.toFixed(2)} / 4.00`;
        if (brushElRef.current) brushElRef.current.textContent = String(brush);
        if (timeElRef.current) timeElRef.current.textContent = formatTime(stageTime);
        if (fpsElRef.current)
          fpsElRef.current.textContent = `${measuredFps.toFixed(1)} fps`;

        const nextBanner: 'prep' | 'none' | 'boss' | 'decree' =
          stageTime < PREP_DURATION - 0.3
            ? 'prep'
            : decreeTriggered
              ? 'decree'
              : bossSpawned && stageTime - bossEnteredAt < 2.6
                ? 'boss'
                : 'none';
        if (nextBanner !== currentBanner) {
          currentBanner = nextBanner;
          setBanner(nextBanner);
        }
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onTriggerBossCrash, lang, runId]);

  return (
    <div className="hc-stg-shell" data-testid="heaven-conqueror-app">
      <div className="hc-playfield-wrap">
        <canvas
          ref={canvasRef}
          width={FIELD_W}
          height={FIELD_H}
          className="hc-playfield-canvas"
        />

        {banner === 'prep' && !gameOver && (
          <div className="hc-prep-card" data-testid="stg-prep-card">
            <div className="hc-prep-psalm">
              {lang === 'zh' ? '第一诗篇' : 'PSALM I'}
            </div>
            <div className="hc-prep-title">
              {lang === 'zh' ? '穹顶长廊' : 'FIRMAMENT NAVE'}
            </div>
            <div className="hc-prep-keys">
              {lang === 'zh'
                ? '方向键 / WASD 移动 · Shift 缓行显核 · X 释放神罚'
                : 'Arrows / WASD Move · Shift Precision · X Wrath'}
            </div>
          </div>
        )}

        {banner === 'boss' && !gameOver && (
          <div className="hc-boss-banner">
            {lang === 'zh' ? '第一守门者 · 六翼炽天使' : 'GATEKEEPER I · SERAPHIM'}
          </div>
        )}

        {banner === 'decree' && !gameOver && (
          <div className="hc-spell-banner">
            {lang === 'zh'
              ? '裁决 「天火降临 · 六翼合围」'
              : 'DECREE "SIX-WINGED JUDGMENT"'}
          </div>
        )}

        {gameOver && (
          <div className="hc-gameover-overlay" data-testid="stg-gameover-overlay">
            <div className="hc-gameover-title">
              {lang === 'zh' ? '圣躯陨落' : 'VESSEL FALLEN'}
            </div>
            <div className="hc-gameover-sub">
              {lang === 'zh'
                ? '你未能突破第一重穹顶。'
                : 'You failed to breach the First Firmament.'}
            </div>
            <div className="hc-gameover-stats">
              <div>
                <span>{lang === 'zh' ? '功绩' : 'MERIT'}</span>
                <strong>{String(gameOver.score).padStart(8, '0')}</strong>
              </div>
              <div>
                <span>{lang === 'zh' ? '掠锋' : 'BRUSH'}</span>
                <strong>{gameOver.brush}</strong>
              </div>
              <div>
                <span>{lang === 'zh' ? '时刻' : 'VIGIL'}</span>
                <strong>{gameOver.timeText}</strong>
              </div>
            </div>
            <button
              type="button"
              className="hc-retry-btn"
              data-testid="stg-retry-btn"
              onClick={() => setRunId((v) => v + 1)}
            >
              {lang === 'zh' ? '重铸圣躯 · 再战 (Enter)' : 'RISE AGAIN (Enter)'}
            </button>
          </div>
        )}

        <div className="hc-fps-badge" ref={fpsElRef}>
          60.0 fps
        </div>
      </div>

      <aside className="hc-sidebar-hud">
        <div className="hc-title-crest">
          {lang === 'zh' ? '天堂征服者' : 'HEAVEN CONQUEROR'}
        </div>
        <div className="hc-stage-tag">
          {lang === 'zh' ? '第一诗篇 · 穹顶长廊' : 'PSALM I · FIRMAMENT NAVE'}
        </div>

        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '功绩' : 'MERIT'}</div>
          <div className="hc-stat-val" ref={scoreElRef}>
            00000000
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '圣躯' : 'VESSELS'}</div>
          <div className="hc-stat-val vessels" ref={vesselsElRef}>
            ✝ ✝ ✝
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '神罚' : 'WRATH'}</div>
          <div className="hc-stat-val stars" ref={wrathElRef}>
            ☀ ☀ ☀
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '权柄' : 'DOMINION'}</div>
          <div className="hc-stat-val" ref={dominionElRef}>
            1.00 / 4.00
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '掠锋' : 'BRUSH'}</div>
          <div className="hc-stat-val" ref={brushElRef}>
            0
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '时刻' : 'VIGIL'}</div>
          <div className="hc-stat-val" ref={timeElRef}>
            0:00
          </div>
        </div>
      </aside>
    </div>
  );
};

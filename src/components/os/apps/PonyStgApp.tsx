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

type BulletColor = 'red' | 'cyan' | 'gold' | 'magenta' | 'blue';
type BulletShape = 'orb' | 'rice' | 'star';

interface PlayerBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  kind: 'main' | 'needle';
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
  kind: 'cherub' | 'halo' | 'midboss' | 'boss';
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
  inSpell?: boolean;
}

interface PickupItem {
  x: number;
  y: number;
  vy: number;
  kind: 'power' | 'score';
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

const BULLET_PALETTE: Record<
  BulletColor,
  { outer: string; mid: string; glow: string }
> = {
  red: { outer: '#ff2855', mid: '#ff7092', glow: 'rgba(255, 40, 85, 0.55)' },
  cyan: { outer: '#00d2ff', mid: '#7cecff', glow: 'rgba(0, 210, 255, 0.55)' },
  gold: { outer: '#ffb400', mid: '#ffe473', glow: 'rgba(255, 196, 30, 0.55)' },
  magenta: {
    outer: '#e030ff',
    mid: '#f499ff',
    glow: 'rgba(224, 48, 255, 0.55)',
  },
  blue: { outer: '#3377ff', mid: '#8cb8ff', glow: 'rgba(51, 119, 255, 0.55)' },
};

// Pre-rendered offscreen sprite atlas for 60 FPS bullet drawing
function buildBulletAtlas(): Record<string, HTMLCanvasElement> {
  const atlas: Record<string, HTMLCanvasElement> = {};
  const colors: BulletColor[] = ['red', 'cyan', 'gold', 'magenta', 'blue'];

  for (const col of colors) {
    const pal = BULLET_PALETTE[col];

    // 1. Glowing Orb (中玉) — 20x20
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

    // 2. Rice / Kunai Bullet (米弹) — 22x14 (pointing right at angle 0)
    const rice = document.createElement('canvas');
    rice.width = 22;
    rice.height = 14;
    const rctx = rice.getContext('2d')!;
    rctx.translate(11, 7);
    // Soft outer halo
    rctx.fillStyle = pal.glow;
    rctx.beginPath();
    rctx.ellipse(0, 0, 9.8, 5.2, 0, 0, Math.PI * 2);
    rctx.fill();
    // Colored body
    rctx.fillStyle = pal.outer;
    rctx.beginPath();
    rctx.moveTo(9, 0);
    rctx.quadraticCurveTo(2, -4.4, -7.5, 0);
    rctx.quadraticCurveTo(2, 4.4, 9, 0);
    rctx.fill();
    // Crisp white hot core
    rctx.fillStyle = '#ffffff';
    rctx.beginPath();
    rctx.moveTo(6.2, 0);
    rctx.quadraticCurveTo(1.2, -2.4, -4.8, 0);
    rctx.quadraticCurveTo(1.2, 2.4, 6.2, 0);
    rctx.fill();
    atlas[`rice_${col}`] = rice;

    // 3. Star Bullet (星弹) — 22x22
    const star = document.createElement('canvas');
    star.width = 22;
    star.height = 22;
    const sctx = star.getContext('2d')!;
    sctx.translate(11, 11);
    const drawStarPath = (outerR: number, innerR: number) => {
      sctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (i === 0) sctx.moveTo(sx, sy);
        else sctx.lineTo(sx, sy);
      }
      sctx.closePath();
    };
    sctx.fillStyle = pal.glow;
    drawStarPath(10.2, 4.8);
    sctx.fill();
    sctx.fillStyle = pal.outer;
    drawStarPath(8.6, 3.8);
    sctx.fill();
    sctx.fillStyle = '#ffffff';
    drawStarPath(5.0, 2.3);
    sctx.fill();
    atlas[`star_${col}`] = star;
  }

  return atlas;
}

// Pre-render deep twilight sky backdrop once so we never allocate gradients per frame
function buildSkyBackdrops(): {
  normal: HTMLCanvasElement;
  spell: HTMLCanvasElement;
} {
  const normal = document.createElement('canvas');
  normal.width = FIELD_W;
  normal.height = FIELD_H;
  const nctx = normal.getContext('2d')!;
  const ng = nctx.createLinearGradient(0, 0, 0, FIELD_H);
  ng.addColorStop(0, '#060c1d');
  ng.addColorStop(0.45, '#0d1a38');
  ng.addColorStop(0.85, '#152954');
  ng.addColorStop(1, '#1d3666');
  nctx.fillStyle = ng;
  nctx.fillRect(0, 0, FIELD_W, FIELD_H);

  // Distant pale celestial moon (low contrast so bullets stay crisp)
  const mg = nctx.createRadialGradient(FIELD_W * 0.72, 92, 6, FIELD_W * 0.72, 92, 68);
  mg.addColorStop(0, 'rgba(205, 224, 255, 0.24)');
  mg.addColorStop(0.35, 'rgba(130, 172, 240, 0.10)');
  mg.addColorStop(1, 'rgba(15, 28, 60, 0)');
  nctx.fillStyle = mg;
  nctx.beginPath();
  nctx.arc(FIELD_W * 0.72, 92, 68, 0, Math.PI * 2);
  nctx.fill();

  // Subtle distant stars
  for (let i = 0; i < 42; i++) {
    const sx = (i * 97 + 19) % FIELD_W;
    const sy = (i * 53 + 11) % (FIELD_H * 0.65);
    const alpha = 0.14 + (i % 5) * 0.05;
    nctx.fillStyle = `rgba(210, 228, 255, ${alpha})`;
    nctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
  }

  // Spell card backdrop (deep crimson-indigo sanctuary)
  const spell = document.createElement('canvas');
  spell.width = FIELD_W;
  spell.height = FIELD_H;
  const sctx = spell.getContext('2d')!;
  const sg = sctx.createLinearGradient(0, 0, 0, FIELD_H);
  sg.addColorStop(0, '#140618');
  sg.addColorStop(0.5, '#240b24');
  sg.addColorStop(1, '#12081c');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, FIELD_W, FIELD_H);

  return { normal, spell };
}

function drawMagicCircle(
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
  ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(t * 0.85);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const px = Math.cos(a) * radius * 0.82;
    const py = Math.sin(a) * radius * 0.82;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.rotate(-t * 1.7);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    const px = Math.cos(a) * radius * 0.62;
    const py = Math.sin(a) * radius * 0.62;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawScrollingBackground(
  ctx: CanvasRenderingContext2D,
  backdrops: { normal: HTMLCanvasElement; spell: HTMLCanvasElement },
  t: number,
  spellAlpha: number
) {
  ctx.drawImage(backdrops.normal, 0, 0);

  // 3D-feel perspective scrolling celestial marble road (dark slate-indigo, low brightness)
  const vanishX = FIELD_W / 2;
  const horizonY = 58;
  const roadBottomHalf = 148;
  const roadTopHalf = 36;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(vanishX - roadTopHalf, horizonY);
  ctx.lineTo(vanishX + roadTopHalf, horizonY);
  ctx.lineTo(vanishX + roadBottomHalf, FIELD_H);
  ctx.lineTo(vanishX - roadBottomHalf, FIELD_H);
  ctx.closePath();
  ctx.fillStyle = 'rgba(12, 22, 46, 0.62)';
  ctx.fill();

  // Perspective longitudinal gilded stone lines
  ctx.strokeStyle = 'rgba(92, 134, 204, 0.16)';
  ctx.lineWidth = 1;
  for (const frac of [-1, -0.5, 0, 0.5, 1]) {
    ctx.beginPath();
    ctx.moveTo(vanishX + roadTopHalf * frac, horizonY);
    ctx.lineTo(vanishX + roadBottomHalf * frac, FIELD_H);
    ctx.stroke();
  }

  // Scrolling horizontal stone-slab cross lines with non-linear depth spacing
  const scrollPhase = (t * 0.85) % 1;
  for (let i = 0; i < 11; i++) {
    const depth = (i + scrollPhase) / 11; // 0 at horizon -> 1 at bottom
    const eased = depth * depth;
    const y = horizonY + eased * (FIELD_H - horizonY);
    const halfW = roadTopHalf + eased * (roadBottomHalf - roadTopHalf);
    ctx.strokeStyle = `rgba(110, 152, 220, ${0.06 + eased * 0.16})`;
    ctx.beginPath();
    ctx.moveTo(vanishX - halfW, y);
    ctx.lineTo(vanishX + halfW, y);
    ctx.stroke();
  }

  // Flanking silhouetted celestial pillars (left & right parallax)
  const pillarSpeed = (t * 62) % 180;
  for (let p = -1; p < 4; p++) {
    const py = p * 180 + pillarSpeed;
    // Left pillar
    ctx.fillStyle = 'rgba(16, 28, 56, 0.78)';
    ctx.fillRect(10, py, 24, 96);
    ctx.fillStyle = 'rgba(120, 156, 220, 0.18)';
    ctx.fillRect(32, py, 2, 96);
    ctx.fillStyle = 'rgba(168, 146, 98, 0.24)';
    ctx.fillRect(6, py, 32, 7);
    ctx.fillRect(6, py + 89, 32, 7);

    // Right pillar
    const ry = py + 84;
    ctx.fillStyle = 'rgba(16, 28, 56, 0.78)';
    ctx.fillRect(FIELD_W - 34, ry, 24, 96);
    ctx.fillStyle = 'rgba(120, 156, 220, 0.18)';
    ctx.fillRect(FIELD_W - 34, ry, 2, 96);
    ctx.fillStyle = 'rgba(168, 146, 98, 0.24)';
    ctx.fillRect(FIELD_W - 38, ry, 32, 7);
    ctx.fillRect(FIELD_W - 38, ry + 89, 32, 7);
  }

  // Soft translucent twilight mist ribbons (2 parallax speeds, dark-tinted)
  const cloudFar = (t * 32) % 210;
  ctx.fillStyle = 'rgba(34, 62, 118, 0.22)';
  for (let c = -1; c < 4; c++) {
    const cy = c * 210 + cloudFar;
    const cx = ((c + 3) * 131) % (FIELD_W - 110);
    ctx.beginPath();
    ctx.ellipse(cx + 55, cy, 68, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const cloudNear = (t * 78) % 240;
  ctx.fillStyle = 'rgba(48, 82, 148, 0.16)';
  for (let c = -1; c < 3; c++) {
    const cy = c * 240 + cloudNear;
    const cx = ((c + 2) * 167 + 40) % (FIELD_W - 120);
    ctx.beginPath();
    ctx.ellipse(cx + 60, cy, 84, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle drifting golden celestial dust motes
  ctx.fillStyle = 'rgba(255, 224, 140, 0.24)';
  for (let d = 0; d < 18; d++) {
    const dy = ((d * 61 + t * (28 + (d % 3) * 14)) % (FIELD_H + 20)) - 10;
    const dx = ((d * 83 + Math.sin(t * 0.9 + d) * 18) % FIELD_W + FIELD_W) % FIELD_W;
    ctx.fillRect(dx, dy, 1.8, 1.8);
  }
  ctx.restore();

  // Smooth Spell Card background transition
  if (spellAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = spellAlpha * 0.88;
    ctx.drawImage(backdrops.spell, 0, 0);
    ctx.globalAlpha = spellAlpha * 0.24;
    drawMagicCircle(ctx, FIELD_W / 2, 155, 138, t * 0.5, '#ff4d88');
    ctx.restore();
  }
}

function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bank: number,
  t: number,
  focus: boolean,
  invuln: boolean,
  optOffset: number
) {
  // Orbiting Option Familiars (子机)
  const optX = 24 - optOffset * 13;
  const optY = 4 - optOffset * 18;
  for (const side of [-1, 1]) {
    const ox = x + side * optX;
    const oy = y + optY;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(t * 5 * side);
    ctx.fillStyle = 'rgba(255, 100, 140, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd866';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-3.8, -3.8, 7.6, 7.6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (invuln && Math.floor(t * 18) % 2 === 0) {
    // Still render hitbox during invuln blink so player never loses sight of center
    drawPlayerHitbox(ctx, x, y, t, focus);
    return;
  }

  const wingFlap = Math.sin(t * 17) * 2.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * 0.14);

  // Dark-violet sculpted imp wings with crimson rim
  ctx.fillStyle = '#471e5c';
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(-19, -7 + wingFlap);
  ctx.lineTo(-16, 4 + wingFlap * 0.6);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(6, -2);
  ctx.lineTo(19, -7 + wingFlap);
  ctx.lineTo(16, 4 + wingFlap * 0.6);
  ctx.lineTo(6, 5);
  ctx.closePath();
  ctx.fill();

  // Crimson mantle & gold trim
  ctx.fillStyle = '#d42442';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(9, 10);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffe073';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Golden horns
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.lineTo(-9, -15);
  ctx.lineTo(-3, -11);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -9);
  ctx.lineTo(9, -15);
  ctx.lineTo(3, -11);
  ctx.closePath();
  ctx.fill();

  // Head & ribbon
  ctx.fillStyle = '#ffe8d6';
  ctx.beginPath();
  ctx.arc(0, -7, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241028';
  ctx.fillRect(-3.2, -8, 2, 2.4);
  ctx.fillRect(1.2, -8, 2, 2.4);

  ctx.restore();

  // Always draw high-visibility Touhou Hitbox on top of player sprite
  drawPlayerHitbox(ctx, x, y, t, focus);
}

function drawPlayerHitbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  focus: boolean
) {
  if (focus) {
    // Rotating Touhou Focus Magic Ring
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 2.4);
    ctx.strokeStyle = 'rgba(255, 110, 145, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-t * 4.8);
    ctx.strokeStyle = 'rgba(255, 224, 128, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // High-contrast glowing hitbox core
    const pulse = 1 + Math.sin(t * 16) * 0.08;
    ctx.beginPath();
    ctx.arc(x, y, 7.2 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 36, 92, 0.42)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ff225c';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 2.9, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else {
    // Subtle always-on center indicator so player always knows hitbox center
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 48, 96, 0.55)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
  }
}

function drawEnemySprite(ctx: CanvasRenderingContext2D, en: Enemy, t: number) {
  const { x, y } = en;

  if (en.kind === 'cherub') {
    const flap = Math.sin(t * 15 + en.id) * 2.5;
    // Soft aura
    ctx.fillStyle = 'rgba(90, 196, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();

    // Feathered wings
    ctx.fillStyle = '#eef7ff';
    ctx.beginPath();
    ctx.ellipse(x - 11, y - 1 + flap, 7, 4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + 11, y - 1 + flap, 7, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Robe & halo
    ctx.fillStyle = '#4ea8f5';
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0dc';
    ctx.beginPath();
    ctx.arc(x, y - 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y - 11, 6, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (en.kind === 'halo') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 210, 80, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(t * 2.4);
    ctx.strokeStyle = '#ffd859';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#8ef0ff';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (en.kind === 'midboss') {
    drawMagicCircle(ctx, x, y, 36, t, 'rgba(255, 210, 96, 0.42)');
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
    // Stage 1 Archangel Boss with sacred aura & 6 wings
    drawMagicCircle(
      ctx,
      x,
      y,
      54,
      t,
      en.inSpell ? 'rgba(255, 72, 128, 0.55)' : 'rgba(255, 218, 108, 0.48)'
    );

    const flap = Math.sin(t * 9) * 3.5;
    ctx.fillStyle = en.inSpell ? '#ffe6f0' : '#f4f8ff';
    // 3 pairs of sculpted wings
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

    // Robes & golden crest
    ctx.fillStyle = '#f2be44';
    ctx.beginPath();
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x + 17, y + 18);
    ctx.lineTo(x - 17, y + 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3388e6';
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

    // Radiant halo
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
  const livesElRef = useRef<HTMLDivElement>(null);
  const bombsElRef = useRef<HTMLDivElement>(null);
  const powerElRef = useRef<HTMLDivElement>(null);
  const grazeElRef = useRef<HTMLDivElement>(null);
  const timeElRef = useRef<HTMLDivElement>(null);
  const fpsElRef = useRef<HTMLDivElement>(null);

  const [banner, setBanner] = useState<'none' | 'boss' | 'spell'>('none');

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
      bombFlash: 0,
    };

    let score = 0;
    let lives = 3;
    let bombs = 3;
    let power = 1.0;
    let graze = 0;
    let nextEnemyId = 1;
    let midbossSpawned = false;
    let bossSpawned = false;
    let bossEnteredAt = 0;
    let spellTriggered = false;
    let spellAlpha = 0;
    let waveTimer = 0;
    let waveIndex = 0;
    let hudSyncTimer = 0;
    let fpsFrames = 0;
    let fpsClock = 0;
    let measuredFps = 60;
    let currentBanner: 'none' | 'boss' | 'spell' = 'none';

    const pBullets: PlayerBullet[] = [];
    const eBullets: EnemyBullet[] = [];
    const enemies: Enemy[] = [];
    const pickups: PickupItem[] = [];
    const sparks: Spark[] = [];
    const flashes: SpawnFlash[] = [];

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

    // Classic Touhou Odd-Way / Even-Way Aimed Snipe (奇数狙 / 偶数狙)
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

    const triggerBomb = () => {
      if (bombs <= 0 || player.bombFlash > 0.2) return;
      bombs -= 1;
      player.bombFlash = 1.0;
      player.invuln = Math.max(player.invuln, 2.8);
      soundEngine.playStgBossAlarm();
      for (const b of eBullets) {
        pickups.push({ x: b.x, y: b.y, vy: -35, kind: 'score' });
        score += 120;
      }
      eBullets.length = 0;
      for (const en of enemies) {
        en.hp -= 120;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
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
      if (k === 'x') triggerBomb();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    const startTime = performance.now();
    let lastTime = startTime;

    const loop = (now: number) => {
      const rawDt = Math.max(0.001, (now - lastTime) / 1000);
      const dt = Math.min(0.05, rawDt);
      lastTime = now;
      const stageTime = (now - startTime) / 1000;

      fpsFrames += 1;
      fpsClock += rawDt;
      if (fpsClock >= 0.4) {
        measuredFps = Math.min(240, Math.round((fpsFrames / fpsClock) * 10) / 10);
        fpsFrames = 0;
        fpsClock = 0;
      }

      const isFocus = keys.has('shift');
      const speed = isFocus ? 104 : 235;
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
      player.optOffset += ((isFocus ? 1 : 0) - player.optOffset) * Math.min(1, dt * 16);
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (player.bombFlash > 0) player.bombFlash = Math.max(0, player.bombFlash - dt * 1.4);

      // 1. Player Shooting (Auto-fire + Z/Space)
      player.shootCd -= dt;
      const firing = keys.has('z') || keys.has(' ') || true;
      if (firing && player.shootCd <= 0) {
        player.shootCd = 0.072;
        // Main center twin shot
        pBullets.push(
          { x: player.x - 5, y: player.y - 12, vx: 0, vy: -580, dmg: 6, kind: 'main' },
          { x: player.x + 5, y: player.y - 12, vx: 0, vy: -580, dmg: 6, kind: 'main' }
        );
        // Option familiar shots (tight forward needles in Focus, wide spread in Unfocus)
        const optX = 24 - player.optOffset * 13;
        const optY = 4 - player.optOffset * 18;
        if (isFocus) {
          pBullets.push(
            { x: player.x - optX, y: player.y + optY - 8, vx: 0, vy: -640, dmg: 5.5, kind: 'needle' },
            { x: player.x + optX, y: player.y + optY - 8, vx: 0, vy: -640, dmg: 5.5, kind: 'needle' }
          );
          if (power >= 2.0) {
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
          if (power >= 2.0) {
            pBullets.push(
              { x: player.x - optX, y: player.y + optY - 4, vx: -140, vy: -530, dmg: 3.5, kind: 'needle' },
              { x: player.x + optX, y: player.y + optY - 4, vx: 140, vy: -530, dmg: 3.5, kind: 'needle' }
            );
          }
        }
        if (Math.random() < 0.22) soundEngine.playStgShoot();
      }

      // 2. Stage 1 Choreography (LoLK Normal Stage 1 pacing & aimed odd/even snipes)
      waveTimer += dt;

      if (stageTime < 26) {
        // Phase 1 (0:00-0:26): Crisp Cherub formations with alternating 3-way Odd / 4-way Even snipes
        if (waveTimer >= 1.1) {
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
              fireTimer: 0.25 + k * 0.2,
              subTimer: 0,
              volleyCount: waveIndex + k,
              phaseAngle: 0,
            });
          }
        }
      } else if (stageTime < 55) {
        // Phase 2 (0:26-0:55): Twin Halo Guardians (rings) + fast Cherubs (5-way Odd / 4-way Even)
        if (waveTimer >= 2.15) {
          waveTimer = 0;
          waveIndex += 1;
          const sideX = waveIndex % 2 === 0 ? 84 : FIELD_W - 84;
          enemies.push({
            id: nextEnemyId++,
            kind: 'halo',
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
          // Accompanying aimed snipers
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
      } else if (stageTime < 85 && !midbossSpawned) {
        // Phase 3 (0:55-1:25): Midboss Seraph Sentinel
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
      } else if (stageTime >= 85 && !bossSpawned) {
        // Phase 4 (1:25+): Stage 1 Archangel Boss
        bossSpawned = true;
        bossEnteredAt = stageTime;
        // Clear lingering popcorn enemies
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
          inSpell: false,
        });
        soundEngine.playStgBossAlarm();
      }

      // 3. Update Enemies & LoLK-inspired Danmaku Patterns
      let activeBoss: Enemy | null = null;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.age += dt;
        en.x += (en.targetX - en.x) * Math.min(1, dt * 3.4);
        en.y += (en.targetY - en.y) * Math.min(1, dt * 3.4);
        en.fireTimer -= dt;
        en.subTimer -= dt;

        if (en.kind === 'cherub') {
          if (en.fireTimer <= 0 && en.age < 5.5) {
            en.fireTimer = 1.05;
            en.volleyCount += 1;
            const isOdd = en.volleyCount % 2 === 1;
            if (isOdd) {
              // 3-way aimed ODD snipe (奇数狙 — forces micro-dodge!)
              fireAimedFan(en.x, en.y + 6, 3, 0.22, 178, 'cyan', 'rice');
            } else {
              // 4-way aimed EVEN snipe (偶数狙 — center lane safe!)
              fireAimedFan(en.x, en.y + 6, 4, 0.19, 168, 'red', 'rice');
            }
          }
          if (en.age > 6.5) en.targetY = -60;
          if (en.age > 8.5) {
            enemies.splice(i, 1);
            continue;
          }
        } else if (en.kind === 'halo') {
          if (en.fireTimer <= 0 && en.age < 7.5) {
            en.fireTimer = 1.25;
            en.phaseAngle += 0.22;
            fireRing(en.x, en.y, 16, en.phaseAngle, 118, 'gold', 'orb');
          }
          if (en.subTimer <= 0 && en.age < 7.5) {
            en.subTimer = 1.55;
            en.volleyCount += 1;
            // Alternating 5-way odd / 4-way even aimed bursts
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
            // LoLK-style rapid alternating 5-way Odd / 6-way Even aimed rice snipes!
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
          activeBoss = en;
          const hpRatio = en.hp / en.maxHp;

          // Transition to Spell Card 1 at 55% HP
          if (!en.inSpell && hpRatio <= 0.55) {
            en.inSpell = true;
            spellTriggered = true;
            eBullets.length = 0; // Classic Touhou spell-declare bullet clear!
            soundEngine.playStgBossAlarm();
          }

          en.targetX = FIELD_W / 2 + Math.sin(en.age * 0.9) * 112;
          en.targetY = 104 + Math.sin(en.age * 1.6) * 20;

          if (!en.inSpell) {
            // Non-Spell 1: Dense alternating 7-way Odd / 6-way Even snipes + counter-rotating star rings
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
            // Spell Card 1: 「天界断罪·双翼交织」 — Twin crisscrossing wing streams + 5-way crimson odd snipes
            if (en.fireTimer <= 0) {
              en.fireTimer = 0.22;
              en.phaseAngle += 0.24;
              // Left & right wing emitters
              const aL = Math.PI / 2 + Math.sin(en.phaseAngle) * 0.95;
              const aR = Math.PI / 2 - Math.sin(en.phaseAngle) * 0.95;
              spawnBullet(en.x - 28, en.y, Math.cos(aL) * 145, Math.sin(aL) * 145, 'cyan', 'rice');
              spawnBullet(en.x + 28, en.y, Math.cos(aR) * 145, Math.sin(aR) * 145, 'gold', 'rice');
              spawnBullet(en.x - 28, en.y, Math.cos(aL + 0.36) * 120, Math.sin(aL + 0.36) * 120, 'blue', 'orb');
              spawnBullet(en.x + 28, en.y, Math.cos(aR - 0.36) * 120, Math.sin(aR - 0.36) * 120, 'magenta', 'orb');
            }
            if (en.subTimer <= 0) {
              en.subTimer = 1.45;
              // 5-way aimed red odd snipe forcing continuous micro-dodges through the lattice
              fireAimedFan(en.x, en.y + 10, 5, 0.15, 212, 'red', 'rice');
            }
          }

          // Narrative BSOD trigger when Boss Phase 1 breaks or after surviving 28s of intense boss battle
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

      if (spellTriggered && spellAlpha < 1) {
        spellAlpha = Math.min(1, spellAlpha + dt * 1.4);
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
              score += en.kind === 'midboss' ? 8000 : en.kind === 'halo' ? 1200 : 400;
              const drops = en.kind === 'midboss' ? 8 : en.kind === 'halo' ? 3 : 2;
              for (let d = 0; d < drops; d++) {
                pickups.push({
                  x: en.x + (Math.random() - 0.5) * 32,
                  y: en.y + (Math.random() - 0.5) * 18,
                  vy: -75 - Math.random() * 35,
                  kind: d % 2 === 0 ? 'power' : 'score',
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

      // 5. Update Enemy Bullets, Graze & Fair Hitbox Collision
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
        const grazeR = 20;
        if (!b.grazed && distSq < grazeR * grazeR) {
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
              color: '#ffffff',
              size: 2.5,
            });
          }
        }

        const hitDist = PLAYER_HITBOX_R + b.radius * 0.55;
        if (player.invuln <= 0 && distSq < hitDist * hitDist) {
          lives = Math.max(1, lives - 1);
          player.invuln = 2.4;
          // Small Touhou-style mercy clear around player on hit
          for (let k = eBullets.length - 1; k >= 0; k--) {
            const eb = eBullets[k];
            if (Math.hypot(eb.x - player.x, eb.y - player.y) < 76) {
              eBullets.splice(k, 1);
            }
          }
          soundEngine.playStgHit();
          break;
        }
      }

      // 6. Update Pickups (Auto-collect line near top of screen, classic Touhou POC!)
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
          if (p.kind === 'power') {
            power = Math.min(4.0, Math.round((power + 0.25) * 100) / 100);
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

      // 7. Update Sparks & Spawn Flashes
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

      // ================= RENDERING (60 FPS, ZERO ALLOCATIONS) =================
      drawScrollingBackground(ctx, backdrops, stageTime, spellAlpha);

      // Pickups
      for (const p of pickups) {
        ctx.fillStyle = p.kind === 'power' ? '#e0284c' : '#2684f0';
        ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.kind === 'power' ? 'P' : '点', p.x, p.y + 3);
      }

      // Player Bullets (translucent so enemy bullets always stay readable on top)
      ctx.save();
      ctx.globalAlpha = 0.72;
      for (const b of pBullets) {
        if (b.kind === 'main') {
          ctx.fillStyle = '#ff6b98';
          ctx.fillRect(b.x - 2.5, b.y - 9, 5, 18);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(b.x - 1, b.y - 7, 2, 12);
        } else {
          ctx.fillStyle = '#ffe073';
          ctx.fillRect(b.x - 1.5, b.y - 8, 3, 16);
        }
      }
      ctx.restore();

      // Enemies & Player
      for (const en of enemies) {
        drawEnemySprite(ctx, en, stageTime);
      }
      drawPlayerSprite(
        ctx,
        player.x,
        player.y,
        player.bank,
        stageTime,
        isFocus,
        player.invuln > 0,
        player.optOffset
      );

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

      // High-Contrast Pre-Rendered Danmaku Bullets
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

      // Sparks & Bomb Flash
      for (const sp of sparks) {
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      if (player.bombFlash > 0) {
        ctx.fillStyle = `rgba(255, 240, 200, ${player.bombFlash * 0.52})`;
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
      }

      // Stage 1 Boss Top HP Bar + Bottom ENEMY Position Tracker
      if (activeBoss) {
        const ratio = Math.max(0, activeBoss.hp / activeBoss.maxHp);
        ctx.fillStyle = 'rgba(10, 12, 24, 0.82)';
        ctx.fillRect(14, 10, FIELD_W - 28, 8);
        ctx.fillStyle = activeBoss.inSpell ? '#ff3870' : '#ffe066';
        ctx.fillRect(16, 12, (FIELD_W - 32) * ratio, 4);
        // Spell-card phase divider tick at 55%
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(16 + (FIELD_W - 32) * 0.55, 10, 1.5, 8);

        // Classic Touhou bottom ENEMY tracker
        ctx.fillStyle = '#ff4d79';
        ctx.beginPath();
        ctx.moveTo(activeBoss.x, FIELD_H - 2);
        ctx.lineTo(activeBoss.x - 5, FIELD_H - 9);
        ctx.lineTo(activeBoss.x + 5, FIELD_H - 9);
        ctx.closePath();
        ctx.fill();
      }

      // Direct DOM HUD update (zero React re-renders during gameplay!)
      hudSyncTimer += dt;
      if (hudSyncTimer >= 0.08) {
        hudSyncTimer = 0;
        if (scoreElRef.current)
          scoreElRef.current.textContent = String(score).padStart(8, '0');
        if (livesElRef.current)
          livesElRef.current.textContent = '★ '.repeat(lives).trim();
        if (bombsElRef.current)
          bombsElRef.current.textContent = '✦ '.repeat(bombs).trim();
        if (powerElRef.current)
          powerElRef.current.textContent = `${power.toFixed(2)} / 4.00`;
        if (grazeElRef.current) grazeElRef.current.textContent = String(graze);
        if (timeElRef.current) {
          const m = Math.floor(stageTime / 60);
          const s = String(Math.floor(stageTime % 60)).padStart(2, '0');
          timeElRef.current.textContent = `${m}:${s}`;
        }
        if (fpsElRef.current) {
          fpsElRef.current.textContent = `${measuredFps.toFixed(1)} fps`;
        }

        const nextBanner: 'none' | 'boss' | 'spell' =
          spellTriggered
            ? 'spell'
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
    };
  }, [onTriggerBossCrash]);

  return (
    <div className="hc-stg-shell" data-testid="heaven-conqueror-app">
      <div className="hc-playfield-wrap">
        <canvas
          ref={canvasRef}
          width={FIELD_W}
          height={FIELD_H}
          className="hc-playfield-canvas"
        />
        {banner === 'boss' && (
          <div className="hc-boss-banner">
            {lang === 'zh' ? '第一幕头目 · 炽天使降临' : 'STAGE 1 BOSS · ARCHANGEL'}
          </div>
        )}
        {banner === 'spell' && (
          <div className="hc-spell-banner">
            {lang === 'zh'
              ? '符卡 「天界断罪 · 双翼交织」'
              : 'Spell Card "Twin-Winged Judgment"'}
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
          {lang === 'zh' ? '第一幕 · 暮光圣廊' : 'STAGE 1 · TWILIGHT SANCTUM'}
        </div>

        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '得分' : 'SCORE'}</div>
          <div className="hc-stat-val" ref={scoreElRef}>
            00000000
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '残机' : 'PLAYER'}</div>
          <div className="hc-stat-val hearts" ref={livesElRef}>
            ★ ★ ★
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '灵符' : 'SPELL'}</div>
          <div className="hc-stat-val stars" ref={bombsElRef}>
            ✦ ✦ ✦
          </div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '灵力' : 'POWER'}</div>
          <div className="hc-stat-val" ref={powerElRef}>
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
          <div className="hc-stat-label">{lang === 'zh' ? '经过时间' : 'TIME'}</div>
          <div className="hc-stat-val" ref={timeElRef}>
            0:00
          </div>
        </div>
      </aside>
    </div>
  );
};

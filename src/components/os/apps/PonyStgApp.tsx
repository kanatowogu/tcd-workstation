import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface PonyStgAppProps {
  lang: Language;
  onTriggerBossCrash: () => void;
}

const FIELD_W = 384;
const FIELD_H = 468;

interface PlayerBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  color: string;
}

interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  shape: 'orb' | 'needle' | 'star';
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
  phaseAngle: number;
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
  color: string;
}

interface HudSnapshot {
  score: number;
  lives: number;
  bombs: number;
  power: number;
  graze: number;
  stageTime: number;
  bossHpRatio: number | null;
  bossAlert: boolean;
}

function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  focus: boolean,
  invuln: boolean
) {
  if (invuln && Math.floor(t * 16) % 2 === 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const wingFlap = Math.sin(t * 18) > 0 ? 0 : 2;

  // Little dark-violet bat wings
  ctx.fillStyle = '#3b1d4a';
  ctx.fillRect(px - 15, py - 4 + wingFlap, 7, 6);
  ctx.fillRect(px - 18, py - 2 + wingFlap, 4, 4);
  ctx.fillRect(px + 8, py - 4 + wingFlap, 7, 6);
  ctx.fillRect(px + 14, py - 2 + wingFlap, 4, 4);

  // Cute crimson cloak & hood
  ctx.fillStyle = '#d93246';
  ctx.fillRect(px - 7, py - 4, 14, 14);
  ctx.fillStyle = '#ff6b7a';
  ctx.fillRect(px - 5, py - 2, 10, 4);

  // Golden horns
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(px - 7, py - 11, 3, 5);
  ctx.fillRect(px + 4, py - 11, 3, 5);

  // Face & eyes
  ctx.fillStyle = '#ffead6';
  ctx.fillRect(px - 5, py - 8, 10, 6);
  ctx.fillStyle = '#241428';
  ctx.fillRect(px - 3, py - 6, 2, 3);
  ctx.fillRect(px + 1, py - 6, 2, 3);

  // Focus Mode: reveal crisp Touhou-style center hitbox dot
  if (focus) {
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 70, 90, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
}

function drawEnemySprite(ctx: CanvasRenderingContext2D, en: Enemy, t: number) {
  const x = Math.round(en.x);
  const y = Math.round(en.y);

  if (en.kind === 'cherub') {
    const flap = Math.sin(t * 14 + en.id) * 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 16, y - 4 + flap, 8, 7);
    ctx.fillRect(x + 8, y - 4 + flap, 8, 7);
    ctx.fillStyle = '#7ec8ff';
    ctx.fillRect(x - 7, y - 5, 14, 12);
    ctx.fillStyle = '#ffeed8';
    ctx.fillRect(x - 5, y - 9, 10, 6);
    ctx.fillStyle = '#ffd859';
    ctx.fillRect(x - 6, y - 13, 12, 2); // halo
  } else if (en.kind === 'halo') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 2.2);
    ctx.strokeStyle = '#ffd859';
    ctx.lineWidth = 3;
    ctx.strokeRect(-12, -12, 24, 24);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.fillStyle = '#4ad4ff';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  } else if (en.kind === 'midboss') {
    // Circular HP ring
    const ratio = Math.max(0, en.hp / en.maxHp);
    ctx.beginPath();
    ctx.arc(x, y, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.strokeStyle = '#ff6b9a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Multi-winged guardian
    ctx.fillStyle = '#fff6d6';
    ctx.fillRect(x - 28, y - 10, 16, 12);
    ctx.fillRect(x + 12, y - 10, 16, 12);
    ctx.fillStyle = '#f2b84b';
    ctx.fillRect(x - 14, y - 14, 28, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 8, y - 8, 16, 12);
    ctx.fillStyle = '#e03c58';
    ctx.fillRect(x - 4, y - 4, 8, 6);
  } else {
    // Stage 1 Archangel Boss (ornate 6-winged sprite)
    const flap = Math.sin(t * 9) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 52, y - 18 + flap, 28, 12);
    ctx.fillRect(x + 24, y - 18 + flap, 28, 12);
    ctx.fillRect(x - 44, y - 2 - flap, 24, 10);
    ctx.fillRect(x + 20, y - 2 - flap, 24, 10);
    ctx.fillRect(x - 32, y + 10 + flap, 18, 9);
    ctx.fillRect(x + 14, y + 10 + flap, 18, 9);

    // Golden mantle & crown
    ctx.fillStyle = '#ffd859';
    ctx.fillRect(x - 18, y - 16, 36, 34);
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(x - 12, y - 22, 24, 14);
    ctx.fillStyle = '#42a5f5';
    ctx.fillRect(x - 10, y - 4, 20, 18);
    ctx.fillStyle = '#e03c58';
    ctx.fillRect(x - 5, y - 15, 3, 4);
    ctx.fillRect(x + 2, y - 15, 3, 4);
    ctx.strokeStyle = '#ffe58f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 28, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export const PonyStgApp: React.FC<PonyStgAppProps> = ({
  lang,
  onTriggerBossCrash,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const crashedRef = useRef(false);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    lives: 3,
    bombs: 3,
    power: 1,
    graze: 0,
    stageTime: 0,
    bossHpRatio: null,
    bossAlert: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const keys = new Set<string>();
    const player = {
      x: FIELD_W / 2,
      y: FIELD_H - 64,
      shootCd: 0,
      invuln: 0,
      bombFlash: 0,
    };

    let score = 0;
    let lives = 3;
    let bombs = 3;
    let power = 1;
    let graze = 0;
    let nextEnemyId = 1;
    let midbossSpawned = false;
    let bossSpawned = false;
    let bossEnteredAt = 0;
    let waveTimer = 0;
    let hudSyncTimer = 0;

    const pBullets: PlayerBullet[] = [];
    const eBullets: EnemyBullet[] = [];
    const enemies: Enemy[] = [];
    const pickups: PickupItem[] = [];
    const sparks: Spark[] = [];

    const triggerBomb = () => {
      if (bombs <= 0 || player.bombFlash > 0) return;
      bombs -= 1;
      player.bombFlash = 0.65;
      player.invuln = 2.2;
      soundEngine.playStgBossAlarm();
      eBullets.forEach((b) => {
        sparks.push({ x: b.x, y: b.y, vx: 0, vy: -20, life: 0.35, color: '#ffe885' });
      });
      eBullets.length = 0;
      enemies.forEach((en) => {
        en.hp -= 18;
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === 'x') triggerBomb();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTime = performance.now();
    const startTime = lastTime;
    let raf = 0;

    const spawnBullet = (
      x: number,
      y: number,
      angle: number,
      speed: number,
      color: string,
      shape: 'orb' | 'needle' | 'star' = 'orb',
      radius = 4.5
    ) => {
      eBullets.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius,
        color,
        shape,
      });
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const stageTime = (now - startTime) / 1000;

      // 1. Player Movement + Touhou Focus Mode (Shift)
      const isFocus = keys.has('shift');
      const spd = isFocus ? 96 : 210;
      let mx = 0;
      let my = 0;
      if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
      if (keys.has('arrowright') || keys.has('d')) mx += 1;
      if (keys.has('arrowup') || keys.has('w')) my -= 1;
      if (keys.has('arrowdown') || keys.has('s')) my += 1;
      if (mx !== 0 && my !== 0) {
        mx *= 0.7071;
        my *= 0.7071;
      }
      player.x = Math.max(18, Math.min(FIELD_W - 18, player.x + mx * spd * dt));
      player.y = Math.max(28, Math.min(FIELD_H - 22, player.y + my * spd * dt));
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (player.bombFlash > 0) player.bombFlash = Math.max(0, player.bombFlash - dt);

      // 2. Crisp Forward Shooting (auto-fire or Z/Space)
      player.shootCd -= dt;
      if (player.shootCd <= 0) {
        player.shootCd = 0.11;
        const spread = isFocus ? 0.04 : 0.14;
        pBullets.push({
          x: player.x,
          y: player.y - 12,
          vx: 0,
          vy: -460,
          dmg: 1.2,
          color: '#ff9642',
        });
        if (power >= 2) {
          pBullets.push(
            { x: player.x - 8, y: player.y - 8, vx: -460 * spread, vy: -450, dmg: 1, color: '#ff5c77' },
            { x: player.x + 8, y: player.y - 8, vx: 460 * spread, vy: -450, dmg: 1, color: '#ff5c77' }
          );
        }
        if (power >= 3) {
          pBullets.push(
            { x: player.x - 14, y: player.y - 4, vx: -460 * spread * 1.6, vy: -435, dmg: 0.9, color: '#ffd859' },
            { x: player.x + 14, y: player.y - 4, vx: 460 * spread * 1.6, vy: -435, dmg: 0.9, color: '#ffd859' }
          );
        }
        if (Math.random() < 0.25) soundEngine.playStgShoot();
      }

      // 3. Structured 2+ Min Stage 1 Choreography
      waveTimer -= dt;
      if (stageTime < 30) {
        // 0:00–0:30 Opening Sky: rhythmic cherub formations
        if (waveTimer <= 0) {
          waveTimer = 1.65;
          const side = Math.floor(stageTime / 3) % 2 === 0 ? 1 : -1;
          const bx = side > 0 ? 74 + Math.random() * 120 : 190 + Math.random() * 120;
          enemies.push({
            id: nextEnemyId++,
            kind: 'cherub',
            x: bx,
            y: -20,
            targetX: bx + side * 24,
            targetY: 84 + Math.random() * 72,
            hp: 5,
            maxHp: 5,
            age: 0,
            fireTimer: 0.7,
            phaseAngle: 0,
          });
        }
      } else if (stageTime < 65) {
        // 0:30–1:05 Escalation: twin halo-rings + cherub escort
        if (waveTimer <= 0) {
          waveTimer = 2.1;
          const isHalo = Math.floor(stageTime) % 4 < 2;
          if (isHalo) {
            [86, FIELD_W - 86].forEach((tx, idx) => {
              enemies.push({
                id: nextEnemyId++,
                kind: 'halo',
                x: idx === 0 ? -16 : FIELD_W + 16,
                y: 64,
                targetX: tx,
                targetY: 108,
                hp: 14,
                maxHp: 14,
                age: 0,
                fireTimer: 0.85,
                phaseAngle: idx * 0.6,
              });
            });
          } else {
            const cx = 64 + Math.random() * (FIELD_W - 128);
            enemies.push({
              id: nextEnemyId++,
              kind: 'cherub',
              x: cx,
              y: -18,
              targetX: cx,
              targetY: 96,
              hp: 6,
              maxHp: 6,
              age: 0,
              fireTimer: 0.65,
              phaseAngle: 0,
            });
          }
        }
      } else if (stageTime < 95) {
        // 1:05–1:35 Midboss (65s) + Breather Score Rush (86s–95s)
        if (!midbossSpawned) {
          midbossSpawned = true;
          soundEngine.playStgBossAlarm();
          enemies.push({
            id: nextEnemyId++,
            kind: 'midboss',
            x: FIELD_W / 2,
            y: -44,
            targetX: FIELD_W / 2,
            targetY: 112,
            hp: 95,
            maxHp: 95,
            age: 0,
            fireTimer: 0.9,
            phaseAngle: 0,
          });
        } else if (stageTime >= 86 && waveTimer <= 0) {
          waveTimer = 0.85;
          const cx = 54 + Math.random() * (FIELD_W - 108);
          enemies.push({
            id: nextEnemyId++,
            kind: 'cherub',
            x: cx,
            y: -16,
            targetX: cx,
            targetY: 110,
            hp: 3,
            maxHp: 3,
            age: 0,
            fireTimer: 1.1,
            phaseAngle: 0,
          });
        }
      } else if (!bossSpawned) {
        // 1:35+ Stage 1 Archangel Boss!
        bossSpawned = true;
        bossEnteredAt = stageTime;
        soundEngine.playStgBossAlarm();
        eBullets.length = 0;
        enemies.push({
          id: nextEnemyId++,
          kind: 'boss',
          x: FIELD_W / 2,
          y: -60,
          targetX: FIELD_W / 2,
          targetY: 108,
          hp: 260,
          maxHp: 260,
          age: 0,
          fireTimer: 1.1,
          phaseAngle: 0,
        });
      }

      // 4. Update Enemies & Danmaku Patterns
      let activeBoss: Enemy | null = null;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.age += dt;
        if (en.kind === 'boss') activeBoss = en;

        // Smooth glide into position
        en.x += (en.targetX - en.x) * Math.min(1, dt * 2.8);
        en.y += (en.targetY - en.y) * Math.min(1, dt * 2.8);

        if (en.kind === 'midboss') {
          en.targetX = FIELD_W / 2 + Math.sin(en.age * 1.1) * 76;
          if (en.age > 21) en.targetY = -70; // retreats if timed out
        } else if (en.kind === 'boss') {
          en.targetX = FIELD_W / 2 + Math.sin(en.age * 0.85) * 92;
          // Anomaly BSOD trigger: break Boss Phase 1 (HP <= 50%) OR 24s into boss fight (~119s total)
          if (
            !crashedRef.current &&
            (en.hp <= en.maxHp * 0.5 || stageTime - bossEnteredAt >= 24)
          ) {
            crashedRef.current = true;
            onTriggerBossCrash();
            return;
          }
        } else if (en.age > 6.5) {
          en.targetY = FIELD_H + 50;
        }

        en.fireTimer -= dt;
        if (en.fireTimer <= 0 && en.y > 20 && en.y < FIELD_H - 90) {
          const aim = Math.atan2(player.y - en.y, player.x - en.x);
          if (en.kind === 'cherub') {
            en.fireTimer = 1.45;
            [-0.26, 0, 0.26].forEach((off) =>
              spawnBullet(en.x, en.y + 8, aim + off, 128, '#42b8ff', 'orb', 4.5)
            );
          } else if (en.kind === 'halo') {
            en.fireTimer = 1.25;
            en.phaseAngle += 0.32;
            for (let k = 0; k < 10; k++) {
              const a = en.phaseAngle + (k / 10) * Math.PI * 2;
              spawnBullet(en.x, en.y, a, 108, '#ff7eb6', 'star', 4.5);
            }
          } else if (en.kind === 'midboss') {
            en.fireTimer = 0.55;
            en.phaseAngle += 0.24;
            for (let k = 0; k < 8; k++) {
              const a = en.phaseAngle + (k / 8) * Math.PI * 2;
              spawnBullet(en.x, en.y, a, 122, k % 2 === 0 ? '#ffd859' : '#ff5c77', 'orb', 5);
            }
          } else if (en.kind === 'boss') {
            en.fireTimer = 0.42;
            en.phaseAngle += 0.21;
            // Geometric rotating rose petals + aimed lance
            for (let k = 0; k < 12; k++) {
              const a = en.phaseAngle + (k / 12) * Math.PI * 2;
              spawnBullet(
                en.x,
                en.y,
                a,
                118 + (k % 2) * 26,
                k % 2 === 0 ? '#ff4d79' : '#52d1ff',
                k % 2 === 0 ? 'orb' : 'needle',
                4.8
              );
            }
            spawnBullet(en.x, en.y + 12, aim, 165, '#ffe066', 'star', 5.2);
          }
        }

        if (en.y > FIELD_H + 36 || (en.kind === 'midboss' && en.y < -58 && en.age > 21)) {
          enemies.splice(i, 1);
        }
      }

      // 5. Update Player Bullets & Hits
      for (let i = pBullets.length - 1; i >= 0; i--) {
        const b = pBullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < -16 || b.x < -16 || b.x > FIELD_W + 16) {
          pBullets.splice(i, 1);
          continue;
        }
        for (let j = enemies.length - 1; j >= 0; j--) {
          const en = enemies[j];
          const hitR = en.kind === 'boss' ? 30 : en.kind === 'midboss' ? 24 : 15;
          if (Math.hypot(b.x - en.x, b.y - en.y) < hitR) {
            en.hp -= b.dmg;
            pBullets.splice(i, 1);
            sparks.push({
              x: b.x,
              y: b.y,
              vx: (Math.random() - 0.5) * 60,
              vy: -30,
              life: 0.2,
              color: '#fff6b8',
            });
            if (en.hp <= 0 && en.kind !== 'boss') {
              soundEngine.playStgHit();
              score += en.kind === 'midboss' ? 2500 : en.kind === 'halo' ? 400 : 150;
              const dropCount = en.kind === 'midboss' ? 6 : 1;
              for (let d = 0; d < dropCount; d++) {
                pickups.push({
                  x: en.x + (Math.random() - 0.5) * 28,
                  y: en.y + (Math.random() - 0.5) * 18,
                  vy: -40,
                  kind: d === 0 && power < 3 ? 'power' : 'score',
                });
              }
              enemies.splice(j, 1);
            }
            break;
          }
        }
      }

      // 6. Update Enemy Bullets, Graze & Hitbox Check
      for (let i = eBullets.length - 1; i >= 0; i--) {
        const b = eBullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < -20 || b.x > FIELD_W + 20 || b.y < -20 || b.y > FIELD_H + 20) {
          eBullets.splice(i, 1);
          continue;
        }
        const dist = Math.hypot(b.x - player.x, b.y - player.y);
        if (!b.grazed && dist < 18 && dist >= 4.5) {
          b.grazed = true;
          graze += 1;
          score += 50;
          sparks.push({
            x: (b.x + player.x) / 2,
            y: (b.y + player.y) / 2,
            vx: (Math.random() - 0.5) * 80,
            vy: (Math.random() - 0.5) * 80,
            life: 0.28,
            color: '#ffffff',
          });
        }
        if (player.invuln <= 0 && dist < 4.2) {
          lives = Math.max(1, lives - 1);
          player.invuln = 2.0;
          eBullets.splice(i, 1);
          soundEngine.playStgHit();
        }
      }

      // 7. Update Pickups
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.vy = Math.min(115, p.vy + 180 * dt);
        if (player.y < 130) {
          const a = Math.atan2(player.y - p.y, player.x - p.x);
          p.x += Math.cos(a) * 240 * dt;
          p.y += Math.sin(a) * 240 * dt;
        } else {
          p.y += p.vy * dt;
        }
        if (Math.hypot(p.x - player.x, p.y - player.y) < 20) {
          if (p.kind === 'power') {
            power = Math.min(3, power + 0.5);
            soundEngine.playCreditChime();
          } else {
            score += 250;
            soundEngine.playKeyClick();
          }
          pickups.splice(i, 1);
          continue;
        }
        if (p.y > FIELD_H + 20) pickups.splice(i, 1);
      }

      // 8. Update Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) sparks.splice(i, 1);
      }

      // 9. Render Bright Sunlit Sky & Clouds + Floating Pillars
      const skyGrad = ctx.createLinearGradient(0, 0, 0, FIELD_H);
      skyGrad.addColorStop(0, '#4ca3e8');
      skyGrad.addColorStop(0.6, '#8fd4ff');
      skyGrad.addColorStop(1, '#dff4ff');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, FIELD_W, FIELD_H);

      // Distant golden floating arches/pillars (parallax)
      const pillarScroll = (stageTime * 28) % 240;
      ctx.fillStyle = 'rgba(255, 240, 198, 0.55)';
      for (let p = -1; p < 3; p++) {
        const py = p * 240 + pillarScroll;
        ctx.fillRect(24, py, 22, 110);
        ctx.fillRect(20, py, 30, 10);
        ctx.fillRect(FIELD_W - 46, py + 90, 22, 110);
        ctx.fillRect(FIELD_W - 50, py + 90, 30, 10);
      }

      // Fluffy layered pixel clouds
      const cloudScroll = (stageTime * 54) % 180;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (let c = -1; c < 4; c++) {
        const cy = c * 180 + cloudScroll;
        const cx = ((c + 2) * 117) % (FIELD_W - 90);
        ctx.fillRect(cx, cy + 12, 86, 18);
        ctx.fillRect(cx + 14, cy + 2, 58, 14);
        ctx.fillRect(cx + 28, cy - 6, 30, 10);
      }

      // Pickups
      pickups.forEach((p) => {
        ctx.fillStyle = p.kind === 'power' ? '#e03c4e' : '#2b8be6';
        ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.kind === 'power' ? 'P' : '★', p.x, p.y + 3);
      });

      // Player Bullets
      pBullets.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - 2, b.y - 7, 4, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - 1, b.y - 5, 2, 8);
      });

      // Enemies & Player
      enemies.forEach((en) => drawEnemySprite(ctx, en, stageTime));
      drawPlayerSprite(ctx, player.x, player.y, stageTime, isFocus, player.invuln > 0);

      // Luminous Danmaku Bullets (colorful rim + crisp white core)
      eBullets.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.52, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      });

      // Sparks & Bomb Shockwave
      sparks.forEach((sp) => {
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
      });
      if (player.bombFlash > 0) {
        ctx.fillStyle = `rgba(255, 244, 196, ${player.bombFlash * 0.55})`;
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
      }

      // Stage 1 Boss Top HP Bar
      if (activeBoss) {
        const ratio = Math.max(0, activeBoss.hp / activeBoss.maxHp);
        ctx.fillStyle = 'rgba(20, 12, 24, 0.72)';
        ctx.fillRect(16, 12, FIELD_W - 32, 10);
        ctx.fillStyle = '#ff4d79';
        ctx.fillRect(18, 14, (FIELD_W - 36) * ratio, 6);
      }

      // Sync React HUD at ~8Hz
      hudSyncTimer += dt;
      if (hudSyncTimer >= 0.12) {
        hudSyncTimer = 0;
        setHud({
          score,
          lives,
          bombs,
          power,
          graze,
          stageTime,
          bossHpRatio: activeBoss ? activeBoss.hp / activeBoss.maxHp : null,
          bossAlert:
            bossSpawned && stageTime - bossEnteredAt < 2.4,
        });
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

  const mins = Math.floor(hud.stageTime / 60);
  const secs = String(Math.floor(hud.stageTime % 60)).padStart(2, '0');

  return (
    <div className="hc-stg-shell" data-testid="heaven-conqueror-app">
      <div className="hc-playfield-wrap">
        <canvas
          ref={canvasRef}
          width={FIELD_W}
          height={FIELD_H}
          className="hc-playfield-canvas"
        />
        {hud.bossAlert && (
          <div className="hc-boss-banner">
            {lang === 'zh' ? '第一关头目 · 大天使降临' : 'STAGE 1 BOSS · ARCHANGEL'}
          </div>
        )}
      </div>

      <aside className="hc-sidebar-hud">
        <div className="hc-title-crest">
          {lang === 'zh' ? '天堂征服者' : 'HEAVEN CONQUEROR'}
        </div>
        <div className="hc-stage-tag">
          {lang === 'zh' ? '第一幕 · 晴空圣域' : 'STAGE 1 · SUNLIT SANCTUARY'}
        </div>

        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '得分' : 'SCORE'}</div>
          <div className="hc-stat-val">{String(hud.score).padStart(7, '0')}</div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '生命' : 'LIVES'}</div>
          <div className="hc-stat-val hearts">{'♥ '.repeat(hud.lives).trim()}</div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '灵弹' : 'BOMBS'}</div>
          <div className="hc-stat-val stars">{'★ '.repeat(hud.bombs).trim()}</div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '火力' : 'POWER'}</div>
          <div className="hc-stat-val">{hud.power.toFixed(1)} / 3.0</div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '擦弹' : 'GRAZE'}</div>
          <div className="hc-stat-val">{hud.graze}</div>
        </div>
        <div className="hc-stat-block">
          <div className="hc-stat-label">{lang === 'zh' ? '时间' : 'TIME'}</div>
          <div className="hc-stat-val">
            {mins}:{secs}
          </div>
        </div>
      </aside>
    </div>
  );
};

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { getFable, getFableTitle } from '../data/v6NestedGames';
import type { FableHotspot, FableId, FableRoom, FableVisualStyle } from '../data/v6NestedGames';
import type { Language } from '../types';
import './allegoryRpg.css';

interface AllegoryRpgProps {
  fableId: FableId;
  lang: Language;
  onComplete?: (fableId: FableId) => void;
  onExit?: () => void;
}

const WIDTH = 320;
const HEIGHT = 180;
const LIGHT_WIDTH = WIDTH / 2;
const LIGHT_HEIGHT = HEIGHT / 2;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const OLIVE = ['#080c0a', '#1c2922', '#688872', '#d8e6d4'];
const INK = '#493449';

type Point = { x: number; y: number };
type Segment = [number, number, number, number];
type Ctx = CanvasRenderingContext2D;
type Dialogue = 'entry' | FableHotspot | null;
type Scene = { style: FableVisualStyle; room: FableRoom; index: number; stamp: string };
type Footprint = Point & { born: number };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const center = (spot: FableHotspot): Point => ({ x: Math.round(WIDTH * spot.x), y: Math.round(HEIGHT * spot.y) });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const localized = (lang: Language, en: string, zh: string) => lang === 'zh' ? zh : en;

function surface(width: number, height: number, readback = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: readback })!;
  context.imageSmoothingEnabled = false;
  return context;
}

function noise(x: number, y: number) {
  let hash = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function shape(ctx: Ctx, fill: string, points: number[], outline?: string) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.stroke();
  }
}

function line(ctx: Ctx, color: string, points: number[], width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.lineWidth = 1;
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, ink?: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (ink) {
    ctx.strokeStyle = ink;
    ctx.stroke();
  }
}

function arch(ctx: Ctx, x: number, foot: number, width: number, height: number, fill: string, ink?: string) {
  const left = x - width / 2;
  const right = x + width / 2;
  const top = foot - height;
  ctx.beginPath();
  ctx.moveTo(left, foot);
  ctx.lineTo(left, top + width / 2);
  ctx.quadraticCurveTo(left, top, x, top);
  ctx.quadraticCurveTo(right, top, right, top + width / 2);
  ctx.lineTo(right, foot);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (ink) {
    ctx.strokeStyle = ink;
    ctx.stroke();
  }
}

function inscription(ctx: Ctx, value: string, x: number, y: number, color: string, size = 8) {
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(value, Math.round(x), Math.round(y));
}

function speckle(ctx: Ctx, seed: number, color: string, count: number, top = 0, bottom = HEIGHT) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = Math.floor(noise(i, seed) * WIDTH);
    const y = top + Math.floor(noise(seed, i) * (bottom - top));
    ctx.fillRect(x, y, 1 + Number(i % 7 === 0), 1);
  }
}

function prop(ctx: Ctx, spot: FableHotspot, draw: (x: number, y: number) => void) {
  const { x, y } = center(spot);
  ctx.save();
  ctx.translate(x, y);
  draw(x, y);
  ctx.restore();
}

function paperRoom(ctx: Ctx, scene: Scene, boil: number) {
  const { room, index } = scene;
  const desk = index === 2;
  const { bg, floor, wall, accent } = room.palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  shape(ctx, wall, [9, 10, 308, 10, 297, 92, 24, 92], INK);
  shape(ctx, floor, [24, 91, 297, 91, 319, 180, 0, 180], INK);
  for (let i = -5; i <= 5; i++) {
    const x = 160 + i * 24;
    line(ctx, desk ? '#666c62' : '#bb9f8a', [x, 92, x + i * 5 + boil, 137, x + i * 11, 180]);
  }
  for (const y of [105, 123, 147, 178]) line(ctx, desk ? '#666c62' : '#bb9f8a', [0, y, 160, y + boil, 320, y]);
  line(ctx, INK, [9, 82, 63, 86, 254, 85, 305, 81]);
  if (desk) {
    for (let y = 18; y < 82; y += 12) line(ctx, '#8e9a88', [14, y, 304, y]);
    for (let x = 26; x < 301; x += 16) line(ctx, '#8e9a88', [x, 13, x, 83]);
    renderDesk(ctx, 160, 98);
    oval(ctx, 235, 125, 19, 5, '#62675e');
    shape(ctx, '#596558', [220, 109, 218, 88, 222, 83, 238, 83, 243, 108, 247, 113, 241, 119, 222, 118], INK);
    line(ctx, INK, [233, 118, 233, 126, 224, 128, 233, 126, 243, 128]);
  } else {
    ctx.save();
    ctx.translate(153 + boil, 51);
    shape(ctx, '#b69a83', [-31, -28, 33, -26, 31, 24, -32, 24], INK);
    shape(ctx, '#a5d1df', [-27, -23, 28, -22, 27, 19, -28, 20], INK);
    oval(ctx, 13, -12, 7, 7, '#ffe4a0');
    shape(ctx, '#a5bc8e', [-27, 11, -10, 1, 4, 9, 19, 3, 28, 10, 28, 19, -27, 20]);
    line(ctx, '#fcf3d3', [0, -22, -1, 20], 2);
    line(ctx, '#fcf3d3', [-27, -3, 28, -3], 2);
    shape(ctx, '#fff4dc', [-30, -26, -22, -27, -23, -3, -28, 12, -37, 14, -34, 1], INK);
    shape(ctx, '#fff4dc', [24, -26, 33, -28, 35, 5, 40, 14, 31, 16, 26, 7], INK);
    ctx.restore();
    oval(ctx, 158, 143, 57, 15, index ? '#b9ac98' : '#df9d8e', INK);
    ctx.beginPath();
    ctx.ellipse(158, 143, 49, 11, 0, 0, Math.PI * 2);
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = '#fff1c9';
    ctx.stroke();
    ctx.setLineDash([]);
    if (index === 0) {
      line(ctx, INK, [175, 92, 173, 116, 182, 116, 185, 97, 219, 96, 222, 116, 229, 116, 228, 89], 2);
      shape(ctx, '#d09676', [172, 89, 185, 78, 219, 77, 235, 86, 229, 96, 175, 97], INK);
      oval(ctx, 205, 86, 13, 4, '#fff1c9', INK);
      shape(ctx, '#e0a754', [199, 86, 197, 81, 203, 79, 211, 80, 213, 85], '#a16954');
    } else {
      oval(ctx, 204, 45, 11, 13, '#f3e5ce', INK);
      line(ctx, INK, [204, 37, 204, 46, 210, 50]);
      line(ctx, '#827761', [204, 58, 204, 67], 2);
    }
  }
  for (const spot of room.hotspots) prop(ctx, spot, (x, y) => {
    ctx.translate(desk ? 0 : boil * (spot.icon === 'shoe' ? -1 : 1), 0);
    switch (spot.icon) {
      case 'door':
        arch(ctx, 0, 104 - y, 39, 66, '#b68573', INK);
        arch(ctx, 0, 104 - y, 30, 59, index ? '#9f9683' : '#f5d99f', INK);
        line(ctx, '#f5e0b6', [-11, 95 - y, -11, 60 - y, -8, 53 - y]);
        oval(ctx, 9, 0, 2, 2, '#fff0aa', INK);
        break;
      case 'kettle':
        shape(ctx, '#b9a294', [-34, 1, 24, 0, 23, 22, -31, 24], INK);
        line(ctx, '#ebc5a6', [-30, 5, 20, 4, 20, 18, -28, 21, -30, 5]);
        line(ctx, INK, [-19, 9, -11, 9]);
        oval(ctx, 1, -9, 8, 8, '#f7e5be', INK);
        shape(ctx, '#df877c', [-14, -10, -4, -5, 5, -7, 9, -18, 17, -19, 11, -10, 10, 0, 1, 3, -7, 0], INK);
        oval(ctx, 1, -13, 2, 2, INK);
        line(ctx, '#a98b90', [2, -19, -2 + boil, -24, 4 + boil, -30, 1, -35]);
        oval(ctx, -22, -18, 7, 8, '#69474d', INK);
        oval(ctx, -20, -16, 5, 6, '#f5c4a3');
        shape(ctx, '#9cac85', [-26, -9, -19, -10, -13, -3, -15, 4, -30, 4, -30, -4], INK);
        break;
      case 'shoe':
        oval(ctx, 0, 5, 13, 3, '#b59980');
        shape(ctx, '#84b4c5', [-11, 2, -8, -4, -7, -9, -2, -10, 2, -5, 10, -4, 12, 1, 9, 4, -10, 5], INK);
        line(ctx, '#fff1d8', [-9, 2, -1, 2, 9, 0]);
        line(ctx, '#fff1d8', [-4, -6, -1, -4, -5, -3, 0, -3]);
        break;
      case 'coat':
        oval(ctx, 0, -24, 3, 3, '#b49963', INK);
        line(ctx, INK, [-14, -11, 0, -22, 14, -11]);
        shape(ctx, '#999b91', [-7, -14, -19, -8, -23, 4, -16, 7, -12, 1, -11, 21, 12, 22, 13, 0, 17, 6, 23, 2, 18, -9, 7, -14, 1, -9], INK);
        line(ctx, '#725f66', [-4, -12, 0, 7, 5, -12]);
        shape(ctx, '#f2dfbb', [-4, 7, 5, 6, 5, 13, -3, 14], INK);
        line(ctx, INK, [9, -2, 10, 6], 2);
        break;
      case 'frame':
        shape(ctx, '#e3e5d4', [-12, -6, 10, -7, 15, 0, 12, 8, -13, 9, -16, 3], INK);
        for (let i = 0; i < 3; i++) line(ctx, accent, [-9, i * 3 - 2, 8, i * 3 - 2]);
        break;
    }
  });
  speckle(ctx, 25, '#5f3b5220', 2100);
  speckle(ctx, 73, '#fff9e14d', 1550);
  speckle(ctx, 46 + boil, '#81634b31', 380);
}

function renderDesk(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  oval(ctx, 0, 22, 58, 7, '#434b43');
  shape(ctx, '#546358', [-46, -4, 44, -3, 44, 20, 31, 21, 28, 8, -30, 8, -32, 22, -46, 21], '#26342f');
  shape(ctx, '#879280', [-44, -16, 40, -17, 54, -5, 49, 1, -49, 1, -54, -5], '#293631');
  line(ctx, '#aab39f', [-49, -5, 48, -5]);
  shape(ctx, '#424f45', [-36, -14, -36, -35, -31, -39, -8, -39, -4, -34, -5, -15, -11, -13, -30, -13], '#23312a');
  arch(ctx, -21, -18, 21, 15, '#223b32', '#a8b391');
  line(ctx, '#83a884', [-28, -25, -14, -25]);
  line(ctx, '#293631', [34, -13, 29, -22, 24, -32, 15, -32], 2);
  shape(ctx, '#3c5e42', [8, -31, 12, -37, 23, -38, 27, -33, 26, -29, 10, -28], '#23312a');
  line(ctx, '#d4d991', [11, -29, 24, -30]);
  ctx.restore();
}

function cellarRoom(ctx: Ctx, { room, index }: Scene) {
  ctx.fillStyle = '#283544';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let row = 0; row < 8; row++) {
    for (let x = (row % 2) * 23 - 46; x < WIDTH; x += 46) {
      const y = row * 13;
      const chip = Math.floor(noise(x, y) * 5);
      shape(ctx, ['#394351', '#46515b', '#303d4c'][Math.floor(noise(y, x) * 3)],
        [x + 1, y + 3, x + 5, y + 1, x + 43, y + 1, x + 45, y + 10, x + 36, y + 12, x + 3, y + 11]);
      line(ctx, '#60646a', [x + 6, y + 2, x + 18 + chip, y + 2]);
    }
  }
  for (const [color, width] of [['#111923', 16], ['#4c4f53', 11], ['#747270', 2]] as const) {
    line(ctx, color, [3, 79, 27, 61, 27, 25, 35, 16, 233, 16, 245, 26, 245, 70], width);
    line(ctx, color, [45, 98, 64, 87, 203, 87, 218, 77, 218, 38, 227, 31, 307, 31], width);
  }
  for (const x of [58, 150, 207, 278]) {
    const y = x > 220 ? 31 : 16;
    line(ctx, '#272c34', [x, y - 7, x, y + 7], 5);
    line(ctx, '#ac7b63', [x - 1, y - 6, x - 1, y + 6]);
  }
  shape(ctx, '#15232c', [0, 99, 56, 102, 116, 99, 181, 103, 240, 98, 320, 100, 320, 180, 0, 180]);
  line(ctx, '#5c686d', [0, 98, 54, 101, 113, 98, 184, 102, 239, 97, 320, 99]);
  speckle(ctx, 30, '#9b877c4a', 2600, 4, 98);
  speckle(ctx, 39, '#55707c5e', 1250, 101, 180);
  if (index) {
    arch(ctx, 232, 99, 103, 69, '#313a43', '#727474');
    arch(ctx, 232, 99, 82, 57, '#1a252d', '#535057');
    for (let x = 203; x < 265; x += 10) line(ctx, '#434b4e', [x, 57, x, 98], 2);
  }
  for (const spot of room.hotspots) prop(ctx, spot, (_x, y) => {
    if (spot.icon === 'door') {
      arch(ctx, 0, 108 - y, 39, 68, '#73736b', '#262932');
      arch(ctx, 0, 108 - y, 29, 59, '#101821', '#b58a67');
      for (const side of [-1, 1]) {
        for (let j = -28; j < 19; j += 11) oval(ctx, side * 17, j, 1.5, 1.5, '#bec0a9', '#30363c');
      }
      line(ctx, '#787e7a', [-19, 22, 19, 22], 2);
    } else if (spot.icon === 'meter' || spot.icon === 'valve') {
      line(ctx, '#2b292e', [0, -31, 0, 23], 10);
      line(ctx, '#7c7771', [-2, -30, -2, 21], 3);
      oval(ctx, 0, -3, 14, 13, '#7b573c', '#1b1820');
      oval(ctx, 0, -4, 11, 10, '#c9aa66', '#594132');
      oval(ctx, 0, -4, 8, 7, spot.icon === 'valve' ? '#713a34' : '#dfcf9d', '#6c5041');
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4;
        line(ctx, '#674a3e', [Math.cos(a) * 6, Math.sin(a) * 5 - 4, Math.cos(a) * 8, Math.sin(a) * 7 - 4]);
      }
      line(ctx, '#852f34', [-3, -1, 4, -8]);
      oval(ctx, 0, -4, 2, 2, '#332e34');
      shape(ctx, '#2f2a29', [-15, 7, 15, 7, 17, 15, -17, 15], '#9a7652');
    }
  });
}

function water(ctx: Ctx, time: number, player: Point, gait: number) {
  for (let i = 0; i < 15; i++) {
    const y = 105 + i * 5;
    const amplitude = 1 + i * .22;
    const points: number[] = [];
    for (let x = 0; x <= WIDTH; x += 8) {
      points.push(x, y + Math.round(Math.sin(x * .053 + i + time * 1.45) * amplitude));
    }
    line(ctx, i % 3 ? '#061013a0' : '#91aeb65b', points);
  }
  for (let i = 0; i < 84; i++) {
    const y = 103 + Math.floor(noise(90, i) * 75);
    const x = Math.floor(noise(i, 90) * WIDTH + Math.sin(time * 2 + i) * 5);
    ctx.fillStyle = i % 4 === 0 ? '#84939965' : '#46636b91';
    ctx.fillRect(x, y, 2 + Math.floor(noise(i, 8) * (3 + (y - 100) / 5)), 1);
  }
  for (const x of [26, 77, 175, 241, 286]) {
    const depth = 106 + noise(x, 1) * 16;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#a486596c' : '#59656775';
      ctx.fillRect(Math.round(x + Math.sin(i * 1.5 + time * 3) * (2 + i / 3)), Math.round(depth + i * 2), 3 + i % 5, 1);
    }
  }
  for (const [x, y, phase, strength] of [[50, 127, .2, .75], [247, 151, .7, .6], [player.x, player.y + 1, .9, gait ? .9 : .24]]) {
    for (let ring = 0; ring < 2; ring++) {
      const r = (time * .85 + phase + ring * .25) % 1;
      ctx.globalAlpha = (1 - r) * strength;
      oval(ctx, Math.round(x), Math.round(y), 2 + r * 22, 1 + r * 5, '#131e2600', '#899f99');
    }
  }
  ctx.globalAlpha = 1;
}

function corridor(ctx: Ctx, scene: Scene, camera: number) {
  const [black, dark, mid, pale] = OLIVE;
  const vanishing = 290 - camera * 0.25;
  ctx.fillStyle = black;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  shape(ctx, dark, [0, 15, vanishing, 53, vanishing, 104, 0, 136], mid);
  shape(ctx, dark, [0, 136, vanishing, 104, 320, 112, 320, 180, 0, 180], mid);
  shape(ctx, dark, [0, 0, 320, 0, 320, 48, vanishing, 54, 0, 15]);
  line(ctx, pale, [0, 15, vanishing, 53, 320, 48]);
  line(ctx, mid, [0, 30, vanishing, 62, 320, 58]);
  line(ctx, mid, [0, 121, vanishing, 98, 320, 104]);
  for (let x = -60; x < 430; x += 48) line(ctx, mid, [vanishing, 102, x - camera, 180]);
  for (const y of [114, 128, 148, 177]) line(ctx, mid, [0, y + 13, 320, y - 6]);
  for (const x of [45, 127, 212]) {
    const px = x - camera;
    const y = 121 - x * 0.082;
    const w = 42 - x * 0.055;
    const h = 81 - x * 0.13;
    shape(ctx, black, [px - w / 2, y, px - w / 2, y - h, px + w / 2, y - h + 5, px + w / 2, y - 4], mid);
    line(ctx, pale, [px - w / 2, y - h, px + w / 2, y - h + 5, px + w / 2, y - 4]);
    for (let j = 1; j < 7; j++) {
      const by = y - j * h / 8;
      line(ctx, dark, [px - w / 2 + 1, by, px + w / 2 - 1, by]);
      line(ctx, dark, [px + (j % 2 ? 3 : -5), by - h / 8, px + (j % 2 ? 3 : -5), by]);
    }
  }
  const doorNumbers = scene.room.nameEn.match(/B-\d+/g) ?? [];
  const firstDoor = Number(doorNumbers[0]?.slice(2));
  if (scene.index === 0 && Number.isFinite(firstDoor)) {
    [45, 127, 212].forEach((x, i) => inscription(ctx, `B-${firstDoor + i}`, x - camera, 49 + i * 4, pale, 7));
  }
  for (const spot of scene.room.hotspots) prop(ctx, spot, (_x, y) => {
    ctx.translate(-camera, 0);
    if (spot.icon === 'slot' || spot.icon === 'door') {
      const foot = 111 - y;
      const sealed = spot.icon === 'slot';
      arch(ctx, 0, foot, sealed ? 76 : 39, sealed ? 85 : 65, mid, pale);
      arch(ctx, 0, foot, sealed ? 67 : 31, sealed ? 78 : 58, black, dark);
      line(ctx, dark, [-27, foot - 5, 27, foot - 5], 2);
      if (sealed) {
        inscription(ctx, doorNumbers[0] ?? '', 0, -21, pale, 10);
        shape(ctx, mid, [-28, -9, 26, -9, 31, -6, 31, -2, -30, -2, -31, -5], pale);
        for (const side of [-1, 1]) {
          line(ctx, pale, [side * 25, -11, side * 28, -8, side * 26, -4, side * 30, 0]);
          line(ctx, mid, [side * 27, -11, side * 31, -14]);
        }
        shape(ctx, mid, [-14, 1, 14, 1, 16, 4, 13, 10, -13, 10, -16, 5], pale);
        line(ctx, black, [-11, 6, 11, 6], 2);
        for (const x of [-12, 12]) oval(ctx, x, 3, 1, 1, black);
      }
    } else {
      shape(ctx, mid, [-15, 10, 12, 8, 16, 12, 13, 16, -14, 17, -17, 14], black);
      shape(ctx, pale, [-12, 5, 10, 3, 13, 7, 10, 11, -13, 12, -15, 9], black);
      line(ctx, dark, [-10, 7, 8, 6]);
    }
  });
  for (const x of [63, 148, 225]) {
    const px = x - camera;
    const y = 13 + x * 0.12;
    shape(ctx, pale, [px - 23, y - 3, px + 18, y + 2, px + 13, y + 4, px - 25, y]);
  }
}

function petal(ctx: Ctx, x: number, y: number, length: number, width: number, angle: number, fill: string, vein: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width, -length * 0.29, -width, -length * 0.82, 2, -length);
  ctx.bezierCurveTo(width, -length * 0.78, width * 0.75, -length * 0.33, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#3c182f';
  ctx.stroke();
  line(ctx, vein, [0, -1, -1, -length * 0.44, 2, -length + 3]);
  for (let i = 1; i < 6; i++) {
    const d = i * length / 7;
    const spread = Math.sin(i * Math.PI / 7) * width * 0.63;
    line(ctx, vein, [-spread, -d - 3, 0, -d + 2, spread, -d - 4]);
  }
  ctx.restore();
}

function corolla(ctx: Ctx, x: number, y: number, size: number, sway: number, eye: boolean) {
  const petals = ['#bf536d', '#e38a90', '#e3a18d', '#f8d5aa', '#8f3456'];
  for (let i = 0; i < petals.length; i++) {
    petal(ctx, x, y, size * (0.83 + noise(i, x | 0) * 0.36), size * 0.32,
      i * Math.PI * 0.4 + sway, petals[i], i % 2 ? '#86284f' : '#f0b6a4');
  }
  oval(ctx, x, y, size * 0.26, size * 0.15, eye ? '#fff2cb' : '#d8a269', '#612344');
  if (eye) {
    oval(ctx, x, y, size * 0.085, size * 0.12, '#5e8878');
    oval(ctx, x + 1, y, 1, size * 0.1, '#221122');
  }
}

function bloomRoom(ctx: Ctx, { room, index }: Scene) {
  const { bg, wall, floor } = room.palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  shape(ctx, wall, [0, 20, 28, 13, 294, 14, 320, 29, 320, 104, 0, 106], '#220e20');
  for (let x = 7; x < WIDTH; x += 17) {
    line(ctx, '#ac6172', [x, 16, x - 1, 58, x + 4, 78, x, 103]);
    line(ctx, '#3e1b33', [x + 2, 16, x + 1, 57, x + 6, 78, x + 2, 103]);
    for (let y = 28; y < 100; y += 13) {
      const sign = y % 2 ? 1 : -1;
      shape(ctx, '#934a63', [x + 1, y + 6, x + sign * 7, y + 1, x + sign * 5, y - 4, x - 1, y]);
    }
  }
  shape(ctx, floor, [0, 106, 100, 101, 203, 104, 320, 101, 320, 180, 0, 180]);
  line(ctx, '#d78982', [0, 106, 100, 101, 203, 104, 320, 101], 2);
  for (let i = -6; i <= 6; i++) {
    line(ctx, '#b26867', [160 + i * 18, 104, 158 + i * 37, 180]);
    line(ctx, '#2c1625', [162 + i * 18, 104, 160 + i * 37, 180]);
  }
  arch(ctx, index ? 151 : 165, 93, 62, 71, '#dca27e', '#3f2139');
  arch(ctx, index ? 151 : 165, 89, 52, 63, '#87c2c8', '#fff0b7');
  const win = index ? 151 : 165;
  shape(ctx, '#e0edd1', [win - 25, 74, win - 13, 65, win - 4, 73, win + 9, 62, win + 25, 72, win + 25, 89, win - 25, 89]);
  oval(ctx, win + 9, 48, 9, 9, '#ffedbc');
  line(ctx, '#b36470', [win, 27, win, 89], 2);
  line(ctx, '#b36470', [win - 25, 62, win + 25, 62], 2);
  for (let i = 0; i < 3; i++) {
    const x = 31 + i * 44;
    oval(ctx, x, 120 + i, 18, 4, '#2e1a2c');
    line(ctx, '#cc9d7e', [x - 12, 105, x - 14, 120, x - 10, 120, x - 7, 109], 2);
    line(ctx, '#cc9d7e', [x + 9, 106, x + 13, 122, x + 16, 121], 2);
    shape(ctx, '#9a5064', [x - 16, 106, x - 11, 96, x + 10, 96, x + 16, 103, x + 13, 109, x - 14, 110], '#361a2d');
  }
  speckle(ctx, 147, '#250e284c', 4500);
  speckle(ctx, 205, '#ffdaa754', 2100);
}

function bloomProps(ctx: Ctx, scene: Scene, time: number, reveal: number, trail: Footprint[]) {
  const breath = Math.sin(time * 1.45);
  for (const [x, y, size] of [[29, 120, 28], [65, 62, 17], [25, 46, 25], [297, 28, 27], [293, 145, 23]]) {
    const sway = Math.sin(time * 1.14 + x * .035);
    line(ctx, '#53394b', [x - 13, y + 35, x + 7 + sway * 2, y + 17, x + sway * 4, y], 3);
    petal(ctx, x + 7 + sway * 2, y + 18, size, size / 3, -1.2 + sway * .15, '#798270', '#c9a38a');
    corolla(ctx, x + Math.round(sway * 4), y, size + breath, sway * .12, scene.index === 1);
  }
  for (const point of trail) {
    const life = clamp(1 - (time - point.born) / 2.5, 0, 1);
    if (life) {
      ctx.globalAlpha = life * 0.75;
      petal(ctx, point.x, point.y, 4 + life * 8, 4, life * 1.6, '#b76778', '#edb08e');
      ctx.globalAlpha = 1;
    }
  }
  for (const spot of scene.room.hotspots) prop(ctx, spot, (_x, y) => {
    switch (spot.icon) {
      case 'cup':
        oval(ctx, 0, 12, 25, 5, '#d99e8e', '#522643');
        oval(ctx, 15, 0, 6, 5, '#f4d0a8', '#592e47');
        oval(ctx, 15, 0, 3, 2, '#70334e');
        shape(ctx, '#ffe0ad', [-15, -6, 13, -6, 11, 4, 5, 10, -8, 10, -13, 5], '#5a2d47');
        oval(ctx, -1, -6, 14, 4, '#71314a', '#f8cf9e');
        corolla(ctx, -2, -7, 13 + breath, breath * 0.15, false);
        break;
      case 'frame':
        oval(ctx, -1, -2, 22, 28, '#a66853', '#361a2d');
        oval(ctx, -1, -2, 18, 24, '#f3c78a', '#703d50');
        oval(ctx, -1, -2, 14, 20, '#3e253b');
        shape(ctx, '#dbb190', [-6, -5, -11, 4, -11, 13, 9, 14, 10, 4, 6, -5, 0, -2], '#9d5d67');
        oval(ctx, Math.round(breath), -9, 7, 9, '#f4cda3', '#9d5d67');
        line(ctx, '#572d44', [-4, -8, -2, -8, 1, -7, 3, -8]);
        oval(ctx, 0, -19, 1.5, 1.5, '#f1d29e');
        break;
      case 'door':
      case 'mirror': {
        const mirror = spot.icon === 'mirror';
        const foot = 109 - y;
        arch(ctx, 0, foot, 55, 77, '#8e4c57', '#34152d');
        arch(ctx, 0, foot - 2, 46, 71, '#f2c489', '#4b2740');
        arch(ctx, 0, foot - 5, 36, 64, mirror ? '#71978d' : '#ffe9b7', '#5d3549');
        if (mirror && reveal > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(-16, foot - 48, 32, 43);
          ctx.clip();
          ctx.translate(0, foot - 14);
          ctx.scale(0.34, 0.46);
          renderDesk(ctx, 0, 0);
          ctx.restore();
          for (const side of [-1, 1]) {
            shape(ctx, '#c38375', [side * 19, foot - 5, side * 19, foot - 53,
              side * (18 - reveal * 11), foot - 40, side * (18 - reveal * 15), foot - 13], '#efc59d');
          }
        } else {
          line(ctx, '#f8e6bf', [-14, foot - 16, 12, foot - 41]);
          line(ctx, '#c6e1b9', [-10, foot - 9, 14, foot - 32]);
        }
        for (let i = 0; i < 11; i++) {
          const a = Math.PI * i / 10;
          petal(ctx, Math.cos(a) * 25, foot - 40 - Math.sin(a) * 29,
            11 + noise(i, 677) * 13, 7, a - Math.PI / 2 + breath * 0.13,
            i % 2 ? '#d77c85' : '#ebae95', '#803857');
        }
        for (const sign of [-1, 1]) {
          petal(ctx, sign * 25, foot - 4, 39, 11, sign * (0.18 + breath * 0.08), '#aa526d', '#ed9b95');
        }
        if (mirror) {
          shape(ctx, '#d9a77a', [-24, -16, 23, -16, 19, -4, -20, -4], '#693e51');
          inscription(ctx, spot.labelEn.split(': ').pop() ?? '', 0, -7, '#341d34', 7);
        }
        break;
      }
    }
  });
}

function goldenSpores(ctx: Ctx, time: number) {
  for (let i = 0; i < 28; i++) {
    const x = Math.floor(noise(i, 22) * WIDTH + Math.sin(time * .72 + i) * (4 + i % 6));
    const y = HEIGHT - Math.floor((noise(22, i) * HEIGHT + time * (3 + i % 5)) % HEIGHT);
    ctx.globalAlpha = .13 + .37 * Math.pow(Math.sin(time * 1.3 + i), 2);
    ctx.fillStyle = '#ffc483';
    ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillStyle = '#ffedb4';
    ctx.fillRect(x, y, 1, i % 7 ? 1 : 2);
  }
  ctx.globalAlpha = 1;
}

function character(ctx: Ctx, style: FableVisualStyle, x: number, y: number, facing: Point, gait: number, time: number) {
  const step = Math.floor(gait / 5) % 4;
  const stride = [0, 2, 0, -2][step];
  const bob = step % 2;
  const faith = style === 'faith_corridor';
  const paper = style === 'omori_pastel';
  const cellar = style === 'corpse_flashlight';
  const ink = faith ? OLIVE[0] : paper ? INK : '#231a29';
  const coat = faith ? OLIVE[2] : paper ? '#a4a69d' : cellar ? '#737e78' : '#a9b8a8';
  const trim = faith ? OLIVE[3] : paper ? '#f2c5a5' : cellar ? '#e9ce9b' : '#f6ceaa';
  const hair = faith ? OLIVE[1] : paper ? '#694754' : '#433342';
  const flip = facing.x < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  oval(ctx, 0, 0, paper ? 10 : 8, 2.5, faith ? OLIVE[0] : '#251c344f');
  ctx.scale(flip, 1);
  line(ctx, ink, [-3, -7, -3 - stride, -1, -5 - stride, -1], 3);
  line(ctx, ink, [3, -7, 3 + stride, -1, 6 + stride, -1], 3);
  line(ctx, faith ? OLIVE[2] : '#5a4c60', [-5 - stride, -1, -2 - stride, -1]);
  ctx.translate(0, -bob);
  shape(ctx, coat, [-3, -21, 4, -21, 8, -16, 8, -11, 5, -10, 5, -6, -5, -6, -6, -9, -8, -11, -7, -17], ink);
  line(ctx, ink, [0, -17, 1, -7]);
  line(ctx, trim, [2, -14, 4, -14, 4, -12]);
  const boil = paper ? [0, 1, 0, -1][Math.floor(time * 4) % 4] : 0;
  if (paper) {
    oval(ctx, boil, -23, 7, 6, trim, ink);
    shape(ctx, hair, [-7, -23, -7 + boil, -27, -4, -30, 3, -30, 7, -26, 7, -23, 4, -25, -2, -24, -4, -21], ink);
  } else {
    shape(ctx, trim, [-4, -26, -1, -29, 4, -28, 6, -25, 6, -21, 3, -19, -3, -19, -5, -22], ink);
    shape(ctx, hair, [-5, -24, -6, -27, -3, -30, 3, -30, 6, -27, 7, -25, 2, -26, 1, -24], ink);
    line(ctx, coat, [-4, -28, 1, -29, 3, -28]);
  }
  if (facing.y > -0.55) {
    ctx.fillStyle = ink;
    ctx.fillRect(3, -23, 1, 2);
    if (Math.abs(facing.x) < 0.48) ctx.fillRect(-3, -23, 1, 2);
  } else {
    line(ctx, hair, [-4, -23, 0, -22, 4, -24], 2);
  }
  if (cellar) {
    shape(ctx, '#a9a08b', [3, -14, 9, -15, 12, -17, 15, -17, 15, -13, 10, -12, 4, -11], ink);
  } else if (faith) {
    shape(ctx, '#c43238', [4, -16, 11, -16, 12, -14, 11, -8, 4, -8, 3, -10, 3, -14]);
    line(ctx, OLIVE[3], [5, -13, 5, -14, 6, -13, 8, -13, 9, -14, 9, -12, 8, -11, 6, -11, 5, -12]);
  }
  ctx.restore();
}

interface Light {
  origin: Point;
  direction: Point;
  range: number;
  cone: number;
  ambient: number;
  strength: number;
  tint: [number, number, number];
  walls: Segment[];
}

const CELLAR_WALLS: Segment[] = [[29, 50, 29, 103], [226, 48, 226, 86], [307, 30, 307, 107]];
const BLOOM_WALLS: Segment[] = [[221, 37, 224, 82], [128, 37, 124, 85]];
const NO_WALLS: Segment[] = [];
const LIGHT_RAYS = Array.from({ length: 97 }, (_, i) => ({
  x: Math.cos(i * 2 * Math.PI / 96),
  y: Math.sin(i * 2 * Math.PI / 96),
}));

function getLight(scene: Scene, player: Point, aim: Point, time: number, camera: number, reveal: number): Light {
  switch (scene.style) {
    case 'corpse_flashlight': {
      const contact = noise(Math.floor(time * 12), 82);
      return { origin: { x: player.x, y: player.y - 13 }, direction: aim, range: 150, cone: 0.79,
        ambient: 0.075, strength: (1 - reveal) * (contact < .065 ? .59 : .84 + contact * .17),
        tint: [1.0, 0.94, 0.79], walls: CELLAR_WALLS };
    }
    case 'omori_pastel': {
      const desk = scene.index === 2;
      return { origin: desk ? { x: 177, y: 68 } : { x: 151, y: 49 }, direction: { x: 0.18, y: 0.984 },
        range: 126, cone: desk ? 0.58 : 0.42, ambient: desk ? 0.61 : 0.82, strength: desk ? 0.35 : 0.18,
        tint: desk ? [0.88, 1, 0.91] : [1, 0.97, 0.87], walls: NO_WALLS };
    }
    case 'faith_corridor': {
      const flicker = Math.floor(time * 8);
      return { origin: { x: 102 + (flicker % 32) * 4 - camera, y: 26 }, direction: { x: 0.16, y: 0.987 },
        range: 158, cone: 0.77, ambient: 0.52, strength: noise(flicker, 2) < 0.15 ? 0.14 : 0.48,
        tint: [0.94, 1, 0.96], walls: NO_WALLS };
    }
    case 'middens_bloom':
      return { origin: { x: scene.index ? 151 : 165, y: 52 }, direction: { x: 0.25, y: 0.968 }, range: 144,
        cone: 0.44, ambient: 0.52, strength: 0.43 + Math.sin(time * 1.65) * 0.065,
        tint: [1, 0.9, 0.8], walls: BLOOM_WALLS };
  }
}

// The visibility fan clips the half-resolution light against authored wall segments.
function clipVisibility(ctx: Ctx, light: Light, scale: number) {
  const { origin, walls, range } = light;
  ctx.beginPath();
  for (const ray of LIGHT_RAYS) {
    let reach = range + 2;
    for (const [x1, y1, x2, y2] of walls) {
      const sx = x2 - x1;
      const sy = y2 - y1;
      const denominator = ray.x * sy - ray.y * sx;
      if (Math.abs(denominator) < 0.001) continue;
      const dx = x1 - origin.x;
      const dy = y1 - origin.y;
      const t = (dx * sy - dy * sx) / denominator;
      const u = (dx * ray.y - dy * ray.x) / denominator;
      if (t >= 0 && u >= 0 && u <= 1) reach = Math.min(reach, t);
    }
    ctx.lineTo((origin.x + reach * ray.x) * scale, (origin.y + reach * ray.y) * scale);
  }
  ctx.closePath();
  ctx.clip();
}

function updateLightmap(map: Ctx, radiance: Ctx, image: ImageData, light: Light) {
  const { origin, direction, tint, ambient, range, cone, strength } = light;
  const pixels = image.data;
  const base = 255 * ambient;
  const extent = range * range;
  let offset = 0;
  for (let y = 0; y < LIGHT_HEIGHT; y++) {
    const dy = y * 2 + 1 - origin.y;
    for (let x = 0; x < LIGHT_WIDTH; x++, offset += 4) {
      const dx = x * 2 + 1 - origin.x;
      const squared = dx * dx + dy * dy;
      let amount = 0;
      if (squared < extent) {
        const length = Math.sqrt(squared);
        const dot = (dx * direction.x + dy * direction.y) / (length || 1);
        const edge = clamp((dot - cone) / (1 - cone) * 1.55, 0, 1);
        const falloff = 1 - length / range;
        const value = clamp(edge * falloff * 1.85 + Math.max(0, 1 - length / 29) * 0.46, 0, 1);
        const threshold = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        // Three lit levels over the ambient floor, ordered across the penumbra.
        amount = Math.floor(value * 3 + threshold) / 3 * strength * 255;
      }
      pixels[offset] = base + amount * tint[0];
      pixels[offset + 1] = base + amount * tint[1];
      pixels[offset + 2] = base + amount * tint[2];
      pixels[offset + 3] = 255;
    }
  }
  radiance.putImageData(image, 0, 0);
  const shade = Math.round(base);
  map.fillStyle = `rgb(${shade},${shade},${shade})`;
  map.fillRect(0, 0, LIGHT_WIDTH, LIGHT_HEIGHT);
  map.save();
  if (light.walls.length) clipVisibility(map, light, .5);
  map.drawImage(radiance.canvas, 0, 0);
  map.restore();
}

const OLIVE_RGB = [[8, 12, 10], [28, 41, 34], [104, 136, 114], [216, 230, 212]];

function quantizeCorridor(ctx: Ctx) {
  const image = ctx.getImageData(0, 0, WIDTH, HEIGHT);
  const pixels = image.data;
  for (let y = 0, offset = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++, offset += 4) {
      const r = pixels[offset];
      const g = pixels[offset + 1];
      const b = pixels[offset + 2];
      if (r > g * 2.2 && r > b * 2 && r > 43) {
        pixels[offset] = 196;
        pixels[offset + 1] = 50;
        pixels[offset + 2] = 56;
      } else {
        const dither = BAYER[(y & 3) * 4 + (x & 3)] - 7.5;
        const value = g + dither * 3;
        const color = OLIVE_RGB[value < 24 ? 0 : value < 65 ? 1 : value < 150 ? 2 : 3];
        pixels[offset] = color[0];
        pixels[offset + 1] = color[1];
        pixels[offset + 2] = color[2];
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

function dustInBeam(ctx: Ctx, light: Light, time: number, cellar: boolean) {
  ctx.save();
  if (light.walls.length) clipVisibility(ctx, light, 1);
  for (let i = 0; i < 70; i++) {
    const x = (noise(i, 102) * WIDTH + time * (1.8 + i % 3)) % WIDTH;
    const y = (noise(102, i) * HEIGHT + time * 1.1 + Math.sin(time * .8 + i) * 4 + HEIGHT) % HEIGHT;
    const dx = x - light.origin.x;
    const dy = y - light.origin.y;
    const length = Math.hypot(dx, dy);
    const dot = (dx * light.direction.x + dy * light.direction.y) / (length || 1);
    const edge = clamp((dot - light.cone) / (1 - light.cone), 0, 1);
    const fade = clamp(1 - length / light.range, 0, 1);
    if (edge * fade < .06) continue;
    ctx.globalAlpha = edge * fade * (cellar ? light.strength * .72 : .63);
    ctx.fillStyle = cellar ? '#d9e9dc' : '#ffedb7';
    ctx.fillRect(Math.floor(x), Math.floor(y), i % 9 ? 1 : 2, 1);
  }
  ctx.restore();
}

function corridorAtmosphere(ctx: Ctx, game: Session, time: number, camera: number) {
  for (const point of game.trail) {
    const age = time - point.born;
    if (age > 1) continue;
    for (let i = 0; i < 7; i++) {
      const drift = noise(point.x + i, point.y) - .5;
      ctx.globalAlpha = (1 - age) * (.24 + .18 * Math.cos(age * 24 - i * .7));
      ctx.fillStyle = i % 2 ? '#90a88e' : '#d8e6d4';
      ctx.fillRect(Math.round(point.x - camera + drift * (8 + age * 22)),
        Math.round(point.y - noise(i, point.x) * age * 14), i % 4 ? 1 : 2, 1);
    }
  }
  const beat = Math.floor(time * 10);
  const phase = beat % 60;
  if (phase < 9) {
    const y = 22 + phase * 8;
    for (let i = 0; i < 3; i++) {
      const x = 47 + noise(i, beat) * 170;
      const width = 27 + noise(beat, i) * 58;
      ctx.globalAlpha = .18 + (8 - phase) * .032;
      ctx.fillStyle = '#070b09';
      ctx.fillRect(Math.round(x - camera), y + i * 7, Math.round(width), i % 2 ? 2 : 3);
      ctx.fillStyle = '#bf4748';
      ctx.fillRect(Math.round(x - camera), y + i * 7 - 1, Math.round(width * .8), 1);
    }
  }
  ctx.globalAlpha = 1;
}

function cellarSignals(ctx: Ctx, scene: Scene, player: Point, aim: Point, time: number, reveal: number) {
  for (const spot of scene.room.hotspots) prop(ctx, spot, (x, y) => {
    const flicker = 0.78 + noise(Math.floor(time * 9), x) * 0.22;
    if (spot.icon === 'cistern') {
      const dx = x - player.x;
      const dy = y - player.y + 13;
      const dot = (dx * aim.x + dy * aim.y) / (Math.hypot(dx, dy) || 1);
      ctx.globalAlpha = (1 - reveal) * (dot > 0.72 && dot < 0.95 ? 0.65 : 0.12);
      shape(ctx, '#1b2429', [-13, 18, -10, -1, -15, -9, -8, -18, -5, -18, -6, -29, -2, -34, 5, -32, 7, -25, 6, -18, 14, -14, 17, 2, 12, 9, 10, 19], '#566067');
      line(ctx, '#77817e', [10, 0, 18, -9], 2);
      const badge = spot.examineEn.match(/\d{3}-\d{2}/)?.[0] ?? '';
      ctx.globalAlpha = (0.33 + reveal * 0.67) * flicker;
      const badgeY = Math.max(121, Math.min(158, player.y + 11)) - y;
      oval(ctx, 7, badgeY - 2, 20, 6, '#327b7488');
      inscription(ctx, badge, 7, badgeY, '#a9e6c4', 9);
      ctx.fillStyle = '#050c12';
      ctx.fillRect(-16 + Math.round(Math.sin(time * 4) * 5), badgeY - 4, 43, 1);
      ctx.globalAlpha = 1;
    } else if (spot.icon === 'meter' || spot.icon === 'valve') {
      const month = spot.examineZh.match(/(\d+) 月 (\d+) 日/);
      const value = month ? `${month[1]}-${month[2]}` : spot.examineEn.match(/\d+\s*\/\s*\d+|\d{4}/)?.[0].replace(/\s/g, '') ?? '';
      ctx.globalAlpha = flicker * (1 - reveal * 0.9);
      oval(ctx, 0, 10, 16, 3, '#79623b6b');
      inscription(ctx, value, 0, 14, '#ead191', 8);
      ctx.globalAlpha = 1;
    }
  });
}

interface WalkTarget {
  point: Point;
  spot?: FableHotspot;
}

function newSession() {
  return {
    roomIndex: 0,
    player: { x: 40, y: 142 },
    facing: { x: 1, y: 0 } as Point,
    gait: 0,
    pointer: null as Point | null,
    target: null as WalkTarget | null,
    keys: new Set<string>(),
    inspected: new Set<string>(),
    dialogue: 'entry' as Dialogue,
    finale: false,
    completed: false,
    transition: null as { started: number; switched: boolean } | null,
    revealedAt: 0,
    trail: [] as Footprint[],
    lastPrint: 0,
  };
}

type Session = ReturnType<typeof newSession>;

function floorLine(scene: Scene) {
  if (scene.style === 'omori_pastel' && scene.index === 2) return 124;
  if (scene.style === 'faith_corridor') return 110;
  return 106;
}

function walkPoint(scene: Scene, point: Point): Point {
  return { x: clamp(point.x, 14, 306), y: clamp(point.y, floorLine(scene), 170) };
}

function approach(scene: Scene, spot: FableHotspot) {
  const point = center(spot);
  return walkPoint(scene, { x: point.x, y: point.y + spot.h * HEIGHT * 0.45 });
}

function cameraOffset(scene: Scene, player: Point) {
  return scene.style === 'faith_corridor' && !scene.index ? Math.round(clamp((player.x - 46) * 0.16, 0, 37)) : 0;
}

function spotAt(scene: Scene, point: Point) {
  return scene.room.hotspots.find(spot => {
    const p = center(spot);
    return Math.abs(p.x - point.x) <= spot.w * WIDTH / 2 + 3 &&
      point.y >= p.y - spot.h * HEIGHT / 2 - 5 &&
      point.y <= p.y + spot.h * HEIGHT / 2 + 9;
  });
}

function meterOutstanding(scene: Scene, game: Session) {
  if (scene.style !== 'corpse_flashlight') return undefined;
  return scene.room.hotspots.find(spot =>
    (spot.icon === 'meter' || spot.icon === 'valve') && !game.inspected.has(spot.id));
}

function drawMarkers(ctx: Ctx, scene: Scene, game: Session, time: number, camera: number) {
  const hovered = game.pointer && spotAt(scene, game.pointer);
  const outstanding = meterOutstanding(scene, game);
  for (const spot of scene.room.hotspots) {
    const near = distance(approach(scene, spot), game.player) < 21;
    const selected = hovered === spot || near || game.target?.spot === spot;
    const visited = game.inspected.has(spot.id);
    const locked = Boolean(outstanding && (spot.advancesRoom || spot.triggersFinale));
    const p = center(spot);
    const x = p.x - camera;
    const y = Math.round(p.y + spot.h * HEIGHT / 2 + 3 + (selected ? Math.sin(time * 6) * 2 : 0));
    const color = scene.style === 'faith_corridor' ? OLIVE[3]
      : scene.style === 'omori_pastel' ? '#fff4cb' : '#f6daa0';
    const dark = scene.style === 'faith_corridor' ? OLIVE[0] : '#302533';
    ctx.globalAlpha = locked ? 0.3 : selected ? 1 : visited ? 0.34 : 0.76;
    shape(ctx, selected ? color : dark, [x, y - 4, x + 4, y, x, y + 4, x - 4, y],
      selected ? dark : color);
    if (selected) {
      ctx.fillStyle = dark;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  if (game.target) {
    const { point } = game.target;
    ctx.globalAlpha = 0.55;
    oval(ctx, Math.round(point.x - camera), Math.round(point.y), 4, 2, '#00000000', '#f7dbad');
    ctx.globalAlpha = 1;
  }
}

function createRenderer(output: Ctx) {
  const background = surface(WIDTH, HEIGHT);
  const albedo = surface(WIDTH, HEIGHT, true);
  const lightmap = surface(LIGHT_WIDTH, LIGHT_HEIGHT);
  const radiance = surface(LIGHT_WIDTH, LIGHT_HEIGHT);
  const lightImage = radiance.createImageData(LIGHT_WIDTH, LIGHT_HEIGHT);
  let backgroundKey = '';

  return (scene: Scene, game: Session, time: number) => {
    const { player, pointer, facing } = game;
    const camera = cameraOffset(scene, player);
    const cellar = scene.style === 'corpse_flashlight';
    const paper = scene.style === 'omori_pastel';
    const faith = scene.style === 'faith_corridor';
    const bloom = scene.style === 'middens_bloom';
    const reveal = game.revealedAt ? clamp((time - game.revealedAt) / 0.55, 0, 1) : 0;
    const pose = paper ? Math.floor(time * 4) % 4 : 0;
    const key = `${scene.room.id}/${pose}/${camera}`;
    if (key !== backgroundKey) {
      backgroundKey = key;
      if (paper) paperRoom(background, scene, [0, 1, 0, -1][pose]);
      else if (cellar) cellarRoom(background, scene);
      else if (faith) corridor(background, scene, camera);
      else bloomRoom(background, scene);
    }

    albedo.drawImage(background.canvas, 0, 0);
    if (cellar) water(albedo, time, player, game.gait);
    if (bloom) bloomProps(albedo, scene, time, reveal, game.trail);
    const dx = pointer ? pointer.x - player.x : 0;
    const dy = pointer ? pointer.y - (player.y - 13) : 0;
    const length = Math.hypot(dx, dy);
    const aim = length > 3 ? { x: dx / length, y: dy / length } : facing;
    character(albedo, scene.style, player.x - camera, player.y, cellar ? aim : facing, game.gait, time);

    const light = getLight(scene, player, aim, time, camera, reveal);
    updateLightmap(lightmap, radiance, lightImage, light);
    albedo.globalCompositeOperation = 'multiply';
    albedo.drawImage(lightmap.canvas, 0, 0, WIDTH, HEIGHT);
    albedo.globalCompositeOperation = 'source-over';
    if (faith) quantizeCorridor(albedo);
    output.filter = paper ? `saturate(${[1, 0.67, 0.28][scene.index] ?? 0.28})` : 'none';
    output.drawImage(albedo.canvas, 0, 0);
    output.filter = 'none';
    if (paper || cellar) dustInBeam(output, light, time, cellar);
    if (faith) corridorAtmosphere(output, game, time, camera);
    if (bloom) goldenSpores(output, time);
    if (cellar) cellarSignals(output, scene, player, aim, time, reveal);
    if (paper && scene.index === 2 && reveal) {
      const y = Math.round(14 + reveal * 15);
      shape(output, '#ebe4c0', [80, 4, 240, 4, 235, y + 7, 85, y + 7], '#394638');
      inscription(output, scene.stamp.split(' · ')[0], 160, y + 2, '#3d5947', 11);
    }
    if (!game.dialogue || game.dialogue === 'entry') drawMarkers(output, scene, game, time, camera);
    if (game.transition) {
      const elapsed = time - game.transition.started;
      output.globalAlpha = clamp(1 - Math.abs(elapsed - 0.15) / 0.15, 0, 1);
      output.fillStyle = '#0a080d';
      output.fillRect(0, 0, WIDTH, HEIGHT);
      output.globalAlpha = 1;
    }
  };
}

const MOVEMENT = new Set(['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd']);
const INSPECT = new Set([' ', 'enter', 'e', 'z']);
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]';

function movePlayer(scene: Scene, game: Session, dt: number, time: number) {
  const { player, keys, target } = game;
  const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  const dx = target ? target.point.x - player.x : pressed('d', 'arrowright') - pressed('a', 'arrowleft');
  const dy = target ? target.point.y - player.y : pressed('s', 'arrowdown') - pressed('w', 'arrowup');
  const length = Math.hypot(dx, dy);
  const speed = scene.style === 'corpse_flashlight' ? 66 : 84;
  const step = speed * dt;
  if (target && length <= step + 0.01) {
    game.player = target.point;
    game.target = null;
    if (target.spot) return target.spot;
  } else if (length > 0) {
    game.facing = { x: dx / length, y: dy / length };
    game.player = walkPoint(scene, { x: player.x + game.facing.x * step, y: player.y + game.facing.y * step });
  }
  const travelled = distance(player, game.player);
  game.gait = travelled ? game.gait + travelled : 0;
  if (travelled && (scene.style === 'middens_bloom' || scene.style === 'faith_corridor') && time - game.lastPrint >= .15) {
    game.lastPrint = time;
    game.trail.push({ x: Math.round(player.x), y: Math.round(player.y), born: time });
    if (game.trail.length > 18) game.trail.shift();
  }
  if (!travelled) return;
  return scene.room.hotspots.find(spot => spot.advancesRoom && !meterOutstanding(scene, game) &&
    distance(game.player, approach(scene, spot)) < 5);
}

export function AllegoryRpgEngine(props: AllegoryRpgProps) {
  return <AllegoryRpgSession key={props.fableId} {...props} />;
}

function AllegoryRpgSession({ fableId, lang, onComplete, onExit }: AllegoryRpgProps) {
  const fable = getFable(fableId);
  const stamp = localized(lang, fable.finaleStampEn, fable.finaleStampZh);
  const [game] = useState(newSession);
  const [view, setView] = useState(() => ({
    roomIndex: 0, dialogue: game.dialogue, finale: false, completed: false, notice: undefined as FableHotspot | undefined,
  }));
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finishRef = useRef<HTMLButtonElement>(null);
  const pointerRef = useRef<Point | null>(null);
  const scene = { style: fable.visualStyle, room: fable.rooms[view.roomIndex], index: view.roomIndex, stamp };

  function advanceDialogue() {
    if (game.finale || game.transition || !game.dialogue) return;
    const dialogue = game.dialogue;
    game.dialogue = null;
    if (dialogue !== 'entry' && dialogue.triggersFinale) {
      game.finale = true;
    } else if (dialogue !== 'entry' && dialogue.advancesRoom && game.roomIndex + 1 < fable.rooms.length) {
      game.transition = { started: performance.now() / 1000, switched: false };
    }
    setView(prev => ({ ...prev, dialogue: null, finale: game.finale }));
  }

  useEffect(() => {
    if (!document.activeElement?.closest(EDITABLE)) {
      rootRef.current?.focus({ preventScroll: true });
    }
    const clearKeys = () => {
      game.keys.clear();
      pointerRef.current = null;
    };
    window.addEventListener('blur', clearKeys);
    return () => window.removeEventListener('blur', clearKeys);
  }, [game]);

  useEffect(() => {
    if (view.finale) finishRef.current?.focus({ preventScroll: true });
  }, [view.finale]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d', { alpha: false });
    if (!context || view.finale) return;
    context.imageSmoothingEnabled = false;
    const render = createRenderer(context);
    let previous: number | undefined;
    let frame = requestAnimationFrame(tick);

    function tick(now: number) {
      const time = now / 1000;
      const dt = previous === undefined ? 0 : Math.min(time - previous, 0.05);
      previous = time;

      if (game.transition) {
        const elapsed = time - game.transition.started;
        if (elapsed >= 0.15 && !game.transition.switched) {
          game.transition.switched = true;
          game.roomIndex += 1;
          game.player = { x: 40, y: 142 };
          game.facing = { x: 1, y: 0 };
          pointerRef.current = null;
          game.gait = 0;
          game.revealedAt = 0;
          game.trail = [];
          game.lastPrint = 0;
          game.dialogue = 'entry';
          setView(prev => ({ ...prev, roomIndex: game.roomIndex, dialogue: 'entry' }));
        }
        if (elapsed >= 0.3) game.transition = null;
      }

      const currentScene = { style: fable.visualStyle, room: fable.rooms[game.roomIndex], index: game.roomIndex, stamp };
      if (!game.finale && !game.dialogue && !game.transition) {
        const spot = movePlayer(currentScene, game, dt, time);
        if (spot) inspectHotspot(currentScene, spot, time);
      }

      const pointer = pointerRef.current;
      game.pointer = pointer && { x: pointer.x + cameraOffset(currentScene, game.player), y: pointer.y };
      render(currentScene, game, time);
      frame = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(frame);
  }, [fable, game, stamp, view.finale]);

  function inspectHotspot(currentScene: Scene, spot: FableHotspot, time: number) {
    const outstanding = (spot.advancesRoom || spot.triggersFinale) && meterOutstanding(currentScene, game);
    if (outstanding) {
      setView(prev => ({ ...prev, dialogue: null, notice: outstanding }));
      return;
    }
    game.keys.clear();
    game.target = null;
    game.gait = 0;
    game.inspected.add(spot.id);
    game.dialogue = spot;
    if (spot.triggersFinale) game.revealedAt = time;
    setView(prev => ({ ...prev, dialogue: spot, notice: undefined }));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing ||
        !rootRef.current?.contains(document.activeElement) ||
        (event.target instanceof Element && event.target.closest(EDITABLE))) return;
    const key = event.key.toLowerCase();
    if (key === 'escape' && onExit) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) onExit();
      return;
    }
    if (event.target instanceof Element && event.target.closest('button')) return;
    if (game.finale || (!MOVEMENT.has(key) && !INSPECT.has(key))) return;
    event.preventDefault();
    event.stopPropagation();
    if (game.transition) return;

    if (MOVEMENT.has(key)) {
      if (game.dialogue && game.dialogue !== 'entry') return;
      if (game.dialogue === 'entry') advanceDialogue();
      pointerRef.current = null;
      game.target = null;
      game.keys.add(key);
      return;
    }
    if (event.repeat) return;
    if (game.dialogue) {
      advanceDialogue();
      return;
    }
    let closest: FableHotspot | undefined;
    let range = 21;
    for (const spot of scene.room.hotspots) {
      const gap = distance(approach(scene, spot), game.player);
      if (gap < range) {
        closest = spot;
        range = gap;
      }
    }
    if (closest) inspectHotspot(scene, closest, performance.now() / 1000);
  }

  function canvasPoint(event: PointerEvent<HTMLCanvasElement>): Point {
    const { nativeEvent, currentTarget } = event;
    // Offsets are in canvas-local CSS pixels, including when the CRT is projected in 3D.
    return {
      x: nativeEvent.offsetX * WIDTH / currentTarget.clientWidth,
      y: nativeEvent.offsetY * HEIGHT / currentTarget.clientHeight,
    };
  }

  function handleCanvasPress(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0 || game.transition || game.finale) return;
    rootRef.current?.focus({ preventScroll: true });
    if (game.dialogue) {
      const entry = game.dialogue === 'entry';
      advanceDialogue();
      if (!entry) return;
    }
    const pointer = canvasPoint(event);
    pointerRef.current = event.pointerType === 'mouse' ? pointer : null;
    const point = { x: pointer.x + cameraOffset(scene, game.player), y: pointer.y };
    const spot = spotAt(scene, point);
    game.keys.clear();
    game.target = { point: spot ? approach(scene, spot) : walkPoint(scene, point), spot };
  }

  function finish() {
    if (game.completed) return;
    game.completed = true;
    rootRef.current?.focus({ preventScroll: true });
    setView(prev => ({ ...prev, completed: true }));
    onComplete?.(fableId);
  }

  const { room } = scene;
  const roomTitle = localized(lang, room.nameEn, room.nameZh);
  const speaker = localized(lang, fable.protagonistNameEn, fable.protagonistNameZh);
  const dialogue = view.dialogue;
  const dialogueSpeaker = dialogue && dialogue !== 'entry' ? localized(lang, dialogue.labelEn, dialogue.labelZh) : speaker;
  const dialogueText = dialogue === 'entry' ? localized(lang, room.entryLineEn, room.entryLineZh)
    : dialogue && localized(lang, dialogue.examineEn, dialogue.examineZh);
  const hint = view.notice
    ? localized(lang, view.notice.labelEn, view.notice.labelZh)
    : localized(lang, fable.controlsHintEn, fable.controlsHintZh);
  const next = localized(lang, 'Continue', '继续');

  return (
    <section
      ref={rootRef}
      className="allegory-rpg"
      data-testid="allegory-rpg-engine"
      data-fable={fableId}
      data-style={fable.visualStyle}
      lang={lang}
      tabIndex={0}
      aria-label={getFableTitle(fable, lang)}
      onKeyDown={handleKeyDown}
      onKeyUp={event => {
        if (event.target instanceof Element && event.target.closest(EDITABLE)) return;
        if (game.keys.delete(event.key.toLowerCase())) event.stopPropagation();
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget) || event.relatedTarget?.closest(EDITABLE)) game.keys.clear();
      }}
    >
      <div className="allegory-rpg__shell">
        <header className="allegory-rpg__header">
          <h2>{roomTitle}</h2>
          {onExit && (
            <button className="allegory-rpg__exit" type="button" onClick={onExit}>
              {localized(lang, 'Exit', '退出')}
            </button>
          )}
        </header>
        <div className="allegory-rpg__viewport">
          <div className="allegory-rpg__screen">
            {!view.finale && (
              <canvas
                ref={canvasRef}
                width={WIDTH}
                height={HEIGHT}
                aria-label={roomTitle}
                onPointerDown={handleCanvasPress}
                onPointerMove={event => {
                  if (event.pointerType === 'mouse') pointerRef.current = canvasPoint(event);
                }}
                onPointerLeave={() => { pointerRef.current = null; }}
              />
            )}
            {view.finale && (
              <div className="allegory-rpg__ending">
                <div className="allegory-rpg__card">
                  <h3>{stamp}</h3>
                  {(lang === 'zh' ? fable.finaleLinesZh : fable.finaleLinesEn).map(line => <p key={line}>{line}</p>)}
                  <button ref={finishRef} type="button" disabled={view.completed} onClick={finish}>
                    {view.completed ? localized(lang, 'Finished', '已完成') : onComplete ? next : localized(lang, 'Finish', '完成')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        {!view.finale && (
          <div className="allegory-rpg__caption">
            {dialogueText ? (
              <div className="allegory-rpg__dialogue">
                <div className="allegory-rpg__speech" role="status">
                  <strong>{dialogueSpeaker}</strong>
                  <p>{dialogueText}</p>
                </div>
                <button type="button" onClick={() => {
                  rootRef.current?.focus({ preventScroll: true });
                  advanceDialogue();
                }}>{next} <span aria-hidden="true">▸</span></button>
              </div>
            ) : <p className="allegory-rpg__hint" role="status">{hint}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

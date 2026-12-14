import * as THREE from 'three';
import {
  Ch01ReferenceSpec,
  DOSSIER_H,
  DOSSIER_W,
  TAG_CATEGORY_LABELS,
} from '../data/chapter01Dossiers';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import { getCampaignScript } from '../data/campaignScript';
import type { DeskDossierSpec } from './campaignDesk';
import {
  ActStage,
  CorrectionTagCategory,
  FeedbackSlip,
  Language,
  RedactionStroke,
  TapeDeckTransportState,
} from '../types';

function addLowResGrain(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.05) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const delta = (Math.random() - 0.5) * 255 * alpha;
    data[i] = Math.min(255, Math.max(0, data[i] + delta));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + delta));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + delta));
  }
  ctx.putImageData(imgData, 0, 0);
}

function finalizeTexture(canvas: HTMLCanvasElement, nearest = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createWalnutDeskTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#49372b';
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 74; i++) {
    const y = (i * 43) % 128;
    const start = (i * 29) % 43 - 26;
    const width = 78 + (i * 53) % 182;
    ctx.fillStyle = i % 4 === 0 ? '#584333' : i % 3 === 0 ? '#3d2c23' : '#443227';
    for (let x = start; x < start + width; x += 4) {
      const offset = Math.round(Math.sin(x / 39 + i * 0.6) * (1 + i % 3));
      ctx.fillRect(x, y + offset, 4, i % 5 === 0 ? 2 : 1);
    }
  }
  return finalizeTexture(canvas, true);
}

export function createMoldedFinishTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f6f2e9';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 290; i++) {
    const x = (i * 37 + Math.floor(i / 16) * 11) % 128;
    const y = (i * 53 + Math.floor(i / 31) * 7) % 128;
    ctx.fillStyle = i % 5 === 0 ? '#e5e0d5' : '#eeeadf';
    ctx.fillRect(x, y, i % 5 === 0 ? 3 : 1, 1);
  }
  return finalizeTexture(canvas, true);
}

export function createLoopingCalendarTexture(lang: Language = 'zh'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Aged archival desk calendar paper
  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle paper frame
  ctx.strokeStyle = '#c4b89e';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 492);

  // Institutional header strip: 2583年11月 / NOV 2583
  ctx.fillStyle = '#6f2226';
  ctx.fillRect(20, 20, 472, 76);
  ctx.fillStyle = '#f5eee0';
  ctx.font = lang === 'zh' ? 'bold 40px serif' : 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lang === 'zh' ? '2583年11月' : 'NOV 2583', 256, 59);

  // Weekday header row
  const daysZh = ['日', '一', '二', '三', '四', '五', '六'];
  const daysEn = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const cols = 7;
  const rows = 5;
  const startX = 24;
  const startY = 136;
  const cw = 66;
  const ch = 70;

  ctx.fillStyle = '#5a5144';
  ctx.font = lang === 'zh' ? 'bold 20px serif' : 'bold 16px monospace';
  for (let c = 0; c < cols; c++) {
    ctx.fillText(lang === 'zh' ? daysZh[c] : daysEn[c], startX + c * cw + cw * 0.5, 116);
  }

  // November 2583 calendar grid (30 days starting on Wednesday = col 3)
  let dayNum = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * cw;
      const y = startY + r * ch;
      ctx.strokeStyle = '#9c907b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, cw, ch);

      const cellIdx = r * cols + c;
      if (cellIdx < 3 || dayNum > 30) continue;

      const curDay = dayNum++;
      const isThirteen = curDay === 13;

      ctx.fillStyle = isThirteen ? '#7c1a20' : curDay < 13 ? '#6d6456' : '#24201b';
      ctx.font = isThirteen ? 'bold 30px monospace' : 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(curDay), x + cw * 0.5, y + ch * 0.5);

      // Subtle diagonal pencil tick on days 1..12
      if (curDay < 13) {
        ctx.strokeStyle = 'rgba(42, 54, 78, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + ch - 12);
        ctx.lineTo(x + cw - 12, y + 12);
        ctx.stroke();
      }

      // Day 13 prominently circled in hand-drawn red ink
      if (isThirteen) {
        ctx.save();
        ctx.strokeStyle = '#9e1c22';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(x + cw * 0.5, y + ch * 0.5, 25, 24, -0.18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(x + cw * 0.5 + 1.5, y + ch * 0.5 - 1, 27, 25, 0.12, 0.2, Math.PI * 1.9);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  addLowResGrain(ctx, 512, 512, 0.04);
  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 4;
  return tex;
}

export function createStickyNoteTexture(variant: 0 | 1 | 2): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const bgColors = ['#e8db8e', '#e3d17e', '#eadf9b'];
  ctx.fillStyle = bgColors[variant];
  ctx.fillRect(0, 0, 128, 128);

  // Subtle top adhesive band
  ctx.fillStyle = 'rgba(180, 162, 92, 0.35)';
  ctx.fillRect(0, 0, 128, 22);

  ctx.fillStyle = '#1b2a4a';
  ctx.font = 'bold 15px monospace';
  if (variant === 0) {
    ctx.fillText('11/13', 14, 46);
    ctx.fillText('CHECK #03', 14, 72);
    ctx.fillText('AGAIN?', 14, 98);
  } else if (variant === 1) {
    ctx.fillText('CALL #209', 14, 48);
    ctx.fillText('COFFEE', 14, 74);
    ctx.fillText('NO REPLY', 14, 100);
  } else {
    ctx.fillText('ONLY 3', 14, 46);
    ctx.fillText('IN PHOTO', 14, 72);
    ctx.fillStyle = '#7c1a22';
    ctx.fillText('#302 ???', 14, 98);
  }

  addLowResGrain(ctx, 128, 128, 0.06);
  return finalizeTexture(canvas, true);
}

export function createNameplateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8bfb0';
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = '#3b352d';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);

  // Corner rivets
  ctx.fillStyle = '#2b2620';
  [
    [12, 12],
    [244, 12],
    [12, 52],
    [244, 52],
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#1a1714';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TCD-302', 128, 33);

  addLowResGrain(ctx, 256, 64, 0.05);
  return finalizeTexture(canvas, true);
}

export function createMonitorScreenCanvasTexture(
  actStage: ActStage,
  lensBroken: boolean,
  _lang: Language,
  endingChoice: 'A' | 'B' | null = null,
  _endingARedactedCount = 0
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  // Clean phosphor backdrop matching the live projected TCD-OS wallpaper
  // (No static placeholder text — the live TcdOsDesktop stays projected over the screen)
  if (endingChoice === 'B') {
    ctx.fillStyle = '#030203';
    ctx.fillRect(0, 0, 256, 160);
  } else if (lensBroken && actStage === 3) {
    const grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#7ec8ff');
    grad.addColorStop(0.58, '#fff9d6');
    grad.addColorStop(1, '#ffe4ef');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 160);
  } else if (lensBroken && actStage >= 4) {
    ctx.fillStyle = '#18090c';
    ctx.fillRect(0, 0, 256, 160);
  } else if (actStage === 2) {
    ctx.fillStyle = '#133336';
    ctx.fillRect(0, 0, 256, 160);
  } else {
    ctx.fillStyle = '#008080';
    ctx.fillRect(0, 0, 256, 160);
  }

  // Subtle scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < 160; y += 3) {
    ctx.fillRect(0, y, 256, 1);
  }

  return finalizeTexture(canvas, false);
}

export function createManualCoverTexture(lang: Language = 'zh'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Institutional cloth-bound dark olive-charcoal hardcover
  ctx.fillStyle = '#242b26';
  ctx.fillRect(0, 0, 512, 680);

  // Subtle woven cloth crosshatch grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < 680; y += 4) {
    ctx.fillRect(0, y, 512, 1);
  }
  for (let x = 0; x < 512; x += 6) {
    ctx.fillRect(x, 0, 1, 680);
  }

  // Cloth-bound spine crease on left
  ctx.fillStyle = '#141916';
  ctx.fillRect(0, 0, 56, 680);
  ctx.fillStyle = '#39433b';
  ctx.fillRect(56, 0, 4, 680);
  ctx.fillStyle = '#111512';
  ctx.fillRect(60, 0, 4, 680);

  // Debossed antique gold border frame
  ctx.strokeStyle = '#c5b07c';
  ctx.lineWidth = 4;
  ctx.strokeRect(84, 42, 386, 596);
  ctx.strokeStyle = 'rgba(197, 176, 124, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(96, 54, 362, 572);

  // Top Header Plaque
  ctx.fillStyle = '#d9cfb6';
  ctx.fillRect(114, 88, 326, 108);
  ctx.strokeStyle = '#262b26';
  ctx.lineWidth = 3;
  ctx.strokeRect(120, 94, 314, 96);

  ctx.fillStyle = '#1a1d1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = lang === 'zh' ? 'bold 34px serif' : 'bold 28px serif';
  ctx.fillText(lang === 'zh' ? '员工操作手册' : 'EMPLOYEE MANUAL', 277, 132);
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#474238';
  ctx.fillText('TCD-HB-2583', 277, 168);

  // Central Emblem Seal
  ctx.strokeStyle = '#c5b07c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(277, 355, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(277, 355, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#d9cfb6';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('302', 277, 344);
  ctx.font = lang === 'zh' ? 'bold 18px serif' : 'bold 15px monospace';
  ctx.fillText(lang === 'zh' ? '综合档案更正署' : 'ARCHIVAL UNIT', 277, 382);

  ctx.fillStyle = '#b4a88d';
  ctx.font = lang === 'zh' ? '20px serif' : '18px monospace';
  ctx.fillText(lang === 'zh' ? '地下 B 区 · 常备本' : 'SECTOR B · DESK COPY', 277, 544);
  ctx.font = '16px monospace';
  ctx.fillText('2583', 277, 582);

  addLowResGrain(ctx, 512, 680, 0.045);
  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 6;
  return tex;
}

export function createDossierFolderTexture(
  num: '#01' | '#02' | '#03' | '#04' | '#05',
  status: 'normal' | 'locked' | 'decrypted' | 'complete'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  // Manila Kraft Paper Base (distinct subtle tones per dossier)
  const bgMap: Record<string, string> = {
    '#01': '#cbbba0',
    '#02': '#c2b297',
    '#03': '#b8a68a',
    '#04': '#b3a792',
    '#05': '#a69688',
  };
  ctx.fillStyle = bgMap[num] ?? '#cbbba0';
  ctx.fillRect(0, 0, 256, 340);

  // Folder border & lines
  ctx.strokeStyle = num === '#05' ? '#6e2328' : '#5c5243';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 232, 316);

  // Top right large printed File Number (#01 ~ #05)
  ctx.fillStyle = num === '#05' ? '#4a1216' : '#1c1916';
  ctx.fillRect(142, 24, 90, 48);
  ctx.fillStyle = '#e8e2d5';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(num, 187, 59);

  // Archival classification stamp bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#2b2620';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(num === '#05' ? 'ARCHIVE SEAL LEDGER' : 'TCD ARCHIVE DOSSIER', 26, 112);

  ctx.strokeStyle = '#786c5b';
  ctx.lineWidth = 1.5;
  for (let y = 138; y <= 238; y += 25) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(226, y);
    ctx.stroke();
  }

  // Stamp at bottom
  if (status === 'locked') {
    ctx.strokeStyle = '#7a2020';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 262, 192, 38);
    ctx.fillStyle = '#7a2020';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SEALED', 128, 286);
  } else if (status === 'complete') {
    ctx.strokeStyle = '#1f1c18';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 262, 192, 38);
    ctx.fillStyle = '#1f1c18';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NORMALIZED', 128, 286);
  } else if (status === 'decrypted') {
    ctx.strokeStyle = '#8a242c';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 262, 192, 38);
    ctx.fillStyle = '#8a242c';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DECRYPTED', 128, 286);
  }

  addLowResGrain(ctx, 256, 340, 0.07);
  return finalizeTexture(canvas, true);
}

export function createPolaroidCanvasTexture(lensBroken: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 300;
  const ctx = canvas.getContext('2d')!;

  if (!lensBroken) {
    // Warm sepia Polaroid frame — 3 ID-sticker cutouts taped together (#209, C-14, M-04; NO #302)
    ctx.fillStyle = '#e6decb';
    ctx.fillRect(0, 0, 256, 300);

    // Inner dark sepia photograph area
    ctx.fillStyle = '#211e1a';
    ctx.fillRect(18, 18, 220, 206);

    // 3 uneven ID-sticker cutout backing strips
    ctx.fillStyle = '#332d26';
    ctx.fillRect(24, 28, 66, 186);
    ctx.fillStyle = '#3c352d';
    ctx.fillRect(94, 24, 68, 190);
    ctx.fillStyle = '#2c2722';
    ctx.fillRect(166, 34, 64, 180);

    // Left: #209 Arthur ID cutout (subtle lapel tag, NOT #302)
    ctx.fillStyle = '#9e9281';
    ctx.beginPath();
    ctx.arc(57, 86, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(34, 112, 46, 98);
    ctx.fillStyle = '#dfd7c8';
    ctx.fillRect(41, 134, 24, 11);
    ctx.fillStyle = '#241f1a';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('#209', 43, 142);

    // Center: C-14 Lin cutout (subtle apron strap silhouette)
    ctx.fillStyle = '#a89d8c';
    ctx.beginPath();
    ctx.arc(128, 92, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(105, 116, 46, 94);
    ctx.strokeStyle = '#d6ccb8';
    ctx.lineWidth = 2;
    ctx.strokeRect(114, 134, 28, 54);

    // Right: M-04 Missing Girl cutout (smaller clipped corner portrait)
    ctx.fillStyle = '#b5aa98';
    ctx.beginPath();
    ctx.arc(198, 114, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(178, 134, 40, 76);

    // Yellowing Scotch Tape Strips across seams & corners
    ctx.fillStyle = 'rgba(225, 212, 178, 0.45)';
    ctx.fillRect(86, 22, 14, 194);
    ctx.fillRect(158, 28, 14, 188);
    ctx.fillRect(22, 24, 34, 12);

    // Bottom Polaroid handwritten note emphasizing 3 subjects
    ctx.fillStyle = '#24201b';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Family_Photo.jpg', 128, 250);
    ctx.font = '10.5px monospace';
    ctx.fillStyle = '#595146';
    ctx.fillText('3 SUBJECTS: #209 · C-14 · M-04', 128, 274);
  } else {
    // Broken Lens: #209 Arthur ID + C-14 Lin Apron + M-04 Flyer bound by crimson staples & tape
    ctx.fillStyle = '#241416';
    ctx.fillRect(0, 0, 256, 300);

    ctx.fillStyle = '#120708';
    ctx.fillRect(14, 14, 228, 214);

    // Dried dark stains
    ctx.fillStyle = '#4f0c13';
    ctx.beginPath();
    ctx.arc(95, 115, 42, 0, Math.PI * 2);
    ctx.arc(165, 135, 46, 0, Math.PI * 2);
    ctx.fill();

    // Left: #209 Arthur ID Badge
    ctx.fillStyle = '#cfc6b6';
    ctx.fillRect(22, 36, 66, 150);
    ctx.fillStyle = '#6e141c';
    ctx.fillRect(26, 42, 58, 18);
    ctx.fillStyle = '#1c1615';
    ctx.font = 'bold 10.5px monospace';
    ctx.fillText('#209 ARTHUR', 24, 85);

    // Center: C-14 Lin Apron Tag
    ctx.fillStyle = '#bfae99';
    ctx.fillRect(94, 32, 68, 156);
    ctx.fillStyle = '#591016';
    ctx.fillRect(98, 40, 60, 18);
    ctx.fillStyle = '#1c1615';
    ctx.fillText('C-14 LIN', 102, 85);

    // Right: M-04 Missing Girl Flyer
    ctx.fillStyle = '#dbd2c2';
    ctx.fillRect(168, 38, 66, 148);
    ctx.fillStyle = '#26211e';
    ctx.fillRect(172, 44, 58, 18);
    ctx.fillStyle = '#1c1615';
    ctx.fillText('M-04 GIRL', 173, 85);

    // Yellowing Masking Tape Strips
    ctx.fillStyle = 'rgba(218, 202, 158, 0.5)';
    ctx.fillRect(18, 26, 48, 14);
    ctx.fillRect(188, 174, 48, 14);

    // Heavy Crimson Staples
    ctx.fillStyle = '#d92638';
    ctx.fillRect(76, 68, 28, 7);
    ctx.fillRect(78, 142, 28, 7);
    ctx.fillRect(152, 76, 28, 7);
    ctx.fillRect(150, 148, 28, 7);

    ctx.fillStyle = '#e06c75';
    ctx.font = 'bold 13.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Photo_Truth.png', 128, 250);
    ctx.font = '10px monospace';
    ctx.fillText('3 BOUND — #302 NOT IN FRAME', 128, 274);
  }

  addLowResGrain(ctx, 256, 300, 0.06);
  return finalizeTexture(canvas, true);
}

export function createLunchboxNoteTexture(lensBroken: boolean, lang: Language): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (!lensBroken) {
    ctx.fillStyle = '#ede3c8';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#9e9070';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 120);

    ctx.fillStyle = '#26211b';
    ctx.font = 'bold 22px serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      lang === 'zh' ? '“亲爱的，好好吃饭”' : '"Eat well, dear."',
      128,
      58
    );
    ctx.font = '14px monospace';
    ctx.fillStyle = '#5c5243';
    ctx.fillText('— C-14', 128, 92);
  } else {
    ctx.fillStyle = '#2b1616';
    ctx.fillRect(0, 0, 256, 128);
    // Shredded paper & red staples
    ctx.fillStyle = '#9e9482';
    ctx.fillRect(18, 20, 90, 28);
    ctx.fillRect(120, 44, 110, 30);
    ctx.fillRect(40, 78, 130, 26);

    ctx.strokeStyle = '#d92b38';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(60, 30);
    ctx.lineTo(85, 45);
    ctx.moveTo(150, 55);
    ctx.lineTo(180, 40);
    ctx.stroke();
  }

  addLowResGrain(ctx, 256, 128, 0.06);
  return finalizeTexture(canvas, true);
}

export function createPartitionGlassTexture(lensBroken: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (!lensBroken) {
    // Frosted ribbed warm glass
    const grad = ctx.createRadialGradient(256, 140, 20, 256, 140, 240);
    grad.addColorStop(0, '#4a4236');
    grad.addColorStop(0.5, '#2b2620');
    grad.addColorStop(1, '#181512');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Warm desk lamp glow from adjacent Desk #209
    const lampGrad = ctx.createRadialGradient(210, 150, 8, 210, 150, 90);
    lampGrad.addColorStop(0, 'rgba(235, 208, 152, 0.55)');
    lampGrad.addColorStop(1, 'rgba(235, 208, 152, 0)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, 512, 256);

    // Vertical ribbed frosted stripes
    for (let x = 0; x < 512; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? 'rgba(255,250,240,0.06)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, 0, 4, 256);
    }
  } else {
    // Pitch-black hollow basement void with jagged glass cracks
    ctx.fillStyle = '#050404';
    ctx.fillRect(0, 0, 512, 256);

    for (let x = 0; x < 512; x += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(x, 0, 3, 256);
    }

    // Cracks
    ctx.strokeStyle = '#8c7d75';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(240, 0);
    ctx.lineTo(220, 85);
    ctx.lineTo(265, 145);
    ctx.lineTo(210, 256);
    ctx.moveTo(220, 85);
    ctx.lineTo(130, 140);
    ctx.lineTo(75, 210);
    ctx.moveTo(265, 145);
    ctx.lineTo(360, 110);
    ctx.lineTo(430, 195);
    ctx.stroke();
  }

  addLowResGrain(ctx, 512, 256, 0.05);
  return finalizeTexture(canvas, true);
}

export function createCabinetLabelTexture(
  code: string,
  _locked: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  // Brass holder rim
  ctx.fillStyle = '#5c533c';
  ctx.fillRect(0, 0, 160, 64);

  // Aged cream paper card insert
  ctx.fillStyle = '#e4dbc6';
  ctx.fillRect(8, 8, 144, 48);

  ctx.strokeStyle = '#332f28';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 140, 44);

  ctx.fillStyle = '#181a17';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 80, 33);

  addLowResGrain(ctx, 160, 64, 0.05);
  return finalizeTexture(canvas, true);
}

export interface PaperTargetBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  byWord = false
): string[] {
  const lines: string[] = [];
  let current = '';
  const units = byWord ? text.match(/\S+\s*/g) ?? [] : text;
  for (const unit of units) {
    const test = current + unit;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(byWord ? current.trimEnd() : current);
      current = unit;
    } else {
      current = test;
    }
  }
  if (current) lines.push(byWord ? current.trimEnd() : current);
  return lines;
}

export function renderPaperSheetCanvas(
  canvas: HTMLCanvasElement,
  doc: {
    code: string;
    stampLabel: string;
    title: string;
    department: string;
    dateLine: string;
    preamble: string;
    sections: Array<{ id: string; text: string; redactTargetId?: string }>;
    finePrintFootnote: string;
  },
  _lang: Language
): Record<string, PaperTargetBox> {
  const W = 768;
  const H = 1024;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Aged archival typewriter paper background
  ctx.fillStyle = '#eae2d0';
  ctx.fillRect(0, 0, W, H);

  // Subtle paper border
  ctx.strokeStyle = '#c4b89f';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Top Header Box
  ctx.fillStyle = '#1c1915';
  ctx.fillRect(46, 48, 128, 42);
  ctx.fillStyle = '#ece4d2';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(doc.code, 110, 69);

  // Title & Department
  ctx.textAlign = 'left';
  ctx.fillStyle = '#141210';
  ctx.font = 'bold 26px serif';
  ctx.fillText(doc.title, 192, 62, W - 330);

  ctx.fillStyle = '#524a3e';
  ctx.font = '16px monospace';
  ctx.fillText(`${doc.department} · ${doc.dateLine}`, 192, 90, W - 330);

  // Angled Stamp
  ctx.save();
  ctx.translate(W - 96, 72);
  ctx.rotate(-0.07);
  ctx.strokeStyle = '#7c2428';
  ctx.lineWidth = 3;
  ctx.strokeRect(-54, -18, 108, 36);
  ctx.fillStyle = '#7c2428';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(doc.stampLabel, 0, 2);
  ctx.restore();

  // Horizontal Rule
  ctx.strokeStyle = '#26231e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 118);
  ctx.lineTo(W - 46, 118);
  ctx.stroke();

  // Preamble
  let cursorY = 152;
  ctx.fillStyle = '#474036';
  ctx.font = '18px serif';
  const preLines = wrapCanvasText(ctx, doc.preamble, W - 96);
  preLines.forEach((line) => {
    ctx.fillText(line, 48, cursorY);
    cursorY += 28;
  });

  cursorY += 10;
  ctx.strokeStyle = '#b0a48d';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(48, cursorY);
  ctx.lineTo(W - 48, cursorY);
  ctx.stroke();
  ctx.setLineDash([]);
  cursorY += 38;

  // Body Sections + Silent Redaction Target Boxes
  const targetBoxes: Record<string, PaperTargetBox> = {};
  ctx.font = '21px serif';
  doc.sections.forEach((sec) => {
    const startY = cursorY - 20;
    const lines = wrapCanvasText(ctx, sec.text, W - 104);
    ctx.fillStyle = '#181613';
    lines.forEach((line) => {
      ctx.fillText(line, 52, cursorY);
      cursorY += 34;
    });
    const endY = cursorY - 12;
    if (sec.redactTargetId) {
      targetBoxes[sec.redactTargetId] = {
        x: 48,
        y: startY,
        w: W - 96,
        h: Math.max(36, endY - startY),
      };
    }
    cursorY += 22;
  });

  // Micro-Print Footer (requires 2.0x magnifying glass for easy reading)
  ctx.strokeStyle = '#a89c84';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, H - 108);
  ctx.lineTo(W - 48, H - 108);
  ctx.stroke();

  ctx.fillStyle = '#4a4339';
  ctx.font = '11px monospace';
  const footLines = wrapCanvasText(ctx, doc.finePrintFootnote, W - 96);
  let fy = H - 84;
  footLines.forEach((line) => {
    ctx.fillText(line, 48, fy);
    fy += 16;
  });

  addLowResGrain(ctx, W, H, 0.04);
  return targetBoxes;
}

export function createTapeDeckFaceTexture(
  isPlaying: boolean,
  transport: TapeDeckTransportState = isPlaying ? 'playing' : 'stopped'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Brushed dark aluminum plate
  ctx.fillStyle = '#5a605d';
  ctx.fillRect(0, 0, 512, 320);
  for (let y = 0; y < 320; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.strokeStyle = '#202322';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 308);

  // Left speaker grille dot grid
  ctx.fillStyle = '#181a19';
  for (let y = 34; y <= 278; y += 20) {
    for (let x = 32; x <= 204; x += 20) {
      ctx.beginPath();
      ctx.arc(x + 5, y + 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Model plate on top-right
  ctx.fillStyle = '#1a1d1c';
  ctx.fillRect(240, 26, 240, 54);
  ctx.strokeStyle = '#7a807c';
  ctx.lineWidth = 2;
  ctx.strokeRect(244, 30, 232, 46);
  ctx.fillStyle = '#dde0d6';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TCD-REC 83', 260, 54);

  // Bottom-right transport status window
  ctx.fillStyle = transport !== 'stopped' ? '#1a3320' : '#222625';
  ctx.fillRect(240, 236, 240, 52);
  ctx.fillStyle =
    transport === 'playing'
      ? '#7cf08d'
      : transport === 'fast_forwarding' || transport === 'rewinding'
      ? '#f0c869'
      : '#a6ada6';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  const statusLabel =
    transport === 'playing'
      ? 'PLAY'
      : transport === 'fast_forwarding'
      ? 'FF >>'
      : transport === 'rewinding'
      ? '<< REW'
      : 'STOP';
  ctx.fillText(statusLabel, 360, 263);

  addLowResGrain(ctx, 512, 320, 0.045);
  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 4;
  return tex;
}

export function createConcreteWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Muted institutional basement plaster / painted cinderblock
  ctx.fillStyle = '#2d312c';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(18, 20, 18, 0.42)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();

    const offset = row % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }

  addLowResGrain(ctx, 256, 256, 0.07);
  return finalizeTexture(canvas, true);
}

export function createBasementTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1f221f';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const checker = ((x + y) / 64) % 2 === 0;
      ctx.fillStyle = checker ? '#232723' : '#1c201d';
      ctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }

  addLowResGrain(ctx, 256, 256, 0.06);
  return finalizeTexture(canvas, true);
}

export function createPadlockBodyTexture(
  variant: 'brass' | 'iron' = 'brass'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const isBrass = variant === 'brass';

  // Tarnished Antique Brass vs. Blackened Forged Iron base
  ctx.fillStyle = isBrass ? '#78653c' : '#2d3135';
  ctx.fillRect(0, 0, 128, 128);

  // Brushed horizontal metal streaks
  for (let y = 0; y < 128; y += 2) {
    ctx.fillStyle =
      y % 4 === 0
        ? 'rgba(10, 10, 10, 0.22)'
        : isBrass
        ? 'rgba(224, 198, 136, 0.09)'
        : 'rgba(180, 192, 204, 0.07)';
    ctx.fillRect(0, y, 128, 1);
  }

  // Dark oil grime along edges and corners
  const edgeGrad = ctx.createRadialGradient(64, 64, 20, 64, 64, 82);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, 'rgba(8, 8, 8, 0.58)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle edge-wear scratches
  ctx.strokeStyle = isBrass
    ? 'rgba(218, 202, 162, 0.26)'
    : 'rgba(176, 188, 198, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(12, 18);
  ctx.lineTo(36, 20);
  ctx.moveTo(88, 108);
  ctx.lineTo(114, 104);
  ctx.stroke();

  // Subtle etched triangular alignment notches (▸ / ◂) beside active dial row
  ctx.fillStyle = isBrass ? '#261e10' : '#101214';
  ctx.beginPath();
  ctx.moveTo(10, 56);
  ctx.lineTo(22, 64);
  ctx.lineTo(10, 72);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(118, 56);
  ctx.lineTo(106, 64);
  ctx.lineTo(118, 72);
  ctx.closePath();
  ctx.fill();

  addLowResGrain(ctx, 128, 128, 0.08);
  return finalizeTexture(canvas, true);
}

export function createSteelHaspTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Dark institutional brushed steel
  ctx.fillStyle = '#333934';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle =
      y % 6 === 0 ? 'rgba(10, 12, 10, 0.24)' : 'rgba(180, 190, 180, 0.06)';
    ctx.fillRect(0, y, 128, 1);
  }

  // Subtle rust/grime speckles around edges
  ctx.fillStyle = 'rgba(72, 42, 24, 0.35)';
  for (let i = 0; i < 24; i++) {
    const rx = (i * 37) % 120;
    const ry = (i * 53) % 120;
    ctx.fillRect(rx, ry, 4, 3);
  }

  addLowResGrain(ctx, 128, 128, 0.08);
  return finalizeTexture(canvas, true);
}

export function createDialWheelTexture(
  variant: 'brass' | 'iron' = 'brass'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const isBrass = variant === 'brass';

  ctx.fillStyle = isBrass ? '#2c2418' : '#1e2124';
  ctx.fillRect(0, 0, 512, 64);

  ctx.fillStyle = isBrass ? '#6b5936' : '#3a4046';
  ctx.fillRect(0, 0, 512, 9);
  ctx.fillRect(0, 55, 512, 9);

  const stripW = 512 / 10;
  for (let k = 0; k < 10; k++) {
    const x0 = k * stripW;
    ctx.fillStyle = isBrass
      ? k % 2 === 0
        ? '#2a2115'
        : '#32281a'
      : k % 2 === 0
      ? '#1b1e21'
      : '#22262a';
    ctx.fillRect(x0 + 2, 10, stripW - 4, 44);

    // Dark grime inside vertical facet grooves
    ctx.strokeStyle = '#0b0c0d';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 + 1, 9, stripW - 2, 46);

    // Knurl ridges along top & bottom edges
    ctx.fillStyle = isBrass ? '#2b2212' : '#16191c';
    for (let tx = x0 + 3; tx < x0 + stripW - 3; tx += 5) {
      ctx.fillRect(tx, 1, 2, 7);
      ctx.fillRect(tx, 56, 2, 7);
    }

    ctx.fillStyle = isBrass ? '#f0e6ce' : '#e4ecef';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(k), x0 + stripW * 0.5, 34);
  }

  addLowResGrain(ctx, 512, 64, 0.06);
  return finalizeTexture(canvas, true);
}

export function createCassetteLabelTexture(opts?: {
  lang?: Language;
  code?: string;
  title?: string;
  accent?: string;
  subtitle?: string;
}): THREE.CanvasTexture {
  const lang = opts?.lang ?? 'zh';
  const accent = opts?.accent ?? '#b35c44';
  const code = opts?.code ?? (lang === 'zh' ? '私人录音' : 'PERSONAL');
  const title = opts?.title ?? (lang === 'zh' ? '抽屉留存磁带' : 'Drawer Voice Tape');
  const subtitle = opts?.subtitle ?? (lang === 'zh' ? 'A 面 · 2583' : 'SIDE A · 2583');

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(0, 0, 512, 256);

  // Colored top header band (sits cleanly above dark spool window)
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 56);

  ctx.fillStyle = '#f6efe2';
  ctx.font = lang === 'zh' ? 'bold 30px serif' : 'bold 26px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 22, 29);

  // Title on upper label strip strictly ABOVE the center tape-window cutout
  ctx.fillStyle = '#1c1a16';
  ctx.font = lang === 'zh' ? 'bold 26px serif' : 'bold 22px monospace';
  ctx.fillText(title, 22, 86, 468);

  // Thin ruled line above & below the central window zone (y = 112..196 kept clear for window!)
  ctx.strokeStyle = '#9b8f7a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 108);
  ctx.lineTo(490, 108);
  ctx.moveTo(22, 202);
  ctx.lineTo(490, 202);
  ctx.stroke();

  // Bottom strip below tape window
  ctx.fillStyle = '#4e463b';
  ctx.font = lang === 'zh' ? '22px serif' : '20px monospace';
  ctx.fillText(subtitle, 22, 229);

  addLowResGrain(ctx, 512, 256, 0.045);
  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 4;
  return tex;
}

export function createStampFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7c2529';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#ebd7cf';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 112, 112);

  ctx.fillStyle = '#f4e8e2';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('APPROVED', 64, 46);
  ctx.font = 'bold 12px monospace';
  ctx.fillText('TCD DEPT 302', 64, 74);
  ctx.fillText('ARCHIVAL', 64, 96);

  addLowResGrain(ctx, 128, 128, 0.06);
  return finalizeTexture(canvas, true);
}

export function createMemoSlipTexture(code: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(0, 0, 192, 256);

  ctx.fillStyle = '#2c3832';
  ctx.fillRect(0, 0, 192, 36);

  ctx.fillStyle = '#e8e2d5';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`FORM ${code}`, 12, 24);

  ctx.fillStyle = '#24201a';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(subtitle, 12, 60);

  ctx.strokeStyle = '#8b806d';
  ctx.lineWidth = 1.5;
  for (let y = 84; y <= 216; y += 22) {
    ctx.beginPath();
    ctx.moveTo(12, y);
    ctx.lineTo(180, y);
    ctx.stroke();
  }

  addLowResGrain(ctx, 192, 256, 0.05);
  return finalizeTexture(canvas, true);
}

/* ============================================================================
   CHAPTER 01 HIGH-RES TRUE 3D ARCHIVAL TEXTURES & COMPOSITORS
   ============================================================================ */

export function createDeskMatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Institutional dark forest-green leather archival blotter
  const grad = ctx.createRadialGradient(220, 210, 30, 256, 256, 360);
  grad.addColorStop(0, '#223128');
  grad.addColorStop(0.65, '#19241e');
  grad.addColorStop(1, '#111814');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle leather pebble texture
  for (let i = 0; i < 4200; i++) {
    const x = (i * 197) % 512;
    const y = (i * 311 + Math.floor(i / 512) * 17) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle blind-tooled antique gold/brass stitched border
  ctx.strokeStyle = 'rgba(176, 154, 102, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 484, 484);

  ctx.strokeStyle = 'rgba(176, 154, 102, 0.14)';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(20, 20, 472, 472);
  ctx.setLineDash([]);

  addLowResGrain(ctx, 512, 512, 0.035);
  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 4;
  return tex;
}

export function createBiscuitPackTexture(lang: Language): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  // Waxed parchment wrapper base
  ctx.fillStyle = '#dec99d';
  ctx.fillRect(0, 0, 512, 360);

  // Crimped end bands
  ctx.fillStyle = '#c5ae80';
  ctx.fillRect(0, 0, 38, 360);
  ctx.fillRect(474, 0, 38, 360);
  ctx.strokeStyle = 'rgba(84, 66, 38, 0.45)';
  ctx.lineWidth = 2;
  for (let y = 10; y < 355; y += 14) {
    ctx.beginPath();
    ctx.moveTo(4, y);
    ctx.lineTo(36, y);
    ctx.moveTo(476, y);
    ctx.lineTo(508, y);
    ctx.stroke();
  }

  // Deep navy horizontal brand stripe
  ctx.fillStyle = '#25394f';
  ctx.fillRect(42, 42, 428, 96);
  ctx.strokeStyle = '#c9b17b';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, 416, 84);

  // Brand name
  ctx.fillStyle = '#f2ead8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = lang === 'zh' ? 'bold 42px serif' : 'bold 34px serif';
  ctx.fillText(lang === 'zh' ? '「小芦苇」饼干' : 'LITTLE REED', 256, 90);

  // Reed stalk emblem
  ctx.strokeStyle = '#6f532c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 232);
  ctx.quadraticCurveTo(252, 186, 266, 158);
  ctx.moveTo(256, 232);
  ctx.quadraticCurveTo(234, 196, 218, 174);
  ctx.moveTo(256, 232);
  ctx.quadraticCurveTo(276, 198, 294, 178);
  ctx.stroke();

  // Subtitle
  ctx.fillStyle = '#2b241c';
  ctx.font = lang === 'zh' ? 'bold 30px serif' : 'bold 26px monospace';
  ctx.fillText(lang === 'zh' ? '原味粗粮茶饼' : 'OAT TEA BISCUITS', 256, 282);

  ctx.fillStyle = '#6b5c44';
  ctx.font = lang === 'zh' ? '18px serif' : '16px monospace';
  ctx.fillText(lang === 'zh' ? '后勤配给科监制' : 'COMMISSARY SUPPLY', 256, 322);

  addLowResGrain(ctx, 512, 360, 0.045);
  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 6;
  return tex;
}

export function createArthurNoteTexture(lang: Language): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm canary sticky note paper
  ctx.fillStyle = '#efe092';
  ctx.fillRect(0, 0, 512, 512);

  // Slightly darker adhesive top strip
  ctx.fillStyle = 'rgba(182, 158, 72, 0.34)';
  ctx.fillRect(0, 0, 512, 62);

  // Subtle horizontal notebook rulings
  ctx.strokeStyle = 'rgba(130, 114, 62, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 112; y <= 460; y += 56) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(484, y);
    ctx.stroke();
  }

  // Handwritten dark navy ballpoint note
  ctx.fillStyle = '#1b2740';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const note = getCampaignScript(lang).stage1.arthurStickyNote;
  ctx.font = 'bold 40px serif';
  ctx.fillText(note.header, 26, 10, 460);
  ctx.font = 'bold 28px serif';
  ctx.fillText(note.date, 26, 72, 460);

  const bodyTop = 114;
  const paragraphGap = 9;
  let fontSize = lang === 'zh' ? 32 : 30;
  const wrapParagraphs = () => {
    ctx.font = fontSize + 'px serif';
    return note.lines.map((paragraph) => wrapCanvasText(ctx, paragraph, 460, lang === 'en'));
  };
  let paragraphs = wrapParagraphs();
  while (paragraphs.flat().length * (fontSize + 5) + (paragraphs.length - 1) * paragraphGap > 490 - bodyTop) {
    fontSize -= 1;
    paragraphs = wrapParagraphs();
  }
  let y = bodyTop;
  for (const paragraph of paragraphs) {
    for (const line of paragraph) {
      ctx.fillText(line, 26, y);
      y += fontSize + 5;
    }
    y += paragraphGap;
  }

  addLowResGrain(ctx, 512, 512, 0.04);
  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 8;
  return tex;
}

export function drawChiselStrokePath(
  ctx: CanvasRenderingContext2D,
  strokes: RedactionStroke[],
  livePoints?: RedactionStroke['points'] | null
) {
  const all = livePoints?.length
    ? [...strokes, { id: '_live', points: livePoints, width: 20 }]
    : strokes;
  const angle = -Math.PI / 12;
  const axisX = -Math.sin(angle);
  const axisY = Math.cos(angle);

  ctx.fillStyle = 'rgba(16, 14, 12, 0.95)';
  for (const stroke of all) {
    const points = stroke.points;
    if (!points.length) continue;
    const first = points[0];
    const last = points[points.length - 1];
    const half = points.length === 1 ? 7 : Math.max(1, stroke.width || 20) / 2;
    const nx = axisX * half;
    const ny = axisY * half;

    ctx.beginPath();
    const cap = ({ x, y }: RedactionStroke['points'][number]) => {
      ctx.moveTo(x + nx, y + ny);
      ctx.ellipse(x, y, half, 2.6, angle + Math.PI / 2, 0, 2 * Math.PI);
    };
    const connect = (from: typeof first, to: typeof first) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.001) return;
      const normalX = -dy / distance;
      const normalY = dx / distance;
      const major = half * (normalX * axisX + normalY * axisY);
      const minor = 2.6 * (-normalX * axisY + normalY * axisX);
      const support = Math.hypot(major, minor);
      const offsetX = (axisX * half * major - axisY * 2.6 * minor) / support;
      const offsetY = (axisY * half * major + axisX * 2.6 * minor) / support;
      ctx.moveTo(from.x - offsetX, from.y - offsetY);
      ctx.lineTo(to.x - offsetX, to.y - offsetY);
      ctx.lineTo(to.x + offsetX, to.y + offsetY);
      ctx.lineTo(from.x + offsetX, from.y + offsetY);
      ctx.closePath();
    };

    cap(first);
    let previous = first;
    for (let i = 1; i < points.length - 1; i++) {
      const point = points[i];
      const next = points[i + 1];
      const start = { x: (points[i - 1].x + point.x) / 2, y: (points[i - 1].y + point.y) / 2 };
      const end = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };
      connect(previous, start);
      previous = start;
      for (const t of [1 / 3, 2 / 3, 1]) {
        const u = 1 - t;
        const sample = {
          x: u * u * start.x + 2 * u * t * point.x + t * t * end.x,
          y: u * u * start.y + 2 * u * t * point.y + t * t * end.y,
        };
        connect(previous, sample);
        previous = sample;
      }
    }
    if (points.length > 1) {
      connect(previous, last);
      cap(last);
    }
    ctx.fill();
  }
}

export function createFolderTabTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ddc58b';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#776242';
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, 118, 54);
  ctx.fillStyle = '#2a2720';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

/**
 * Renders a crisp 1024x1360 Chapter 01 official filing ledger dossier onto a canvas.
 * Logical coordinates match DOSSIER_W x DOSSIER_H (280x372) so UV-mapped redaction
 * strokes align 1:1 with evaluateDossierSubmission regions.
 */
export function renderCh01DossierCanvas(
  canvas: HTMLCanvasElement,
  spec: DeskDossierSpec,
  lang: Language,
  strokes: RedactionStroke[],
  status: 'pending' | 'processing' | 'approved',
  livePoints?: Array<{ x: number; y: number }> | null
): void {
  const W = 1024;
  const H = 1360;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d')!;
  const sx = W / DOSSIER_W;
  const sy = H / DOSSIER_H;

  ctx.save();
  ctx.scale(sx, sy);

  // Clean archival ledger cardstock (cool cream ivory, clearly distinct from newsprint)
  ctx.fillStyle = '#e2dac5';
  ctx.fillRect(0, 0, DOSSIER_W, DOSSIER_H);

  // Subtle left binder margin & two punched holes
  ctx.strokeStyle = 'rgba(138, 60, 56, 0.38)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(14, DOSSIER_H);
  ctx.stroke();

  ctx.fillStyle = '#2a2621';
  [104, 268].forEach((py) => {
    ctx.beginPath();
    ctx.arc(7, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bfb49d';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  });

  // Outer double border
  ctx.strokeStyle = '#332d26';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(18, 12, DOSSIER_W - 28, DOSSIER_H - 24);
  ctx.strokeStyle = '#998e7a';
  ctx.lineWidth = 0.6;
  ctx.strokeRect(20.5, 14.5, DOSSIER_W - 33, DOSSIER_H - 29);

  // Top Header Row: Form Code Badge & Stamp Box
  ctx.fillStyle = '#1c1a17';
  ctx.font = lang === 'zh' ? 'bold 12px serif' : 'bold 11px monospace';
  const codeWidth = Math.min(154, Math.max(74, Math.ceil(ctx.measureText(spec.code).width) + 12));
  ctx.fillRect(24, 20, codeWidth, 20);
  ctx.fillStyle = '#f2ede0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.code, 24 + codeWidth / 2, 30.5, codeWidth - 8);

  // Institutional Stamp Box (top right)
  ctx.save();
  ctx.translate(226, 30);
  ctx.rotate(-0.04);
  ctx.strokeStyle = '#7d2428';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(-32, -9.5, 64, 19);
  ctx.fillStyle = '#7d2428';
  ctx.font = lang === 'zh' ? 'bold 9.5px serif' : 'bold 8.5px monospace';
  ctx.fillText(lang === 'zh' ? spec.stampZh : spec.stampEn, 0, 0.5, 58);
  ctx.restore();

  // Document Title
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#141210';
  ctx.font = lang === 'zh' ? 'bold 18px serif' : 'bold 17px serif';
  ctx.fillText(lang === 'zh' ? spec.titleZh : spec.titleEn, 24, 48, DOSSIER_W - 44);

  // Department & Date Submeta
  ctx.fillStyle = '#4e473d';
  ctx.font = lang === 'zh' ? '11.5px serif' : '10px monospace';
  ctx.fillText(lang === 'zh' ? spec.departmentZh : spec.departmentEn, 24, 70, 152);
  ctx.textAlign = 'right';
  ctx.fillText(lang === 'zh' ? spec.dateZh : spec.dateEn, DOSSIER_W - 18, 70, 88);

  // Divider Rule
  ctx.strokeStyle = '#221f1a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(22, 86);
  ctx.lineTo(DOSSIER_W - 16, 86);
  ctx.stroke();

  // Column Headings
  ctx.fillStyle = '#e4dcc9';
  ctx.fillRect(22, 92, DOSSIER_W - 38, 18);
  ctx.strokeStyle = '#5e5547';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(22, 92, DOSSIER_W - 38, 18);
  ctx.fillStyle = '#2d2822';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = lang === 'zh' ? 'bold 12px serif' : 'bold 11px monospace';
  ctx.fillText(lang === 'zh' ? '核查项目' : 'ITEM', 27, 101);
  ctx.fillText(lang === 'zh' ? '登记记录' : 'RECORDED ENTRY', 102, 101);

  // Exact row layout aligned to requiredRegions / safeRegions / discretionaryRegions
  // d101 & d103: 3 rows at y = 124, 174, 224 (h = 40)
  // d102: 4 rows at y = 124 (h=40), 172 (h=36), 218 (h=36), 266 (h=56 discretionary)
  const isFourRow = spec.lines.length >= 4;
  const stageOneRows = isFourRow
    ? [
        { y: 124, h: 40 },
        { y: 172, h: 36 },
        { y: 218, h: 36 },
        { y: 266, h: 56 },
      ]
    : [
        { y: 124, h: 40 },
        { y: 174, h: 40 },
        { y: 224, h: 40 },
      ];

  spec.lines.forEach((line, idx) => {
    const geom = (spec.campaignRows ?? stageOneRows)[idx] ?? { y: 124 + idx * 48, h: 40 };
    const isDisc = Boolean(line.isDiscretionary);

    // Subtle alternating row shading or handwritten note tint
    ctx.fillStyle = isDisc
      ? 'rgba(232, 222, 194, 0.7)'
      : idx % 2 === 0
      ? 'rgba(255, 255, 255, 0.35)'
      : 'rgba(218, 210, 190, 0.28)';
    ctx.fillRect(22, geom.y, DOSSIER_W - 38, geom.h);

    ctx.strokeStyle = isDisc ? '#7e6c52' : '#7a705e';
    ctx.lineWidth = isDisc ? 1.0 : 0.8;
    if (isDisc) ctx.setLineDash([3, 2]);
    ctx.strokeRect(22, geom.y, DOSSIER_W - 38, geom.h);
    ctx.setLineDash([]);

    if (!isDisc) {
      // Vertical divider between label & value
      ctx.beginPath();
      ctx.moveTo(96, geom.y);
      ctx.lineTo(96, geom.y + geom.h);
      ctx.stroke();

      ctx.fillStyle = '#3a342c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = lang === 'zh' ? 'bold 12.5px serif' : 'bold 11px monospace';
      const labelLines = wrapCanvasText(
        ctx,
        lang === 'zh' ? line.labelZh : line.labelEn,
        66,
        lang === 'en'
      );
      const labelLineHeight = Math.min(13, (geom.h - 4) / labelLines.length);
      const lStart = geom.y + geom.h * 0.5 - ((labelLines.length - 1) * labelLineHeight) * 0.5;
      labelLines.forEach((ln, li) => ctx.fillText(ln, 26, lStart + li * labelLineHeight, 66));

      ctx.fillStyle = '#12100e';
      const value = lang === 'zh' ? line.valueZh : line.valueEn;
      const valueWidth = DOSSIER_W - 122;
      const fontFamily = lang === 'zh' ? 'serif' : 'monospace';
      let fontSize = lang === 'zh' ? 14 : 12.5;
      ctx.font = `bold ${fontSize}px ${fontFamily}`;
      let valLines = wrapCanvasText(ctx, value, valueWidth, lang === 'en');
      while (valLines.length * (fontSize + 1.1) > geom.h - 4 && fontSize > 8) {
        fontSize -= 0.5;
        ctx.font = `bold ${fontSize}px ${fontFamily}`;
        valLines = wrapCanvasText(ctx, value, valueWidth, lang === 'en');
      }
      const lineHeight = fontSize + 1.1;
      const vStart = geom.y + geom.h * 0.5 - ((valLines.length - 1) * lineHeight) * 0.5;
      valLines.forEach((ln, vi) => ctx.fillText(ln, 102, vStart + vi * lineHeight, valueWidth));
    } else {
      // Discretionary coworker handwritten remark block
      ctx.fillStyle = '#25395c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = lang === 'zh' ? 'bold 10px serif' : 'italic bold 10px serif';
      ctx.fillText(lang === 'zh' ? line.labelZh : line.labelEn, 27, geom.y + 5);

      ctx.font = lang === 'zh' ? '11px serif' : 'italic 10.5px serif';
      const noteLines = wrapCanvasText(
        ctx,
        lang === 'zh' ? line.valueZh : line.valueEn,
        DOSSIER_W - 48,
        lang === 'en'
      );
      noteLines.slice(0, 3).forEach((ln, ni) => {
        ctx.fillText(ln, 27, geom.y + 18 + ni * 12);
      });
    }
  });

  // Footer
  ctx.strokeStyle = '#9c907b';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(22, 336);
  ctx.lineTo(DOSSIER_W - 16, 336);
  ctx.stroke();

  ctx.fillStyle = '#5c5448';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = lang === 'zh' ? '10px serif' : '9px monospace';
  const footnote = lang === 'zh' ? spec.footnoteZh : spec.footnoteEn;
  wrapCanvasText(ctx, footnote, DOSSIER_W - 44, lang === 'en').forEach((line, index) => {
    ctx.fillText(line, 24, 344 + index * 10, DOSSIER_W - 44);
  });

  // Redaction Chisel-Tip Ink Strokes (exact 280x372 logical coords!)
  drawChiselStrokePath(ctx, strokes, livePoints);

  // Official Green/Amber APPROVED Rubber Stamp if Approved
  if (status === 'approved') {
    ctx.save();
    ctx.translate(192, 294);
    ctx.rotate(-0.18);
    ctx.fillStyle = 'rgba(242, 237, 224, 0.78)';
    ctx.fillRect(-52, -20, 104, 40);
    ctx.strokeStyle = '#24663c';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-52, -20, 104, 40);
    ctx.lineWidth = 1;
    ctx.strokeRect(-48, -16, 96, 32);
    ctx.fillStyle = '#1f5e36';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = lang === 'zh' ? 'bold 16px serif' : 'bold 14px monospace';
    ctx.fillText(lang === 'zh' ? '已核准' : 'APPROVED', 0, -2);
    ctx.font = 'bold 7.5px monospace';
    ctx.fillStyle = '#825c1c';
    ctx.fillText('2583.11.13 · +2 CR', 0, 11);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders a crisp 1024x1360 vintage newspaper / mimeograph bulletin (ref101, ref102).
 * Visually distinct warm newsprint palette, double-ruled masthead, 2-column body.
 */
export function renderCh01ReferenceCanvas(
  canvas: HTMLCanvasElement,
  refSpec: Ch01ReferenceSpec,
  lang: Language
): void {
  const W = 1024;
  const H = 1360;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d')!;

  // Aged matte newsprint stock (noticeably warmer/greyer than white ledger forms)
  ctx.fillStyle = '#dbd2ba';
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal newsprint pulp bands
  for (let y = 0; y < H; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(92, 80, 62, 0.035)' : 'rgba(255, 250, 238, 0.03)';
    ctx.fillRect(0, y, W, 3);
  }

  // Masthead Double Rules
  ctx.fillStyle = '#1d1b18';
  ctx.fillRect(48, 46, W - 96, 10);
  ctx.fillRect(48, 62, W - 96, 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#161412';
  ctx.font = lang === 'zh' ? 'bold 54px serif' : 'bold 48px serif';
  ctx.fillText(lang === 'zh' ? refSpec.mastheadZh : refSpec.mastheadEn, W / 2, 118, W - 110);

  ctx.fillStyle = '#474036';
  ctx.font = lang === 'zh' ? 'bold 29px serif' : 'bold 26px monospace';
  ctx.fillText(lang === 'zh' ? refSpec.issueZh : refSpec.issueEn, W / 2, 168);

  ctx.fillStyle = '#1d1b18';
  ctx.fillRect(48, 194, W - 96, 4);
  ctx.fillRect(48, 204, W - 96, 2);

  // Bold Newspaper Headline
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#141210';
  ctx.font = lang === 'zh' ? 'bold 50px serif' : 'bold 48px serif';
  const headLines = wrapCanvasText(
    ctx,
    lang === 'zh' ? refSpec.headlineZh : refSpec.headlineEn,
    W - 104,
    lang === 'en'
  );
  let y = 230;
  headLines.forEach((ln) => {
    ctx.fillText(ln, 52, y);
    y += 58;
  });

  // Subhead
  y += 8;
  ctx.fillStyle = '#2c2821';
  ctx.font = lang === 'zh' ? '34px serif' : 'italic 32px serif';
  const subLines = wrapCanvasText(
    ctx,
    lang === 'zh' ? refSpec.subheadZh : refSpec.subheadEn,
    W - 104,
    lang === 'en'
  );
  subLines.forEach((ln) => {
    ctx.fillText(ln, 52, y);
    y += 42;
  });

  // Hairline divider
  y += 14;
  ctx.strokeStyle = '#6b6252';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, y);
  ctx.lineTo(W - 52, y);
  ctx.stroke();

  // Two-Column Newspaper Copy
  const colTop = y + 26;
  const colW = (W - 144) / 2;
  const cols = lang === 'zh' ? refSpec.columnsZh : refSpec.columnsEn;

  ctx.fillStyle = '#1f1c18';
  ctx.font = lang === 'zh' ? '39px serif' : '36px serif';
  let maxColY = colTop;

  cols.forEach((colText, cIdx) => {
    const cx = cIdx === 0 ? 52 : 52 + colW + 40;
    let cy = colTop;
    const cLines = wrapCanvasText(ctx, colText, colW, lang === 'en');
    cLines.forEach((ln) => {
      ctx.fillText(ln, cx, cy);
      cy += 47;
    });
    if (cy > maxColY) maxColY = cy;
  });

  // Center vertical column rule
  ctx.strokeStyle = '#857b6a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2, colTop);
  ctx.lineTo(W / 2, maxColY);
  ctx.stroke();

  // Official Summary Inset Box at Bottom (high contrast for easy cross-check)
  const boxY = Math.max(maxColY + 42, 860);
  const boxH = H - boxY - 64;
  ctx.fillStyle = '#ebe4d2';
  ctx.fillRect(56, boxY, W - 112, boxH);
  ctx.strokeStyle = '#1c1916';
  ctx.lineWidth = 5;
  ctx.strokeRect(56, boxY, W - 112, boxH);

  // Box Header Bar
  ctx.fillStyle = '#24211c';
  ctx.fillRect(56, boxY, W - 112, 62);
  ctx.fillStyle = '#f2ead8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = lang === 'zh' ? 'bold 34px serif' : 'bold 32px monospace';
  ctx.fillText(lang === 'zh' ? refSpec.boxTitleZh : refSpec.boxTitleEn, W / 2, boxY + 32);

  // Summary Rows
  const rowCount = Math.max(1, refSpec.boxRows.length);
  const rowStart = boxY + 74;
  const rowH = Math.min(92, (boxH - 86) / rowCount);
  refSpec.boxRows.forEach((r, idx) => {
    const ry = rowStart + idx * rowH;
    if (idx > 0) {
      ctx.strokeStyle = '#a89d86';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(84, ry);
      ctx.lineTo(W - 84, ry);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3d362d';
    ctx.font = lang === 'zh' ? 'bold 40px serif' : 'bold 36px monospace';
    ctx.fillText(lang === 'zh' ? r.labelZh : r.labelEn, 88, ry + rowH * 0.5, 400);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#751e22';
    ctx.font = lang === 'zh' ? 'bold 43px serif' : 'bold 39px monospace';
    ctx.fillText(lang === 'zh' ? r.valZh : r.valEn, W - 88, ry + rowH * 0.5, 406);
  });

  addLowResGrain(ctx, W, H, 0.04);
}

export const TAG_CARD_CATEGORIES: CorrectionTagCategory[] = [
  'figures',
  'dates',
  'personnel',
  'events',
  'images',
  'other',
];

/**
 * Exact normalized (0..1) image-space boxes (top-down y) for UV hit-testing the 6 checkboxes on a 3D tag card.
 */
export const TAG_CARD_CHECKBOX_REGIONS: Array<{
  cat: CorrectionTagCategory;
  uMin: number;
  uMax: number;
  vTopMin: number; // 0 = top of card, 1 = bottom of card (= 1 - uv.y)
  vTopMax: number;
}> = TAG_CARD_CATEGORIES.map((cat, idx) => {
  const col = idx % 2;
  const row = Math.floor(idx / 2);
  const uMin = col === 0 ? 0.05 : 0.51;
  const uMax = col === 0 ? 0.49 : 0.95;
  const vTopMin = 0.27 + row * 0.23;
  const vTopMax = vTopMin + 0.21;
  return { cat, uMin, uMax, vTopMin, vTopMax };
});

export function renderTagCardCanvas(
  canvas: HTMLCanvasElement,
  categories: CorrectionTagCategory[],
  lang: Language,
  attachedCode: string | null,
  hoveredCategory: CorrectionTagCategory | null = null,
  clipReady = false
): void {
  const W = 512;
  const H = 340;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d')!;

  // Heavy cream manila index cardstock
  ctx.fillStyle = '#e2dac5';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#474036';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  // Top Header Strip
  ctx.fillStyle = clipReady ? '#3c5944' : attachedCode ? '#2c3d32' : '#35312b';
  ctx.fillRect(10, 10, W - 20, 66);

  ctx.fillStyle = '#f2ead8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = lang === 'zh' ? 'bold 28px serif' : 'bold 24px monospace';
  const headerTxt = attachedCode
    ? lang === 'zh'
      ? `更正卡 · ${attachedCode}`
      : `TAG · ${attachedCode}`
    : lang === 'zh'
    ? '更正分类卡'
    : 'CORRECTION TAG';
  ctx.fillText(headerTxt, 26, 44);

  // Brass eyelet punch circle on top-right
  ctx.fillStyle = '#1b1a18';
  ctx.beginPath();
  ctx.arc(W - 42, 43, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = clipReady ? '#8ab291' : '#c4a65a';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 2x3 Category Checkbox Grid matching TAG_CARD_CHECKBOX_REGIONS
  TAG_CARD_CHECKBOX_REGIONS.forEach(({ cat, uMin, uMax, vTopMin, vTopMax }) => {
    const x = uMin * W;
    const y = vTopMin * H;
    const bw = (uMax - uMin) * W;
    const bh = (vTopMax - vTopMin) * H;
    const checked = categories.includes(cat);
    const hovered = cat === hoveredCategory;

    ctx.fillStyle = hovered ? '#f7ebd2' : checked ? '#dfd2b4' : '#f5efe0';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = hovered ? '#9e2a2b' : checked ? '#7c2226' : '#736958';
    ctx.lineWidth = checked || hovered ? 3.5 : 2;
    ctx.strokeRect(x, y, bw, bh);

    // Checkbox square
    const boxSize = 36;
    const bx = x + 14;
    const by = y + (bh - boxSize) * 0.5;
    ctx.fillStyle = '#fcf9f0';
    ctx.fillRect(bx, by, boxSize, boxSize);
    ctx.strokeStyle = '#24201a';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, boxSize, boxSize);

    if (checked) {
      // Bold hand-drawn crimson checkmark
      ctx.strokeStyle = '#8c1c22';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + 6, by + 18);
      ctx.lineTo(bx + 15, by + 29);
      ctx.lineTo(bx + 32, by + 7);
      ctx.stroke();
    }

    ctx.fillStyle = '#181512';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = lang === 'zh' ? 'bold 28px serif' : 'bold 23px monospace';
    ctx.fillText(TAG_CATEGORY_LABELS[cat][lang], bx + boxSize + 14, y + bh * 0.5 + 1);
  });

  addLowResGrain(ctx, W, H, 0.035);
}

export function renderFeedbackSlipCanvas(
  canvas: HTMLCanvasElement,
  slip: FeedbackSlip,
  lang: Language
): void {
  const W = 512;
  const H = 220;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d')!;

  const isHand = Boolean(slip.handwritten);
  const isApproved = slip.kind === 'approved';
  ctx.fillStyle = isApproved ? '#e5e8d4' : isHand ? '#f2ebd6' : '#efd9d5';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = isApproved ? '#496047' : isHand ? '#594e3f' : '#852b30';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, W - 12, H - 12);

  // Header strip
  ctx.fillStyle = isApproved ? '#496047' : isHand ? '#2a2620' : '#7a2228';
  ctx.fillRect(10, 10, W - 20, isApproved ? 10 : 42);
  if (!isApproved) {
    ctx.fillStyle = '#f5efe2';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = lang === 'zh' ? 'bold 22px serif' : 'bold 19px monospace';
    ctx.fillText(
      isHand
        ? lang === 'zh'
          ? '退回附签'
          : 'RETURN MEMO'
        : lang === 'zh'
        ? '复核退件单'
        : 'AUDIT RETURN SLIP',
      22,
      31
    );
  }

  // Main message
  ctx.fillStyle = isApproved ? '#2b422b' : isHand ? '#7a161c' : '#1f1817';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = isHand
    ? lang === 'zh'
      ? 'bold 34px serif'
      : 'italic bold 30px serif'
    : lang === 'zh'
    ? 'bold 25px serif'
    : 'bold 22px monospace';
  const mainText = lang === 'zh' ? slip.textZh : slip.textEn;
  if (isApproved && mainText.length <= 48) {
    ctx.font = lang === 'zh' ? 'bold 33px serif' : 'bold 28px monospace';
  }
  const lines = wrapCanvasText(ctx, mainText, W - 48);
  let y = isApproved ? Math.max(34, 105 - lines.length * 19) : 68;
  lines.slice(0, 3).forEach((ln) => {
    ctx.fillText(ln, 24, y);
    y += isHand ? 42 : 34;
  });

  // Surveillance / escalation footnote if present
  const note = lang === 'zh' ? slip.surveillanceNoteZh : slip.surveillanceNoteEn;
  if (note) {
    ctx.fillStyle = '#6e1920';
    ctx.font = lang === 'zh' ? 'bold 19px serif' : 'bold 16px monospace';
    ctx.fillText(note, 24, H - 40, W - 48);
  }

  addLowResGrain(ctx, W, H, 0.04);
}

/* ============================================================================
   REAL FAMILY PHOTOGRAPH COMPOSITOR (1024x820):
   - Real family_2582.png + vintage white border + `302-47` micro-print
   - Protagonist: glossy black paint strokes ONLY over eyes & mouth
   - Wife & Daughter: dynamic gaze/cursor-evading blur mask (NO black ink)
   ============================================================================ */

export const FAMILY_PHOTO_W = 1024;
export const FAMILY_PHOTO_H = 820;
const PHOTO_FRAME_X = 48;
const PHOTO_FRAME_Y = 44;
const PHOTO_FRAME_W = 928;
const PHOTO_FRAME_H = 696;

export function createBlurredPhotoOffscreen(img: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = PHOTO_FRAME_W;
  off.height = PHOTO_FRAME_H;
  const ctx = off.getContext('2d')!;

  // Multi-pass downscale + CSS blur for reliable smooth facial obscuring across all browsers
  const small = document.createElement('canvas');
  small.width = Math.round(PHOTO_FRAME_W / 12);
  small.height = Math.round(PHOTO_FRAME_H / 12);
  const sCtx = small.getContext('2d')!;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';
  sCtx.drawImage(img, 0, 0, small.width, small.height);

  ctx.save();
  try {
    ctx.filter = 'blur(8px)';
  } catch {
    // fallback still uses downscaled smooth pass
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, PHOTO_FRAME_W, PHOTO_FRAME_H);
  ctx.restore();
  return off;
}

export function compositeFamilyPhotoCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement | null,
  blurredOffscreen: HTMLCanvasElement | null,
  pointerNorm: { x: number; y: number; active: boolean },
  rapidSweepFactor: number,
  timeSec: number,
  spread = 0,
  peel = 0,
  anomalyActive = spread > 0
): void {
  if (canvas.width !== FAMILY_PHOTO_W || canvas.height !== FAMILY_PHOTO_H) {
    canvas.width = FAMILY_PHOTO_W;
    canvas.height = FAMILY_PHOTO_H;
  }
  const ctx = canvas.getContext('2d')!;

  // 1. Aged vintage white photographic border
  ctx.fillStyle = '#eae3d4';
  ctx.fillRect(0, 0, FAMILY_PHOTO_W, FAMILY_PHOTO_H);

  // Subtle paper border edge shading
  ctx.strokeStyle = '#c9bfaa';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, FAMILY_PHOTO_W - 4, FAMILY_PHOTO_H - 4);

  // Inner photo recess
  ctx.fillStyle = '#25221e';
  ctx.fillRect(PHOTO_FRAME_X - 2, PHOTO_FRAME_Y - 2, PHOTO_FRAME_W + 4, PHOTO_FRAME_H + 4);

  const cfg = VINTAGE_PHOTOS.family_2582;
  const anomalyOpacity = anomalyActive ? 1 - THREE.MathUtils.clamp(peel, 0, 1) : 0;

  if (img && img.complete && img.naturalWidth > 0) {
    // 2. Crisp original photograph (hair, clothes, living room, nose, jaw stay 100% natural)
    ctx.drawImage(img, PHOTO_FRAME_X, PHOTO_FRAME_Y, PHOTO_FRAME_W, PHOTO_FRAME_H);

    // 3. Wife & Daughter's Faces: dynamic gaze/cursor-evading blur mask (NO black ink)
    if (blurredOffscreen && anomalyOpacity > 0) {
      cfg.evadingFaces.forEach((face, idx) => {
        const baseCx = PHOTO_FRAME_X + face.cx * PHOTO_FRAME_W;
        const baseCy = PHOTO_FRAME_Y + face.cy * PHOTO_FRAME_H;
        const rx = face.rx * PHOTO_FRAME_W * (1 + spread * 0.12);
        const ry = face.ry * PHOTO_FRAME_H * (1 + spread * 0.12);

        // Compute evasion vector away from pointer/magnifier when hovering near the face
        let evadeX = Math.sin(timeSec * (1.35 + idx * 0.4) + idx * 2.1) * 3.5;
        let evadeY = Math.cos(timeSec * (1.1 + idx * 0.35) + idx) * 2.5;
        let proximity = 0;

        if (pointerNorm.active) {
          const px = PHOTO_FRAME_X + pointerNorm.x * PHOTO_FRAME_W;
          const py = PHOTO_FRAME_Y + pointerNorm.y * PHOTO_FRAME_H;
          const dx = baseCx - px;
          const dy = baseCy - py;
          const dist = Math.hypot(dx, dy);
          const influence = Math.max(0, 1 - dist / 240);
          proximity = influence;
          if (dist > 1) {
            evadeX += (dx / dist) * influence * 14;
            evadeY += (dy / dist) * influence * 11;
          }
        }

        // Clip softly to facial oval & draw shifted/swimming blurred region of real photo
        ctx.save();
        ctx.translate(baseCx + evadeX * 0.28, baseCy + evadeY * 0.28);
        ctx.rotate(face.rotRad ?? 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * (1.06 + proximity * 0.1), ry * (1.06 + proximity * 0.1), 0, 0, Math.PI * 2);
        ctx.clip();

        // Draw blurred face copy slightly offset so features refuse to resolve cleanly
        ctx.rotate(-(face.rotRad ?? 0));
        ctx.translate(-(baseCx + evadeX * 0.28), -(baseCy + evadeY * 0.28));
        const blurStrength = anomalyOpacity * (0.18 + spread * 0.25 + proximity * 0.14);
        ctx.globalAlpha = blurStrength;
        ctx.drawImage(
          blurredOffscreen,
          PHOTO_FRAME_X + evadeX * 0.55,
          PHOTO_FRAME_Y + evadeY * 0.55
        );
        ctx.globalAlpha = blurStrength * (0.35 + proximity * 0.4 + rapidSweepFactor * 0.18);
        ctx.drawImage(
          blurredOffscreen,
          PHOTO_FRAME_X - evadeX * 0.35,
          PHOTO_FRAME_Y + evadeY * 0.3
        );

        // Soft feathered edge veil matching vintage film tone (never opaque gray circles)
        const veil = ctx.createRadialGradient(
          baseCx + evadeX * 0.2,
          baseCy + evadeY * 0.2,
          rx * 0.25,
          baseCx,
          baseCy,
          Math.max(rx, ry) * 1.15
        );
        veil.addColorStop(0, `rgba(186, 174, 156, ${0.14 + proximity * 0.12})`);
        veil.addColorStop(1, 'rgba(186, 174, 156, 0)');
        ctx.fillStyle = veil;
        ctx.fillRect(baseCx - rx * 1.4, baseCy - ry * 1.4, rx * 2.8, ry * 2.8);

        ctx.restore();
      });
    }

    // 4. Protagonist's Face: glossy black paint/marker strokes covering ONLY eyes & mouth
    if (cfg.protagonistRedactions && anomalyOpacity > 0) {
      const rects = [
        { r: cfg.protagonistRedactions.leftEye, tilt: -0.07 },
        { r: cfg.protagonistRedactions.rightEye, tilt: 0.06 },
        { r: cfg.protagonistRedactions.mouth, tilt: -0.03 },
      ];

      rects.forEach(({ r, tilt }) => {
        const rx = PHOTO_FRAME_X + r.x * PHOTO_FRAME_W;
        const ry = PHOTO_FRAME_Y + r.y * PHOTO_FRAME_H;
        const rw = r.w * PHOTO_FRAME_W;
        const rh = r.h * PHOTO_FRAME_H;
        const cx = rx + rw * 0.5;
        const cy = ry + rh * 0.5;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.scale((1 + spread * 0.12) * anomalyOpacity, (1 + spread * 0.2) * (0.3 + anomalyOpacity * 0.7));

        // Thick hand-brushed black acrylic / permanent marker stroke
        ctx.fillStyle = '#0d0c0b';
        ctx.beginPath();
        ctx.roundRect(-rw * 0.56, -rh * 0.52, rw * 1.12, rh * 1.04, rh * 0.28);
        ctx.fill();

        // Organic slightly ragged second brush pass
        ctx.fillStyle = '#141312';
        ctx.beginPath();
        ctx.roundRect(-rw * 0.5, -rh * 0.6, rw * 1.02, rh * 0.92, rh * 0.24);
        ctx.fill();

        // Subtle glossy wet-acrylic / permanent-marker sheen highlight along upper edge
        const sheen = ctx.createLinearGradient(-rw * 0.45, -rh * 0.45, rw * 0.45, rh * 0.2);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
        sheen.addColorStop(0.4, 'rgba(220, 224, 232, 0.26)');
        sheen.addColorStop(0.62, 'rgba(255, 255, 255, 0.06)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheen;
        ctx.beginPath();
        ctx.roundRect(-rw * 0.46, -rh * 0.42, rw * 0.92, rh * 0.44, rh * 0.2);
        ctx.fill();

        ctx.restore();
      });
    }
  } else {
    // Warm placeholder tone while image loads asynchronously
    ctx.fillStyle = '#38332c';
    ctx.fillRect(PHOTO_FRAME_X, PHOTO_FRAME_Y, PHOTO_FRAME_W, PHOTO_FRAME_H);
  }

  // 5. Crisp archival micro-print `302-47` in lower-right white margin (magnifier clue!)
  ctx.fillStyle = '#3a342c';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('302-47', PHOTO_FRAME_X + PHOTO_FRAME_W - 6, FAMILY_PHOTO_H - 36);
}

export function createVuMeterScaleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Warm backlit analog VU amber parchment scale
  ctx.fillStyle = '#e5d4a6';
  ctx.fillRect(0, 0, 256, 128);

  // Arc ticks (-20 to +3 dB)
  const cx = 128;
  const cy = 126;
  const radius = 88;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const angle = Math.PI * (1.22 + t * 0.56);
    const isRed = i >= 7;
    ctx.strokeStyle = isRed ? '#9e1c22' : '#24201a';
    ctx.lineWidth = i % 2 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * (radius - 12), cy + Math.sin(angle) * (radius - 12));
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.stroke();
  }

  ctx.fillStyle = '#26221c';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VU', 128, 76);

  ctx.strokeStyle = '#3d3426';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);

  const tex = finalizeTexture(canvas, false);
  tex.anisotropy = 4;
  return tex;
}

export type OrganFinish = 'clean' | 'seep' | 'rot' | 'bloom';
export type OrganSurface = 'walnut' | 'blotter' | 'steel' | 'crt' | 'ceramic' | 'desk-panel';
type OrganMaps = { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };

export function organFinish(stage: ActStage, route?: 'neutral' | 'A' | 'B' | null): OrganFinish {
  if (stage === 2) return 'seep';
  if (stage < 3) return 'clean';
  return route === 'A' ? 'rot' : route === 'B' ? 'bloom' : 'clean';
}

// The tabletop height field and its painted fascia use the same fissure centerlines.
export const walnutFissures = [
  { start: 0.015, end: 0.96, y: 0.927, phase: 0.8, width: 0.010 },
  { start: 0.01, end: 0.30, y: 0.48, phase: 2.7, width: 0.020 },
  { start: 0.72, end: 0.99, y: 0.61, phase: 4.2, width: 0.022 },
  { start: 0.08, end: 0.94, y: 0.13, phase: 6.2, width: 0.013 },
];

export function walnutFissureY(u: number, seam: (typeof walnutFissures)[number]) {
  return seam.y + Math.sin(u * 17 + seam.phase) * 0.025
    + Math.sin(u * 51 + seam.phase * 3) * 0.012 + Math.cos(u * 119 + seam.phase) * 0.004;
}

const panelBayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function paintOrganPanel(
  ctx: CanvasRenderingContext2D,
  wet: CanvasRenderingContext2D,
  relief: CanvasRenderingContext2D,
  bloom: boolean,
  steel: boolean,
  variant: number,
  random: () => number,
  stroke: (target: CanvasRenderingContext2D, points: number[][], ink: string, width: number) => void,
) {
  const size = ctx.canvas.width;
  const recess = steel
    ? (variant === 1 ? { y: 117, half: 47 } : { y: 140, half: 20 })
    : { y: 64, half: 40 };
  const image = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
      const edgeShadow = 0.43 * Math.exp(-edge / 11) + 0.13 * Math.exp(-edge / 29);
      const insetShadow = variant ? 0.36 * Math.exp(
        -Math.max(0, Math.abs(x - 128) - recess.half) / 8 - Math.abs(y - recess.y) / 5,
      ) : 0;
      const light = 1.04 + (x / size - y / size) * 0.12 - edgeShadow - insetShadow;
      const brush = steel ? Math.sin(x / 32 + y / 43) * 2 : Math.sin(y * 0.21 + Math.sin(x / 39) * 2) * 4;
      const index = (y * size + x) * 4;
      const threshold = panelBayer[(y % 4) * 4 + x % 4] / 16;
      for (let channel = 0; channel < 3; channel++) {
        image.data[index + channel] = 6 * Math.floor((image.data[index + channel] * light + brush) / 6 + threshold);
      }
    }
  }
  ctx.putImageData(image, 0, 0);

  // Tissue follows the rail before sending smaller veins into the face.
  for (let side = 0; side < 4; side++) {
    const project = (along: number, inset: number) => [
      [along, inset], [size - inset, along], [size - along, size - inset], [inset, size - along],
    ][side];
    for (let run = 0; run < 2; run++) {
      const start = run * 151 - 5 + random() * 19;
      const length = 55 + random() * 63;
      const phase = random() * 6;
      const points = Array.from({ length: 15 }, (_, i) =>
        project(start + i * length / 14, 7 + Math.sin(i * 0.42 + phase) * 5 + Math.sin(i * 1.3) * 2));
      const [sx, sy] = points[7];
      const radius = 21 + random() * 17;
      const bleed = ctx.createRadialGradient(sx, sy, 2, sx, sy, radius);
      bleed.addColorStop(0, bloom ? '#9b40597d' : '#a3603870');
      bleed.addColorStop(1, '#63261900');
      ctx.fillStyle = bleed;
      ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
      const width = 1.9 + random() * 2;
      stroke(ctx, points, bloom ? '#713541c0' : '#31201ae0', width * 2.1);
      stroke(ctx, points, bloom ? '#dc9a8e' : '#93573b', width);
      stroke(wet, points, bloom ? '#606060' : '#444444', width * 2);
      stroke(relief, points, bloom ? '#b9b9b9' : '#5d5d5d', width * 1.4);
      for (let i = 3; i < 14; i += 4) {
        const along = start + i * length / 14;
        const reach = 15 + random() * 20;
        const fork = project(along + 9, reach * 0.67);
        const ink = bloom ? '#8d435baf' : '#50241eba';
        stroke(ctx, [points[i], project(along + 2, 13), fork, project(along + 17, reach)], ink, 1.3);
        stroke(ctx, [fork, project(along + 20, reach * 0.72)], ink, 0.8);
      }
    }
  }
  if (variant) {
    for (const side of [-1, 1]) {
      const x = 128 + side * recess.half;
      const y = recess.y + 4;
      const stain = [[x, y], [x + side * 3, y + 5], [x + side * 2, y + 13], [x + side * 8, y + 23]];
      stroke(ctx, stain, bloom ? '#92515f82' : '#8c4d3598', 2.4);
      stroke(wet, stain, '#656565', 1.5);
    }
  }
}

export function createOrganSurfaceMaps(surface: OrganSurface, finish: Exclude<OrganFinish, 'clean'>, variant = 0): OrganMaps {
  const size = 256;
  const color = document.createElement('canvas');
  const rough = document.createElement('canvas');
  const relief = document.createElement('canvas');
  for (const canvas of [color, rough, relief]) canvas.width = canvas.height = size;
  const ctx = color.getContext('2d')!;
  const wet = rough.getContext('2d')!;
  const height = relief.getContext('2d')!;
  const bloom = finish === 'bloom';
  const seep = finish === 'seep';
  const base = surface === 'walnut' || surface === 'desk-panel' ? createWalnutDeskTexture()
    : surface === 'blotter' ? createDeskMatTexture() : createMoldedFinishTexture();
  const tones = {
    walnut: ['#624134', '#d2aa9e'], blotter: ['#302b26', '#635054'],
    steel: ['#697151', '#c7ad91'], crt: ['#aa9471', '#e6c8be'], ceramic: ['#827066', '#e6bcb1'],
    'desk-panel': ['#6d4c3c', '#bd9380'],
  };
  ctx.fillStyle = seep ? '#ffffff' : tones[surface][Number(bloom)];
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = seep ? 1 : surface === 'walnut' || surface === 'blotter' ? (bloom ? 0.25 : 0.7)
    : surface === 'desk-panel' ? 0.36 : 0.24;
  ctx.drawImage(base.image, 0, 0, size, size);
  base.dispose();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  wet.fillStyle = seep ? '#b5b5b5' : bloom ? '#999999' : '#e3e3e3';
  wet.fillRect(0, 0, size, size);
  height.fillStyle = '#888888';
  height.fillRect(0, 0, size, size);

  let seed = 2317 + variant * 199 + surface.charCodeAt(0);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const stroke = (target: CanvasRenderingContext2D, points: number[][], ink: string, width: number) => {
    target.strokeStyle = ink;
    target.lineWidth = width;
    target.lineJoin = 'round';
    target.lineCap = 'round';
    target.beginPath();
    points.forEach(([x, y], i) => i === 0 ? target.moveTo(x, y) : target.lineTo(x, y));
    target.stroke();
  };

  const panel = !seep && (surface === 'steel' || surface === 'desk-panel');
  if (panel) {
    paintOrganPanel(ctx, wet, height, bloom, surface === 'steel', variant, random, stroke);
  } else if (seep) {
    // Keep the original finish and add dampness only at existing joints.
    for (let i = 0; i < 5; i++) {
      const x = 24 + random() * 208;
      const y = 226 + random() * 32;
      const radius = 12 + random() * 20;
      const stain = ctx.createRadialGradient(x, y, 1, x, y, radius);
      stain.addColorStop(0, '#27191b19');
      stain.addColorStop(0.75, '#28151c62');
      stain.addColorStop(1, '#26191c00');
      ctx.fillStyle = stain;
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
    stroke(ctx, [[0, 244], [42, 243], [73, 245], [127, 243], [197, 246], [256, 243]], '#23171990', 1);
  } else {
    for (let i = 0; i < 190; i++) {
      const x = random() * size;
      const y = random() * size;
      const length = 4 + random() * 29;
      const wide = surface === 'walnut' || surface === 'blotter';
      stroke(ctx, [[x, y], [x + (wide ? length : 3), y + (wide ? 2 : length)]],
        i % 3 === 0 ? '#fff0c53b' : '#35192344', 0.5 + random() * 1.6);
    }
    if (surface === 'crt') {
      for (let i = 0; i < 47; i++) {
        const x = random() * size;
        const y = random() * size;
        const rx = (3 + random() * 16) * 0.64;
        const ry = 8 + random() * 20;
        const rotation = random() * 0.85 - 0.43;
        for (const [layer, ink, expansion] of [
          [ctx, bloom ? '#f9d7bc' : '#d5af7c', 1.3],
          [ctx, bloom ? '#a75a6e' : '#35201a', 0.91],
          [height, '#444444', 1], [wet, '#535353', 0.85],
        ] as const) {
          layer.fillStyle = ink;
          layer.beginPath();
          for (let k = 0; k < 10; k++) {
            const angle = k * Math.PI / 5;
            const dx = Math.cos(angle) * rx * expansion;
            const dy = Math.sin(angle) * ry * expansion;
            layer.lineTo(x + dx * Math.cos(rotation) - dy * Math.sin(rotation),
              y + dx * Math.sin(rotation) + dy * Math.cos(rotation));
          }
          layer.fill();
        }
      }
    }
    // Each split follows its own course and tapers into the panel rather than repeating a full-height wave.
    const count = surface === 'blotter' ? 2 : surface === 'crt' ? 4 : 7;
    const seams = surface === 'walnut' ? walnutFissures.map(seam => ({
      width: seam.width * size,
      points: Array.from({ length: 92 }, (_, i) => {
        const u = THREE.MathUtils.lerp(seam.start, seam.end, i / 91);
        return [u * size, walnutFissureY(u, seam) * size];
      }),
    })) : Array.from({ length: count }, (_, i) => {
      const x = surface === 'blotter' ? (i === 0 ? 3 : 241) : (i + 0.40) * size / count + random() * 16;
      const y = surface === 'blotter' ? (i === 0 ? 136 : 0) : -30 + random() * 224;
      const length = (surface === 'blotter' ? 49 : 74) + random() * 116;
      const drift = surface === 'blotter' ? (i === 0 ? 16 : -18) : (random() - 0.5) * 96;
      const phase = random() * 6;
      return {
        width: surface === 'blotter' ? 1 + random() * 1.8 : 1.7 + random() * 3,
        points: Array.from({ length: 21 }, (_, j) => {
          const u = j / 20;
          return [x + u * drift + Math.sin(u * 9.2 + phase) * (4 + i % 4)
            + Math.sin(u * 29 + phase * 2) * 2, y + u * length];
        }),
      };
    });
    for (const { points, width } of seams) {
      stroke(ctx, points, bloom ? '#edd1bf' : '#644033', width * (surface === 'walnut' ? 3.3 : 2.4));
      stroke(ctx, points, bloom ? '#a85c70' : '#241315', width * 1.9);
      stroke(ctx, points, bloom ? '#dea6a4' : '#6e2d26', width * 1.17);
      stroke(ctx, points.map(([x, y]) => [x + 1, y - 1]), bloom ? '#f4d7bd' : '#b35f49', width * 0.42);
      stroke(wet, points, bloom ? '#585858' : '#262626', width * 1.6);
      stroke(height, points, bloom ? '#d2d2d2' : '#242424', width * 1.9);
      for (let i = 2; i < points.length - 1; i += surface === 'walnut' ? 4 : 2) {
        const [x, y] = points[i];
        const dx = (10 + random() * 36) * (i % 3 ? 1 : -1);
        const dy = (8 + random() * 37) * (random() < 0.5 ? 1 : -1);
        const fork = [x + dx * 0.42, y + dy * 0.44];
        const ink = bloom ? '#85334d9c' : '#37151db0';
        stroke(ctx, [[x, y], fork, [x + dx * 0.7, y + dy * 0.86], [x + dx, y + dy]], ink, 1.15);
        stroke(ctx, [fork, [x + dx * 0.78, y + dy * 0.24], [x + dx * 0.95, y + dy * 0.17]], ink, 0.65);
      }
    }
  }
  if (!panel) addLowResGrain(ctx, size, size, 0.12);
  const dataMap = (canvas: HTMLCanvasElement) => {
    const map = finalizeTexture(canvas);
    map.colorSpace = THREE.NoColorSpace;
    return map;
  };
  return { map: finalizeTexture(color), roughnessMap: dataMap(rough), bumpMap: dataMap(relief) };
}

export function createSplitTabletopGeometry(finish: OrganFinish) {
  const geometry = new THREE.BoxGeometry(1.96, 0.07, 1.2, 120, 1, 72);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0) continue;
    const u = position.getX(i) / 1.96 + 0.5;
    const v = position.getZ(i) / 1.2 + 0.5;
    let offset = 0;
    for (const seam of walnutFissures) {
      if (u <= seam.start || u >= seam.end) continue;
      const d = Math.abs(v - walnutFissureY(u, seam)) / seam.width;
      const fade = THREE.MathUtils.smoothstep(Math.min(u - seam.start, seam.end - u), 0, 0.05);
      offset += fade * (finish === 'rot'
        ? -0.019 * Math.exp(-d * d * 1.6) + 0.006 * Math.exp(-Math.pow(d - 1.35, 2) * 4)
        : 0.013 * Math.exp(-d * d * 0.8));
    }
    position.setY(i, position.getY(i) + offset);
  }
  geometry.computeVertexNormals();
  return geometry;
}

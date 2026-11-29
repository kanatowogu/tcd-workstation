import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getBureaucraticDocs,
  TRANSFERABLE_ITEMS_CATALOG,
} from '../data/bureaucraticDocs';
import { DeskFileId, Language } from '../types';
import {
  createStickyNoteTexture,
  PaperTargetBox,
  renderPaperSheetCanvas,
} from '../utils/canvasTextures';
import { soundEngine } from '../utils/soundEngine';

export interface PenBadgeScreenState {
  visible: boolean;
  x: number;
  y: number;
}

interface SheetRuntimeEntry {
  docId: DeskFileId;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  targetBoxes: Record<string, PaperTargetBox>;
  coverage: Record<string, boolean[]>;
  width: number;
  height: number;
  x: number;
  z: number;
  rotY: number;
  order: number;
}

interface StickyNoteState {
  id: number;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  attachedDocId: DeskFileId | null;
  localX: number;
  localZ: number;
}

interface PaperclipState {
  id: number;
  x: number;
  z: number;
  rotY: number;
  brass: boolean;
  clippedDocIds: DeskFileId[];
}

interface DeskWorkbench3DProps {
  lang: Language;
  activeDeskFiles: DeskFileId[];
  hasMagnifierOnDesk: boolean;
  isDeskIdle: boolean;
  isOverheadDocs: boolean;
  isMagnifierFocused: boolean;
  markerMode: boolean;
  redactedTargets: string[];
  onEnterDocsFocus: () => void;
  onFocusMagnifier: () => void;
  onToggleMarkerMode: () => void;
  onMarkTargetRedacted: (targetId: string) => void;
  onPenBadgeChange: (state: PenBadgeScreenState) => void;
  onHoverLabel: (label: string | null) => void;
}

const DESK_TOP_Y = 0.768;
const PAPER_W = 0.25;
const PAPER_H = 0.333;
const MEMO_W = 0.195;
const MEMO_H = 0.26;
const BUCKET_COUNT = 24;
const DESK_RAY_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DESK_TOP_Y);

const DEFAULT_SHEET_LAYOUT: Record<
  DeskFileId,
  { x: number; z: number; rotY: number; order: number }
> = {
  manual: { x: -0.34, z: 0.24, rotY: 0.12, order: 1 },
  file01: { x: 0.22, z: 0.22, rotY: -0.08, order: 4 },
  file02: { x: 0.30, z: 0.14, rotY: -0.18, order: 3 },
  file03: { x: 0.38, z: 0.06, rotY: -0.26, order: 2 },
  file04: { x: -0.08, z: 0.20, rotY: -0.04, order: 5 },
  file05: { x: 0.04, z: 0.24, rotY: 0.06, order: 6 },
  memo_requisition: { x: -0.22, z: 0.12, rotY: 0.14, order: 7 },
  memo_archive_index: { x: 0.14, z: 0.10, rotY: -0.12, order: 8 },
};

export const DeskWorkbench3D: React.FC<DeskWorkbench3DProps> = ({
  lang,
  activeDeskFiles,
  hasMagnifierOnDesk,
  isDeskIdle,
  isOverheadDocs,
  isMagnifierFocused,
  markerMode,
  redactedTargets,
  onEnterDocsFocus,
  onFocusMagnifier,
  onToggleMarkerMode,
  onMarkTargetRedacted,
  onPenBadgeChange,
  onHoverLabel,
}) => {
  const { camera, gl } = useThree();
  const docs = useMemo(() => getBureaucraticDocs(lang), [lang]);

  // Persistent 3D Paper CanvasTextures & coordinates (survives zoom in/out)
  const sheetsRef = useRef<Record<string, SheetRuntimeEntry>>({});
  const sheetGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const topOrderRef = useRef<number>(12);
  const [layoutVersion, setLayoutVersion] = useState<number>(0);

  // Alt key state for on-the-fly perpendicular chisel marker
  const altHeldRef = useRef<boolean>(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') altHeldRef.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') altHeldRef.current = false;
    };
    const onBlur = () => {
      altHeldRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Initialize or update 3D Paper Textures when activeDeskFiles or language changes
  useEffect(() => {
    let added = false;
    activeDeskFiles.forEach((docId) => {
      const doc = docs[docId];
      const isMemo =
        docId === 'memo_requisition' || docId === 'memo_archive_index';
      const w = isMemo ? MEMO_W : PAPER_W;
      const h = isMemo ? MEMO_H : PAPER_H;

      let entry = sheetsRef.current[docId];
      if (!entry) {
        const canvas = document.createElement('canvas');
        const targetBoxes = renderPaperSheetCanvas(canvas, doc, lang);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        texture.needsUpdate = true;
        const def = DEFAULT_SHEET_LAYOUT[docId];
        entry = {
          docId,
          canvas,
          texture,
          targetBoxes,
          coverage: {},
          width: w,
          height: h,
          x: def.x,
          z: def.z,
          rotY: def.rotY,
          order: def.order,
        };
        sheetsRef.current[docId] = entry;
        added = true;
      } else {
        // Re-render base text only if empty or language switched? Preserve ink by skipping if already initialized
      }
    });
    if (added) {
      setLayoutVersion((v) => v + 1);
    }
  }, [activeDeskFiles, docs, lang]);

  // Magnifying Glass unified 3D position + 2.0x live lens texture
  const magGroupRef = useRef<THREE.Group>(null);
  const magPosRef = useRef<{ x: number; z: number; rotY: number }>({
    x: -0.22,
    z: 0.36,
    rotY: 0.55,
  });
  const magLensCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    return c;
  }, []);
  const magLensTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(magLensCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [magLensCanvas]);

  const updateMagnifierLens = useCallback(() => {
    if (!hasMagnifierOnDesk) return;
    const ctx = magLensCanvas.getContext('2d');
    if (!ctx) return;

    // Lens center is offset -0.045 along local -Z rotated by rotY
    const ry = magPosRef.current.rotY;
    const lx = magPosRef.current.x - Math.sin(ry) * 0.045;
    const lz = magPosRef.current.z - Math.cos(ry) * 0.045;

    // Find topmost sheet under (lx, lz)
    let topSheet: SheetRuntimeEntry | null = null;
    activeDeskFiles.forEach((docId) => {
      const s = sheetsRef.current[docId];
      if (!s) return;
      const dx = lx - s.x;
      const dz = lz - s.z;
      const cosR = Math.cos(-s.rotY);
      const sinR = Math.sin(-s.rotY);
      const localX = dx * cosR - dz * sinR;
      const localZ = dx * sinR + dz * cosR;
      if (Math.abs(localX) <= s.width * 0.5 && Math.abs(localZ) <= s.height * 0.5) {
        if (!topSheet || s.order > topSheet.order) {
          topSheet = s;
        }
      }
    });

    ctx.clearRect(0, 0, 256, 256);
    if (topSheet) {
      const s = topSheet as SheetRuntimeEntry;
      const dx = lx - s.x;
      const dz = lz - s.z;
      const cosR = Math.cos(-s.rotY);
      const sinR = Math.sin(-s.rotY);
      const localX = dx * cosR - dz * sinR;
      const localZ = dx * sinR + dz * cosR;

      const u = localX / s.width + 0.5;
      const v = localZ / s.height + 0.5;
      const cx = u * s.canvas.width;
      const cy = v * s.canvas.height;

      // Sample ~0.049m diameter at 2.0x magnification
      const sampleW = (0.049 / s.width) * s.canvas.width;
      const sampleH = (0.049 / s.height) * s.canvas.height;

      ctx.save();
      ctx.beginPath();
      ctx.arc(128, 128, 126, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#eae2d0';
      ctx.fillRect(0, 0, 256, 256);
      ctx.drawImage(
        s.canvas,
        cx - sampleW * 0.5,
        cy - sampleH * 0.5,
        sampleW,
        sampleH,
        0,
        0,
        256,
        256
      );
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(212, 236, 232, 0.28)';
      ctx.fillRect(0, 0, 256, 256);
    }

    // Optical glass highlight arc
    const grad = ctx.createRadialGradient(84, 78, 8, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.26)');
    grad.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    magLensTexture.needsUpdate = true;
  }, [activeDeskFiles, hasMagnifierOnDesk, magLensCanvas, magLensTexture]);

  useEffect(() => {
    updateMagnifierLens();
  }, [layoutVersion, hasMagnifierOnDesk, updateMagnifierLens]);

  // Raycast helper onto desk plane
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const hitVec = useMemo(() => new THREE.Vector3(), []);

  const raycastToDesk = useCallback(
    (clientX: number, clientY: number): THREE.Vector3 | null => {
      const rect = gl.domElement.getBoundingClientRect();
      ndcVec.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndcVec, camera);
      const res = raycaster.ray.intersectPlane(DESK_RAY_PLANE, hitVec);
      return res ? res.clone() : null;
    },
    [camera, gl, ndcVec, raycaster, hitVec]
  );

  // Paperclip state (3 metallic paperclips that fasten overlapping dossiers)
  const [paperclips, setPaperclips] = useState<PaperclipState[]>([
    { id: 0, x: 0.36, z: 0.30, rotY: 0.4, brass: false, clippedDocIds: [] },
    { id: 1, x: 0.42, z: 0.35, rotY: 1.9, brass: true, clippedDocIds: [] },
    { id: 2, x: -0.30, z: 0.40, rotY: -0.6, brass: false, clippedDocIds: [] },
  ]);

  // Sticky Notes state (3 draggable & stickable notes)
  const noteTex0 = useMemo(() => createStickyNoteTexture(0), []);
  const noteTex1 = useMemo(() => createStickyNoteTexture(1), []);
  const noteTex2 = useMemo(() => createStickyNoteTexture(2), []);
  const noteTextures = [noteTex0, noteTex1];
  void noteTex2;

  const [stickyNotes, setStickyNotes] = useState<StickyNoteState[]>([
    {
      id: 0,
      x: -0.31,
      y: DESK_TOP_Y,
      z: 0.34,
      rotX: -Math.PI / 2,
      rotY: 0,
      rotZ: 0.14,
      attachedDocId: null,
      localX: 0,
      localZ: 0,
    },
    {
      id: 1,
      x: 0.35,
      y: DESK_TOP_Y,
      z: -0.04,
      rotX: -Math.PI / 2,
      rotY: 0,
      rotZ: -0.22,
      attachedDocId: null,
      localX: 0,
      localZ: 0,
    },
  ]);

  // Helper: get all docIds bound together with `docId` via paperclips
  const getBoundGroup = useCallback(
    (docId: DeskFileId): DeskFileId[] => {
      const group = new Set<DeskFileId>([docId]);
      let changed = true;
      while (changed) {
        changed = false;
        paperclips.forEach((clip) => {
          if (clip.clippedDocIds.some((id) => group.has(id))) {
            clip.clippedDocIds.forEach((id) => {
              if (!group.has(id)) {
                group.add(id);
                changed = true;
              }
            });
          }
        });
      }
      return Array.from(group);
    },
    [paperclips]
  );

  // Chisel-Tip Marker Pen hover & badge projection
  const penGroupRef = useRef<THREE.Group>(null);
  const penHoverTimerRef = useRef<number | null>(null);
  const [penHovered, setPenHovered] = useState(false);

  const stampChiselInkOnSheet = useCallback(
    (
      entry: SheetRuntimeEntry,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      dragPx: number,
      lastAngleRef: { current: number }
    ) => {
      const ctx = entry.canvas.getContext('2d');
      if (!ctx) return;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      const angle = dist > 0.6 ? Math.atan2(dy, dx) : lastAngleRef.current;
      lastAngleRef.current = angle;

      const step = 2.2;
      const steps = Math.max(1, Math.ceil(dist / step));
      const tipThick = 7.5;
      const tipWidth = 30;

      ctx.fillStyle = '#12100e';
      for (let i = 0; i <= steps; i++) {
        const t = steps === 0 ? 0 : i / steps;
        const px = x1 + dx * t;
        const py = y1 + dy * t;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillRect(-tipThick * 0.5, -tipWidth * 0.5, tipThick, tipWidth);
        ctx.fillStyle = 'rgba(20, 18, 16, 0.45)';
        ctx.fillRect(-tipThick * 0.5, -tipWidth * 0.5 - 2, tipThick * 0.85, 2);
        ctx.fillRect(-tipThick * 0.5, tipWidth * 0.5, tipThick * 0.85, 2);
        ctx.restore();
      }

      entry.texture.needsUpdate = true;
      updateMagnifierLens();

      if (dragPx >= 22) {
        Object.entries(entry.targetBoxes).forEach(([targetId, box]) => {
          if (redactedTargets.includes(targetId)) return;
          if (!entry.coverage[targetId]) {
            entry.coverage[targetId] = Array(BUCKET_COUNT).fill(false);
          }
          const buckets = entry.coverage[targetId];
          const samples = Math.max(2, Math.ceil(dist / 5));
          for (let s = 0; s <= samples; s++) {
            const t = s / samples;
            const px = x1 + dx * t;
            const py = y1 + dy * t;
            if (
              py >= box.y - 10 &&
              py <= box.y + box.h + 10 &&
              px >= box.x - 10 &&
              px <= box.x + box.w + 10
            ) {
              const norm = Math.max(0, Math.min(0.999, (px - box.x) / box.w));
              buckets[Math.floor(norm * BUCKET_COUNT)] = true;
            }
          }
          if (buckets.filter(Boolean).length / BUCKET_COUNT >= 0.7) {
            soundEngine.playStamp();
            onMarkTargetRedacted(targetId);
          }
        });
      }
    },
    [onMarkTargetRedacted, redactedTargets, updateMagnifierLens]
  );

  // Active Paper Stroke Ref (pixel-accurate UV raycast on 3D paper plane)
  const strokeRef = useRef<{
    active: boolean;
    docId: DeskFileId | null;
    lastX: number;
    lastY: number;
    dragPx: number;
    lastSoundAt: number;
    lastAngle: { current: number };
  }>({
    active: false,
    docId: null,
    lastX: 0,
    lastY: 0,
    dragPx: 0,
    lastSoundAt: 0,
    lastAngle: { current: 0 },
  });

  // 3D Paper Dragging Handler
  const handlePaperPointerDown = (
    docId: DeskFileId,
    e: ThreeEvent<PointerEvent>
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    if (isDeskIdle) {
      // Bring clicked paper to center of desk mat & enter overhead desk view
      const entry = sheetsRef.current[docId];
      if (entry) {
        topOrderRef.current += 1;
        entry.order = topOrderRef.current;
        if (Math.abs(entry.x) > 0.25 || entry.z < 0.05) {
          entry.x = 0.02;
          entry.z = 0.18;
          entry.rotY = 0.02;
        }
        setLayoutVersion((v) => v + 1);
      }
      soundEngine.playPaperRustle();
      onEnterDocsFocus();
      return;
    }

    if (!isOverheadDocs) return;

    const entry = sheetsRef.current[docId];
    if (!entry) return;

    // Bring sheet (and any clipped stack) to top
    const boundIds = getBoundGroup(docId);
    topOrderRef.current += 1;
    boundIds.forEach((bid, idx) => {
      const bEntry = sheetsRef.current[bid];
      if (bEntry) bEntry.order = topOrderRef.current + idx * 0.01;
    });
    setLayoutVersion((v) => v + 1);

    // Chisel-Tip Redaction Stroke Mode
    if ((markerMode || e.altKey) && e.uv) {
      const cx = e.uv.x * entry.canvas.width;
      const cy = (1 - e.uv.y) * entry.canvas.height;
      strokeRef.current = {
        active: true,
        docId,
        lastX: cx,
        lastY: cy,
        dragPx: 0,
        lastSoundAt: 0,
        lastAngle: { current: 0 },
      };
      stampChiselInkOnSheet(
        entry,
        cx,
        cy,
        cx,
        cy,
        0,
        strokeRef.current.lastAngle
      );

      const onUp = () => {
        strokeRef.current.active = false;
        strokeRef.current.docId = null;
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointerup', onUp);
      return;
    }

    // Drag 3D Paper Sheet (and clipped stack) across the desk mat
    soundEngine.playPaperRustle();
    const startHit = raycastToDesk(e.clientX, e.clientY);
    if (!startHit) return;

    const origPositions = boundIds.map((bid) => ({
      id: bid,
      x: sheetsRef.current[bid]?.x ?? 0,
      z: sheetsRef.current[bid]?.z ?? 0,
    }));
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      const curHit = raycastToDesk(ev.clientX, ev.clientY);
      if (!curHit) return;
      const dx = curHit.x - startHit.x;
      const dz = curHit.z - startHit.z;

      origPositions.forEach(({ id, x, z }) => {
        const s = sheetsRef.current[id];
        if (!s) return;
        s.x = THREE.MathUtils.clamp(x + dx, -0.52, 0.56);
        s.z = THREE.MathUtils.clamp(z + dz, -0.06, 0.46);
        const grp = sheetGroupRefs.current[id];
        if (grp) {
          grp.position.x = s.x;
          grp.position.z = s.z;
          grp.position.y = DESK_TOP_Y + 0.012 + (s.order % 50) * 0.0008;
        }
      });
      updateMagnifierLens();
    };

    const onUp = () => {
      document.body.style.cursor = 'default';
      setLayoutVersion((v) => v + 1);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handlePaperPointerMove = (
    docId: DeskFileId,
    e: ThreeEvent<PointerEvent>
  ) => {
    if (
      !isOverheadDocs ||
      !strokeRef.current.active ||
      strokeRef.current.docId !== docId ||
      !e.uv
    ) {
      return;
    }
    const entry = sheetsRef.current[docId];
    if (!entry) return;

    const cx = e.uv.x * entry.canvas.width;
    const cy = (1 - e.uv.y) * entry.canvas.height;
    const dist = Math.hypot(
      cx - strokeRef.current.lastX,
      cy - strokeRef.current.lastY
    );
    if (dist < 2.5) return;

    strokeRef.current.dragPx += dist;
    stampChiselInkOnSheet(
      entry,
      strokeRef.current.lastX,
      strokeRef.current.lastY,
      cx,
      cy,
      strokeRef.current.dragPx,
      strokeRef.current.lastAngle
    );

    const now = performance.now();
    if (now - strokeRef.current.lastSoundAt > 140) {
      strokeRef.current.lastSoundAt = now;
      soundEngine.playMarkerStroke();
    }

    strokeRef.current.lastX = cx;
    strokeRef.current.lastY = cy;
  };

  // Drag Unified 3D Magnifying Glass over 3D Papers
  const handleMagnifierPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    if (isDeskIdle) {
      onFocusMagnifier();
      return;
    }
    if (!isOverheadDocs) return;

    const startHit = raycastToDesk(e.clientX, e.clientY);
    if (!startHit) return;
    const origX = magPosRef.current.x;
    const origZ = magPosRef.current.z;
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      const curHit = raycastToDesk(ev.clientX, ev.clientY);
      if (!curHit) return;
      const nx = THREE.MathUtils.clamp(origX + curHit.x - startHit.x, -0.52, 0.56);
      const nz = THREE.MathUtils.clamp(origZ + curHit.z - startHit.z, -0.1, 0.48);
      magPosRef.current.x = nx;
      magPosRef.current.z = nz;
      if (magGroupRef.current) {
        magGroupRef.current.position.set(nx, DESK_TOP_Y + 0.022, nz);
      }
      updateMagnifierLens();
    };

    const onUp = () => {
      document.body.style.cursor = 'grab';
      if (magGroupRef.current) {
        magGroupRef.current.position.set(
          magPosRef.current.x,
          DESK_TOP_Y + 0.016,
          magPosRef.current.z
        );
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Drag & Stick 3D Sticky Notes
  const handleStickyPointerDown = (
    noteId: number,
    e: ThreeEvent<PointerEvent>
  ) => {
    if (e.button !== 0 || (!isDeskIdle && !isOverheadDocs)) return;
    e.stopPropagation();
    soundEngine.playPaperRustle();

    const startHit = raycastToDesk(e.clientX, e.clientY);
    if (!startHit) return;
    const curNote = stickyNotes.find((n) => n.id === noteId);
    if (!curNote) return;

    const origX = curNote.x;
    const origZ = curNote.z;
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      const hit = raycastToDesk(ev.clientX, ev.clientY);
      if (!hit) return;
      const nx = THREE.MathUtils.clamp(origX + hit.x - startHit.x, -0.62, 0.62);
      const nz = THREE.MathUtils.clamp(origZ + hit.z - startHit.z, -0.18, 0.5);
      setStickyNotes((prev) =>
        prev.map((n) =>
          n.id === noteId
            ? {
                ...n,
                x: nx,
                y: DESK_TOP_Y + 0.022,
                z: nz,
                rotX: -Math.PI / 2,
                rotY: 0,
                attachedDocId: null,
              }
            : n
        )
      );
    };

    const onUp = (ev: PointerEvent) => {
      document.body.style.cursor = 'default';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      const hit = raycastToDesk(ev.clientX, ev.clientY);
      if (!hit) return;

      // Check if dropped onto CRT Monitor Bezel or Filing Cabinet Front or 3D Paper
      let attachedDoc: DeskFileId | null = null;
      let topOrd = -1;
      activeDeskFiles.forEach((docId) => {
        const s = sheetsRef.current[docId];
        if (!s) return;
        const dx = hit.x - s.x;
        const dz = hit.z - s.z;
        if (Math.abs(dx) <= s.width * 0.5 && Math.abs(dz) <= s.height * 0.5) {
          if (s.order > topOrd) {
            topOrd = s.order;
            attachedDoc = docId;
          }
        }
      });

      setStickyNotes((prev) =>
        prev.map((n) => {
          if (n.id !== noteId) return n;
          if (attachedDoc) {
            const s = sheetsRef.current[attachedDoc]!;
            return {
              ...n,
              attachedDocId: attachedDoc,
              localX: hit.x - s.x,
              localZ: hit.z - s.z,
              y: DESK_TOP_Y + 0.008,
            };
          }
          return { ...n, y: DESK_TOP_Y + 0.001, attachedDocId: null };
        })
      );
      soundEngine.playKeyClick();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Drag & Fasten 3D Paperclips onto Overlapping Dossiers
  const handlePaperclipPointerDown = (
    clipId: number,
    e: ThreeEvent<PointerEvent>
  ) => {
    if (e.button !== 0 || (!isDeskIdle && !isOverheadDocs)) return;
    e.stopPropagation();
    const startHit = raycastToDesk(e.clientX, e.clientY);
    if (!startHit) return;
    const curClip = paperclips.find((c) => c.id === clipId);
    if (!curClip) return;
    const origX = curClip.x;
    const origZ = curClip.z;
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      const hit = raycastToDesk(ev.clientX, ev.clientY);
      if (!hit) return;
      const nx = THREE.MathUtils.clamp(origX + hit.x - startHit.x, -0.58, 0.6);
      const nz = THREE.MathUtils.clamp(origZ + hit.z - startHit.z, -0.12, 0.5);
      setPaperclips((prev) =>
        prev.map((c) =>
          c.id === clipId ? { ...c, x: nx, z: nz, clippedDocIds: [] } : c
        )
      );
    };

    const onUp = (ev: PointerEvent) => {
      document.body.style.cursor = 'default';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      const hit = raycastToDesk(ev.clientX, ev.clientY);
      if (!hit) return;

      const overlapping: DeskFileId[] = [];
      activeDeskFiles.forEach((docId) => {
        const s = sheetsRef.current[docId];
        if (!s) return;
        if (
          Math.abs(hit.x - s.x) <= s.width * 0.52 &&
          Math.abs(hit.z - s.z) <= s.height * 0.52
        ) {
          overlapping.push(docId);
        }
      });

      if (overlapping.length >= 2) {
        soundEngine.playKeyClick();
        setPaperclips((prev) =>
          prev.map((c) =>
            c.id === clipId ? { ...c, clippedDocIds: overlapping } : c
          )
        );
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Project 3D Marker Pen position to screen for 0.16s icon-only [ALT]+[LMB] badge
  useFrame(() => {
    if (penHovered && isOverheadDocs && !markerMode && penGroupRef.current) {
      const wp = new THREE.Vector3();
      penGroupRef.current.getWorldPosition(wp);
      wp.project(camera);
      const rect = gl.domElement.getBoundingClientRect();
      const sx = rect.left + (wp.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-wp.y * 0.5 + 0.5) * rect.height;
      onPenBadgeChange({ visible: true, x: sx, y: sy });
    }
  });

  // Order sheets for clean vertical stacking without z-fighting
  const sortedDocIds = [...activeDeskFiles].sort(
    (a, b) =>
      (sheetsRef.current[a]?.order ?? 0) - (sheetsRef.current[b]?.order ?? 0)
  );
  void layoutVersion;

  return (
    <group>
      {/* 1. 3D PHYSICAL PAPER SHEETS ON THE DESK */}
      {sortedDocIds.map((docId, stackIdx) => {
        const entry = sheetsRef.current[docId];
        if (!entry) return null;
        const meta = TRANSFERABLE_ITEMS_CATALOG[docId];
        const yPos = DESK_TOP_Y + stackIdx * 0.0022;

        return (
          <group
            key={docId}
            ref={(el) => {
              sheetGroupRefs.current[docId] = el;
            }}
            position={[entry.x, yPos, entry.z]}
            rotation={[0, entry.rotY, 0]}
          >
            {/* Paper Sheet Slab */}
            <mesh
              receiveShadow
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                if (!isDeskIdle && !isOverheadDocs) return;
                e.stopPropagation();
                if (isDeskIdle) {
                  onHoverLabel(lang === 'zh' ? meta.titleZh : meta.titleEn);
                }
                document.body.style.cursor =
                  isOverheadDocs && (markerMode || altHeldRef.current)
                    ? 'crosshair'
                    : isOverheadDocs
                    ? 'grab'
                    : 'pointer';
              }}
              onPointerOut={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                if (isDeskIdle) onHoverLabel(null);
                document.body.style.cursor = 'default';
              }}
              onPointerDown={(e) => handlePaperPointerDown(docId, e)}
              onPointerMove={(e) => handlePaperPointerMove(docId, e)}
            >
              <boxGeometry args={[entry.width, 0.002, entry.height]} />
              <meshStandardMaterial color="#d8cfb8" roughness={0.88} flatShading />
            </mesh>

            {/* High-Res Dynamic Paper Texture Top Face (Persistent Baked Redactions) */}
            <mesh
              position={[0, 0.0012, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              onPointerDown={(e) => handlePaperPointerDown(docId, e)}
              onPointerMove={(e) => handlePaperPointerMove(docId, e)}
            >
              <planeGeometry args={[entry.width, entry.height]} />
              <meshStandardMaterial
                map={entry.texture}
                roughness={0.86}
              />
            </mesh>
          </group>
        );
      })}

      {/* 2. SINGLE UNIFIED 3D MAGNIFYING GLASS (DRAGGABLE OVER 3D PAPERS) */}
      {hasMagnifierOnDesk && !isMagnifierFocused && (
        <group
          ref={magGroupRef}
          position={[
            magPosRef.current.x,
            DESK_TOP_Y + 0.016,
            magPosRef.current.z,
          ]}
          rotation={[0, magPosRef.current.rotY, 0]}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            if (!isDeskIdle && !isOverheadDocs) return;
            e.stopPropagation();
            onHoverLabel(lang === 'zh' ? '放大镜' : 'Magnifying Glass');
            document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
          }}
          onPointerOut={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            onHoverLabel(null);
            document.body.style.cursor = 'default';
          }}
          onPointerDown={handleMagnifierPointerDown}
        >
          {/* Unified Brass Rim */}
          <mesh position={[0, 0, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.055, 0.0085, 6, 12]} />
            <meshStandardMaterial
              color="#9e874e"
              metalness={0.72}
              roughness={0.42}
              flatShading
            />
          </mesh>
          {/* Live 2.0x Optical Glass Disc */}
          <mesh position={[0, 0.001, -0.045]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.049, 20]} />
            <meshBasicMaterial map={magLensTexture} />
          </mesh>
          {/* Brass Ferrule + Faceted Walnut Handle + Butt Cap */}
          <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.011, 0.022, 6]} />
            <meshStandardMaterial
              color="#b29858"
              metalness={0.75}
              roughness={0.38}
              flatShading
            />
          </mesh>
          <mesh position={[0, 0, 0.082]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.0085, 0.115, 6]} />
            <meshStandardMaterial color="#2a1f18" roughness={0.62} flatShading />
          </mesh>
          <mesh position={[0, 0, 0.142]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.007, 0.008, 6]} />
            <meshStandardMaterial
              color="#b29858"
              metalness={0.75}
              roughness={0.38}
              flatShading
            />
          </mesh>
        </group>
      )}

      {/* 3. PHYSICAL 3D CHISEL-TIP BLACK MARKER PEN (RIGHT OF DESK MAT) */}
      <group
        ref={penGroupRef}
        position={[0.48, DESK_TOP_Y + (markerMode ? 0.014 : 0.006), 0.16]}
        rotation={[0, -0.25, Math.PI / 2]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          if (isOverheadDocs && !markerMode) {
            if (penHoverTimerRef.current !== null) {
              window.clearTimeout(penHoverTimerRef.current);
            }
            penHoverTimerRef.current = window.setTimeout(() => {
              setPenHovered(true);
            }, 150);
          } else if (isDeskIdle) {
            onHoverLabel(lang === 'zh' ? '黑色记号笔' : 'Felt Marker');
          }
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (penHoverTimerRef.current !== null) {
            window.clearTimeout(penHoverTimerRef.current);
            penHoverTimerRef.current = null;
          }
          setPenHovered(false);
          onPenBadgeChange({ visible: false, x: 0, y: 0 });
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          setPenHovered(false);
          onPenBadgeChange({ visible: false, x: 0, y: 0 });
          soundEngine.playKeyClick();
          if (isDeskIdle) {
            onEnterDocsFocus();
          }
          onToggleMarkerMode();
        }}
      >
        {/* Active Rim-Glow Outline */}
        {markerMode && (
          <mesh>
            <cylinderGeometry args={[0.0115, 0.0115, 0.145, 8]} />
            <meshBasicMaterial color="#ffe8a8" side={THREE.BackSide} />
          </mesh>
        )}
        {/* Chunky Black Marker Barrel */}
        <mesh>
          <cylinderGeometry args={[0.0085, 0.0085, 0.125, 8]} />
          <meshStandardMaterial color="#18181a" roughness={0.5} flatShading />
        </mesh>
        {/* Cream Label Band */}
        <mesh position={[0, -0.01, 0]}>
          <cylinderGeometry args={[0.0088, 0.0088, 0.05, 8]} />
          <meshStandardMaterial color="#d8d0be" roughness={0.7} flatShading />
        </mesh>
        {/* Crimson Collar */}
        <mesh position={[0, 0.055, 0]}>
          <cylinderGeometry args={[0.0088, 0.0088, 0.015, 8]} />
          <meshStandardMaterial color="#8c2428" roughness={0.55} flatShading />
        </mesh>
        {/* Flat Rectangular Chisel Tip */}
        <mesh position={[0, 0.072, 0]}>
          <boxGeometry args={[0.006, 0.016, 0.011]} />
          <meshStandardMaterial color="#0c0c0d" roughness={0.85} flatShading />
        </mesh>
      </group>

      {/* 4. INTERACTIVE 3D STICKY NOTES (DRAGGABLE & STICKABLE) */}
      {stickyNotes.map((note, idx) => {
        const attached = note.attachedDocId
          ? sheetsRef.current[note.attachedDocId]
          : null;
        const nx = attached ? attached.x + note.localX : note.x;
        const nz = attached ? attached.z + note.localZ : note.z;
        const ny = attached ? DESK_TOP_Y + 0.006 : note.y;

        return (
          <mesh
            key={note.id}
            position={[nx, ny, nz]}
            rotation={[note.rotX, note.rotY, note.rotZ]}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!isDeskIdle && !isOverheadDocs) return;
              e.stopPropagation();
              document.body.style.cursor = 'grab';
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              document.body.style.cursor = 'default';
            }}
            onPointerDown={(e) => handleStickyPointerDown(note.id, e)}
          >
            <planeGeometry args={[0.074, 0.074]} />
            <meshStandardMaterial map={noteTextures[idx]} roughness={0.9} />
          </mesh>
        );
      })}

      {/* 5. INTERACTIVE 3D PAPERCLIPS (DRAGGABLE & FASTENING STACKS) */}
      {paperclips.map((clip) => {
        const anchorDoc =
          clip.clippedDocIds.length > 0
            ? sheetsRef.current[clip.clippedDocIds[0]]
            : null;
        const cx = anchorDoc ? anchorDoc.x - anchorDoc.width * 0.36 : clip.x;
        const cz = anchorDoc ? anchorDoc.z - anchorDoc.height * 0.38 : clip.z;
        const cy = anchorDoc ? DESK_TOP_Y + 0.008 : DESK_TOP_Y + 0.002;

        return (
          <group
            key={clip.id}
            position={[cx, cy, cz]}
            rotation={[0, clip.rotY, 0]}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!isDeskIdle && !isOverheadDocs) return;
              e.stopPropagation();
              document.body.style.cursor = 'grab';
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              document.body.style.cursor = 'default';
            }}
            onPointerDown={(e) => handlePaperclipPointerDown(clip.id, e)}
            onContextMenu={(e: ThreeEvent<MouseEvent>) => {
              if (clip.clippedDocIds.length > 0) {
                e.stopPropagation();
                soundEngine.playKeyClick();
                setPaperclips((prev) =>
                  prev.map((c) =>
                    c.id === clip.id ? { ...c, clippedDocIds: [] } : c
                  )
                );
              }
            }}
          >
            <mesh position={[0, 0, -0.005]}>
              <boxGeometry args={[0.028, 0.003, 0.003]} />
              <meshStandardMaterial
                color={clip.brass ? '#c8ba92' : '#b8bec2'}
                metalness={0.78}
                roughness={0.28}
                flatShading
              />
            </mesh>
            <mesh position={[0, 0, 0.005]}>
              <boxGeometry args={[0.024, 0.003, 0.003]} />
              <meshStandardMaterial
                color={clip.brass ? '#c8ba92' : '#b8bec2'}
                metalness={0.78}
                roughness={0.28}
                flatShading
              />
            </mesh>
            <mesh position={[0.013, 0, 0]}>
              <boxGeometry args={[0.003, 0.003, 0.012]} />
              <meshStandardMaterial
                color={clip.brass ? '#c8ba92' : '#b8bec2'}
                metalness={0.78}
                roughness={0.28}
                flatShading
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

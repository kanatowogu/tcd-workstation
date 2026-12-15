import type { ActionCue } from './GraphicCueBar';
import { ReedBiscuitPackMesh } from './InteractableProp';
import {clearPreview,previewGrid,type Storage,type Drop} from './ContainerGrid';
import {place,type Placement,type Item,type Kind} from '../utils/spatialGrid';
import { W, H, slotZ, rack as rackCenter, saddle, mouth, zones, boundPaper, rackHit, saddleHit, snapPaper } from '../utils/deskGridSnap';
import { withBase } from '../utils/withBase';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DOSSIER_H,
  DOSSIER_W,
} from '../data/chapter01Dossiers';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import {
  ActiveChuteOp, ConsumableItemId,
  ActStage,
  Ch01DocId,
  Ch01RefId,
  CorrectionTagCard,
  CorrectionTagCategory,
  DeskFileId,
  DossierRuntimeState,
  Language,
  RedactionStroke,
} from '../types';
import {
  compositeFamilyPhotoCanvas,
  createArthurNoteTexture,
  createBlurredPhotoOffscreen,
  drawChiselStrokePath,
  createManualCoverTexture,
  FAMILY_PHOTO_H,
  FAMILY_PHOTO_W,
  renderCh01DossierCanvas,
  renderCh01ReferenceCanvas,
  renderFeedbackSlipCanvas,
  renderTagCardCanvas,
  TAG_CARD_CHECKBOX_REGIONS,
} from '../utils/canvasTextures';
import { soundEngine } from '../utils/soundEngine';
import { campaignDossierAt, getDeskDossier, getDeskReference, inkSpread } from '../utils/campaignDesk';
import { DESK_TOP_Y } from '../utils/deskGeometry';
import type { DeskPaperSampler } from '../utils/deskGeometry';

export interface DeskWorkbench3DProps {
  container:Kind|null;
  open:(kind:Kind|null)=>void;
  close:(kind:Kind)=>void;
  publish:(grid:Storage|null)=>void;
  blocked:boolean;
  paperSurface?: React.MutableRefObject<DeskPaperSampler | null>;
  lang: Language;
  actStage: ActStage;
  lockedRoute?: 'A' | 'B' | null;
  photoPeelAt?: number | null;
  activeDeskFiles: DeskFileId[];
  hasMagnifierOnDesk: boolean;
  deskBiscuitsCount: number;
  holdingPack?: boolean;
  isDeskIdle: boolean;
  isOverheadDocs: boolean;
  isMagnifierFocused: boolean;
  markerMode: boolean;
  redactedTargets: string[];
  redactionHistory?: Record<Ch01DocId, RedactionStroke[]>;
  onReturnTagCard?: (id:string)=>void;
  tagCards?: CorrectionTagCard[];
  dossiers?: Record<Ch01DocId, DossierRuntimeState>;
  activeChuteOp?: ActiveChuteOp;
  onEnterDocsFocus: () => void;
  onFocusMagnifier: () => void;
  onToggleMarkerMode: () => void;
  onMarkTargetRedacted: (targetId: string) => void;
  onCue: (cue: ActionCue | null) => void;
  onHoverLabel: (label: string | null, action?: ActionCue) => void;
  onAddRedactionStroke?: (docId: Ch01DocId, stroke: RedactionStroke) => void;
  onUndoRedaction?: () => void;
  onDispenseTagCard?: () => void;
  onToggleTagCategory?: (cardId: string, cat: CorrectionTagCategory) => void;
  onMoveTagCard?: (
    cardId: string,
    x: number,
    y: number,
    attachedDocId: Ch01DocId | null
  ) => void;
  onDetachTagCard?: (cardId: string) => void;
  onUnpackDelivery?: () => void;
  onSaddleChange?: (occupied: boolean) => void;
  onSubmitDossier?: (docId: Ch01DocId) => boolean;
  onInspectDossier?: (docId: Ch01DocId) => void;
  sealedDossierHeld?: boolean;
  onMagnifierEvade?: () => void;
  onInspectStickyNote?: () => void;
  onEatDeskBiscuit?: () => void;
  onOpenManual?: () => void;
}

type SurfaceItemKey =
  | Ch01DocId
  | Ch01RefId
  | 'arthur_note'
  | 'family_photo';

interface SurfaceItemLayout {
  x: number;
  z: number;
  w: number;
  h: number;
  order: number;
  scale: number;
  targetY: number;
  returnX?: number;
  returnZ?: number;
}

const DESK_RAY_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DESK_TOP_Y);

// Physical document dimensions (meters)
const DOSSIER_3D_W = W;
const DOSSIER_3D_H = H;
const REF_3D_W = W;
const REF_3D_H = H;
const NOTE_3D_SIZE = 0.175;
const PHOTO_3D_W = 0.160;
const PHOTO_3D_H = 0.128;
const TAG_3D_W = 0.142;
const TAG_3D_H = 0.094;
const SLIP_3D_W = 0.132;
const SLIP_3D_H = 0.056;

// Fixed right/left perimeter desk station coordinates (clear of unified archival blotter)
const TAG_HOLDER_POS: [number, number, number] = [.651, DESK_TOP_Y, .465];
const MARKER_PARK_POS: [number, number, number] = [.412, DESK_TOP_Y, .56];
const MANUAL_BOOK_POS: [number, number, number] = [-.664, DESK_TOP_Y, .315];
const BISCUIT_PACK_POS: [number, number, number] = [-.634, DESK_TOP_Y, .54];

// Strict monotonic vertical layering ladder (zero z-fighting, zero cross-sheet clipping)
// Blotter top <= 0.766, DESK_TOP_Y = 0.768 (2mm clearance)
// Each sheet gets a dedicated 5.5mm vertical slice:
//   local -0.0004 : soft contact shadow (depthWrite=false)
//   local +0.0000..+0.0012 : paper cardstock slab
//   local +0.0016 : printed top face
//   local +0.0024..+0.0040 : clipped feedback slip (if present)
//   local +0.0038..+0.0052 : clipped correction tag card + brass clip (if attached)
//   next sheet starts at +0.0055 -> strictly above previous sheet's clip!
const SHEET_BASE_Y = DESK_TOP_Y + 0.0025;
const SHEET_STEP_Y = 0.0055;
const SLIP_Y_OFFSET = 0.0024;
const CLIP_Y_OFFSET = 0.0038;
const HAND_HEIGHT = DESK_TOP_Y + 0.052; // Strictly above max 7-sheet stack (0.8087)
const HELD_MARKER_Y = DESK_TOP_Y + 0.056;
const MAGNIFIER_DRAG_Y = DESK_TOP_Y + 0.064;

const PAPER_FACE = {
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
};

// Printed hairlines become pale grey in the mip chain and then disappear in
// the office's stepped lighting. Reinforce only distant ink, before dithering.
const printedPaper: THREE.Material['onBeforeCompile'] = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
    #include <map_fragment>
    float farPrint = smoothstep(0.005, 0.016, max(fwidth(vMapUv.x), fwidth(vMapUv.y)));
    float stock = 1.0 - smoothstep(0.48, 0.79, diffuseColor.r);
    diffuseColor.rgb *= 1.0 - farPrint * 0.83 * stock;
  `);
};

const NIB_PREVIEW_MAT = {
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
};

const MARKER_ROTATION = new THREE.Quaternion().setFromUnitVectors(
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0.38, 0.46, -0.28).normalize()
);

// One machined profile for the resting and carried pen. Local origin is
// the felt's contact edge, not its centre. Dimensions below in millimetres.
function CorrectionMarker() {
  const { barrel, label } = useMemo(() => {
    const profile = [
      [0,10],[6,10],[7,11],[7.3,17],[9,20],[9,23],[9.6,24],
      ...[25,29,33,37,41].flatMap(y=>[[10,y],[10,y+2],[9.2,y+2.6],[9.2,y+3.4]]),
      [10,45],[10.4,47],[10.4,50],[10,51],[10,139],[10.5,140],[10.5,143],
      [9,144],[8.8,149],[7,151],[6,151],[5.5,150],[0,150],
    ];
    const barrel = new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),12);
    const uv = barrel.getAttribute('uv');
    for(let i=0;i<uv.count;i++) uv.setY(i,profile[i%profile.length][1]/152);
    const sheet = document.createElement('canvas');
    sheet.width=128; sheet.height=304;
    const c=sheet.getContext('2d')!;
    c.fillStyle='#242320'; c.fillRect(0,0,128,304);
    const band=(y:number,h:number,ink:string)=>{
      c.fillStyle=ink; c.fillRect(0,304-2*(y+h),128,h*2);
    };
    band(45,99,'#a4261a'); band(50,84,'#ebdcb1'); band(53,2,'#271e19');
    band(119,1,'#271e19'); band(131,2,'#271e19'); band(143,2,'#aa8848');
    for (const x of [32,96]){
      c.save(); c.translate(x,304-60*2); c.rotate(-Math.PI/2);
      c.fillStyle='#231d18'; c.font='900 22px monospace'; c.fillText('BLACK 04',0,7,100);
      c.fillStyle='#ae3520'; c.fillRect(0,10,101,3);
      c.restore();
    }
    const label=new THREE.CanvasTexture(sheet);
    label.colorSpace=THREE.SRGBColorSpace;
    label.magFilter=THREE.NearestFilter; label.anisotropy=4;
    return {barrel,label};
  },[]);
  useEffect(()=>()=>{barrel.dispose();label.dispose()},[barrel,label]);
  return <group scale={.001}>
    <mesh geometry={barrel} castShadow>
      <meshStandardMaterial map={label} emissiveMap={label} emissive="#ffebce" emissiveIntensity={.32}
        flatShading roughness={.53} metalness={.13}/>
    </mesh>
    <mesh position={[0,5.5,0]} rotation-z={-.08}>
      <boxGeometry args={[4,11,11]}/><meshStandardMaterial color="#120f12" roughness={.95}/>
    </mesh>
  </group>
}

const DEFAULT_REDACTIONS: Record<Ch01DocId, RedactionStroke[]> = {
  d101: [],
  d102: [],
  d103: [],
};

const DEFAULT_DOSSIERS: Record<Ch01DocId, DossierRuntimeState> = {
  d101: { status: 'pending', attempts: 0, feedbackSlip: null },
  d102: { status: 'pending', attempts: 0, feedbackSlip: null },
  d103: { status: 'pending', attempts: 0, feedbackSlip: null },
};

const INITIAL_LAYOUT: Record<SurfaceItemKey, SurfaceItemLayout> = {
  arthur_note: { x:-.421,z:.542,w:NOTE_3D_SIZE,h:NOTE_3D_SIZE,order:2,scale:1,targetY:SHEET_BASE_Y },
  family_photo: { x:-.215,z:.542,w:PHOTO_3D_W,h:PHOTO_3D_H,order:3,scale:1,targetY:SHEET_BASE_Y },
  ref102: { x: zones[0], z: slotZ, w: REF_3D_W, h: REF_3D_H, order: 4, scale: 1, targetY: SHEET_BASE_Y },
  ref101: { x:zones[0],z:slotZ,w:REF_3D_W,h:REF_3D_H,order:5,scale:1,targetY:SHEET_BASE_Y },
  d103: { x: zones[1], z: slotZ, w: DOSSIER_3D_W, h: DOSSIER_3D_H, order: 6, scale: 1, targetY: SHEET_BASE_Y },
  d102: { x: zones[1], z: slotZ, w: DOSSIER_3D_W, h: DOSSIER_3D_H, order: 7, scale: 1, targetY: SHEET_BASE_Y },
  d101: { x:zones[1],z:slotZ,w:DOSSIER_3D_W,h:DOSSIER_3D_H,order:8,scale:1,targetY:SHEET_BASE_Y },
};

const ALL_DOSSIERS: Ch01DocId[] = ['d101', 'd102', 'd103'];
const ALL_REFS: Ch01RefId[] = ['ref101', 'ref102'];


const isDossierKey = (key: SurfaceItemKey): key is Ch01DocId =>
  key === 'd101' || key === 'd102' || key === 'd103';

const isFullSheetKey = (key: SurfaceItemKey): key is Ch01DocId | Ch01RefId =>
  isDossierKey(key) || key === 'ref101' || key === 'ref102';

function tagCategoryAt(uv: THREE.Vector2 | undefined): CorrectionTagCategory | null {
  if (!uv) return null;
  const v = 1 - uv.y;
  return TAG_CARD_CHECKBOX_REGIONS.find(
    (box) => uv.x >= box.uMin && uv.x <= box.uMax && v >= box.vTopMin && v <= box.vTopMax
  )?.cat ?? null;
}

/* ============================================================================
   RECESSED METALLIC / BRASS PNEUMATIC TUBE STATION (Right Desk Edge)
   ============================================================================ */
type Phase = 'incoming'|'arrived'|'idle'|'open'|'latched'|'sending'|'waiting';
const brass = '#bd9554', olive = '#495347';
function Block({at,size,color=olive}:{
  at:[number,number,number]; size:[number,number,number]; color?:string
}) {
  return <mesh position={at}><boxGeometry args={size}/>
    <meshStandardMaterial color={color} metalness={.43} roughness={.51}/></mesh>;
}

// Roll the 404 mm edge along an Archimedean spiral. Across the axis the
// original 304 mm width fits between the end rings without rescaling.
function RolledSheet() {
  const geometry = useMemo(()=>{
    const vertices:number[] = [], triangles:number[] = [];
    let angle=0;
    for (let i=0;i<=96;i++) {
      const radius=.019+.008*i/96;
      if (i) angle+=2*Math.asin(DOSSIER_3D_H/192/(radius-.004/96));
      for(const y of [-DOSSIER_3D_W/2,DOSSIER_3D_W/2])
        vertices.push(radius*Math.cos(angle),y,radius*Math.sin(angle));
      const n=2*i;
      if(i) triangles.push(n-2,n-1,n,n,n-1,n+1);
    }
    const roll=new THREE.BufferGeometry();
    roll.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    roll.setIndex(triangles);
    roll.computeVertexNormals();
    return roll;
  },[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color="#e8d9b4" side={THREE.DoubleSide}/></mesh>;
}

function Turning({r,h,y,color,inner=0,sides=48}:{
  r:number; h:number; y:number; color:string; inner?:number; sides?:number;
}) {
  const finish = {color, metalness:color==='#252524'?0:.56, roughness:.38, side:THREE.DoubleSide} as const;
  return <group position={[0,y,0]}>
    <mesh castShadow><cylinderGeometry args={[r,r,h,sides,1,!!inner]}/><meshStandardMaterial {...finish}/></mesh>
    {inner>0 && <>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,h/2,0]}>
        <ringGeometry args={[inner,r,sides]}/><meshStandardMaterial {...finish}/>
      </mesh>
      <mesh><cylinderGeometry args={[inner,inner,h,sides,1,true]}/>
        <meshStandardMaterial color="#211d19" side={THREE.BackSide}/></mesh>
    </>}
  </group>;
}

// Lathe profiles in millimetres, measured from the lens centre.
const profile = (points:number[][]) => points.map(([r,y])=>new THREE.Vector2(r/1000,y/1000));
const rimProfile = profile([[74,-6],[77,-8],[84,-8],[87,-5],[87,4],[85,7],[82,7],
  [81,6],[80,7],[77,7],[74,4],[74,-6]]);
const handleProfile = profile([[10,121],[12,126],[12,130],[10,133],[9,143],
  [10,155],[14,191],[15,210],[14,221],[11,227],[12,230],[11,234]]);
const steel = '#979891';

// Fold an index lip over the steel divider. The imprint belongs to this
// particular sheet and leaves the rack with it, even on a manual re-file.
function RackLip({ title, docket, paired }: { title: string; docket: boolean; paired: boolean }) {
  const label = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 288;
    c.height = 52;
    const pen = c.getContext('2d')!;
    pen.fillStyle = docket ? '#e5c28a' : '#f1e7c7';
    pen.fillRect(0,0,c.width,c.height);
    pen.fillStyle = docket ? '#832b1c' : '#164940';
    pen.fillRect(5,0,6,52);
    pen.fillRect(15,0,2,52);
    pen.font = 'bold 36px "Courier New", monospace';
    pen.textAlign = 'center';
    pen.fillText(title, 147, 37, 227);
    pen.fillStyle = '#655646';
    pen.fillRect(266,10,5,26);
    pen.fillStyle = '#fff1be';
    pen.fillRect(267,10,2,24);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [title, docket]);
  useEffect(() => () => label.dispose(), [label]);
  const width = paired ? .094 : .137;
  return <group rotation={[-.96,0,0]}>
    <Block at={[0,0,0]} size={[width+.002,.025,.002]} color="#ab9368"/>
    <mesh position={[0,0,.00115]}>
      <planeGeometry args={[width,.024]}/>
      <meshBasicMaterial map={label} toneMapped={false}/>
    </mesh>
  </group>;
}
const arc = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-.026,0,0),new THREE.Vector3(-.02,.013,0),
  new THREE.Vector3(.02,.013,0),new THREE.Vector3(.026,0,0)
]);
function Bail({wire=false}) {
  return <mesh><tubeGeometry args={[arc,20,wire?.0015:.0035,8,false]}/>
    <meshStandardMaterial color="#c3c1b6" metalness={.68} roughness={.24}/></mesh>;
}

// Receiver, seals and launch path share one centreline all the way to
// the desktop. Leave 4 mm of radial clearance around the 36 mm end rings.
const rake = .19;
const boreZ = (height:number) => mouth.z + (height-.094)*Math.tan(rake);
const belowDesk = -.126;
const liftHeight = .315;
function Station({onPart, phase, loaded, tagged, ready, hot, parcel, dispense, dispatch, grab, latch, complete}:{
  onPart: (part: string | null) => void;
  phase:Phase; loaded:boolean; tagged:boolean; ready:boolean; hot:boolean; parcel?:ConsumableItemId;
  latch:()=>void; dispense:()=>void; dispatch:()=>void; grab:(e:ThreeEvent<PointerEvent>)=>void;
  complete:()=>void;
}) {
  const body = useRef<THREE.Group>(null);
  const cap = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const lever = useRef<THREE.Group>(null);
  const hovered = useRef('');
  const hover = (part:string) => ({
    onPointerOver:(e:ThreeEvent<PointerEvent>)=>{
      e.stopPropagation();
      hovered.current=part;
      onPart(part);
      document.body.style.cursor=part==='carrier'?'grab':'pointer';
    },
    onPointerOut:()=>{
      hovered.current='';
      onPart(null);
      document.body.style.cursor='default';
    }
  });
  const previous = useRef('');
  const elapsed = useRef(0);
  const origin = useRef(new THREE.Vector3());
  const settled = useRef(false);
  const motion = phase;
  const button = useRef<THREE.Group>(null);
  const press = useRef(0);
  const gauge = useRef<THREE.Group>(null);
  const pilot = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((_,dt)=>{
    press.current = Math.max(0, press.current - dt);
    button.current!.position.y = -.009 * Math.min(1, press.current / .14);
    const carrier = body.current!;
    if (previous.current !== motion) {
      previous.current = motion;
      settled.current=false;
      elapsed.current = 0;
      origin.current.copy(carrier.position);
    }
    const t = elapsed.current += Math.min(.125,dt);
    const ramp = (a:number,b:number)=>THREE.MathUtils.smoothstep(t,a,b);
    const send = motion === 'sending';
    const receive = motion === 'incoming';
    const pressure = send ? ramp(.02,.38)-ramp(1.13,1.52) : receive ? ramp(0,.15)-ramp(.42,1.08) : 0;
    gauge.current!.rotation.y = THREE.MathUtils.damp(gauge.current!.rotation.y,
      1.02-pressure*(2.45+.063*Math.sin(t*56)),21,dt);
    const calling = (ready && phase==='idle') || phase==='arrived';
    pilot.current!.emissiveIntensity=THREE.MathUtils.damp(pilot.current!.emissiveIntensity,
      calling ? .92+.42*Math.cos(t*3.1) : phase==='latched' ? 1.25 : .075,10,dt);
    const lift = ramp(.18,.49);
    const swivel = ramp(.46,.82);
    const drop = Math.min(1,Math.max(0,(t-.84)/.47));
    const flapAngle = -1.75 * (send ? 1-ramp(1.31,1.54)
      : receive ? ramp(0,.17)-ramp(.86,1.12) : phase==='latched' ? 1 : hovered.current==='mouth' ? .19 : 0);
    flap.current!.rotation.x = THREE.MathUtils.damp(flap.current!.rotation.x,flapAngle,32,dt);
    lever.current!.rotation.x = send ? .72*(ramp(0,.12)-ramp(.34,.67)) : 0;
    cap.current!.rotation.x = motion === 'open' ? 1.37*ramp(.18,.44)
      : motion === 'latched' ? 1.37*(1-ramp(0,.17)) : 0;
    carrier.visible = send ? drop<1 : receive ? t>.16 : phase==='arrived'||phase==='open'||phase==='latched';
    if (send) {
      carrier.rotation.set(rake*swivel,0,-Math.PI/2*(1-swivel));
      const y = THREE.MathUtils.lerp(origin.current.y,liftHeight,lift)
        +(belowDesk-liftHeight)*drop*drop;
      // Carry the free end inward while it swings past the side of the receiver.
      const tucked = Math.min(origin.current.x,.546);
      const handX = THREE.MathUtils.lerp(origin.current.x,tucked,lift);
      carrier.position.set(THREE.MathUtils.lerp(handX,mouth.x,swivel**3),
        y,THREE.MathUtils.lerp(origin.current.z,boreZ(y),swivel));
      if (t>=1.54 && !settled.current) { settled.current=true; complete(); }
    } else if (receive) {
      const rise = ramp(.17,.65);
      const turn = ramp(.65,1.03);
      const land = ramp(.99,1.38);
      const y = THREE.MathUtils.lerp(belowDesk,liftHeight,rise);
      carrier.rotation.set(rake*(1-turn),0,-Math.PI/2*turn);
      const handX = THREE.MathUtils.lerp(.546,saddle.x,land);
      carrier.position.set(THREE.MathUtils.lerp(handX,mouth.x,(1-turn)**3), y-(liftHeight-.059)*land,
        THREE.MathUtils.lerp(boreZ(y),saddle.z,turn));
      if (t>=1.38 && !settled.current) { settled.current=true; complete(); }
    } else if (!carrier.userData.held) {
      carrier.rotation.set(0,0,-Math.PI/2);
      carrier.position.set(saddle.x,.059+(hovered.current==='carrier'?.006:0),saddle.z);
    }
  });
  const click = (fn:()=>void)=>(e:ThreeEvent<PointerEvent>)=>{
    e.stopPropagation();
    if (e.button===0) fn();
  };
  return <group position={[0,DESK_TOP_Y,0]}>
    <group position={[saddle.x,0,saddle.z]} onPointerDown={click(dispense)} {...hover('tray')}>
      <Block at={[0,.009,0]} size={[.211,.018,.098]}/>
      <Block at={[0,.019,0]} size={[.194,.004,.081]} color="#292924"/>
      {[-1,1].map(i=><group key={i} position={[i*.068,.02,0]}>
        <Block at={[0,.004,0]} size={[.021,.009,.092]} color={hot ? '#ceb27b' : ready ? brass : steel}/>
        {[-1,1].map(j=><Block key={j} at={[0,.013,j*.038]} size={[.022,.026,.011]} color={brass}/>)}
      </group>)}
      <Block at={[0,.029,.036]} size={[.065,.015,.017]} color={brass}/>
    </group>
    <group position={[mouth.x,0,mouth.z]} onPointerDown={click(dispatch)} {...hover('mouth')}>
      <group position={[0,0,boreZ(0)-mouth.z]}>
        <Turning r={.082} h={.014} y={.007} color="#373833" inner={.050}/>
        <Turning r={.048} h={.003} y={.0015} color="#111315"/>
        {Array.from({length:6},(_,i)=><group key={i} rotation={[0,i*Math.PI/3,0]}>
          <group position={[0,0,.071]}><Turning r={.006} h={.007} y={.017} sides={6} color={steel}/></group>
        </group>)}
      </group>
      <Block at={[-.071,.029,.012]} size={[.035,.056,.105]} color="#404440"/>
      <group position={[-.078,.063,-.014]}>
        <Turning r={.013} h={.049} y={-.006} color={steel} sides={6}/>
      </group>
      <group position={[-.078,.088,-.014]} rotation={[.25,0,0]}>
        <Turning r={.023} h={.018} y={0} color={brass}/>
        <Turning r={.019} h={.002} y={.009} color="#f5e9c9"/>
        {Array.from({length:13},(_,i)=><group key={i} rotation={[0,(i-6)*.39,0]}>
          <Block at={[0,.0105,-.015]} size={[.001,.001,.003]} color="#252524"/>
        </group>)}
        <group ref={gauge} rotation={[0,1.02,0]}><Block at={[0,.011,-.005]} size={[.002,.001,.018]} color="#ad2619"/></group>
      </group>
      <group position={[0,.094,0]} rotation={[rake,0,0]}>
        <Turning r={.054} h={.114} y={-.057} inner={.04} color={steel}/>
        <Turning r={.056} h={.021} y={-.05} inner={.04} color="#394639"/>
        <Turning r={.0565} h={.003} y={-.038} inner={.04} color={brass}/>
        <Turning r={.060} h={.012} y={-.07} inner={.04} color={brass}/>
        {[0,1,2,3].map(i=><Turning key={i} r={.058} h={.006} y={-.031+i*.009} inner={.04} color="#252524"/>)}

        <Turning r={.055} h={.055} y={.022} inner={.04} color={steel}/>
        <Turning r={.061} h={.012} y={.05} inner={.04} color={brass}/>
        <Turning r={.047} h={.005} y={.057} inner={.039} color="#252524"/>
        <group ref={flap} position={[0,.061,-.052]}>
          <Block at={[0,0,0]} size={[.068,.012,.014]} color={steel}/>
          <group position={[0,0,.052]}>
            <Turning r={.051} h={.007} y={.004} color={brass}/>
            <mesh scale={[1,.19,1]} position={[0,.007,0]}><sphereGeometry args={[.046,36,12,0,Math.PI*2,0,Math.PI/2]}/>
              <meshStandardMaterial color="#a57b40" metalness={.58} roughness={.35}/></mesh>
            <group position={[0,.012,.01]}><Bail/></group>
          </group>
        </group>
      </group>
      <group position={[-.076,.038,.045]} {...hover('tray')}
        onPointerDown={click(()=>{
          if (phase !== 'idle') return;
          press.current=.22;
          dispense();
        })}>
        <Turning r={.026} h={.05} y={0} color={steel}/>
        <Turning r={.027} h={.009} y={.026} inner={.018} color={brass}/>
        <group ref={button}>
          <Turning r={.016} h={.02} y={.034} color="#48201a"/>
          <Turning r={.014} h={.003} y={.045} color="#962f21"/>
          <Turning r={.009} h={.001} y={.047} inner={.006} color="#f2d297"/>
          <mesh position={[0,.047,0]} scale={[1,.57,1]}>
            <sphereGeometry args={[.006,10,6]}/>
            <meshStandardMaterial ref={pilot} color="#a43916" emissive="#ffb332" roughness={.24}/>
          </mesh>
        </group>
      </group>
      <group ref={lever} position={[.074,.024,.049]}>
        <Turning r={.01} h={.024} y={.012} color={brass}/>
        <Turning r={.004} h={.081} y={.056} color={steel}/>
        <mesh position={[0,.098,0]}><sphereGeometry args={[.013,24,16]}/><meshStandardMaterial color="#851e16" roughness={.23}/></mesh>
      </group>
    </group>
    <group ref={body} {...hover('carrier')} onPointerDown={phase==='arrived'||phase==='open'||phase==='latched'?grab:undefined}>
      <mesh><cylinderGeometry args={[.029,.029,.178,48,1,true]}/>
        <meshPhysicalMaterial color="#cceae5" transparent opacity={.21} clearcoat={1} depthWrite={false} roughness={.12} side={THREE.DoubleSide}/></mesh>
      {[-1,1].map(i=><group key={i} position={[0,i*.081,0]}>
        <Turning r={.032} h={.021} y={0} inner={.027} color={brass}/>
        <mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.031,.005,12,48]}/>
          <meshStandardMaterial color="#ddcba5" roughness={1}/></mesh>
      </group>)}
      <Turning r={.031} h={.006} y={-.092} color={brass}/>
      {parcel && <group>
        <Turning r={.024} h={.126} y={0} color={parcel==='item_mints'?'#27998c':parcel==='item_coffee'?'#873d31':'#e4a33a'}/>
        {[-1,1].map(i=><Turning key={i} r={.025} h={.006} y={i*.055} color="#f5dfad"/>)}
        <Turning r={.025} h={.036} y={0} color="#f4e6c9"/>
        <Turning r={.0255} h={.006} y={0} color="#473c30"/>
      </group>}
      {loaded && <group scale={[.93,.51,.93]}><RolledSheet/></group>}
      <Turning r={.028} h={.005} y={-.088} color="#88724d"/>
      {[-1,1].map(side=><Block key={side} at={[0,0,side*.029]} size={[.008,.144,.002]} color="#8f7449"/>)}
      {tagged && <Block at={[-.026,0,0]} size={[.001,.094,.02]} color="#da994e"/>}
      <group ref={cap} position={[0,.093,.029]}
        onPointerDown={phase==='open' ? click(latch) : undefined}>
        {phase==='open' && <mesh position={[0,0,-.029]}>
          <boxGeometry args={[.067,.03,.067]}/>
          <meshBasicMaterial transparent opacity={0} depthWrite={false}/>
        </mesh>}
        <group position={[0,0,-.029]}>
          <Turning r={.031} h={.008} y={0} color={brass}/>
          {Array.from({length:32},(_,i)=><group key={i} rotation={[0,i*Math.PI/16,0]}>
            <Block at={[0,0,.031]} size={[.002,.007,.001]} color="#866334"/>
          </group>)}
          <group position={[0,.004,0]}><Bail wire/></group>
        </group>
      </group>
    </group>
  </group>;
}

/* ============================================================================
   3D CORRECTION TAG CARD COMPONENT (Interactive UV-Hit Checkboxes + Brass Clip)
   ============================================================================ */
const TagCard3DMesh: React.FC<{
  card: CorrectionTagCard;
  lang: Language;
  position: [number, number, number];
  isOverheadDocs: boolean;
  isDeskIdle: boolean;
  attachedCode: string | null;
  groupRef: React.Ref<THREE.Group>;
  onPointerDown: (e: ThreeEvent<PointerEvent>, setClipReady: (ready: boolean) => void) => void;
  onHoverLabel: (label: string | null) => void;
}> = ({
  card,
  lang,
  position,
  isOverheadDocs,
  isDeskIdle,
  attachedCode,
  groupRef,
  onPointerDown,
  onHoverLabel,
}) => {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 340;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  const hoveredCategoryRef = useRef<CorrectionTagCategory | null>(null);
  const clipReadyRef = useRef(false);
  const paint = useCallback(() => {
    renderTagCardCanvas(
      canvas,
      card.categories,
      lang,
      attachedCode,
      hoveredCategoryRef.current,
      clipReadyRef.current
    );
    texture.needsUpdate = true;
  }, [canvas, texture, card.categories, lang, attachedCode]);

  const setClipReady = (ready: boolean) => {
    if (clipReadyRef.current === ready) return;
    clipReadyRef.current = ready;
    paint();
  };

  const setHoveredCategory = (category: CorrectionTagCategory | null) => {
    if (hoveredCategoryRef.current === category) return;
    hoveredCategoryRef.current = category;
    paint();
  };

  useEffect(() => {
    if (!isOverheadDocs) hoveredCategoryRef.current = null;
    paint();
  }, [isOverheadDocs, paint]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return (
    <group ref={groupRef} position={position}>
      {/* Soft shadow beneath tag card */}
      <mesh position={[0.002, -0.0002, 0.002]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[TAG_3D_W + 0.004, TAG_3D_H + 0.004]} />
        <meshBasicMaterial color="#090806" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      {/* Cardstock Slab (0.8mm thick: [0, +0.0008]) */}
      <mesh position={[0, 0.0004, 0]} receiveShadow>
        <boxGeometry args={[TAG_3D_W, 0.0008, TAG_3D_H]} />
        <meshStandardMaterial color="#dfd4b8" roughness={0.85} flatShading />
      </mesh>
      {/* Crisp High-Res Interactive Top Face (+0.0010, clean 0.2mm above slab) */}
      <mesh
        name="tag-print"
        position={[0, 0.0010, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isOverheadDocs && !isDeskIdle) return;
          e.stopPropagation();
          onHoverLabel(lang === 'zh' ? '更正分类卡' : 'Correction Tag Card');
          const category = isOverheadDocs ? tagCategoryAt(e.uv) : null;
          setHoveredCategory(category);
          document.body.style.cursor = isOverheadDocs ? (category ? 'pointer' : 'grab') : 'default';
        }}
        onPointerMove={(event) => {
          if (!isOverheadDocs || event.nativeEvent.buttons) return;
          event.stopPropagation();
          const category = tagCategoryAt(event.uv);
          setHoveredCategory(category);
          document.body.style.cursor = category ? 'pointer' : 'grab';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHoverLabel(null);
          setHoveredCategory(null);
          if (!e.nativeEvent.buttons) document.body.style.cursor = 'default';
        }}
        onPointerDown={(event) => onPointerDown(event, setClipReady)}
      >
        <planeGeometry args={[TAG_3D_W, TAG_3D_H]} />
        <meshBasicMaterial {...PAPER_FACE} map={texture} toneMapped={false} />
      </mesh>

      {/* 3D Brass Paperclip When Attached to a Dossier (stays within local +0.0014) */}
      {card.attachedDocId && (
        <group position={[-TAG_3D_W * 0.36, 0.0013, -TAG_3D_H * 0.42]} rotation={[0, 0.14, 0]}>
          <mesh position={[0, 0, -0.004]}>
            <boxGeometry args={[0.022, 0.0005, 0.002]} />
            <meshStandardMaterial color="#c9ab5d" metalness={0.82} roughness={0.28} flatShading />
          </mesh>
          <mesh position={[0, 0, 0.004]}>
            <boxGeometry args={[0.018, 0.0005, 0.002]} />
            <meshStandardMaterial color="#c9ab5d" metalness={0.82} roughness={0.28} flatShading />
          </mesh>
          <mesh position={[0.01, 0, 0]}>
            <boxGeometry args={[0.002, 0.0005, 0.01]} />
            <meshStandardMaterial color="#c9ab5d" metalness={0.82} roughness={0.28} flatShading />
          </mesh>
        </group>
      )}
    </group>
  );
};

/* ============================================================================
   3D RETURNED FEEDBACK SLIP COMPONENT (Clipped Directly to Returned Dossier)
   ============================================================================ */
const FeedbackSlip3DMesh: React.FC<{
  slip: NonNullable<DossierRuntimeState['feedbackSlip']>;
  lang: Language;
  position: [number, number, number];
}> = ({ slip, lang, position }) => {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 220;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => {
    renderFeedbackSlipCanvas(canvas, slip, lang);
    texture.needsUpdate = true;
  }, [canvas, texture, slip, lang]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return (
    <group position={position} rotation={[0, 0.025, 0]}>
      <mesh position={[0, 0.0004, 0]}>
        <boxGeometry args={[SLIP_3D_W, 0.0008, SLIP_3D_H]} />
        <meshStandardMaterial color="#ebd8d0" roughness={0.88} flatShading />
      </mesh>
      <mesh name="receipt-print" position={[0, 0.0010, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SLIP_3D_W, SLIP_3D_H]} />
        <meshBasicMaterial {...PAPER_FACE} map={texture} toneMapped={false} />
      </mesh>
      {/* Low-profile Steel Binder Clip (top at +0.0016, strictly inside 5.5mm sheet slice) */}
      <mesh position={[0, 0.0013, -SLIP_3D_H * 0.44]}>
        <boxGeometry args={[0.018, 0.0007, 0.005]} />
        <meshStandardMaterial color="#4a4f52" metalness={0.75} roughness={0.35} flatShading />
      </mesh>
    </group>
  );
};

/* ============================================================================
   MAIN TRUE 3D PHYSICAL ARCHIVE WORKBENCH (PAPERS, PLEASE-INSPIRED REBUILD)
   - ZERO tab buttons: grab, lift, slide, stack & organize physical sheets directly
   - ZERO rigid 4-zone mats/trays: papers rest directly on unified walnut + blotter
   - Strict monotonic Y-elevation ladder (zero z-fighting, clipping, or duplicates)
   ============================================================================ */
export const DeskWorkbench3D: React.FC<DeskWorkbench3DProps> = ({
  container, open, close, publish, blocked,
  paperSurface,
  lang,
  actStage,
  lockedRoute,
  photoPeelAt,
  hasMagnifierOnDesk,
  activeDeskFiles,
  deskBiscuitsCount,
  holdingPack,
  isDeskIdle,
  isOverheadDocs,
  isMagnifierFocused,
  markerMode,
  redactionHistory = DEFAULT_REDACTIONS,
  tagCards = [],
  dossiers = DEFAULT_DOSSIERS,
  activeChuteOp = null,
  onEnterDocsFocus,
  onFocusMagnifier,
  onToggleMarkerMode,
  onCue,
  onHoverLabel,
  onAddRedactionStroke,
  onUndoRedaction,
  onDispenseTagCard,
  onToggleTagCategory,
  onReturnTagCard, onMoveTagCard,
  onUnpackDelivery,
  onSaddleChange,
  onSubmitDossier,
  onInspectDossier,
  sealedDossierHeld,
  onMagnifierEvade,
  onInspectStickyNote,
  onEatDeskBiscuit,
  onOpenManual,
}) => {
  const { camera, gl } = useThree();
  const readingNote = useRef(false);
  useEffect(() => {
    if (!isOverheadDocs) return;
    const lower = (e:Event) => {
      if (!readingNote.current || (e instanceof KeyboardEvent && e.key!=='Escape')) return;
      if(e.type==='pointerdown' && (e as PointerEvent).button!==0) return;
      readingNote.current=false;
      soundEngine.playPaperRustle();
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown',lower,true);
    window.addEventListener('contextmenu',lower,true);
    window.addEventListener('pointerdown',lower,true);
    return () => {
      readingNote.current=false;
      window.removeEventListener('keydown',lower,true);
      window.removeEventListener('contextmenu',lower,true);
      window.removeEventListener('pointerdown',lower,true);
    };
  },[isOverheadDocs]);
  const [biscuitHovered, setBiscuitHovered] = useState(false);

  const visibleRefs = actStage < 3 ? ALL_REFS : [];
  const visibleDossiers = ALL_DOSSIERS.filter((slot, index) =>
    activeDeskFiles.includes((['file01', 'file02', 'file03'] as const)[index]) &&
    (actStage === 1 || campaignDossierAt(actStage, slot, lang, lockedRoute)) &&
    (actStage < 3 || slot !== 'd102' || (dossiers.d101.status === 'approved' && !sealedDossierHeld))
  );

  // Persistent 3D surface positions & stack order (survives zoom in/out)
  const layoutRef = useRef<Record<SurfaceItemKey, SurfaceItemLayout>>({
    arthur_note: { ...INITIAL_LAYOUT.arthur_note },
    family_photo: { ...INITIAL_LAYOUT.family_photo },
    ref101: { ...INITIAL_LAYOUT.ref101 },
    ref102: { ...INITIAL_LAYOUT.ref102 },
    d103: { ...INITIAL_LAYOUT.d103 },
    d102: { ...INITIAL_LAYOUT.d102, x: actStage === 3 ? zones[0] : zones[2] },
    d101: { ...INITIAL_LAYOUT.d101 },
  });
  const topOrderRef = useRef<number>(12);
  const [layoutTick, setLayoutTick] = useState(0);

  // Stage gates decide availability before a drawer file gets a rack slot.
  function pack(old:Placement[],ids:string[]){
    const next=[...old]
    for(const id of ids){
      if(next.some(p=>p.id===id))continue
      const p=place('rack',next,{id,type:id.startsWith('ref')?'reference':'document'})
      if(p)next.push(p)
    }
    return next
  }
  const [rack,setRack]=useState(()=>pack([], visibleRefs.filter(k=>k!=='ref101')))
  const prevVisibleDossiersRef = useRef<Ch01DocId[]>([]);
  useEffect(() => {
    const prev = prevVisibleDossiersRef.current;
    const newlyAdded = visibleDossiers.filter((id) => !prev.includes(id));
    prevVisibleDossiersRef.current = visibleDossiers;
    if (newlyAdded.length) {
      // A file taken out of a drawer should land in view. Respect the player's
      // arrangement and only file overflow if all three positions are busy.
      const here = [...visibleRefs, ...visibleDossiers.filter(id=>prev.includes(id))]
        .filter(id=>!rack.some(item=>item.id===id) && id!==cargo)
        .map(id=>layoutRef.current[id]);
      const overflow: Ch01DocId[] = [];
      for (const id of newlyAdded) {
        const sheet = layoutRef.current[id];
        const cx = [sheet.x, ...zones].find(x => here.every(o =>
          Math.abs(o.x-x) >= (o.w+sheet.w)/2 || Math.abs(o.z-slotZ) >= (o.h+sheet.h)/2));
        if (cx === undefined) overflow.push(id);
        else {
          Object.assign(sheet, {x:cx,z:slotZ,order:++topOrderRef.current});
          here.push(sheet);
        }
      }
      if (overflow.length) setRack(old=>pack(old,overflow));
      setLayoutTick((t) => t + 1);
    }
  }, [visibleDossiers]);


  const [phase,setPhase] = useState<Phase>('idle');
  const [capsule,setCapsule]=useState<Placement[]>([])
  const cargo=(capsule.find(p=>p.type==='document')?.id as Ch01DocId|undefined)??null
  const tag=capsule.find(p=>p.type==='tag')?.id
  const [hot,setHot] = useState<'rack'|'carrier'|null>(null);
  const [rows,setRows] = useState<Partial<Record<SurfaceItemKey,number>>>({});
  const guide = useRef<THREE.Mesh>(null);
  const dispatchLock = useRef(false);
  const [cleared,setCleared] = useState(false);
  const sentAttempt = useRef<number | null>(null);
  // The frame callback only reports clearance. Wait for the shared tube
  // before handing the immutable cargo ID back to campaign adjudication.
  useEffect(()=>{
    if (!cleared || activeChuteOp || !dispatchLock.current) return;
    dispatchLock.current=false;
    setCleared(false);
    if (!cargo) { setPhase('idle'); return; }
    sentAttempt.current = dossiers[cargo].attempts;
    setPhase(onSubmitDossier?.(cargo) ? 'waiting' : 'incoming');
  },[cleared,activeChuteOp,cargo,dossiers,onSubmitDossier]);
  const available = [...visibleRefs,...visibleDossiers.filter(k=>dossiers[k].status!=='processing')];
  const visibleRack=rack.filter(p=>{
      const key=p.id as SurfaceItemKey
      return !isFullSheetKey(key)||available.includes(key)
    })
  const stored=visibleRack.map(p=>p.id)
  const attached = (id:Ch01DocId)=>tagCards.find(c=>c.attachedDocId===id);
  const clip = cargo ? attached(cargo) : undefined;
  React.useLayoutEffect(()=>{
    onSaddleChange?.(phase !== 'idle');
  },[phase,onSaddleChange]);
  useEffect(()=>{
    if (phase==='idle' && activeChuteOp?.kind==='delivery') {
      setPhase('incoming');
    } else if (phase==='waiting' && !activeChuteOp && cargo) {
      // The canvas and App are separate React roots. A free tube in this
      // render can still be the frame *before* App accepted the submission.
      if (sentAttempt.current === dossiers[cargo].attempts) return;
      sentAttempt.current = null;
      if (dossiers[cargo].status==='pending') {
        // A latched tag is now attached to the sheet, not a second loose item.
        setCapsule(old=>old.filter(p=>p.id===cargo).map(p=>({...p,clipped:!!clip})));
        setPhase('incoming');
      } else {
        bringSheetForward(cargo);
        setCapsule([]);
        setPhase('idle');
      }
    }
  },[phase,activeChuteOp,cargo,dossiers,clip]);
  useEffect(()=>{
    if (phase==='incoming') soundEngine.playPneumaticReturn();
  },[phase]);
  const surfaceKeys = useMemo(() => {
    const keys: SurfaceItemKey[] = [
      'arthur_note','family_photo',...available
    ];
    return keys.filter(k=>k!==cargo&&!stored.includes(k)).sort((a, b) => layoutRef.current[a].order - layoutRef.current[b].order);
  }, [actStage, lockedRoute, activeDeskFiles, sealedDossierHeld, dossiers, lang, layoutTick,rack,cargo]);

  const sheetYMapRef = useRef<Partial<Record<SurfaceItemKey, number>>>({});
  const activeSheetRef = useRef<SurfaceItemKey | null>(null);
  const activeTagRef = useRef<string | null>(null);

  // Loose tag card 3D positions (keyed by card.id)
  const tagPosRef = useRef<Record<string, { x: number; z: number; dealtAt?: number }>>({});
  const tagGroupRefs = useRef<Record<string, THREE.Group | null>>({});

  // Group refs for smooth 60fps dragging & scaling without React re-renders
  const itemGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const itemShadowRefs = useRef<Record<string, THREE.Mesh | null>>({});

  // Helper: compute highest resting paper top under an arbitrary footprint (prevents floating OR clipping)
  const getSurfaceTopUnder = useCallback((cx: number, cz: number, halfW: number, halfH: number): number => {
    let maxTop = DESK_TOP_Y;
    for (const key of surfaceKeys) {
      if (activeSheetRef.current === key) continue;
      const item = layoutRef.current[key];
      const y = sheetYMapRef.current[key] ?? item.targetY;
      const effHalfW = (item.w * item.scale) * 0.5;
      const effHalfH = (item.h * item.scale) * 0.5;
      if (Math.abs(cx - item.x) <= effHalfW + halfW && Math.abs(cz - item.z) <= effHalfH + halfH) {
        maxTop = Math.max(maxTop, y + 0.0044);
      }
    }
    return maxTop;
  }, [surfaceKeys]);

  // Expose live paper heightfield to OrganicMutations3D
  useEffect(() => {
    if (!paperSurface) return;
    paperSurface.current = (x, z) => {
      let step = 0;
      for (const key of surfaceKeys) {
        const group = itemGroupRefs.current[key];
        const item = layoutRef.current[key];
        if (!group || !group.visible || group.position.y >= HAND_HEIGHT - 0.004) continue;
        const effW = item.w * item.scale;
        const effH = item.h * item.scale;
        const edge = Math.max(
          Math.abs(x - group.position.x) - effW / 2,
          Math.abs(z - group.position.z) - effH / 2
        );
        if (edge > 0.013) continue;
        const top = Math.max(0.004, group.position.y - DESK_TOP_Y + 0.0018);
        step = Math.max(step, top * (1 - THREE.MathUtils.smoothstep(edge, 0, 0.013)));
      }
      return step;
    };
    return () => { paperSurface.current = null; };
  }, [paperSurface, surfaceKeys]);

  const dragSessionRef = useRef<(() => void) | null>(null);
  const rackLift = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null);
  const [markerHovered,setMarkerHovered] = useState(false);

  const beginPointerSession = (
    pointerId: number,
    move: (event: PointerEvent) => void,
    finish: (canceled: boolean) => void
  ) => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (event.pointerType === 'mouse' && !(event.buttons & 1)) cancel();
      else move(event);
    };
    const cancel = () => end(true);
    const onCancel = (event: PointerEvent) => {
      if (event.pointerId === pointerId) cancel();
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      move(event);
      end(false);
    };
    const end = (canceled: boolean) => {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      window.removeEventListener('blur', cancel);
      dragSessionRef.current = null;
      finish(canceled);
    };
    dragSessionRef.current = cancel;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('blur', cancel);
  };

  useEffect(() => {
    if (!isOverheadDocs || blocked) dragSessionRef.current?.();
    const cancel = (e:KeyboardEvent) => {
      if(e.key==='Escape' && dragSessionRef.current) {
        e.preventDefault(); e.stopImmediatePropagation(); dragSessionRef.current();
      }
    };
    window.addEventListener('keydown',cancel,true);
    return () => { window.removeEventListener('keydown',cancel,true); dragSessionRef.current?.(); };
  }, [isOverheadDocs,blocked]);

  useEffect(() => {
    const undo = (event:KeyboardEvent) => {
      if (!isOverheadDocs || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase()!=='z') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!container && !blocked && !cargo && !dragSessionRef.current) onUndoRedaction?.();
    };
    window.addEventListener('keydown',undo,true);
    return ()=>window.removeEventListener('keydown',undo,true);
  },[isOverheadDocs,container,blocked,cargo,onUndoRedaction]);

  // =================== HIGH-RES CANVAS TEXTURES ===================
  const dossierTextures = useMemo(() => {
    const map = {} as Record<
      Ch01DocId,
      { canvas: HTMLCanvasElement; baseCanvas: HTMLCanvasElement; texture: THREE.CanvasTexture; baseKey: string }
    >;
    ALL_DOSSIERS.forEach((docId) => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1360;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = 8;
      map[docId] = { canvas: c, baseCanvas: document.createElement('canvas'), texture: t, baseKey: '' };
    });
    return map;
  }, []);

  const refTextures = useMemo(() => {
    const map = {} as Record<
      Ch01RefId,
      { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }
    >;
    ALL_REFS.forEach((refId) => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1360;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = 8;
      map[refId] = { canvas: c, texture: t };
    });
    return map;
  }, []);

  const arthurNoteTex = useMemo(() => createArthurNoteTexture(lang), [lang]);
  const blankTag = useMemo(() => {
    const card = document.createElement('canvas');
    card.width=512; card.height=340;
    renderTagCardCanvas(card,[],lang,null);
    const tex=new THREE.CanvasTexture(card);
    tex.colorSpace=THREE.SRGBColorSpace;
    return tex;
  },[lang]);
  useEffect(()=>()=>blankTag.dispose(),[blankTag]);
  const manualCoverTex = useMemo(() => createManualCoverTexture(lang), [lang]);

  const photoAsset = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = FAMILY_PHOTO_W;
    c.height = FAMILY_PHOTO_H;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  const photoImgRef = useRef<HTMLImageElement | null>(null);
  const photoBlurRef = useRef<HTMLCanvasElement | null>(null);
  const photoPointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const photoRapidUntilRef = useRef<number>(0);
  const photoLastDrawRef = useRef<number>(0);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      photoImgRef.current = img;
      photoBlurRef.current = createBlurredPhotoOffscreen(img);
      compositeFamilyPhotoCanvas(
        photoAsset.canvas,
        img,
        photoBlurRef.current,
        { x: 0.5, y: 0.5, active: false },
        0,
        0
      );
      photoAsset.texture.needsUpdate = true;
    };
    img.src = withBase(VINTAGE_PHOTOS.family_2582.src);
    return () => { img.onload = null; };
  }, [photoAsset]);

  useEffect(() => {
    const img = photoImgRef.current;
    const blur = photoBlurRef.current;
    if (actStage !== 1 || !img || !blur) return;
    photoPointerRef.current.active = false;
    photoRapidUntilRef.current = 0;
    compositeFamilyPhotoCanvas(photoAsset.canvas, img, blur, photoPointerRef.current, 0, 0);
    photoAsset.texture.needsUpdate = true;
  }, [actStage, photoAsset]);

  useEffect(() => {
    return () => {
      ALL_DOSSIERS.forEach((id) => dossierTextures[id].texture.dispose());
      ALL_REFS.forEach((id) => refTextures[id].texture.dispose());
      photoAsset.texture.dispose();
    };
  }, [dossierTextures, refTextures, photoAsset]);

  useEffect(() => {
    ALL_REFS.forEach((refId) => {
      renderCh01ReferenceCanvas(refTextures[refId].canvas, getDeskReference(actStage, refId, lang), lang);
      refTextures[refId].texture.needsUpdate = true;
    });
  }, [actStage, lang, refTextures]);

  const paintDossierInk = useCallback((docId: Ch01DocId, points?: RedactionStroke['points']) => {
    const { canvas, baseCanvas, texture } = dossierTextures[docId];
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.save();
    ctx.scale(canvas.width / DOSSIER_W, canvas.height / DOSSIER_H);
    const grace = actStage === 3 && lockedRoute === 'B';
    drawChiselStrokePath(ctx, redactionHistory[docId] ?? [], points, grace);
    ctx.restore();
    texture.needsUpdate = true;
  }, [dossierTextures, redactionHistory, actStage, lockedRoute]);

  useEffect(() => {
    ALL_DOSSIERS.forEach((docId) => {
      const { status } = dossiers[docId];
      const asset = dossierTextures[docId];
      const baseKey = `${actStage}:${lockedRoute}:${lang}:${status}`;
      if (asset.baseKey !== baseKey) {
        renderCh01DossierCanvas(asset.baseCanvas, getDeskDossier(actStage, docId, lang, lockedRoute), lang, [], status);
        asset.baseKey = baseKey;
      }
      paintDossierInk(docId);
    });
  }, [actStage, lockedRoute, lang, dossiers, dossierTextures, paintDossierInk]);

  // =================== UNIFIED 3D OPTICAL MAGNIFYING GLASS ===================
  const MAG_LENS_R = 0.074;
  const MAG_ZOOM = 2.2;
  const MAG_CANVAS_SIZE = 512;
  const magGroupRef = useRef<THREE.Group>(null);
  const magGrip = useRef<THREE.Group>(null);
  const magPosRef = useRef<{ x: number; z: number; rotY: number }>({
    x: -.032, z: .533,
    rotY: 1.24,
  });
  const magLensCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = MAG_CANVAS_SIZE;
    c.height = MAG_CANVAS_SIZE;
    return c;
  }, []);
  const magLensTexture = useMemo(() => {
    const t = new THREE.CanvasTexture(magLensCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [magLensCanvas]);

  useEffect(() => {
    return () => magLensTexture.dispose();
  }, [magLensTexture]);

  const updateMagnifierLens = useCallback((inspectPhoto = false) => {
    if (!hasMagnifierOnDesk || isMagnifierFocused) return;
    const ctx = magLensCanvas.getContext('2d');
    if (!ctx) return;

    // Lens disc is centered at magGroupRef origin [0, 0, 0] and world axis-aligned (zero skew!)
    // Composite all visible sheets in stacking order so overlapping edges render seamlessly inside the glass.
    const { x: lensX, z: lensZ } = magPosRef.current;
    const S = MAG_CANVAS_SIZE;
    const half = S * 0.5;
    const sampleRadius = MAG_LENS_R / MAG_ZOOM;
    const pixelsPerUnit = S / (sampleRadius * 2);
    const { current: layout } = layoutRef;
    const orderedKeys = [...surfaceKeys].sort((a, b) => layout[a].order - layout[b].order);
    let centerKey: SurfaceItemKey | undefined;

    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 4, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(28, 46, 38, 0.24)';
    ctx.fillRect(0, 0, S, S);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Sample the actual card and receipt canvases. A stamped return has
    // its own layer of printing, which must not disappear behind the glass.
    const print = (face: THREE.Object3D | undefined, x:number, z:number, w:number, h:number, yaw=0) => {
      if (!(face instanceof THREE.Mesh) || Math.abs(lensX-x)>w/2+sampleRadius+.002 ||
          Math.abs(lensZ-z)>h/2+sampleRadius+.002) return;
      const source = face.material.map?.image;
      if (!source) return;
      ctx.save();
      ctx.translate(half+(x-lensX)*pixelsPerUnit,half+(z-lensZ)*pixelsPerUnit);
      ctx.rotate(-yaw);
      ctx.scale(pixelsPerUnit,pixelsPerUnit);
      ctx.drawImage(source,-w/2,-h/2,w,h);
      ctx.restore();
      if (Math.abs(lensX-x)<w/2 && Math.abs(lensZ-z)<h/2) centerKey=undefined;
    };
    const cardPrint = (card: CorrectionTagCard) => {
      const group = tagGroupRefs.current[card.id];
      if (group && activeTagRef.current!==card.id)
        print(group.getObjectByName('tag-print'),group.position.x,group.position.z,TAG_3D_W,TAG_3D_H);
    };
    for (const key of orderedKeys) {
      const item = layout[key];
      const effW = item.w * item.scale;
      const effH = item.h * item.scale;
      if (
        Math.abs(lensX - item.x) > effW * 0.5 + sampleRadius + .025 ||
        Math.abs(lensZ - item.z) > effH * 0.5 + sampleRadius
      ) {
        continue;
      }
      if (Math.abs(lensX - item.x) <= effW * 0.5 && Math.abs(lensZ - item.z) <= effH * 0.5) {
        centerKey = key;
      }

      const sourceCanvas =
        key === 'family_photo'
          ? photoAsset.canvas
          : key === 'arthur_note'
          ? (arthurNoteTex.image as HTMLCanvasElement)
          : key === 'ref101' || key === 'ref102'
          ? refTextures[key].canvas
          : dossierTextures[key].canvas;
      if (!sourceCanvas) continue;
      ctx.drawImage(
        sourceCanvas,
        (item.x - effW * 0.5 - lensX + sampleRadius) * pixelsPerUnit,
        (item.z - effH * 0.5 - lensZ + sampleRadius) * pixelsPerUnit,
        effW * pixelsPerUnit,
        effH * pixelsPerUnit
      );
      if (isDossierKey(key)) {
        print(itemGroupRefs.current[key]?.getObjectByName('receipt-print'),
          item.x+effW*.12,item.z+effH*.4,SLIP_3D_W,SLIP_3D_H,.025);
        for (const card of tagCards) if (card.attachedDocId===key) cardPrint(card);
      }
    }
    for (const card of tagCards) if (!card.attachedDocId) cardPrint(card);
    ctx.restore();

    if (centerKey === 'family_photo') {
      const photo = layout.family_photo;
      const effW = photo.w * photo.scale;
      const effH = photo.h * photo.scale;
      photoPointerRef.current = {
        x: (lensX - photo.x) / effW + 0.5,
        y: (lensZ - photo.z) / effH + 0.5,
        active: true,
      };
      if (inspectPhoto && actStage >= 2 && isOverheadDocs) onMagnifierEvade?.();
    } else if (inspectPhoto) {
      photoPointerRef.current.active = false;
    }

    // Subtle optical glass curvature sheen & inner bevel ring
    const grad = ctx.createRadialGradient(S * 0.34, S * 0.30, S * 0.03, half, half, half);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.02)');
    grad.addColorStop(0.88, 'rgba(18, 28, 24, 0.08)');
    grad.addColorStop(1, 'rgba(12, 18, 15, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(230, 218, 186, 0.32)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(half, half, half - 6, 0, Math.PI * 2);
    ctx.stroke();

    magLensTexture.needsUpdate = true;
  }, [
    hasMagnifierOnDesk,
    magLensCanvas,
    magLensTexture,
    dossierTextures,
    refTextures,
    photoAsset,
    arthurNoteTex,
    actStage,
    surfaceKeys,
    tagCards,
    isMagnifierFocused,
    isOverheadDocs,
    onMagnifierEvade,
  ]);

  useEffect(() => {
    updateMagnifierLens();
  }, [layoutTick, hasMagnifierOnDesk, redactionHistory, dossiers, lang, updateMagnifierLens]);

  // =================== RAYCAST HELPER ===================
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const hitVec = useMemo(() => new THREE.Vector3(), []);
  const sheetRayPlane = useMemo(() => DESK_RAY_PLANE.clone(), []);

  const raycastToDesk = useCallback(
    (clientX: number, clientY: number, y = DESK_TOP_Y): THREE.Vector3 | null => {
      const rect = gl.domElement.getBoundingClientRect();
      ndcVec.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndcVec, camera);
      sheetRayPlane.constant = -y;
      return raycaster.ray.intersectPlane(sheetRayPlane, hitVec);
    },
    [camera, gl, ndcVec, raycaster, hitVec, sheetRayPlane]
  );

  const strokeRef = useRef<{
    docId: Ch01DocId;
    points: RedactionStroke['points'];
    dirty: boolean;
  } | null>(null);
  const heldMarkerRef = useRef<THREE.Group>(null);
  const parkedMarkerBodyRef = useRef<THREE.Group>(null);
  const nibPreviewRef = useRef<THREE.Mesh>(null);
  const magDraggingRef = useRef(false);

  const bringSheetForward = (key: SurfaceItemKey) => {
    layoutRef.current[key].order = ++topOrderRef.current;
    setLayoutTick((tick) => tick + 1);
  };

  useEffect(() => {
    if (!markerMode && strokeRef.current) dragSessionRef.current?.();
  }, [markerMode]);

  const looseTagIndices = useMemo(
    () => new Map(tagCards.filter((card) => !card.attachedDocId).map((card, index) => [card.id, index])),
    [tagCards]
  );

  const getTagCard3DPos = useCallback((card: CorrectionTagCard, looseIndex: number): [number, number, number] => {
    if (card.attachedDocId) {
      const host = layoutRef.current[card.attachedDocId];
      const s = host.scale;
      return [
        host.x + host.w * s * 0.34,
        (sheetYMapRef.current[card.attachedDocId] ?? host.targetY) + CLIP_Y_OFFSET,
        host.z - host.h * s * 0.38,
      ];
    }
    // Deal below the documents, away from the ledger headings and the lens.
    const park = tagPosRef.current[card.id] ??= {
      x: .232 - (looseIndex % 2) * .012, z: .504 + (looseIndex % 4) * .023,
      dealtAt: performance.now(),
    };
    const baseSurfaceY = getSurfaceTopUnder(park.x, park.z, TAG_3D_W * 0.45, TAG_3D_H * 0.45);
    const step = looseTagIndices.size <= 5 ? 0.0024 : 0.012 / Math.max(1, looseTagIndices.size);
    const y = baseSurfaceY + 0.0018 + looseIndex * step;
    return [park.x, Math.min(y, HAND_HEIGHT - 0.004), park.z];
  }, [getSurfaceTopUnder, looseTagIndices.size]);

  const dispatch = () => {
    if (isDeskIdle) return onEnterDocsFocus();
    if (dragSessionRef.current || !isOverheadDocs || activeChuteOp || phase!=='latched' || dispatchLock.current) return;
    dispatchLock.current=true;
    soundEngine.playPneumaticSuction();
    setPhase('sending');
  };
  const latch = () => {
    if ((!cargo && capsule.length>0) || activeChuteOp || phase!=='open') return;
    if (tag && cargo) {
      onMoveTagCard?.(tag,0,0,cargo);
      setCapsule(old=>old.filter(p=>p.id!==tag).map(p=>({...p,clipped:true})));
    }
    setPhase('latched');
    close('capsule');
    soundEngine.playMetalLatch();
  };
  const pending=surfaceKeys.filter(isDossierKey).filter(id=>dossiers[id].status==='pending')
  function identify(id:string):Item{
    const key=id as SurfaceItemKey
    if(isDossierKey(key))return {id,type:'document',pending:dossiers[key].status==='pending',clipped:!!attached(key)}
    return {id,type:id==='family_photo'?'photo':id==='arthur_note'?'note':id.startsWith('ref')?'reference':'tag'}
  }
  function describe(id:string){
    const key=id as SurfaceItemKey
    if(isDossierKey(key))return {title:getDeskDossier(actStage,key,lang, lockedRoute).code,
      redacted:!!redactionHistory[key]?.length,approved:dossiers[key].status==='approved'}
    if(key==='ref101'||key==='ref102'){
      const r=getDeskReference(actStage,key,lang)
      return {title:lang==='zh'?r.mastheadZh:r.mastheadEn}
    }
    const zh=lang==='zh'
    return {title:key==='family_photo'?(zh?'全家福':'Family photo'):key==='arthur_note'?(zh?'亚瑟的便条':"Arthur’s note"):(zh?'更正分类卡':'Correction tag')}
  }
  function removeStored(id:string){
    setRack(old=>old.filter(p=>p.id!==id))
    setCapsule(old=>old.filter(p=>p.id!==id))
  }
  function transfer(id:string,kind:Kind,at?:{x:number,y:number}):Drop{
    if(kind!=='rack'&&kind!=='capsule')return false
    if((kind==='capsule'||capsule.some(p=>p.id===id))&&(phase!=='open'||activeChuteOp))return false
    const item=identify(id)
    const p=place(kind,kind==='rack'?visibleRack:capsule,item,at)
    if(!p)return false
    return ()=>{
      removeStored(id)
      if(item.type==='tag'&&tagCards.some(c=>c.id===id&&c.attachedDocId))onMoveTagCard?.(id,0,0,null)
      if(kind==='rack')setRack([...visibleRack.filter(q=>q.id!==id),p])
      else setCapsule(old=>[...old,p])
      soundEngine.playPaperRustle()
    }
  }
  function hover(id:string,x:number,y:number):Drop{
    const action=previewGrid(identify(id),x,y,(kind,at)=>transfer(id,kind,at))
    if(action!==null)return action
    const hit=raycastToDesk(x,y)
    if(!hit)return false
    if(identify(id).type==='tag'&&Math.abs(hit.x-TAG_HOLDER_POS[0])<.105&&Math.abs(hit.z-TAG_HOLDER_POS[2])<.063)
      return ()=>{
        removeStored(id)
        delete tagPosRef.current[id]
        onReturnTagCard?.(id)
        soundEngine.playPaperclipSnap()
      }
    if(rackHit(hit))return transfer(id,'rack')
    if(phase==='open'&&saddleHit(hit))return transfer(id,'capsule')
    return null
  }
  function release(id:string,x:number,y:number){
    if(dragSessionRef.current)return
    const action=x||y?hover(id,x,y):null
    clearPreview()
    if(action!==null){if(action)action();return}
    const key=id as SurfaceItemKey
    const free = x || y ? undefined : zones.find(cx => surfaceKeys.every(k => {
      const o = layoutRef.current[k];
      return Math.abs(o.x-cx) >= (o.w+W)/2 || Math.abs(o.z-slotZ) >= (o.h+H)/2;
    }));
    // Clicking a spine on a full blotter trades like for like. A hand-drag
    // still goes to the exact spot chosen by the player, including a pile.
    const swap = !x && !y && free === undefined && isFullSheetKey(key) && stored.includes(id)
      ? isDossierKey(key)
        ? surfaceKeys.find(k=>isDossierKey(k) && dossiers[k].status==='approved')
          ?? surfaceKeys.find(isDossierKey)
        : surfaceKeys.find(k=>isFullSheetKey(k) && !isDossierKey(k))
      : undefined;
    const hit=x||y?raycastToDesk(x,y):swap ? layoutRef.current[swap]
      : {x:free ?? zones[Number(isDossierKey(key))],z:slotZ}
    if(!hit)return
    if (swap) {
      const pos = visibleRack.find(p=>p.id===id)!;
      setRack(prev=>prev.map(p=>p.id===id ? {...identify(swap),x:pos.x,y:pos.y} : p));
    } else {
      removeStored(id)
    }
    if(identify(id).type==='tag'){
      const pos=boundPaper({x:hit.x,z:hit.z,w:TAG_3D_W,h:TAG_3D_H})
      tagPosRef.current[id]=pos
      onMoveTagCard?.(id,pos.x,pos.z,null)
    }else{
      const sheet=layoutRef.current[key]
      sheet.returnX=sheet.returnZ=undefined
      const pos = boundPaper({...sheet,x:hit.x,z:hit.z})
      const nearby = isFullSheetKey(key) && snapPaper({...sheet,...pos},
        surfaceKeys.filter(isFullSheetKey).map(k=>layoutRef.current[k]))
      Object.assign(sheet,nearby || pos)
      bringSheetForward(key)
    }
    soundEngine.playPaperRustle()
  }
  function pullFromRack(key: Ch01DocId | Ch01RefId, e: ThreeEvent<PointerEvent>) {
    if (!isOverheadDocs || dragSessionRef.current || e.button !== 0 || blocked) return;
    e.stopPropagation();
    const preview = rackLift.current!;
    const spine = e.eventObject;
    preview.material.map = isDossierKey(key) ? dossierTextures[key].texture : refTextures[key].texture;
    const ox = e.clientX, oy = e.clientY;
    let end: [number,number] | null = null;
    beginPointerSession(e.pointerId, ev => {
      if (!end && Math.hypot(ev.clientX-ox,ev.clientY-oy)<5) return;
      const hit = raycastToDesk(ev.clientX,ev.clientY,HAND_HEIGHT);
      if (!hit) return;
      if (!end) soundEngine.playPaperRustle();
      end = [ev.clientX,ev.clientY];
      spine.visible = false;
      preview.visible = true;
      const pos = boundPaper({x:hit.x,z:hit.z,w:W,h:H});
      preview.position.set(pos.x,HAND_HEIGHT,pos.z);
      hover(key,ev.clientX,ev.clientY);
    }, cancelled => {
      spine.visible = true;
      preview.visible = false;
      clearPreview();
      if (cancelled) return;
      onHoverLabel(null);
      if (!end) release(key,0,0);
      else {
        const hit = raycastToDesk(...end);
        if (hit && !rackHit(hit)) release(key,...end);
      }
    });
  }
  useEffect(()=>{
    publish({contents:{rack:visibleRack.map(p=>({...p,...identify(p.id)})),capsule},describe,hover,release,original:actStage>=2,
      latch})
  },[lang,actStage,lockedRoute,phase,capsule,tagCards,dossiers,redactionHistory,rack,activeDeskFiles,sealedDossierHeld,activeChuteOp])

  const ruler = (key:SurfaceItemKey) => rows[key]===undefined ? null :
    <group position={[0,.002,rows[key]!]} >
      <mesh raycast={()=>null}><boxGeometry args={[.302,.0005,.0035]}/>
        <meshStandardMaterial color="#d1b477" metalness={.48}/></mesh>
      <mesh position={[-.144,.0001,0]} raycast={()=>null}><boxGeometry args={[.014,.0006,.009]}/>
        <meshStandardMaterial color="#816837"/></mesh>
    </group>;

  useFrame((state, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const now = performance.now();
    const blend = 1 - Math.exp(-clampedDt * 34);
    const liftBlend = 1 - Math.exp(-clampedDt * 18);
    let movedSheet = false;

    for (const key of surfaceKeys) {
      const item = layoutRef.current[key];
      const group = itemGroupRefs.current[key];
      if (!group) continue;

      if (item.returnX !== undefined) {
        item.x = THREE.MathUtils.lerp(item.x, item.returnX, blend);
        if (Math.abs(item.x - item.returnX) < 0.0006) {
          item.x = item.returnX;
          item.returnX = undefined;
        }
        group.position.x = item.x;
        movedSheet = true;
      }
      if (item.returnZ !== undefined) {
        item.z = THREE.MathUtils.lerp(item.z, item.returnZ, blend);
        if (Math.abs(item.z - item.returnZ) < 0.0006) {
          item.z = item.returnZ;
          item.returnZ = undefined;
        }
        group.position.z = item.z;
        movedSheet = true;
      }

      const isHeld = activeSheetRef.current === key;
      const reading = key==='arthur_note' && readingNote.current && isOverheadDocs;
      if(key==='arthur_note' && !isHeld) {
        group.position.x=THREE.MathUtils.lerp(group.position.x,reading?camera.position.x:item.x,liftBlend);
        group.position.z=THREE.MathUtils.lerp(group.position.z,reading?camera.position.z-.009:item.z,liftBlend);
        group.rotation.y=THREE.MathUtils.lerp(group.rotation.y,reading?.024:0,liftBlend);
      }
      const targetY = reading ? camera.position.y-.134/(Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov/2))*Math.min(1,state.size.width/state.size.height))
        : isHeld ? HAND_HEIGHT : item.targetY;
      const nextY = THREE.MathUtils.lerp(group.position.y, targetY, liftBlend);
      if (Math.abs(nextY - group.position.y) > 0.0001) {
        group.position.y = Math.abs(nextY - targetY) < 0.0002 ? targetY : nextY;
        movedSheet = true;
      }

      // Soft lift shadow shift when lifted off the desk
      const shadowMesh = itemShadowRefs.current[key];
      if (shadowMesh) {
        const liftFactor = THREE.MathUtils.clamp((group.position.y - item.targetY) / 0.04, 0, 1);
        shadowMesh.position.set(0.002 + liftFactor * 0.007, -0.0004, 0.002 + liftFactor * 0.007);
        const mat = shadowMesh.material as THREE.MeshBasicMaterial;
        mat.opacity = THREE.MathUtils.lerp(0.20, 0.11, liftFactor);
      }

      // Subtle paper drag tilt settling smoothly back to 0 on release
      if (!isHeld && Math.abs(group.rotation.z) > 0.0005) {
        group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, 0, liftBlend);
        if (Math.abs(group.rotation.z) < 0.0005) group.rotation.z = 0;
      }
      sheetYMapRef.current[key] = group.position.y;
    }

    // Keep attached and loose tag cards strictly synchronized with underlying sheet elevations
    for (const card of tagCards) {
      if (card.id === activeTagRef.current) continue;
      if (card.attachedDocId && !surfaceKeys.includes(card.attachedDocId)) continue;
      const looseIdx = looseTagIndices.get(card.id) ?? 0;
      const grp = tagGroupRefs.current[card.id];
      if (grp) {
        const [tx, ty, tz] = getTagCard3DPos(card, looseIdx);
        const park = tagPosRef.current[card.id];
        if (park?.dealtAt !== undefined && !card.attachedDocId) {
          const t = THREE.MathUtils.smoothstep(now-park.dealtAt,0,350);
          const arc = Math.sin(t*Math.PI);
          grp.position.set(THREE.MathUtils.lerp(TAG_HOLDER_POS[0],tx,t),
            THREE.MathUtils.lerp(DESK_TOP_Y+.048,ty,t)+arc*.072,
            THREE.MathUtils.lerp(TAG_HOLDER_POS[2],tz,t)-arc*.012);
          grp.rotation.set(.07*arc,-.14*arc,-.12*arc);
          if (t===1) {
            delete park.dealtAt;
            movedSheet = true;
          }
        } else {
          grp.position.set(tx,ty,tz);
          grp.rotation.set(0,0,0);
        }
      }
    }

    // Swing the grip inboard at the receiver. Keep the glass aligned to the
    // print, even when the wrist turns to clear the carrier and the marker.
    if (magGrip.current) {
      const m = magPosRef.current;
      const side = THREE.MathUtils.smoothstep(m.x,.16,.34);
      const turn = m.z < .25 ? .16 : m.z > .38 ? 3.03 : m.rotY > Math.PI/2 ? 3.03 : .16;
      const target = THREE.MathUtils.lerp(1.24,turn,side);
      m.rotY = THREE.MathUtils.damp(m.rotY,target,22,dt);
      magGrip.current.rotation.y = m.rotY;
    }

    // Keep optical magnifier smoothly grounded above whatever paper (or bare desk) is beneath it
    if (hasMagnifierOnDesk && !isMagnifierFocused && magGroupRef.current && !magDraggingRef.current) {
      const mx = magPosRef.current.x;
      const mz = magPosRef.current.z;
      const underY = getSurfaceTopUnder(mx, mz, 0.087, 0.087);
      const restY = underY + 0.008;
      const curY = magGroupRef.current.position.y;
      if (Math.abs(curY - restY) > 0.0002) {
        magGroupRef.current.position.y = THREE.MathUtils.lerp(curY, restY, liftBlend);
      }
    }


    const stroke = strokeRef.current;
    if (stroke?.dirty) {
      paintDossierInk(stroke.docId, stroke.points);
      stroke.dirty = false;
      movedSheet = true;
    }

    // Strict 100% mutual exclusion between parked marker pen and held marker pen
    const markerInHand = isOverheadDocs && Boolean(stroke || markerMode);
    if (parkedMarkerBodyRef.current) {
      parkedMarkerBodyRef.current.visible = !markerInHand;
    }

    if (heldMarkerRef.current && nibPreviewRef.current) {
      heldMarkerRef.current.visible = false;
      nibPreviewRef.current.visible = false;
      if (markerInHand) {
        raycaster.setFromCamera(state.pointer, camera);
        sheetRayPlane.constant = DESK_RAY_PLANE.constant;
        if (raycaster.ray.intersectPlane(sheetRayPlane, hitVec)) {
          if (hitVec.x >= -0.64 && hitVec.x <= 0.90 && hitVec.z >= 0.01 && hitVec.z <= 0.62) {
            heldMarkerRef.current.position.set(hitVec.x, HELD_MARKER_Y, hitVec.z);
            heldMarkerRef.current.visible = true;
          }
        }
        for (let index = surfaceKeys.length - 1; index >= 0; index--) {
          const key = surfaceKeys[index];
          const item = layoutRef.current[key];
          const y = sheetYMapRef.current[key];
          if (y === undefined) continue;
          const effW = item.w * item.scale;
          const effH = item.h * item.scale;
          sheetRayPlane.constant = -(y + 0.0016);
          if (!raycaster.ray.intersectPlane(sheetRayPlane, hitVec)) continue;
          if (Math.abs(hitVec.x - item.x) > effW / 2 || Math.abs(hitVec.z - item.z) > effH / 2) continue;
          if (isDossierKey(key) && dossiers[key].status === 'pending' && item.scale > 0.9) {
            const drawing = stroke?.docId === key;
            heldMarkerRef.current.position.set(hitVec.x, y + (drawing ? 0.0016 : 0.006), hitVec.z);
            heldMarkerRef.current.visible = true;
            if (!stroke) {
              nibPreviewRef.current.position.set(hitVec.x, y + 0.0020, hitVec.z);
              nibPreviewRef.current.visible = true;
            }
          }
          break;
        }
      }
    }

    if (movedSheet) updateMagnifierLens();

    // Dynamic gaze/cursor-evading family photo blur (~24fps)
    if (
      actStage >= 2 &&
      photoImgRef.current &&
      photoBlurRef.current &&
      now - photoLastDrawRef.current >= 42
    ) {
      photoLastDrawRef.current = now;
      const rapid =
        now < photoRapidUntilRef.current
          ? Math.max(0, (photoRapidUntilRef.current - now) / 160)
          : 0;
      compositeFamilyPhotoCanvas(
        photoAsset.canvas,
        photoImgRef.current,
        photoBlurRef.current,
        photoPointerRef.current,
        rapid,
        state.clock.elapsedTime,
        inkSpread(actStage, now),
        photoPeelAt == null ? 0 : Math.min(1, (now - photoPeelAt) / 1800),
        true
      );
      photoAsset.texture.needsUpdate = true;
      const photo = layoutRef.current.family_photo;
      if (hasMagnifierOnDesk && surfaceKeys.includes('family_photo') &&
          Math.abs(magPosRef.current.x-photo.x)<photo.w/2+MAG_LENS_R &&
          Math.abs(magPosRef.current.z-photo.z)<photo.h/2+MAG_LENS_R) {
        updateMagnifierLens();
      }
    }
  });

  const startMarkerStroke = (key: Ch01DocId, event: ThreeEvent<PointerEvent>) => {
    const item = layoutRef.current[key];
    const stroke = { docId: key, points: [] as RedactionStroke['points'], dirty: false };
    let lastSoundAt = performance.now();
    const sample = (clientX: number, clientY: number) => {
      const y = sheetYMapRef.current[key] ?? DESK_TOP_Y;
      const hit = raycastToDesk(clientX, clientY, y + 0.0016);
      if (!hit) return;
      const local=itemGroupRefs.current[key]?.worldToLocal(hit);
      if (!local) return;
      const x=THREE.MathUtils.clamp(local.x/item.w+.5,0,1)*DOSSIER_W;
      const pointY=THREE.MathUtils.clamp(local.z/item.h+.5,0,1)*DOSSIER_H;
      const last = stroke.points[stroke.points.length - 1];
      if (last && Math.hypot(x - last.x, pointY - last.y) < 1.3) return;
      stroke.points.push({ x, y: pointY });
      stroke.dirty = true;
    };
    sample(event.clientX, event.clientY);
    if (!stroke.points.length) return;
    strokeRef.current = stroke;
    document.body.style.cursor = 'crosshair';
    soundEngine.playMarkerStroke();

    beginPointerSession(event.pointerId, (move) => {
      const coalesced = move.getCoalescedEvents?.();
      if (coalesced?.length) coalesced.forEach((point) => sample(point.clientX, point.clientY));
      else sample(move.clientX, move.clientY);
      const now = performance.now();
      if (stroke.dirty && now - lastSoundAt > 125) {
        lastSoundAt = now;
        soundEngine.playMarkerStroke();
      }
    }, (canceled) => {
      strokeRef.current = null;
      document.body.style.cursor = 'default';
      if (canceled) {
        paintDossierInk(key);
      } else {
        paintDossierInk(key, stroke.points);
        onAddRedactionStroke?.(key, {
          id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          points: stroke.points,
          width: stroke.points.length === 1 ? 14 : 20,
        });
      }
    });
  };

  const handleSurfacePointerDown = (key: SurfaceItemKey, event: ThreeEvent<PointerEvent>) => {
    if (event.button !== 0 || dragSessionRef.current) return;
    event.stopPropagation();

    if (isDeskIdle) {
      if (key === 'arthur_note') { readingNote.current=true; onInspectStickyNote?.(); }
      soundEngine.playPaperRustle();
      onEnterDocsFocus();
      return;
    }
    if (!isOverheadDocs) return;

    const item = layoutRef.current[key];
    const isDossier = isDossierKey(key);
    const dState = isDossier ? dossiers[key] : null;

    const local=itemGroupRefs.current[key]?.worldToLocal(event.point.clone());
    const margin=local && Math.abs(local.x)>item.w/2-.016;
    if (isDossier && markerMode && !event.altKey && !margin) {
      if (dState?.status === 'pending' && item.scale > 0.9) {
        bringSheetForward(key);
        startMarkerStroke(key, event);
        return;
      }
    }

    const startHit = raycastToDesk(event.clientX, event.clientY, HAND_HEIGHT);
    if (!startHit) return;
    const startX = startHit.x;
    const startZ = startHit.z;
    const origX = item.x;
    const origZ = item.z;

    item.returnX = undefined;
    item.returnZ = undefined;
    activeSheetRef.current = key;
    bringSheetForward(key);
    if (key === 'arthur_note') onInspectStickyNote?.();
    if (isDossier) onInspectDossier?.(key);
    soundEngine.playPaperRustle();
    document.body.style.cursor = 'grabbing';

    let lastX=item.x, lastZ=item.z, lastTime=performance.now(), speed=0;
    let snap:ReturnType<typeof snapPaper>, target:'rack'|'carrier'|null=null;
    let movedPx=0, drop:Drop=null;
    const neighbors=surfaceKeys.filter(k=>k!==key&&isFullSheetKey(k)).map(k=>layoutRef.current[k]);
    beginPointerSession(event.pointerId, move=>{
      movedPx=Math.max(movedPx,Math.hypot(move.clientX-event.clientX,move.clientY-event.clientY));
      if (movedPx<4) return;
      const hit=raycastToDesk(move.clientX,move.clientY,HAND_HEIGHT);
      if(!hit) return;
      const next=boundPaper({...item,x:origX+hit.x-startX,z:origZ+hit.z-startZ});
      const vx=next.x-lastX;
      const now=performance.now();
      if (move.type!=='pointerup'||now-lastTime>75)
        speed=Math.hypot(vx,next.z-lastZ)*1000/Math.max(1,now-lastTime);
      lastTime=now; lastX=item.x=next.x; lastZ=item.z=next.z;
      const group=itemGroupRefs.current[key];
      if(group) {
        group.position.set(item.x,HAND_HEIGHT,item.z);
        group.rotation.z=THREE.MathUtils.clamp(-vx*1.35,-.02,.02);
      }
      drop=hover(key,move.clientX,move.clientY)
      const nextTarget=drop!==null?(saddleHit(hit)?'carrier':'rack'):null
      if(nextTarget!==target)setHot(target=nextTarget)
      snap=!target && !move.altKey && speed<.42 && isFullSheetKey(key)?snapPaper(item,neighbors,snap):undefined;
      if(guide.current){
        guide.current.visible=!!snap;
        if(snap) guide.current.position.set(snap.x,DESK_TOP_Y+.001,snap.z-item.h/2-.003);
      }
      if(key==='family_photo'&&actStage>=2){
        photoPointerRef.current={x:.55,y:.45,active:true};
        photoRapidUntilRef.current=now+140;
      }
      updateMagnifierLens();
    }, canceled=>{
      document.body.style.cursor='default';
      clearPreview()
      activeSheetRef.current=null;
      setHot(null);
      if(guide.current) guide.current.visible=false;
      if(canceled || target) {
        item.x=origX; item.z=origZ;
        itemGroupRefs.current[key]?.position.set(origX,item.targetY,origZ);
        if(!canceled && drop)drop()
      } else if(movedPx<4 && key==='arthur_note'){
        readingNote.current=true;
      } else if(movedPx<4 && local && isFullSheetKey(key) && Math.abs(local.x)>item.w/2-.016){
        const row=THREE.MathUtils.clamp(local.z+.005,-.197,.197);
        setRows(r=>({...r,[key]:Math.abs((r[key]??1)-row)<.009?undefined:row}));
        soundEngine.playMetalLatch();
      } else if(snap){
        item.returnX=snap.x; item.returnZ=snap.z;
      }
      if (key === 'family_photo') photoPointerRef.current.active = false;
    });
  };

  const handleTagCardPointerDown = (
    card: CorrectionTagCard,
    looseIndex: number,
    event: ThreeEvent<PointerEvent>,
    setClipReady: (ready: boolean) => void
  ) => {
    if (event.button !== 0 || !isOverheadDocs || dragSessionRef.current) return;
    event.stopPropagation();
    const startHit = raycastToDesk(event.clientX, event.clientY);
    if (!startHit) return;
    const startX = startHit.x;
    const startZ = startHit.z;
    const [origX, , origZ] = getTagCard3DPos(card, looseIndex);
    if (tagPosRef.current[card.id]) delete tagPosRef.current[card.id].dealtAt;
    const category = tagCategoryAt(event.uv);
    let tagDrop:Drop=null;
    let dragged = false;
    let curX = origX;
    let curZ = origZ;
    let matchedDoc: Ch01DocId | null = null;
    const pending = surfaceKeys.filter(isDossierKey)
      .filter((key) => dossiers[key].status === 'pending').reverse();

    beginPointerSession(event.pointerId, (move) => {
      dragged ||= Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY) >= 10;
      if (!dragged) return;
      const hit = raycastToDesk(move.clientX, move.clientY);
      if (!hit) return;
      tagDrop=hover(card.id,move.clientX,move.clientY);
      const overCarrier=phase==='open'&&saddleHit(hit);
      setHot(overCarrier?'carrier':null);
      activeTagRef.current = card.id;
      document.body.style.cursor = 'grabbing';
      const bound=boundPaper({x:origX+hit.x-startX,z:origZ+hit.z-startZ,w:TAG_3D_W,h:TAG_3D_H});
      curX=bound.x;
      curZ=bound.z;
      matchedDoc = pending.find((id) => {
        const d = layoutRef.current[id];
        const effW = d.w * d.scale;
        const effH = d.h * d.scale;
        const dx = Math.abs(curX - d.x);
        const dz = Math.abs(curZ - d.z);
        return (dx <= effW * 0.65 && dz <= effH * 0.62) ||
          (dx < (effW + TAG_3D_W) / 2 && dz < (effH + TAG_3D_H) / 2);
      }) ?? null;
      tagGroupRefs.current[card.id]?.position.set(curX, HAND_HEIGHT, curZ);
      setClipReady(matchedDoc !== null);
    }, (canceled) => {
      setHot(null);
      clearPreview();setClipReady(false);
      activeTagRef.current = null;
      document.body.style.cursor = 'default';
      if (canceled) {
        tagGroupRefs.current[card.id]?.position.set(...getTagCard3DPos(card, looseIndex));
        return;
      }
      if (!dragged) {
        if (category) {
          soundEngine.playCheckboxTick();
          onToggleTagCategory?.(card.id, category);
        }
        return;
      }
      if (tagDrop!==null) {
        tagGroupRefs.current[card.id]?.position.set(...getTagCard3DPos(card,looseIndex));
        if(tagDrop)tagDrop();
        return;
      }
      if (matchedDoc) {
        soundEngine.playPaperclipSnap();
        bringSheetForward(matchedDoc);
      }
      tagPosRef.current[card.id] = { x: curX, z: curZ };
      tagGroupRefs.current[card.id]?.position.set(...getTagCard3DPos({ ...card, attachedDocId: matchedDoc }, looseIndex));
      onMoveTagCard?.(card.id, curX, curZ, matchedDoc);
    });
  };

  const handleMagnifierPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.button !== 0 || dragSessionRef.current) return;
    event.stopPropagation();
    if (isDeskIdle) {
      onFocusMagnifier();
      return;
    }
    if (!isOverheadDocs) return;

    const startHit = raycastToDesk(event.clientX, event.clientY, MAGNIFIER_DRAG_Y);
    if (!startHit) return;
    const startX = startHit.x;
    const startZ = startHit.z;
    const origX = magPosRef.current.x;
    const origZ = magPosRef.current.z;
    document.body.style.cursor = 'grabbing';
    magDraggingRef.current = true;
    magGroupRef.current?.position.set(origX, MAGNIFIER_DRAG_Y, origZ);
    updateMagnifierLens(true);

    beginPointerSession(event.pointerId, (move) => {
      const hit = raycastToDesk(move.clientX, move.clientY, MAGNIFIER_DRAG_Y);
      if (!hit) return;
      const {x,z}=boundPaper({x:origX+hit.x-startX,z:origZ+hit.z-startZ,w:.174,h:.174});
      magPosRef.current.x = x;
      magPosRef.current.z = z;
      magGroupRef.current?.position.set(x, MAGNIFIER_DRAG_Y, z);
      updateMagnifierLens(true);
    }, canceled => {
      if (canceled) Object.assign(magPosRef.current,{x:origX,z:origZ});
      if (canceled) updateMagnifierLens();
      document.body.style.cursor = 'default';
      magDraggingRef.current = false;
      const restY = getSurfaceTopUnder(magPosRef.current.x, magPosRef.current.z, 0.087, 0.087) + 0.008;
      magGroupRef.current?.position.set(magPosRef.current.x, restY, magPosRef.current.z);
      photoPointerRef.current.active = false;
    });
  };

  return (
    <group>
      {/* 1. ALL PHYSICAL 3D ARCHIVAL PAPERS, REFERENCE BULLETINS, ARTHUR NOTE & FAMILY PHOTO */}
      {surfaceKeys.map((key, stackIdx) => {
        const item = layoutRef.current[key];
        item.targetY = SHEET_BASE_Y + stackIdx * SHEET_STEP_Y;
        const yPos = activeSheetRef.current === key ? HAND_HEIGHT : item.targetY;
        sheetYMapRef.current[key] = yPos;

        if (key === 'arthur_note') {
          return (
            <group
              key={key}
              ref={(el) => { itemGroupRefs.current[key] = el; }}
              position={[item.x, yPos, item.z]}
              scale={[item.scale, 1, item.scale]}
            >
              <mesh
                ref={(el) => { itemShadowRefs.current[key] = el; }}
                position={[0.002, -0.0004, 0.002]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={() => null}
              >
                <planeGeometry args={[item.w + 0.005, item.h + 0.005]} />
                <meshBasicMaterial color="#090806" transparent opacity={0.20} depthWrite={false} />
              </mesh>
              <mesh
                position={[0, 0.0006, 0]}
                receiveShadow
                onPointerOver={(e) => {
                  if (!isDeskIdle && !isOverheadDocs) return;
                  e.stopPropagation();
                  onHoverLabel(lang === 'zh' ? '亚瑟的便签' : "Arthur's Sticky Note");
                  document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverLabel(null);
                  document.body.style.cursor = 'default';
                }}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <boxGeometry args={[item.w, 0.0012, item.h]} />
                <meshStandardMaterial color="#e8d886" roughness={0.88} flatShading />
              </mesh>
              <mesh
                position={[0, 0.0016, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <planeGeometry args={[item.w, item.h]} />
                <meshBasicMaterial {...PAPER_FACE} map={arthurNoteTex} toneMapped={false} color="#f0ebdc" />
              </mesh>
            </group>
          );
        }

        if (key === 'family_photo') {
          return (
            <group
              key={key}
              ref={(el) => { itemGroupRefs.current[key] = el; }}
              position={[item.x, yPos, item.z]}
              scale={[item.scale, 1, item.scale]}
            >
              <mesh
                ref={(el) => { itemShadowRefs.current[key] = el; }}
                position={[0.002, -0.0004, 0.002]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={() => null}
              >
                <planeGeometry args={[item.w + 0.006, item.h + 0.006]} />
                <meshBasicMaterial color="#090806" transparent opacity={0.22} depthWrite={false} />
              </mesh>
              <mesh position={[0, 0.0006, 0]} receiveShadow>
                <boxGeometry args={[item.w, 0.0012, item.h]} />
                <meshStandardMaterial color="#dfd8c8" roughness={0.72} flatShading />
              </mesh>
              <mesh
                position={[0, 0.0016, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerOver={(e) => {
                  if (!isDeskIdle && !isOverheadDocs) return;
                  e.stopPropagation();
                  onHoverLabel(lang === 'zh' ? '家庭合影' : 'Family Photograph');
                  document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
                }}
                onPointerMove={(e) => {
                  if (actStage < 2 || !isOverheadDocs || !e.uv) return;
                  const nx = e.uv.x;
                  const ny = 1 - e.uv.y;
                  const speed = Math.hypot(
                    nx - photoPointerRef.current.x,
                    ny - photoPointerRef.current.y
                  );
                  if (speed > 0.11) {
                    photoRapidUntilRef.current = performance.now() + 160;
                  }
                  photoPointerRef.current = { x: nx, y: ny, active: true };
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  photoPointerRef.current.active = false;
                  onHoverLabel(null);
                  document.body.style.cursor = 'default';
                }}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <planeGeometry args={[item.w, item.h]} />
                <meshStandardMaterial {...PAPER_FACE} map={photoAsset.texture} roughness={0.55} />
              </mesh>
            </group>
          );
        }

        if (key === 'ref101' || key === 'ref102') {
          const refSpec = getDeskReference(actStage, key, lang);
          return (
            <group
              key={key}
              ref={(el) => { itemGroupRefs.current[key] = el; }}
              position={[item.x, yPos, item.z]}
              scale={[item.scale, 1, item.scale]}
            >
              {ruler(key)}
              <mesh
                ref={(el) => { itemShadowRefs.current[key] = el; }}
                position={[0.002, -0.0004, 0.002]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={() => null}
              >
                <planeGeometry args={[item.w + 0.008, item.h + 0.008]} />
                <meshBasicMaterial color="#090806" transparent opacity={0.20} depthWrite={false} />
              </mesh>
              <mesh position={[0, 0.0006, 0]} receiveShadow>
                <boxGeometry args={[item.w, 0.0012, item.h]} />
                <meshStandardMaterial color="#d2c9b4" roughness={0.9} flatShading />
              </mesh>
              <mesh
                position={[0, 0.0016, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerOver={(e) => {
                  if (!isDeskIdle && !isOverheadDocs) return;
                  e.stopPropagation();
                  if (isOverheadDocs) onCue('drag');
                  else onHoverLabel(lang === 'zh' ? refSpec.mastheadZh : refSpec.mastheadEn);
                  document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverLabel(null);
                  document.body.style.cursor = 'default';
                }}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <planeGeometry args={[item.w, item.h]} />
                <meshBasicMaterial {...PAPER_FACE} map={refTextures[key].texture} onBeforeCompile={printedPaper} toneMapped={false} />
              </mesh>
            </group>
          );
        }

        // Deliverable Official Filing Ledger Dossiers (d101, d102, d103)
        const docSpec = getDeskDossier(actStage, key, lang, lockedRoute);
        const dState = dossiers[key] ?? DEFAULT_DOSSIERS[key];

        return (
          <group
            key={key}
            ref={(el) => { itemGroupRefs.current[key] = el; }}
            position={[item.x, yPos, item.z]}
            scale={[item.scale, 1, item.scale]}
          >
            {ruler(key)}
            {/* Soft contact / lift shadow */}
            <mesh
              ref={(el) => { itemShadowRefs.current[key] = el; }}
              position={[0.002, -0.0004, 0.002]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={() => null}
            >
              <planeGeometry args={[item.w + 0.008, item.h + 0.008]} />
              <meshBasicMaterial color="#090806" transparent opacity={0.20} depthWrite={false} />
            </mesh>
            {/* Paper Slab */}
            <mesh position={[0, 0.0006, 0]} receiveShadow>
              <boxGeometry args={[item.w, 0.0012, item.h]} />
              <meshStandardMaterial color="#e6dfd0" roughness={0.86} flatShading />
            </mesh>
            {/* High-Res 1024x1360 Ledger + Baked Redaction Strokes + Approved Stamp */}
            <mesh
              position={[0, 0.0016, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              onPointerOver={(e) => {
                if (!isDeskIdle && !isOverheadDocs) return;
                e.stopPropagation();
                if (isOverheadDocs) onCue(markerMode && dState.status==='pending' ? 'ink' : 'drag');
                else onHoverLabel(
                  lang === 'zh'
                    ? `${docSpec.code} · ${docSpec.titleZh}`
                    : `${docSpec.code} · ${docSpec.titleEn}`
                );
                document.body.style.cursor =
                  isOverheadDocs &&
                  markerMode &&
                  dState.status === 'pending' &&
                  item.scale > 0.9
                    ? 'crosshair'
                    : isOverheadDocs
                    ? 'grab'
                    : 'pointer';
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                onHoverLabel(null);
                document.body.style.cursor = 'default';
              }}
              onPointerDown={(e) => handleSurfacePointerDown(key, e)}
            >
              <planeGeometry args={[item.w, item.h]} />
              <meshBasicMaterial {...PAPER_FACE} map={dossierTextures[key].texture} onBeforeCompile={printedPaper} toneMapped={false} />
            </mesh>

            {/* Physical Returned Feedback Slip Clipped to Dossier Bottom-Right Margin (clear of FORM header & rows) */}
            {dState.feedbackSlip && (
              <FeedbackSlip3DMesh
                slip={dState.feedbackSlip}
                lang={lang}
                position={[item.w * 0.12, SLIP_Y_OFFSET, item.h * 0.40]}
              />
            )}
          </group>
        );
      })}

      {/* 2. PHYSICAL 3D CORRECTION TAG CARDS (LOOSE & CLIPPED TO DOSSIERS) */}
      {tagCards.map((card) => {
        if (card.id===tag||stored.includes(card.id)) return null;
        if (card.attachedDocId && !surfaceKeys.includes(card.attachedDocId)) return null;
        const looseIndex = looseTagIndices.get(card.id) ?? 0;
        const liveGroup = tagGroupRefs.current[card.id];
        const pos: [number, number, number] = activeTagRef.current === card.id && liveGroup
          ? [liveGroup.position.x, HAND_HEIGHT, liveGroup.position.z]
          : getTagCard3DPos(card, looseIndex);
        const attachedCode = card.attachedDocId
          ? getDeskDossier(actStage, card.attachedDocId, lang, lockedRoute).code
          : null;
        return (
          <TagCard3DMesh
            key={card.id}
            card={card}
            lang={lang}
            position={pos}
            groupRef={(group) => { tagGroupRefs.current[card.id] = group; }}
            isOverheadDocs={isOverheadDocs}
            isDeskIdle={isDeskIdle}
            attachedCode={attachedCode}
            onPointerDown={(event, setClipReady) => handleTagCardPointerDown(card, looseIndex, event, setClipReady)}
            onHoverLabel={onHoverLabel}
          />
        );
      })}

      <mesh ref={guide} visible={false} raycast={()=>null}>
        <boxGeometry args={[.09,.0003,.002]}/><meshBasicMaterial color="#c7b582"/>
      </mesh>
      {zones.map(x=><group key={x} position={[x,DESK_TOP_Y,slotZ]}>
        {[-1,1].flatMap(i=>[-1,1].map(j=><group key={i+':'+j} position={[i*(W/2+.004),0,j*(H/2+.004)]}>
          <Block at={[-i*.012,0,0]} size={[.025,.0002,.0013]} color="#797454"/>
          <Block at={[0,0,-j*.009]} size={[.0012,.0002,.019]} color="#797454"/>
        </group>))}
      </group>)}
      <mesh ref={rackLift} visible={false} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
        <planeGeometry args={[W,H]}/>
        <meshBasicMaterial map={refTextures.ref101.texture} toneMapped={false}/>
      </mesh>
      <group position={[rackCenter.x,DESK_TOP_Y,rackCenter.z]}
        onPointerOver={e=>{e.stopPropagation(); onCue(isDeskIdle ? 'inspect' : isOverheadDocs ? 'grid' : null)}}
        onPointerOut={()=>onCue(null)} onPointerDown={e=>{
        e.stopPropagation();
        if (e.button!==0 || dragSessionRef.current) return;
        if (isDeskIdle) onEnterDocsFocus();
        else if (isOverheadDocs) open('rack');
      }}>
        <Block at={[0,.005,0]} size={[.224,.01,.108]} color="#303833"/>
        {[-1,1].map(side => <group key={side} position={[side*.109,0,0]}>
          <Block at={[0,.019,0]} size={[.006,.024,.108]}/>
          <group position={[0,.048,0]} rotation={[.39,0,0]}>
            <Block at={[0,0,0]} size={[.006,.04,.096]}/>
            <Block at={[0,.02,0]} size={[.007,.002,.096]} color={steel}/>
          </group>
        </group>)}
        {[0,1,2,3].map(i => {
          const height = .076-i*.014;
          return <group key={i} position={[0,.009,-.033+i*.027]} rotation={[-.26,0,0]}>
            <Block at={[0,height/2,0]} size={[.212,height,.003]} color="#596461"/>
            <Block at={[0,height,0]} size={[.212,.004,.005]} color={steel}/>
            {stored.filter((_,n)=>n%4===i).slice(0,2).map((id,j)=>{
              const k = id as SurfaceItemKey;
              const paired = stored.length > i+4;
              const info = describe(id);
              const title = info.title.replace(/^SECTOR B | BULLETIN$|^B\s*区|简报$/g,'');
              return <group key={id} position={[paired ? (j-.5)*.10 : 0,0,.007]}
                onPointerDown={e=>{ if(isFullSheetKey(k)) pullFromRack(k,e); }}
                onPointerOver={e=>{
                  if (!isOverheadDocs || !isFullSheetKey(k)) return;
                  e.stopPropagation();
                  e.eventObject.position.y = .008;
                  onHoverLabel(info.title,'drag');
                }}
                onPointerOut={e=>{e.eventObject.position.y=0;onHoverLabel(null);}}>
                <Block at={[0,height/2+.003,0]} size={[paired ? .098 : .198,height+.006,.005]} color="#dfceaa"/>
                <group position={[paired ? 0 : (i%2 ? .026 : -.026),height+.009,0]}>
                  <RackLip title={title} paired={paired} docket={isDossierKey(k)}/>
                </group>
              </group>
            })}
          </group>
        })}
        <group position={[0,.017,.048]} rotation={[-.65,0,0]}>
          <Block at={[0,0,0]} size={[.212,.033,.006]}/>
          <Block at={[.026,0,.004]} size={[.091,.022,.003]} color={hot==='rack'?'#ffe299':brass}/>
          <Block at={[.026,0,.006]} size={[.068,.013,.001]} color="#ede0bc"/>
          {[-1,1].map(i=><Block key={i} at={[.026+i*.04,0,.006]} size={[.003,.003,.001]} color="#604d31"/>)}
        </group>
      </group>
      <Station phase={phase}
        onPart={part=>{
          if (!part || (activeChuteOp && phase!=='arrived') || (!isDeskIdle && !isOverheadDocs)) return onCue(null);
          if (isDeskIdle) return onCue('inspect');
          if (part==='tray') return onCue(phase==='idle' ? 'capsule' : null);
          if (part==='mouth') return onCue(phase==='latched' ? 'capsule' : null);
          onCue(phase==='open'||phase==='arrived' ? 'grid' : phase==='latched' ? 'drag' : null);
        }} loaded={!!cargo && phase!=='waiting'} tagged={!!(clip||tag) && phase!=='waiting'} hot={hot==='carrier'}
        ready={pending.some(k=>redactionHistory[k].length>0)}
        parcel={activeChuteOp?.kind==='delivery'?activeChuteOp.itemId:undefined}
        dispense={()=>{
          if (dragSessionRef.current || (!isOverheadDocs && !isDeskIdle) || phase!=='idle'||activeChuteOp) return;
          if (isDeskIdle) onEnterDocsFocus();
          setPhase('incoming'); soundEngine.playKeyClick();
        }}
        latch={isDeskIdle ? onEnterDocsFocus : latch}
        dispatch={dispatch}
        complete={()=>{
          if (phase==='sending') setCleared(true);
          else if (phase==='incoming') setPhase(cargo||activeChuteOp ? 'arrived' : 'open');
        }}
        grab={e=>{
          e.stopPropagation();
          if (e.button!==0 || dragSessionRef.current) return;
          if (phase==='arrived' && (isDeskIdle || isOverheadDocs)) {
            if (isDeskIdle) onEnterDocsFocus();
            if (activeChuteOp?.kind==='delivery') onUnpackDelivery?.();
            if (cargo) open('capsule');
            else soundEngine.playKeyClick();
            setPhase('open');
            return;
          }
          if (activeChuteOp) return;
          if (isDeskIdle) return onEnterDocsFocus();
          if (!isOverheadDocs) return;
          if (phase==='open') return open('capsule');
          if (phase!=='latched') return;
          const obj=e.eventObject;
          let over=false;
          let dragging=false;
          const startX=e.clientX, startY=e.clientY;
          obj.userData.held=true;
          beginPointerSession(e.pointerId,ev=>{
            if (!dragging && Math.hypot(ev.clientX-startX,ev.clientY-startY)<5) return;
            dragging=true;
            const hit=raycastToDesk(ev.clientX,ev.clientY,DESK_TOP_Y+.05);
            if(!hit) return;
            over=Math.hypot(hit.x-mouth.x,hit.z-mouth.z)<.09;
            obj.position.set(THREE.MathUtils.clamp(hit.x,.51,.56),.272,THREE.MathUtils.clamp(hit.z,.248,.43));
          },cancel=>{
            obj.userData.held=false;
            if (cancel) return;
            if (over) dispatch();
            else if (!dragging) {
              setPhase('open');
              soundEngine.playMetalLatch();
              open('capsule');
            }
          });
        }}/>

      {/* 4. SLOPED TAG CARD HOLDER (UPPER-RIGHT OF DESK - CLICK TO DISPENSE) */}
      <group
        position={TAG_HOLDER_POS}
        rotation={[0, -0.06, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          onHoverLabel(lang === 'zh' ? '抽取更正分类卡' : 'Dispense Correction Tag');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          if (isDeskIdle) {
            onEnterDocsFocus();
            return;
          }
          soundEngine.playPaperRustle();
          onDispenseTagCard?.();
        }}
      >
        <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.154, 0.016, 0.114]} />
          <meshStandardMaterial color="#292d28" roughness={0.72} flatShading />
        </mesh>
        <mesh position={[0, 0.019, 0.003]} rotation={[-0.08, 0, 0]}>
          <boxGeometry args={[0.144, 0.012, 0.098]} />
          <meshStandardMaterial color="#4c5146" metalness={0.25} roughness={0.68} flatShading />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.069, 0.033, 0.003]} rotation={[-0.08, 0, 0]}>
            <boxGeometry args={[0.008, 0.016, 0.091]} />
            <meshStandardMaterial color="#677064" metalness={0.45} roughness={0.55} flatShading />
          </mesh>
        ))}
        <mesh position={[0, 0.028, -0.046]}>
          <boxGeometry args={[0.136, 0.014, 0.007]} />
          <meshStandardMaterial color="#8d8061" metalness={0.55} roughness={0.44} flatShading />
        </mesh>
        {[0, 1, 2, 3].map((ci) => (
          <mesh
            key={ci}
            position={[0, 0.027 + ci * 0.003, 0.004 - ci * 0.002]}
            rotation={[-0.08, 0, 0]}
          >
            <boxGeometry args={[0.116, 0.0022, 0.076]} />
            <meshStandardMaterial
              color={ci === 3 ? '#f0e7d0' : '#dfd4b8'}
              roughness={0.85}
              flatShading
            />
          </mesh>
        ))}
        <mesh position={[0, .03755, -.002]} rotation={[-Math.PI/2 - .08, 0, 0]}>
          <planeGeometry args={[.116, .076]} />
          <meshBasicMaterial {...PAPER_FACE} map={blankTag} color="#d3cbb9" toneMapped={false}/>
        </mesh>
      </group>

      {/* 5. SLIM CHISEL-TIP BLACK MARKER (PARKED CLEANLY ON LOWER-RIGHT EDGE) */}
      <group
        position={[
          MARKER_PARK_POS[0],
          MARKER_PARK_POS[1] + .017,
          MARKER_PARK_POS[2],
        ]}
        rotation={[0, -0.14, Math.PI / 2]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          setMarkerHovered(true);
          document.body.style.cursor = 'pointer';
          onHoverLabel(
            markerMode
              ? lang === 'zh'
                ? '放回斜头记号笔'
                : 'Return Marker'
              : lang === 'zh'
              ? '斜头记号笔'
              : 'Chisel-Tip Marker', 'ink'
          );
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setMarkerHovered(false);
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          soundEngine.playMetalLatch();
          if (isDeskIdle) {
            onEnterDocsFocus();
          }
          onToggleMarkerMode();
        }}
      >
        <mesh>
          <boxGeometry args={[0.026, 0.16, 0.045]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh position={[-0.014, 0, 0]}>
          <boxGeometry args={[0.003, 0.145, 0.022]} />
          <meshStandardMaterial
            roughness={markerHovered ? .3 : .63}
            color={markerMode ? '#3b352a' : '#232824'}
            flatShading
          />
        </mesh>

        {[-.046,.046].map(y=><group position={[-.013,y,0]} key={y}>
          <mesh><boxGeometry args={[.005,.014,.032]}/><meshStandardMaterial color="#976932" metalness={.22} roughness={.45}/></mesh>
          {[-1,1].map(side=><mesh key={side} position={[.005,0,side*.014]} rotation-y={side*.35}>
            <boxGeometry args={[.014,.013,.004]}/><meshStandardMaterial color="#c9a35a" metalness={.25}/>
          </mesh>)}
        </group>)}
        {/* Parked Marker Pen Body — hidden whenever held (markerMode or Alt) so zero duplicate pens appear */}
        <group ref={parkedMarkerBodyRef} position-x={markerHovered ? .006 : 0} visible={!markerMode}>
          <group rotation-z={Math.PI} position={[0,.077,0]}>
            <CorrectionMarker/>
          </group>
        </group>
      </group>

      <group ref={heldMarkerRef} visible={false} quaternion={MARKER_ROTATION}>
        <CorrectionMarker/>
      </group>

      <mesh ref={nibPreviewRef} visible={false} rotation={[-Math.PI / 2, 0, Math.PI / 12]}>
        <planeGeometry args={[0.0032, 0.012]} />
        <meshBasicMaterial {...NIB_PREVIEW_MAT} color="#17140f" transparent opacity={0.55} depthWrite={false} />
      </mesh>

      {/* 6. CLOTH-BOUND HARDCOVER EMPLOYEE MANUAL (LEFT EDGE OF DESK - CLICK TO OPEN) */}
      <group
        position={MANUAL_BOOK_POS}
        rotation={[0, 0, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          onHoverLabel(lang === 'zh' ? '员工操作手册' : 'Employee Manual');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          soundEngine.playManualFlip();
          onOpenManual?.();
        }}
      >
        <Block at={[0,.001,0]} size={[.156,.002,.222]} color="#232a25"/>
        <mesh position={[-.075,.012,0]} rotation={[Math.PI/2,0,0]}>
          <cylinderGeometry args={[.012,.012,.222,32]}/>
          <meshStandardMaterial color="#262f29" roughness={.76}/>
        </mesh>
        <mesh position={[0.003, 0.011, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.148, 0.018, 0.214]} />
          <meshStandardMaterial color="#dfd6c3" roughness={0.86} flatShading />
        </mesh>
        <mesh position={[0, 0.022, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.156, 0.004, 0.222]} />
          <meshStandardMaterial color="#232a25" roughness={0.78} flatShading />
        </mesh>
        <mesh position={[0, 0.0246, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.154, 0.22]} />
          <meshStandardMaterial {...PAPER_FACE} map={manualCoverTex} roughness={0.75} />
        </mesh>
      </group>

      {/* 7. REED WAFER BISCUIT PACK (FRONT-LEFT LIFE SUPPLY CORNER) */}
      <group
        visible={!holdingPack}
        position={BISCUIT_PACK_POS}
        rotation={[0, 0.08, 0]}
        onPointerOver={(event) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          event.stopPropagation();
          setBiscuitHovered(deskBiscuitsCount > 0);
          onHoverLabel(
            deskBiscuitsCount > 0
              ? lang === 'zh'
                ? `小芦苇威化饼（余 ${deskBiscuitsCount} 块）`
                : `Reed Wafer Pack (${deskBiscuitsCount} left)`
              : lang === 'zh'
              ? '空饼干锡纸包装'
              : 'Empty Wafer Wrapper',
            'grid'
          );
          document.body.style.cursor = deskBiscuitsCount > 0 ? 'pointer' : 'default';
        }}
        onPointerOut={(event) => {
          event.stopPropagation();
          setBiscuitHovered(false);
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(event) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          event.stopPropagation();
          onEatDeskBiscuit?.();
        }}
      >
        <ReedBiscuitPackMesh highlighted={biscuitHovered} remaining={deskBiscuitsCount} />
      </group>

      {/* 8. UNIFIED 3D OPTICAL MAGNIFYING GLASS (LARGE, WORLD-ALIGNED LENS, ZERO SKEW) */}
      {hasMagnifierOnDesk && !isMagnifierFocused && (
        <group
          ref={magGroupRef}
          position={[
            magPosRef.current.x,
            magDraggingRef.current
              ? MAGNIFIER_DRAG_Y
              : getSurfaceTopUnder(magPosRef.current.x, magPosRef.current.z, 0.087, 0.087) + 0.008,
            magPosRef.current.z,
          ]}
          rotation={[0, 0, 0]}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            if (!isDeskIdle && !isOverheadDocs) return;
            e.stopPropagation();
            onHoverLabel(lang === 'zh' ? '光学放大镜' : 'Optical Magnifier');
            if (isOverheadDocs) updateMagnifierLens(true);
            document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
          }}
          onPointerOut={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            onHoverLabel(null);
            document.body.style.cursor = 'default';
          }}
          onPointerDown={handleMagnifierPointerDown}
        >
          <group position={[0, 0.009, 0]}>
            <mesh castShadow>
              <latheGeometry args={[rimProfile, 96]}/>
              <meshStandardMaterial color="#c59956" metalness={.76} roughness={.29}/>
            </mesh>
            <mesh position={[0,.003,0]} rotation={[Math.PI/2,0,0]}>
              <torusGeometry args={[MAG_LENS_R,.0015,12,96]}/>
              <meshStandardMaterial color="#cee7df" roughness={.12} transparent opacity={.55} depthWrite={false}/>
            </mesh>
            {/* Live 2.2x Optical Glass Disc (world axis-aligned: zero rotation skew!) */}
            <mesh position={[0, 0.0012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[MAG_LENS_R, 48]} />
              <meshBasicMaterial map={magLensTexture} transparent depthWrite={false} toneMapped={false} />
            </mesh>
            {/* Angled Handle Assembly (rotY applied ONLY to handle so lens stays 100% straight) */}
            <group ref={magGrip} rotation={[0, magPosRef.current.rotY, 0]}>
              <group rotation={[Math.PI/2,0,0]}>
                <Turning r={.009} h={.025} y={.096} color={brass}/>
                <Turning r={.013} h={.017} y={.115} color={brass}/>
                <Turning r={.014} h={.003} y={.122} color="#e7c180"/>
                <mesh castShadow>
                  <latheGeometry args={[handleProfile, 40]}/>
                  <meshStandardMaterial color="#693b24" roughness={.42}/>
                </mesh>
                <Turning r={.012} h={.005} y={.235} color={brass}/>
              </group>
            </group>
          </group>
        </group>
      )}
    </group>
  );
};

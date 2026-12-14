export type MintStage = 0 | 1 | 2 | 3
export type PixelSprite = 'photo' | 'note' | 'dossier' | 'reference' | 'mint_full' | 'mint_empty'
  | 'biscuit_full' | 'biscuit_empty' | 'tag_card' | 'capsule_slot_doc' | 'capsule_slot_tag'
export interface SpriteOptions { stage?: MintStage; redacted?: boolean; clipped?: boolean }

const cache = new Map<string, string>()
const ink = '#292623', cream = '#ede2c6', fold = '#b6a382', red = '#994d3d'
const dark = '#171c1b', iron = '#505650', light = '#838474'

export function pixelSprite(kind: PixelSprite, options: SpriteOptions = {}): string {
  const stage = kind === 'mint_full' ? options.stage ?? 0 : 0
  const paper = kind === 'dossier' || kind === 'reference'
  const clipped = paper && !!options.clipped
  const bar = kind === 'dossier' && !!options.redacted
  const key = [kind, stage, clipped, bar].join('/')
  const hit = cache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = paper || kind === 'capsule_slot_doc' ? 40 : 32
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  function r(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function disc(radius: number, dy: number, color: string) {
    for (let y = -radius; y <= radius; y++) {
      const x = Math.floor(Math.sqrt(radius ** 2 - y ** 2))
      r(16 - x, 15 + dy + y, 2*x + 1, 1, color)
    }
  }
  if(kind==='photo'||kind==='note'){
    r(2,2,28,29,ink)
    r(3,3,26,27,cream)
    if(kind==='photo'){
      r(5,5,22,20,'#897453')
      for(const x of [7,14,21]){
        const y=x===14?12:8
        r(x,y,5,7,ink); r(x+1,y+2,4,4,fold)
        r(x-1,y+7,7,18-y,dark)
      }
    }else{
      for(let y=8;y<23;y+=4)r(6,y,17-y%3*3,1,iron)
      r(17,24,8,2,red)
    }
  }else if (paper) {
    r(2, 6, 27, 32, ink)
    r(3, 7, 25, 30, fold)
    for (let y = 0; y < 34; y++) {
      const cut = Math.max(0, 7-y)
      r(4, 2+y, 26-cut, 1, ink)
      if (y && y < 33) r(5, 2+y, 24-cut, 1, kind === 'reference' ? '#d1c7ab' : cream)
      if (cut) r(22, 3+y, 7-cut, 1, fold)
    }
    r(21, 3, 1, 7, ink)
    r(21, 9, 8, 1, ink)
    r(7, 6, 12, 3, ink)
    r(7, 11, 20, 1, red)
    if (kind === 'reference') {
      for (const x of [7, 14, 21])
        for (let i=0; i<10; i++) r(x, 14+i*2, i%4 === 3 ? 4 : 6, 1, iron)
      r(7, 14, 6, 7, iron)
      r(8, 15, 3, 3, fold)
      r(5, 23, 24, 1, fold)
    } else {
      for (const y of [15,18,21,26,29]) r(8,y,y === 21 ? 10 : 18,1,iron)
      if (bar) r(7,17,16,4,'#151514')
      r(21,31,5,2,red)
    }
    if (clipped) {
      r(6,0,7,13,ink)
      r(7,1,5,11,'#bb873e')
      r(8,2,3,8,ink)
      r(7,2,1,8,'#ffe19b')
      r(9,5,1,6,'#e4bb68')
    }
  } else if (kind === 'mint_empty') {
    disc(13,1,light)
    disc(13,0,dark)
    disc(11,1,iron)
    disc(9,1,'#343b37')
    r(11,16,11,1,dark)
    r(12,17,9,1,iron)
  } else if (kind === 'mint_full') {
    disc(12,2,dark)
    disc(11,2,['#335c64','#778886','#745741','#888369'][stage])
    disc(11,0,['#639fa7','#b9cebf','#c69762','#d6d0aa'][stage])
    r(10,8,3,2,cream)
    r(13,6,6,2,cream)
    r(8,10,2,4,cream)
    if (stage === 0) r(12,15,9,2,'#427981')
    if (stage === 1 || stage === 2) {
      for (let i=0; i<10; i++) r(16+[1,0,-1,-2,0,1,0,-1,-2,-3][i],5+i*2,stage,3,ink)
      r(18,15,4,1,ink)
      r(21,13,2,2,ink)
      if (stage === 2) {
        r(12,18,7,5,dark)
        r(13,22,3,7,dark)
        r(19,20,2,6,ink)
        r(14,19,2,1,light)
      }
    }
    if (stage === 3) {
      for (let i=0; i<8; i++) {
        const x=7+i*2, y=10+i*5%11
        r(x,y,2,5,cream)
        r(x+1,y-1,3,2,cream)
        r(x-1,y+3,2,1,fold)
      }
    }
  } else if (kind === 'biscuit_empty') {
    r(3,2,26,29,ink)
    r(4,3,24,27,fold)
    r(7,6,18,20,'#887760')
    for (let i=0; i<6; i++) {
      r(4+i,3+i,2,1,cream)
      r(26-i,29-i,2,1,cream)
      r(5+i*4,27,2,3,cream)
    }
  } else if (kind === 'biscuit_full') {
    r(4,3,24,28,ink)
    r(5,2,22,28,'#925837')
    r(6,2,20,25,'#e0ae67')
    for (const y of [3,11,19]) for (const x of [7,13,19]) {
      r(x,y,6,8,'#a96d3e')
      r(x,y,5,7,'#ce904e')
      r(x,y,5,1,'#f3cd84')
      r(x+2,y+3,1,2,'#774328')
    }
  } else if (kind === 'tag_card') {
    r(1,1,30,30,ink)
    r(2,3,28,26,cream)
    for(const x of [4,10,16,22,27])r(x,8,1,17,red)
    for(const y of [8,16,24])r(4,y,24,2,red)
  } else {
    const doc = kind === 'capsule_slot_doc'
    const x = doc ? 3 : 6, w = 32-2*x, h = doc ? 35 : 27
    r(x,3,w,h,light)
    r(x,2,w,h,dark)
    r(x+2,4,w-4,h-4,'#303734')
    for (const a of [x+3,x+w-7]) for (const b of [5,h-2]) {
      r(a,b,4,1,light)
      r(a === x+3 ? a : a+3,b === 5 ? b : b-3,1,4,light)
    }
  }
  const url = canvas.toDataURL('image/png')
  cache.set(key,url)
  return url
}

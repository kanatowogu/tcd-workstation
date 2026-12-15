import {useRef,useLayoutEffect} from 'react'
import {dimensions,size,type Placement,type Kind,type Item} from '../utils/spatialGrid'
import {pixelSprite,type MintStage} from '../utils/pixelSprites'
import {soundEngine} from '../utils/soundEngine'
import './containerGrid.css'

export type Drop = (()=>void)|false|null
export type Storage = {
  contents:Record<'rack'|'capsule',Placement[]>
  describe:(id:string)=>{title:string,approved?:boolean,redacted?:boolean}
  hover:(id:string,x:number,y:number)=>Drop
  release:(id:string,x:number,y:number)=>void
  latch:()=>void
  original:boolean
}
type Props={kind:Kind,lang:'zh'|'en',storage:Storage|null,close:()=>void,raise:()=>void,
 slots:readonly boolean[],consume:(i:number,quick?:boolean)=>void,stage:MintStage}

let footprint:HTMLDivElement|undefined
export function clearPreview(){
  footprint?.remove()
}
export function previewGrid(item:Item,x:number,y:number,check:(kind:Kind,at:{x:number,y:number})=>Drop):Drop{
  const win=document.elementFromPoint(x,y)?.closest<HTMLElement>('.cg-window')
  if(!win){clearPreview();return null}
  const grid=win.querySelector<HTMLElement>('.cg-grid')!
  const rect=grid.getBoundingClientRect()
  if(x<rect.left||x>=rect.right||y<rect.top||y>=rect.bottom){clearPreview();return false}
  const kind=win.dataset.kind as Kind
  const [cols,rows]=dimensions[kind]
  const [w,h]=size(item)
  const col=Math.max(0,Math.min(cols-w,Math.round((x-rect.left)/30-w/2)))
  const row=Math.max(0,Math.min(rows-h,Math.round((y-rect.top)/30-h/2)))
  const action=check(kind,{x:col,y:row})
  const mark=footprint??=document.createElement('div')
  mark.className='cg-mark'
  mark.style.cssText=`left:${col*30}px;top:${row*30}px;width:${w*30}px;height:${h*30}px;background:${action?'#4e7a58':'#8c3b36'}`
  if(mark.parentElement!==grid)grid.append(mark)
  return action
}
export function ContainerGrid({kind,lang,storage,close,raise,slots,consume,stage}:Props){
 const zh=lang==='zh'
 const title={rack:zh?'文件架':'File rack',capsule:zh?'气送筒':'Carrier',mints:zh?'薄荷铁盒':'Mint tin',biscuits:zh?'威化饼包':'Wafer pack'}[kind]
 const root=useRef<HTMLDivElement>(null)
 const grab=useRef<number[]>([])
 const drag=useRef<{x:number,y:number,ghost?:HTMLElement}>()
 function clamp(x:number,y:number){
   const el=root.current!
   el.style.left=Math.max(0,Math.min(innerWidth-el.offsetWidth,x))+'px'
   el.style.top=Math.max(0,Math.min(innerHeight-el.offsetHeight,y))+'px'
 }
 useLayoutEffect(()=>{
   const el=root.current!
   clamp(kind==='rack'||kind==='biscuits'?24:innerWidth-el.offsetWidth-24,
     kind==='rack'||kind==='capsule'?70:innerHeight-el.offsetHeight-64)
   const resize=()=>clamp(el.offsetLeft,el.offsetTop)
   const observer=new ResizeObserver(resize)
   observer.observe(el)
   window.addEventListener('resize',resize)
   return ()=>{observer.disconnect();window.removeEventListener('resize',resize);drag.current?.ghost?.remove();clearPreview()}
 },[kind])
 const [cols,rows]=dimensions[kind]
 const food=kind==='mints'||kind==='biscuits'
 const items:Placement[]=food?slots.flatMap((v,i)=>v?[{id:String(i),type:kind==='mints'?'mint':'wafer',x:i%cols,y:Math.floor(i/cols)} as Placement]:[]):storage?.contents[kind]??[]
 const doc=items.find(i=>i.type==='document')
 function cancel(){drag.current?.ghost?.remove();drag.current=undefined;clearPreview()}
 return <div ref={root} className="cg-window" data-kind={kind} onPointerDownCapture={raise}
   onContextMenu={e=>{e.preventDefault();e.stopPropagation()}}>
   <header onPointerDown={e=>{
     if(e.button!==0)return
     grab.current=[e.clientX-root.current!.offsetLeft,e.clientY-root.current!.offsetTop]
     e.currentTarget.setPointerCapture(e.pointerId)
   }} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))clamp(e.clientX-grab.current[0],e.clientY-grab.current[1])}}>
     {title}<button aria-label={zh?'关闭':'Close'} onPointerDown={e=>e.stopPropagation()} onClick={()=>{soundEngine.playKeyClick();close()}}>×</button>
   </header>
   <div className="cg-grid" style={{width:cols*30,height:rows*30}}>
    {Array.from({length:cols*rows},(_,i)=><div className="cg-cell" key={i}/>)}
    {items.map(i=>{
      const [w,h]=size(i)
      const info=food?{title:title+' '+(+i.id+1)+(zh?' · 左键拿起，右键直接吃':' · Click to pick up, right-click to eat')}:storage!.describe(i.id)
      const sprite=({document:'dossier',reference:'reference',tag:'tag_card',photo:'photo',note:'note',mint:'mint_full',wafer:'biscuit_full'} as const)[i.type]
      return <button key={i.id} className="cg-item" title={info.title} aria-label={info.title}
       style={{left:i.x*30,top:i.y*30,width:w*30,height:h*30}}
       onClick={e=>{if(food)consume(+i.id);else if(!e.detail)storage?.release(i.id,0,0)}}
       onContextMenu={()=>{if(food)consume(+i.id,true)}}
       onPointerDown={e=>{
         if(food||e.button!==0)return
         e.currentTarget.setPointerCapture(e.pointerId)
         drag.current={x:e.clientX,y:e.clientY}
       }} onPointerMove={e=>{
         const d=drag.current
         if(!d||!e.currentTarget.hasPointerCapture(e.pointerId))return
         if(!d.ghost){
           if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return
           d.ghost=e.currentTarget.cloneNode(true) as HTMLElement
           d.ghost.classList.add('cg-ghost')
           document.body.append(d.ghost)
         }
         d.ghost.style.left=e.clientX+10+'px'
         d.ghost.style.top=e.clientY+10+'px'
         storage?.hover(i.id,e.clientX,e.clientY)
       }} onLostPointerCapture={cancel} onPointerCancel={cancel} onPointerUp={e=>{
         if(!drag.current||e.button!==0)return
         const moved=!!drag.current.ghost
         cancel()
         soundEngine.playPaperRustle()
         storage?.release(i.id,moved?e.clientX:0,moved?e.clientY:0)
       }}>
        <img alt="" draggable={false} src={pixelSprite(sprite,{...info,stage,clipped:i.clipped})}/>
        {h===3&&<span>{info.title}</span>}{info.approved&&<b>{zh?'核准':'OK'}</b>}
      </button>
    })}
   </div>
   {kind==='capsule'&&storage&&<>
    {doc&&storage.original&&<small>{zh?'状态：':'STATUS: '}{storage.describe(doc.id).redacted?(zh?'已涂黑':'REDACTED'):(zh?'未涂黑':'UNREDACTED')}</small>}
    <button disabled={!doc && items.length > 0} onClick={storage.latch}>
      {items.length === 0 ? (zh?'空筒合盖回收':'LATCH EMPTY TO RECYCLE') : (zh?'合盖锁定':'LATCH CAP')}
    </button>
   </>}
 </div>
}

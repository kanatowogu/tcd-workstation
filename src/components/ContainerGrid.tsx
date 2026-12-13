import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { Ch01DocId, DeskSurfaceItemId } from '../types'
import { pixelSprite, type MintStage } from '../utils/pixelSprites'
import './containerGrid.css'

export type RackKey = Exclude<DeskSurfaceItemId, 'desk_biscuits'>
type Sheet = {
  key: RackKey
  /** Host supplies titles in the active language. */
  title: string
  fullTitle?: string
  clipped?: boolean
  approved?: boolean
  redacted?: boolean
}
type Pending = Sheet & { key: Ch01DocId; approved?: false }
type Tag = { id: string; title: string }
export type RackGrab = { pointerId: number; u: number; v: number }
type Rack = {
  kind: 'rack'
  rackSlots: readonly (Sheet | null)[]
  canStoreActive?: boolean
  onStoreActive?: (slot?: number) => void
  onTakeFromRack: (key: RackKey, clientX: number, clientY: number) => void
  /** Transfer capture to the desk at the edge. Host commits on release only. */
  onRackDragOut?: (key: RackKey, x: number, y: number, grab: RackGrab) => void
}
type Capsule = {
  kind: 'capsule'
  capsuleDocId: Ch01DocId | null
  capsuleTagId: string | null
  loadedDocTitle?: string
  loadedTagTitle?: string
  /** Whether the loaded dossier currently carries ink redactions (for diegetic dispatch clarity in S2/S3). */
  loadedDocRedacted?: boolean
  /** True when submitting an unredacted dossier is a deliberate archive-preservation choice (Stage 2+). */
  allowOriginalDispatch?: boolean
  /** A projected clip leaves with its document. */
  tagAttached?: boolean
  deskPendingDocs: readonly Pending[]
  deskLooseTags: readonly Tag[]
  onLoadCapsuleDoc: (id: Ch01DocId) => void
  onLoadCapsuleTag: (id: string) => void
  onUnloadCapsuleDoc: () => void
  onUnloadCapsuleTag: () => void
  onLatchCapsule: () => void
}
export type ContainerGridProps = {
  lang: 'zh' | 'en'
  onClose: () => void
  /** DeskScene can position the panel in client coordinates. */
  position?: Pick<CSSProperties, 'top' | 'left' | 'right' | 'bottom'>
} & (Rack | Capsule
  | { kind: 'mints'; mintSlots: readonly boolean[]; mintStage: MintStage; onConsumeMint: (slot: number) => void }
  | { kind: 'biscuits'; biscuitSlots: readonly boolean[]; onConsumeBiscuit: (slot: number) => void })

function SheetIcon({ sheet }: { sheet: Sheet }) {
  return <img draggable={false} alt="" src={pixelSprite(sheet.key.startsWith('ref') ? 'reference' : 'dossier', sheet)} />
}

export function ContainerGrid(p: ContainerGridProps) {
  const t = (zh: string, en: string) => p.lang === 'zh' ? zh : en
  const name = { rack: t('文件架','File rack'), mints: t('薄荷铁盒','Mint tin'),
    biscuits: t('威化饼包','Wafer pack'), capsule: t('气送筒','Carrier') }[p.kind]
  const panel = useRef<HTMLDivElement>(null)
  const drag = useRef<(RackGrab & { key: RackKey }) | null>(null)
  const [pageIndex, setPage] = useState(0)
  const pages = p.kind === 'rack' ? Math.max(1, Math.ceil(p.rackSlots.length / 6)) : 1
  const page = Math.min(pageIndex, pages-1)
  useEffect(() => { setPage(0) }, [p.kind])
  useEffect(() => {
    const previous = document.activeElement
    const root = panel.current!
    root.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement && (root.contains(document.activeElement) || document.activeElement === document.body))
        previous.focus({ preventScroll: true })
    }
  }, [])
  function close() {
    drag.current = null
    p.onClose()
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) close()
    }
    function cancel() { drag.current = null }
    window.addEventListener('keydown', escape, true)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('blur', cancel)
    }
  })
  function outside(e: PointerEvent) {
    const b = panel.current!.getBoundingClientRect()
    return e.clientX < b.left || e.clientX >= b.right || e.clientY < b.top || e.clientY >= b.bottom
  }
  function rackSlot(rack: Rack, i: number) {
    const index = page*6+i
    const sheet = rack.rackSlots[index]
    if (!sheet) return <button key={index} data-rack-slot={index} disabled={!rack.canStoreActive || !rack.onStoreActive}
      aria-label={t('空格','Empty slot')+' '+(index+1)}
      onClick={() => rack.onStoreActive?.(index)}>{rack.canStoreActive ? '+' : '·'}</button>
    return <button key={index} data-rack-slot={index} className="cg-paper" title={sheet.fullTitle ?? sheet.title}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary || drag.current) return
        const b = e.currentTarget.getBoundingClientRect()
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { key: sheet.key, pointerId: e.pointerId, u: (e.clientX-b.left)/b.width, v: (e.clientY-b.top)/b.height }
      }}
      onPointerMove={e => {
        const grab = drag.current
        if (!grab || grab.pointerId !== e.pointerId || !rack.onRackDragOut || !outside(e)) return
        drag.current = null
        e.currentTarget.releasePointerCapture(e.pointerId)
        rack.onRackDragOut(grab.key,e.clientX,e.clientY,grab)
      }}
      onPointerCancel={() => { drag.current = null }}
      onLostPointerCapture={() => { drag.current = null }}
      onPointerUp={e => {
        const grab = drag.current
        if (!grab || grab.pointerId !== e.pointerId) return
        drag.current = null
        const b = e.currentTarget.getBoundingClientRect()
        if (outside(e) || (e.clientX >= b.left && e.clientX < b.right && e.clientY >= b.top && e.clientY < b.bottom))
          rack.onTakeFromRack(grab.key,e.clientX,e.clientY)
      }}
      onClick={e => {
        if (e.detail !== 0) return
        const b = e.currentTarget.getBoundingClientRect()
        rack.onTakeFromRack(sheet.key,b.left+b.width/2,b.top+b.height/2)
      }}>
      <SheetIcon sheet={sheet}/>
      {sheet.approved && <b>{t('已核','OK')}</b>}
      <span>{sheet.key.match(/\d+$/)?.[0]} {sheet.title}</span>
    </button>
  }
  function carrier(c: Capsule) {
    const doc = c.capsuleDocId, tag = c.capsuleTagId
    const unload = t('取出','Remove')
    return <>
      <div className="cg-bays">
        <section>
          {t('卷宗槽','Document')}
          <button disabled={!doc} onClick={c.onUnloadCapsuleDoc}>
            {doc ? <SheetIcon sheet={{key: doc,title: '',clipped: c.tagAttached}}/> :
              <img alt="" src={pixelSprite('capsule_slot_doc')}/>}
            {doc && <span>{c.loadedDocTitle ?? doc.slice(1)} · {unload}</span>}
          </button>
          {!doc && c.deskPendingDocs.filter(d => !d.approved && !(d.clipped && tag)).map(d =>
            <button key={d.key} onClick={() => c.onLoadCapsuleDoc(d.key)}>+ {d.title}</button>)}
        </section>
        <section>
          {t('标签槽','Tag card')}
          <button disabled={!tag} onClick={c.tagAttached ? c.onUnloadCapsuleDoc : c.onUnloadCapsuleTag}>
            <img alt="" src={pixelSprite(tag ? 'tag_card' : 'capsule_slot_tag')}/>
            {tag && <span>{c.loadedTagTitle ?? t('标签卡','Tag')} · {c.tagAttached ? t('一并取出','Remove both') : unload}</span>}
          </button>
          {!tag && c.deskLooseTags.map(a =>
            <button key={a.id} onClick={() => c.onLoadCapsuleTag(a.id)}>+ {a.title}</button>)}
        </section>
      </div>
      {doc && c.allowOriginalDispatch && (
        <div className={`cg-dispatch-note ${c.loadedDocRedacted ? 'is-redacted' : 'is-original'}`}>
          {c.loadedDocRedacted
            ? t('状态：已涂黑 · 按更正件投递', 'STATUS: REDACTED · DISPATCH AS CORRECTED')
            : t('状态：原文未涂 · 按原件保留投递', 'STATUS: UNREDACTED · DISPATCH AS ORIGINAL')}
        </div>
      )}
      <button className="cg-latch" disabled={!doc} onClick={c.onLatchCapsule}>{t('合盖锁定','LATCH CAP')}</button>
    </>
  }
  return <div className="cg-overlay" lang={p.lang}
    onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget && e.button === 0) close() }}
    onPointerMove={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}
    onClick={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}
    onContextMenu={e => { e.preventDefault(); e.stopPropagation(); close() }}>
    <div className="cg-panel" ref={panel} tabIndex={-1} role="dialog" aria-label={name}
      style={p.position ?? { top: '10%', right: '3%' }}>
      <header>{name}<button aria-label={t('关闭','Close')} onClick={close}>×</button></header>
      {p.kind === 'capsule' ? carrier(p) : <div className="cg-slots">
        {Array.from({length:6}, (_,i) => {
          if (p.kind === 'rack') return rackSlot(p,i)
          const mint = p.kind === 'mints'
          const full = mint ? p.mintSlots[i] : p.biscuitSlots[i]
          const sprite = mint ? full ? 'mint_full' : 'mint_empty' : full ? 'biscuit_full' : 'biscuit_empty'
          return <button key={i} disabled={!full} aria-label={(full ? name : t('空格','Empty slot'))+' '+(i+1)}
            onClick={() => mint ? p.onConsumeMint(i) : p.onConsumeBiscuit(i)}>
            <img alt="" src={pixelSprite(sprite, mint ? {stage:p.mintStage} : {})}/>
          </button>
        })}
      </div>}
      {p.kind === 'rack' && <footer>
        {p.canStoreActive && (p.onStoreActive ? <button onClick={() => p.onStoreActive?.()}>{t('收起当前纸张','Store active sheet')}</button> : t('拖入收纳','Drop to store'))}
        {pages > 1 && <>
          <button disabled={!page} aria-label={t('上一页','Previous')} onClick={() => setPage(page-1)}>‹</button>
          {page+1}/{pages}
          <button disabled={page+1 >= pages} aria-label={t('下一页','Next')} onClick={() => setPage(page+1)}>›</button>
        </>}
      </footer>}
    </div>
  </div>
}

export default ContainerGrid

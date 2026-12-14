export const dimensions = {rack:[8,6], capsule:[4,3], mints:[3,2], biscuits:[6,2]} as const
export type Kind = keyof typeof dimensions
export type Item = {id:string, type:'document'|'reference'|'photo'|'note'|'tag'|'mint'|'wafer', pending?:boolean, clipped?:boolean}
export type Placement = Item & {x:number,y:number}
export function size({type}:Item){
  switch(type){
    case 'mint':return [1,1]
    case 'wafer':return [1,2]
    case 'tag':return [2,1]
    case 'note':case 'photo':return [2,2]
    default:return [2,3]
  }
}
export function place(kind:Kind, contents:readonly Placement[], item:Item, at?:{x:number,y:number}):Placement|null{
  const [cols,rows]=dimensions[kind], [w,h]=size(item)
  const others=contents.filter(p=>p.id!==item.id)
  if(kind==='capsule'){
    if(item.type!=='tag' && !(item.type==='document' && item.pending))return null
    if(others.some(p=>p.type===item.type || p.clipped || item.clipped))return null
  }
  if((kind==='mints')!==(item.type==='mint') || (kind==='biscuits')!==(item.type==='wafer'))return null
  function fits(x:number,y:number){
    return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x+w<=cols&&y+h<=rows&&
      others.every(p=>{
        const [a,b]=size(p)
        return x+w<=p.x || p.x+a<=x || y+h<=p.y || p.y+b<=y
      })
  }
  if(at)return fits(at.x,at.y)?{...item,x:at.x,y:at.y}:null
  for(let y=0;y<=rows-h;y++)for(let x=0;x<=cols-w;x++)
    if(fits(x,y))return {...item,x,y}
  return null
}

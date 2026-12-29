export const TAU = 2*Math.PI
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
export const point=(p,angle,r)=>({x:p.x+Math.cos(angle)*r,y:p.y+Math.sin(angle)*r})
export const stepToward=(p,a,len)=>{p.x+=Math.cos(a)*len;p.y+=Math.sin(a)*len}
export const nearest=(source,list,range,skip=[])=>{
  let best=null
  for(const target of list) {
    if(target.hp<=0 || target.spawn>0 || skip.includes(target))continue
    const d=dist(source,target)-target.r
    if(d<range){range=d;best=target}
  }
  return best
}
export function randomStream(seed) {
  let v=seed>>>0
  return ()=> {
    v=(v+0x6d2b79f5)>>>0
    let n=v
    n=Math.imul(n^n>>>15,n|1)
    n^=n+Math.imul(n^n>>>7,n|61)
    return ((n^n>>>14)>>>0)/4294967296
  }
}
export function weighted(rng,entries) {
  let n=rng()*entries.reduce((sum,d)=>sum+d.weight,0)
  return entries.find(e=>(n-=e.weight)<=0) ?? entries.at(-1)
}
export const field=Object.freeze({left:53,top:94,right:1227,bottom:646})
export function contain(entity,obstacles) {
  const e=entity
  for (const o of obstacles) {
    const d=dist(o,e)
    if(d<o.r+e.r) stepToward(e,aim(o,e),o.r+e.r-d)
  }
  e.x=clamp(e.x,field.left+e.r,field.right-e.r)
  e.y=clamp(e.y,field.top+e.r,field.bottom-e.r)
}
export function circlesCollide(a,b){return dist(a,b)<a.r+b.r}

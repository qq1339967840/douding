/** Shared by the command line and the in-game nursery. Definitions are inert JSON. */
export const kinds = ['heroes','maps','monsters','bosses','weapons','buds','waves']
export const sprites = ['sprout','ember','dew','bug','bee','slug','shroom','wisp','shell','moth','rose']
export const patterns = ['fan','ring','dash','summon','rain','quake']
export const brains = ['chase','charge','trail','shoot','weave','tank']
export const styles = ['bolt','sweep','chain','orbit']
const modifiers = ['power','range','haste','crit','guard','stride','thorns','pulse']

export function createRegistry(raw) {
  const db = Object.create(null)
  const all = new Set()
  for (const kind of kinds) {
    const table = db[kind] = Object.create(null)
    if (!Array.isArray(raw[kind]) || !raw[kind].length) throw Error(kind + ' 至少需要一条记录')
    for (const def of raw[kind]) {
      if (typeof def?.id !== 'string' || !/^[a-z][a-z0-9-]{0,35}$/.test(def.id)) throw Error(kind + ' 的 ID 只允许小写字母开头、数字和连字符')
      if (all.has(def.id)) throw Error('重复 ID · ' + def.id)
      all.add(def.id)
      table[def.id] = structuredClone(def)
    }
  }
  for (const kind of kinds) for (const d of Object.values(db[kind])) {
    const check = (value, key) => { if (!value) throw Error(kind + '/' + d.id + ' 的 ' + key + ' 无效') }
    const num = (key,lo,hi,source=d) => check(Number.isFinite(source[key]) && source[key] >= lo && source[key] <= hi,key)
    const one = (key,options) => check(options.includes(d[key]),key)
    const text = key => check(typeof d[key] === 'string' && d[key].trim().length && d[key].length <= (key==='name'?14:120),key)
    const ref = (group,id) => check(typeof id==='string' && db[group][id],group + ' 引用 ' + id)
    const list = (key,max=32) => check(Array.isArray(d[key]) && d[key].length && d[key].length<=max,key)
    text('name')
    if (kind!=='waves' && kind!=='heroes') text('tip')
    if (['maps','heroes','weapons','buds'].includes(kind)) check(/^#[a-f0-9]{6}$/i.test(d.tint),'tint')
    if (['heroes','bosses','monsters'].includes(kind)) {
      one('sprite',sprites)
      num('hp',1,100000)
      num('speed',1,500)
    }
    if (['monsters','bosses'].includes(kind)) { num('r',8,86); num('power',1,300) }
    switch(kind) {
      case 'heroes':
        text('role'); text('trait'); num('dash',0.25,15); ref('weapons',d.weapon)
        one('passive',['bloomHeal','dashDamage','dewAffinity']); num('value',0.1,25)
        break
      case 'monsters': one('brain',brains); num('reward',0,100); break
      case 'bosses': {
        list('phases',8)
        let previous = 2
        for (const p of d.phases) {
          num('at',0.01,1,p); num('interval',0.5,15,p)
          check(previous===2 ? p.at===1 : p.at<previous,'阶段阈值需从 1 递减')
          previous=p.at
          check(Array.isArray(p.pattern) && p.pattern.length>0 && p.pattern.every(a=>patterns.includes(a)),'pattern')
          if (p.pattern.includes('summon')) ref('monsters',p.summon)
        }
        break
      }
      case 'weapons':
        one('style',styles); num('power',1,1000); num('period',0.08,12); num('range',32,1600)
        num('count',1,16); num('spread',0,6.29); num('pierce',0,50); num('price',1,500)
        check(Number.isInteger(d.count) && Number.isInteger(d.pierce),'count / pierce')
        break
      case 'buds': one('stat',modifiers); num('value',0.01,100); num('price',1,500); break
      case 'waves':
        list('spawns'); num('duration',0,240); num('interval',0.18,30); num('limit',1,80)
        check(Number.isInteger(d.limit),'limit')
        for (const s of d.spawns) { ref('monsters',s.monster); num('weight',0.01,990,s); num('after',0,240,s) }
        check(d.spawns.some(s=>s.after===0 || d.duration===0),'至少一组敌人需从第 0 秒开始')
        break
      case 'maps':
        one('theme',['moon','lake','amber']); ref('bosses',d.boss); list('waves',20); num('danger',0.5,3)
        d.waves.forEach((id,i)=>{
          ref('waves',id)
          check((db.waves[id].duration===0)===(i===d.waves.length-1),'仅最后一波的 duration 应为 0')
        })
        check(Array.isArray(d.obstacles) && d.obstacles.length<=12,'obstacles')
        for (const o of d.obstacles) {
          num('x',130,1150,o); num('y',165,550,o); num('r',12,70,o)
          check(Math.hypot(o.x-640,o.y-360)>o.r+50,'出生点被覆盖')
          check(Math.hypot(o.x-640,o.y-180)>o.r+88,'首领出生点被覆盖')
          check(!d.obstacles.some(q=>o!==q&&Math.hypot(q.x-o.x,q.y-o.y)<o.r+q.r+42),'花圃间隙不足')
        }
    }
  }
  return freeze(db)
}
function freeze(item) {
  if (item && typeof item === 'object') { for (const v of Object.values(item)) freeze(v); Object.freeze(item) }
  return item
}

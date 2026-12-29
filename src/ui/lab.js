import { esc, portrait, panel } from './screens.js'
import { icon } from './icons.js'
import { createRegistry,kinds } from '../content/registry.js'
const category={heroes:'园丁',maps:'场地',monsters:'怪物',bosses:'首领',weapons:'武器',buds:'增益芽',waves:'波次'}
const descriptions={
  heroes:(d,db)=>[d.trait,'生命 '+d.hp+'　移动 '+d.speed+'　冲刺冷却 '+d.dash+' 秒','初始武器　'+db.weapons[d.weapon].name],
  monsters:d=>[d.tip,'生命 '+d.hp+'　移动 '+d.speed+'　攻击 '+d.power,'基础半径 '+d.r+'　掉落 '+d.reward+' 星露'],
  bosses:d=>[d.tip,'生命 '+d.hp+'　绘制半径 '+d.r+'　'+d.phases.length+' 阶段','阶段起点　'+d.phases.map(p=>Math.round(p.at*100)+'%').join(' / ')],
  weapons:d=>[d.tip,'伤害 '+d.power+'　间隔 '+d.period+' 秒　范围 '+d.range,'售价 '+d.price+' 星露'],
  buds:d=>[d.tip,'售价 '+d.price+' 星露'],
  maps:(d,db)=>[d.tip,'场地 1174 × 552　花圃 '+d.obstacles.length+' 座','共 '+d.waves.length+' 波　首领 · '+db.bosses[d.boss].name],
  waves:(d,db)=>[d.duration?d.duration+' 秒　场上上限 '+d.limit:'首领战　击败首领方可结束',d.spawns.map(i=>db.monsters[i.monster].name).join(' / ')]
}
function thumb(def){
  if(def.sprite || def.stat || def.style)return portrait(def,24)
  return icon(def.waves?'map':'leaf',34)
}
export function labPanel(db,categoryId,selected,editing,error='',draft='',seed=42){
  const ids=Object.keys(db[categoryId])
  const def=db[categoryId][selected]??db[categoryId][ids[0]]
  const body=editing?`<div class="editor">
    <div><b>派生一份新配置</b><p>修改 id 和名称，再调整其它参数。临时内容只在本次打开游戏时生效。保存 JSON 后放到项目中的对应目录，即可长期保留。</p>
      <code>content/${categoryId}/</code>
      <p class="error" role="alert">${esc(error)}</p>
      <button data-act="labBack">取消编辑</button></div>
    <textarea id="json" spellcheck="false" aria-label="JSON 配置">${esc(draft||JSON.stringify({...def,id:def.id+'-new',name:def.name+'改'},null,2))}</textarea>
    </div><div class="footer"><button data-act="importFile">从文件读取</button><input id="localFile" type="file" accept="application/json,.json" hidden>
    <button data-act="saveCopy" class="primary">校验并添加至图鉴 ${icon('arrow')}</button></div>`:
  `<div class="tabs">${kinds.map(k=>`<button class="${categoryId===k?'current':''}" data-act="category" data-id="${k}">${category[k]} <small>${Object.keys(db[k]).length}</small></button>`).join('')}</div>
    <div class="labbody">
      <div class="library">${ids.map(id=>`<button class="${id===def.id?'current':''}" data-act="entry" data-id="${id}">${thumb(db[categoryId][id])}<b>${esc(db[categoryId][id].name)}</b></button>`).join('')}</div>
      <div class="dossier">
        <div class="picture">${def.sprite||def.style||def.stat?portrait(def,59):icon(def.waves?'map':'leaf',85)}</div>
        <small>${esc(def.id)}</small>
        <h2>${esc(def.name)}</h2>
        ${descriptions[categoryId](def,db).map(v=>`<p>${esc(v)}</p>`).join('')}
      </div>
    </div>
    <div class="footer">
      <button data-act="edit">${icon('flask',18)} 派生新配置</button>
      <button data-act="export">${icon('save',18)} 保存 JSON</button>
      <label class="seed">种子 <input id="seed" type="number" min="0" max="4294967295" value="${seed}"></label>
      <button class="primary" data-act="trial">进入试炼 ${icon('arrow')}</button>
    </div>`
  return panel(editing?'新建'+category[categoryId]:'图鉴与试炼',body,'lab')
}
export function extend(db,kind,text){
  if(text.length>32768)throw Error('文件过大，单份配置不能超过 32 KB')
  const next=JSON.parse(text)
  const raw=Object.fromEntries(kinds.map(k=>[k,Object.values(db[k])]))
  raw[kind].push(next)
  return {db:createRegistry(raw),id:next.id}
}
export function exportJSON(def){
  const blob=new Blob([JSON.stringify(def,null,2)+'\n'],{type:'application/json'})
  const link=document.createElement('a')
  link.download=def.id+'.json';link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
export function trialOptions(category,id,sel,seed){
  const cfg={...sel,seed,practice:{}}
  if(category==='heroes'){cfg.heroId=id;cfg.practice.full=true}
  else if(category==='maps'){cfg.mapId=id;cfg.practice.full=true}
  else cfg.practice[{monsters:'monster',bosses:'boss',buds:'bud',weapons:'weapon',waves:'wave'}[category]]=id
  return cfg
}

import { icon } from './icons.js'
import { difficulty } from '../core/run.js'
import { drawItem } from '../art/items.js'
import { drawSprite } from '../art/sprites.js'
import { itemOf, isWeapon, sellPrice, refreshCost } from '../core/loadout.js'
import { records } from '../adapters/storage.js'
export const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const timeText=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec)%60).padStart(2,'0')
export function action(a,ico,title,cls='round',show=false){
  return `<button data-act="${a}" aria-label="${title}" title="${title}" class="${cls}">${icon(ico)}${show?title:''}</button>`
}
export function portrait(def,r=26) {
  const w=Math.round(r*2.84)
  return `<canvas width="${w*2}" height="${w*2}" style="width:${w}px;height:${w}px" data-art="${def.id}" data-r="${r}"></canvas>`
}
export function fillArt(dom,db) {
  for(const canvas of dom.querySelectorAll('[data-art]')){
    const id=canvas.dataset.art,r=Number(canvas.dataset.r)
    const def=db.heroes[id]||db.monsters[id]||db.bosses[id]||db.weapons[id]||db.buds[id]
    const c=canvas.getContext('2d'),mid=canvas.width/4
    c.scale(2,2)
    if(def.sprite)drawSprite(c,def.sprite,mid,mid+0.14*r,r,0.6,1,false,0)
    else drawItem(c,def,mid,mid,r)
  }
}
const actionRow=prefs=>`<div class="actions">
  ${action('mute',prefs.mute?'mute':'sound',prefs.mute?'打开声音':'静音')}
  ${action('settings','settings','设置')}
  ${action('full','full','全屏')}
</div>`

export function home(db,sel,prefs){
  const h=db.heroes[sel.heroId],map=db.maps[sel.mapId]
  const order=['mint','pepper','rain']
  const heroes=Object.values(db.heroes).sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
  return `<div class="home">
    ${actionRow(prefs)}
    <div class="lobby">
      <div class="mark"><div class="logo" aria-label="豆丁"><i>豆</i><i>丁</i>
        <svg class="sprout" viewBox="0 0 84 55" aria-hidden="true"><path d="M42 55Q35 2 1 8Q2 38 42 40Q47 10 82 4Q77 36 45 40L45 55Z" fill="#a6e974" stroke="#173e37" stroke-width="5"/><path d="M13 17Q34 24 41 39Q53 23 72 15" stroke="#61b850" stroke-width="4" fill="none"/></svg>
      </div>
      <div class="subtitle">${icon('star',13)} 夜 巡 温 室 ${icon('star',13)}</div></div>
      <div class="roster" aria-label="选择角色">
        ${heroes.map(d=>`<button class="portrait ${d.id===h.id?'chosen':''}" data-act="hero" data-id="${d.id}" title="${esc(d.name)} · ${esc(d.role)}" aria-pressed="${d.id===h.id}">${portrait(d,28)}<span>${esc(d.name)}</span></button>`).join('')}
      </div>
      <div class="hero-text">
        <div class="detail"><b style="color:${h.tint}">${esc(h.role)}</b><span>${icon('heart',18)} ${h.hp}</span><span>${icon('boot',18)} ${h.speed}</span><span>${esc(db.weapons[h.weapon].name)}</span></div>
        <p>${esc(h.trait)}</p>
      </div>
      <div class="maprow">
        ${action('prev','left','上一张地图','side')}
        <button data-act="map" class="mapname">${icon('map',20)} ${esc(map.name)} <span>${map.waves.length} 波</span></button>
        ${action('next','right','下一张地图','side')}
        <button class="level" data-act="level" title="切换难度">${difficulty[sel.level].name} ${icon('refresh',15)}</button>
      </div>
      <button data-act="play" id="play" class="primary start">${icon('play',24)} 开始夜巡 <kbd>Enter</kbd></button>
    </div>
    <div class="dock">
      ${action('help','help','玩法','link',true)}
      ${action('lab','book','图鉴与试炼','link',true)}
      ${action('records','star','战绩','link',true)}
    </div>
    <span class="vtag">DOUDING　/　v${__VERSION__}</span>
  </div>`
}
export function battleControls(prefs){
  return `<div class="gamebuttons">
    ${action('mute',prefs.mute?'mute':'sound',prefs.mute?'打开声音':'静音','round small')}
    ${action('pause','pause','暂停','round small')}
  </div>
  <button id="dash" data-act="dash" class="dash">${icon('dash',27)}<span>冲刺</span><kbd>Space</kbd></button>`
}
export function shop(s,selected){
  const selectedId=s.gear[selected],current=selectedId?itemOf(s,selectedId):null
  const active=s.stats.weapons.find(w=>w.slot===selected)
  const canSell=!!current && (!active||s.stats.weapons.length>1)
  return `<section class="veil">
   <div class="shop sheet">
    <div class="shophead">
      <div><small>第 ${s.waveIndex+1} 波完成　/　补给 15% 生命，获得 10 星露</small><h1>林间小铺</h1></div>
      <div class="funds">${icon('heart',21)} ${s.player.hp} / ${s.hero.hp}　<strong>${icon('star',22)} ${s.coins} 星露</strong></div>
      ${action('settings','settings','设置')}
    </div>
    <div class="offers">
      ${s.offers.map((id,i)=>{
        if(!id)return '<div class="sold">已入袋</div>'
        const d=itemOf(s,id)
        return `<button class="offer" style="--tint:${d.tint}" data-act="buy" data-i="${i}" ${d.price>s.coins?'disabled':''}>
          <div class="kind">${isWeapon(s,id)?'武器':'增益芽'}</div>
          ${portrait(d,40)}<b>${esc(d.name)}</b>
          <span>${esc(d.tip)}</span>
          <strong>${icon('star',15)} ${d.price}　购入</strong>
        </button>`
      }).join('')}
    </div>
    <div class="arrange"><div><h3>花架 <small>点选两格交换位置，增益芽可以同时强化左右两件武器。</small></h3>
      <div class="slots">${s.gear.map((id,i)=>{
        const d=itemOf(s,id)
        return `<button data-act="slot" data-i="${i}" class="slot ${selected===i?'picked':''}">${d?portrait(d,24):'<span class="empty">＋</span>'}<span>${d?esc(d.name):'空位'}</span></button>`
      }).join('')}</div></div>
      <div class="gearInfo">
        ${current?`<b>${esc(current.name)}</b> <span>${active?`伤害 ${active.power}　间隔 ${active.period.toFixed(2)} 秒　范围 ${active.range}　暴击 ${Math.round(active.crit*100)}%`:esc(current.tip)}</span>
          <button data-act="sell" ${!canSell?'disabled':''}>${canSell?'出售　+'+sellPrice(s,selectedId)+' 星露':'保留最后一件武器'}</button>`:'<b>搭配提示</b><span>选择花架中的装备查看实战属性，选中空格可以指定购买位置。</span>'}
      </div>
    </div>
    <div class="footer">
      <button data-act="roll" ${s.coins<refreshCost(s)?'disabled':''}>${icon('refresh',18)} 刷新　${refreshCost(s)} 星露</button>
      <button data-act="heal" ${s.healed||s.coins<5||s.player.hp===s.hero.hp?'disabled':''}>${icon('heart',18)} ${s.healed?'已补给':'回复 32　5 星露'}</button>
      <button class="primary" data-act="continue">${s.waveIndex===s.map.waves.length-2?'挑战首领':'下一波'} ${icon('arrow')}</button>
    </div>
   </div>
  </section>`
}
export function endScreen(s) {
  const won=s.mode==='won'
  return `<section class="veil"><div class="sheet summary">
    ${portrait(s.hero,50)}
    <small>${s.practice?'试炼场':esc(s.map.name)+'　 /　 '+difficulty[s.level].name}　·　种子 ${s.seed}</small>
    <h1>${s.practice?(won?'试炼通过':'试炼结束'):won?'守到了天亮':'夜巡结束'}</h1>
    <p>${won?'收好今晚的星露，明天还会发芽。':s.boss?esc(s.boss.def.tip):'掠过露珠能引发盛放，冲刺时可以穿过敌人。'}</p>
    <div class="stats">${[['存活',timeText(s.elapsed)],['击败',s.kills],['盛放',s.blooms],['伤害',s.damage]].map(([k,v])=>`<div><b>${v}</b>${k}</div>`).join('')}</div>
    <div class="resultGear">${s.gear.filter(Boolean).map(id=>portrait(itemOf(s,id),23)).join('')}</div>
    <div class="footer">${action('home','home','返回温室','secondary',true)}
    <button data-act="retry" class="primary">${icon('refresh')} 再试一次</button></div>
  </div></section>`
}
export function panel(title,body,extra=''){
  return `<section class="veil"><div class="sheet modal ${extra}" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2>${action('close','close','关闭')}</header>${body}</div></section>`
}
export function pauseScreen(s){
  return panel('夜巡暂停',`<p>${esc(s.map.name)}　 /　${esc(s.wave.name)}　 ·　种子 ${s.seed}</p>
    <div class="pauseInfo">${s.stats.weapons.map(w=>`<div>${portrait(w,19)}<b>${esc(w.name)}</b>　伤害 ${w.power}　间隔 ${w.period.toFixed(2)} 秒　范围 ${w.range}</div>`).join('')}</div>
    <div class="footer">${action('home','home','退出本局','secondary',true)}
    ${action('settings','settings','设置','secondary',true)}
    <button data-act="close" class="primary">继续游戏 ${icon('play',17)}</button></div>`)
}
export function optionsScreen(p) {
  return panel('设置',`<div class="settings">
    ${[['music','背景音乐'],['effects','音效']].map(([k,v])=>`<label>${v}<input type="range" min="0" max="100" value="${Math.round(p[k]*100)}" data-option="${k}"><output>${Math.round(p[k]*100)}%</output></label>`).join('')}
    ${[['mute','静音　M'],['reduce','减少动态效果与震屏'],['damage','显示伤害数字'],['hitboxes','显示碰撞与射程　F2']].map(([k,v])=>`<label>${v}<input type="checkbox" data-option="${k}" ${p[k]?'checked':''}></label>`).join('')}
  </div><p>设置保存在本机浏览器。窗口失去焦点时，战斗会自动暂停。</p>`)
}
export function helpScreen(){
  return panel('夜巡手册',`<div class="guide">
    <h3>01　穿过虫群</h3><p>用 WASD 或方向键移动，也可以按住场地拖动。武器自动攻击范围内最近的敌人。空格或右下角按钮沿移动方向冲刺，穿过虫群时造成伤害并短暂无敌。</p>
    <h3>02　收集星露</h3><p>击倒敌人会掉落金色星露，靠近拾取可在商店消费。收满左下方的一排露珠，自动引发盛放，清除附近的敌弹并造成范围伤害。绿色露珠还会回血。</p>
    <h3>03　搭配花架</h3><p>每波结束进入林间小铺。购买武器和增益芽，点击两个格子交换位置。把蜂蜜放在两件武器之间，两件武器都能获得伤害加成。</p>
    <h3>04　迎战首领</h3><p>普通波次活到倒计时结束。最后一波必须击败首领。注意红圈和冲刺路线，预警填满前移开。Esc / P 暂停，M 静音，F2 查看碰撞。</p>
  </div>`)
}
export function historyScreen(){
  const rows=records()
  return panel('最近夜巡',`<div class="list">${rows.length?rows.map(r=>`<div><b>${r.won?'通关':'第 '+esc(r.stage)+' 波'}</b> ${esc(r.hero)} · ${esc(r.map)}　${esc(r.kills)} 击败　${timeText(r.time)} <small>种子 ${esc(r.seed)}</small></div>`).join(''):'<p>还没有战绩。完成一局夜巡后会在这里留下记录。</p>'}</div><p>保留本机最近 20 局，试炼不计入战绩。</p>`)
}

import { names, t, seasons } from './lang.js'
export { seasons }
export const crops = [
  [12,2,5,1], [16,3,7,1], [8,2,4,0], [24,5,12,2], [18,3,8,3], [10,1,3,2], [20,4,10,0],
  [24,6,16,1], [18,5,13,0],
].map(([seconds,cost,price,season],i)=>({name:names[i],seconds,cost,price,season}))
export const day = g => Math.floor(g.hours/24)+1
export const season = g => Math.floor(g.hours/48)%4
export const level = g => Math.min(10,1+Math.floor(g.xp/50))
export const raining = g => {
  const h=g.hours%24
  const start=[13,7,17,10][(day(g)-1)%4]
  return h>=start && h<start+3
}
export const empty = () => ({stage:'empty',crop:null,elapsed:0})
export const tools = {water:7,harvest:8,hoe:9,compost:10,glass:11,bug:12}
export const seedTool = i => i<7 ? i : i+6
export const seedId = id => id<7 ? id : id>=13 ? id-6 : -1
export function newGarden() {
  const plots=Array.from({length:15},empty)
  for(const [i,crop,ripe] of [[0,1,true],[2,0,false],[4,2,true],[6,0,true],[8,1,false],[10,2,false],[12,1,true],[14,0,true]]) {
    plots[i]={crop,stage:ripe?'ripe':'dry',elapsed:0}
  }
  return {
    version:3,hours:8,harvest:0,tool:0,plots,coins:20,xp:0,
    seeds:[4,4,4,1,1,1,1,0,0],stock:crops.map(()=>0),album:crops.map(()=>0),
    can:false,basket:false,decor:[false,false,false],sold:0,daily:[0,0,0],savedAt:Date.now(),
    compost:3,glass:1,orders:0,products:[0,0,0],supply:crops.map(()=>0),lastFair:-1,medals:0,
    prestige:0,rare:0,gold:0,unlocked:[false,false],rainDays:0,lastRain:0,background:-1,
    lastTrouble:1,auto:false,
  }
}
export const tasks = [[t('Säe 3 Pflanzen','Sow 3 seeds'),3],[t('Gieße 2 Pflanzen','Water 2 plants'),2],[t('Ernte 4 Pflanzen','Harvest 4 plants'),4]]
export const badges = [
  [t('Erste Ernte','First harvest'),g=>g.harvest>0],[t('Marktprofi','Market expert'),g=>g.sold>=10],
  [t('Blütenpracht','In bloom'),g=>g.album.slice(0,7).every(n=>n>0)],[t('Grüner Daumen','Green thumb'),g=>level(g)>=5||g.prestige],
  [t('Gartenkunst','Garden art'),g=>g.decor.every(Boolean)],
]
export const upgrades = [
  [t('Kupferkanne','Copper can'),t('Gießt eine ganze Reihe.','Waters a row.'),30,'can'],
  [t('Großer Korb','Large basket'),t('Erntet eine ganze Reihe.','Harvests a row.'),45,'basket'],
]
export const decorations = t(['Laterne','Vogelhaus','Vogelscheuche'],['Lantern','Birdhouse','Scarecrow'])
export const decorLevel = [1,2,3]
export const price = (g,i) => Math.max(crops[i].cost+1,crops[i].price+(i===(day(g)+1)%9?3:0)-Math.floor(g.supply[i]/3)+g.prestige)
export const sellValue = g => g.stock.reduce((sum,n,i)=>sum+n*price(g,i),0)

function reward(g,task,count) {
  const goal=tasks[task][1]
  const before=g.daily[task]
  g.daily[task]=Math.min(before+count,goal)
  g.xp+=count*[1,2,5][task]
  if(before<goal && g.daily[task]===goal) {
    g.coins+=5
    g.xp+=10
    return t(' Tagesziel! +5 Münzen, +10 EP.',' Daily goal! +5 coins, +10 XP.')
  }
  return ''
}

export function trade(g,type,i) {
  if(type==='sell') {
    const value=sellValue(g)
    g.coins+=value
    g.stock.forEach((n,j)=>{g.sold+=n;g.supply[j]+=n})
    g.stock.fill(0)
    return '+'+value+t(' Münzen',' coins')
  }
  if(type==='seed' && i>=7 && !g.unlocked[i-7]) return
  if(type==='decor' && !g.prestige && level(g)<decorLevel[i]) return
  const cost=type==='compost'?3:type==='glass'?25:type==='seed'?crops[i].cost:type==='decor'?15:upgrades[i][2]
  if(g.coins<cost) return t('Zu wenig Münzen.','Not enough coins.')
  if(type==='seed') g.seeds[i]++
  else if(type==='glass'||type==='compost') g[type]++
  else if(type==='decor') {
    if(g.decor[i]) return
    g.decor[i]=true
  } else {
    if(g[upgrades[i][3]]) return
    g[upgrades[i][3]]=true
  }
  g.coins-=cost
  return t('Gekauft!','Purchased!')+' −'+cost
}
export const duration = (g,p) => crops[p.crop].seconds*1000*(p.seasonBonus||p.glass?0.75:1)
export const moisture = p => p.glass?Infinity:12000
export function grow(g,ms) {
  let ripe=0
  for (const p of g.plots) {
    if(p.stage!=='growing'||p.pest||p.weed) continue
    const water=p.water??moisture(p)
    p.elapsed+=Math.min(water,ms)
    if(!p.glass) p.water=Math.max(0,water-ms)
    if(p.elapsed>=duration(g,p)) {
      p.stage='ripe'
      ripe++
    } else if(p.water===0 && !p.glass) p.stage='dry'
  }
  return ripe
}
function irrigate(p) {
  p.stage='growing'
  p.water=12000
}
export function advance(g,ms) {
  const previous=day(g)
  g.hours+=ms/4000
  if(day(g)!==previous) {
    g.daily.fill(0)
    g.supply.fill(0)
  }
  if(raining(g)) {
    if(g.lastRain!==day(g)) {
      g.rainDays++
      g.lastRain=day(g)
    }
    for(const p of g.plots) if(['dry','growing'].includes(p.stage)) irrigate(p)
  }
  const interval=Math.floor(g.hours/8)
  if(interval>g.lastTrouble) {
    g.lastTrouble=interval
    const p=g.plots[(interval*7+3)%15]
    if(!p.glass && !p.weed && !p.pest) {
      if(p.stage==='empty') p.weed=true
      else if(p.stage!=='ripe' && !g.decor[2]) p.pest=true
    }
  }
  return grow(g,ms)
}

export function discover(g,index) {
  const p=g.plots[index]
  for(const j of [index-5,index+5,index-1,index+1]) {
    const other=g.plots[j]
    if(!other || Math.abs(j%5-index%5)>1 || !['growing','ripe'].includes(other.stage)) continue
    const pair=[p.crop,other.crop].sort().join(',')
    const id=['1,6','2,4'].indexOf(pair)
    if(id<0||g.unlocked[id]) continue
    g.unlocked[id]=true
    g.seeds[id+7]+=2
    return t(' Entdeckt: ',' Discovered: ')+names[id+7]+'!'
  }
  return ''
}

export function effectiveTool(g,p) {
  if(!g.auto || [10,11].includes(g.tool)) return g.tool
  if(p.weed) return 9
  if(p.pest) return 12
  if(p.stage==='dry') return 7
  if(p.stage==='ripe') return 8
  if(p.stage==='empty' && seedId(g.tool)<0) return seedTool(Math.max(0,g.seeds.findIndex(n=>n>0)))
  return g.tool
}

export function act(g,index,random=Math.random) {
  const p=g.plots[index]
  const id=effectiveTool(g,p)
  const row=Math.floor(index/5)*5
  const targets=g.plots.slice(row,row+5)
  if(p.weed||p.pest) {
    if(id!==(p.weed?9:12)) return [p.weed?t('Entferne Unkraut mit der Hacke.','Remove weeds with the hoe.'):t('Setze einen Marienkäfer ein.','Use a ladybug.')]
    const weed=p.weed
    delete p.weed
    delete p.pest
    if(weed) g.compost++
    return [weed?t('Gejätet! +1 Kompost','Weeded! +1 compost'):t('Marienkäfer hat die Raupe entfernt.','Ladybug removed the caterpillar.'),'seed']
  }
  if(id===10||id===11) {
    const key=id===10?'compost':'glass'
    if(p[key]||!g[key]) return [p[key]?t('Bereits vorhanden.','Already applied.'):t('Nachschub gibt es im Markt.','Restock at the market.')]
    p[key]=true
    g[key]--
    return [id===10?t('Fruchtbarer Boden! +1 Ertrag.','Rich soil! +1 yield.'):t('Gewächshaus aufgestellt.','Greenhouse built.'),'seed']
  }
  if(p.stage==='empty') {
    const crop=seedId(id)
    if(crop<0) return [t('Wähle Samen aus.','Select seeds first.')]
    if(!g.seeds[crop]) return [t('Keine Samen mehr. Besuche den Markt.','Out of seeds. Visit the market.')]
    g.seeds[crop]--
    const roll=random()
    Object.assign(p,{crop,stage:'dry',seasonBonus:crops[crop].season===season(g),variant:roll<0.04?2:roll<0.15?1:0})
    if(raining(g)) irrigate(p)
    return [names[crop]+(raining(g)?t(' wird vom Regen gegossen.',' gets rain.'):t(' gesät. Jetzt gießen!',' planted. Water it!'))+reward(g,0,1),'seed']
  }
  if(p.stage==='dry') {
    if(id!==7) return [names[p.crop]+t(' braucht Wasser.',' needs water.')]
    const dry=(g.can?targets:[p]).filter(t=>t.stage==='dry')
    for(const plant of dry) irrigate(plant)
    return [t('Gegossen!','Watered!')+reward(g,1,dry.length),'water']
  }
  if(p.stage==='growing') return [names[p.crop]+' · '+Math.ceil((duration(g,p)-p.elapsed)/1000)+' s']
  if(id!==8) return [names[p.crop]+t(' ist reif. Wähle den Korb.',' is ripe. Choose the basket.')]
  const ripe=(g.basket?targets:[p]).filter(t=>t.stage==='ripe')
  let count=0, news=''
  for(const plant of ripe) {
    const j=g.plots.indexOf(plant)
    news+=discover(g,j)
    const amount=(plant.pollinated?2:1)+(plant.compost?1:0)+(plant.variant||0)
    if(plant.variant===2) g.gold++
    if(plant.variant===1) g.rare++
    count+=amount
    g.stock[plant.crop]+=amount
    g.album[plant.crop]+=amount
    g.harvest+=amount
    g.plots[j]=empty()
    if(plant.glass) g.plots[j].glass=true
  }
  return ['+'+count+t(' im Korb.',' in basket.')+reward(g,2,ripe.length)+news,'harvest',count]
}

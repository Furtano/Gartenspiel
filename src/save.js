import { newGarden, grow } from './garden.js'

const prefix = 'garten-in-arles:v2:'
const natural = n => Number.isSafeInteger(n) && n >= 0
const counts = (a, size) => Array.isArray(a) && a.length === size && a.every(natural)
function validPlots(a, max) {
  return Array.isArray(a) && a.length === 15 && a.every(p => p?.stage === 'empty' ||
    (natural(p?.crop) && p.crop < max && ['dry', 'growing', 'ripe'].includes(p.stage)
    && (p.stage !== 'growing' || (Number.isFinite(p.elapsed) && p.elapsed >= 0))))
}

export function parseGarden(raw) {
  const d = JSON.parse(raw)
  if (!Number.isFinite(d?.hours) || d.hours < 0 || !natural(d.harvest) || !natural(d.tool)) {
    throw Error('Ungültiger Spielstand')
  }
  if (d.version === undefined && d.tool < 5 && validPlots(d.plots, 3)) {
    const g = newGarden()
    g.hours = d.hours
    g.harvest = d.harvest
    g.xp = d.harvest * 5
    g.tool = d.tool < 3 ? d.tool : d.tool + 4
    g.plots = d.plots.map(p => ({ stage: p.stage, crop: p.crop, elapsed: p.elapsed ?? 0 }))
    return g
  }
  const old = d.version === 2
  const size = old ? 7 : 9
  if ((!old && d.version !== 3) || d.tool > (old ? 8 : 14) || !validPlots(d.plots,size)
    || ![d.seeds,d.stock,d.album].every(a => counts(a,size)) || !counts(d.daily,3)
    || ![d.savedAt,d.sold,d.xp,d.coins].every(natural)
    || !Array.isArray(d.decor) || d.decor.length !== 3
    || ![d.can,d.basket,...d.decor].every(v => typeof v === 'boolean')) throw Error('Invalid garden')
  if (old) {
    for(const a of [d.seeds,d.stock,d.album]) a.push(0,0)
    Object.assign(d,{...newGarden(),...d,version:3})
  }
  if (![d.glass,d.compost,d.orders,d.medals,d.rare,d.gold,d.prestige,d.rainDays,d.lastRain,d.lastTrouble].every(natural)
    || !counts(d.supply,9) || !counts(d.products,3) || !Number.isSafeInteger(d.lastFair)
    || !Array.isArray(d.unlocked) || d.unlocked.length!==2
    || ![d.auto,...d.unlocked].every(v=>typeof v==='boolean')
    || !Number.isInteger(d.background) || d.background < -1 || d.background>4) throw Error('Invalid garden')
  for(const p of d.plots) {
    if(p.stage==='empty') {
      p.elapsed=0
      p.crop=null
    }
    if(!Number.isFinite(p.elapsed)||p.elapsed<0|| (p.water!==undefined&&(!Number.isFinite(p.water)||p.water<0))
      || ![undefined,0,1,2].includes(p.variant)
      || ![p.pest,p.weed,p.pollinated,p.compost,p.glass,p.seasonBonus].every(v=>v===undefined||typeof v==='boolean')) throw Error('Invalid plot')
  }
  return d
}

export function read(key) {
  try { return localStorage.getItem(prefix + key) } catch { return null }
}

export function write(key, value) {
  try {
    localStorage.setItem(prefix + key, value)
    return true
  } catch { return false }
}

export function loadSlot(slot) {
  try {
    const raw = read(slot) ?? (slot === 1 && localStorage.getItem('garten-in-arles:v1'))
    return raw ? parseGarden(raw) : newGarden()
  } catch { return newGarden() }
}

export function resume(g, now = Date.now()) {
  const ready = grow(g, Math.max(0, now - g.savedAt))
  g.savedAt = now
  return ready
}

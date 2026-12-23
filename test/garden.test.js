import test from 'node:test'
import assert from 'node:assert/strict'
import { act, advance, badges, day, grow, newGarden, season, trade, level, crops, seedTool, effectiveTool, price } from '../src/garden.js'
import { parseGarden, resume } from '../src/save.js'

test('alte Gärten behalten Uhr, Ernte, Felder und Werkzeug', () => {
  const { plots } = newGarden()
  plots[2] = { crop: 0, stage:'growing', elapsed:5000 }
  const g = parseGarden(JSON.stringify({hours:27, harvest:13, tool:3, plots}))
  assert.equal(g.tool,7)
  assert.equal(g.hours,27)
  assert.equal(g.harvest,13)
  assert.deepEqual(g.plots,plots)
  assert.equal(level(g),2)
})

test('alle Sorten können gesät, gegossen und geerntet werden', () => {
  const g = newGarden()
  g.unlocked=[true,true]
  g.seeds[7]=g.seeds[8]=1
  for (const [i,c] of crops.entries()) {
    g.tool=seedTool(i)
    act(g,1,()=>0.5)
    assert.equal(g.plots[1].stage,'dry')
    g.tool=7
    act(g,1)
    grow(g,c.seconds*1000)
    if(g.plots[1].stage==='dry') {act(g,1);grow(g,12000)}
    assert.equal(g.plots[1].stage,'ripe')
    g.tool=8
    act(g,1)
    assert.equal(g.plots[1].stage,'empty')
    assert.equal(g.album[i],1)
  }
  assert.ok(badges[2][1](g))
  assert.equal(g.coins,35)
  assert.deepEqual(g.daily,[3,2,4])
  assert.equal(g.plots.length,15)
})

test('Regen wässert, Aufgaben und Jahreszeiten wechseln',()=>{
  const g = newGarden()
  advance(g,20000)
  assert.equal(g.plots[2].stage,'ripe')
  g.daily[1]=1
  advance(g,44000)
  assert.equal(day(g),2)
  assert.deepEqual(g.daily,[0,0,0])
  for (const expected of [1,2,3,0]) {
    advance(g,expected===1?96000:192000)
    assert.equal(season(g),expected)
  }
})

test('Offline-Zeit zählt einmal und nur für gegossene Pflanzen',()=>{
  const g = newGarden()
  g.tool=2
  act(g,1)
  g.tool=7
  act(g,1)
  const copy = parseGarden(JSON.stringify(g))
  assert.deepEqual(copy,g)
  const now=g.savedAt
  assert.equal(resume(copy,now+5999),0)
  assert.equal(resume(copy,now+5999),0)
  assert.equal(resume(copy,now+6000),1)
  assert.equal(copy.plots[1].stage,'ripe')
  assert.equal(copy.plots[2].stage,'dry')
  assert.equal(copy.hours,8)
})

test('Bestäubung, Verkauf, Werkzeug, Dekoration und Saatgut',()=>{
  const g = newGarden()
  g.tool=8
  g.plots[0].pollinated=true
  act(g,0)
  assert.equal(g.stock[1],2)
  trade(g,'sell')
  assert.equal(g.coins,34)
  trade(g,'upgrade',0)
  assert.equal(g.can,true)
  trade(g,'upgrade',1)
  assert.equal(g.basket,false)
  trade(g,'seed',5)
  assert.equal(g.seeds[5],2)
  assert.equal(g.coins,3)
  g.coins=100
  trade(g,'decor',0)
  trade(g,'decor',0)
  assert.equal(g.coins,85)
  trade(g,'upgrade',1)
  g.tool=8
  act(g,12)
  assert.equal(g.plots[14].stage,'empty')
  g.tool=0
  act(g,1)
  g.tool=7
  act(g,2)
  assert.equal(g.plots[1].stage,'growing')
  assert.equal(g.plots[8].stage,'dry')
})

test('ungültige Importe werden verworfen',()=>{
  for (const data of [null,{}, { ...newGarden(),coins:-2 }, { ...newGarden(),plots:[] },{...newGarden(),seeds:[1]}]) {
    assert.throws(()=>parseGarden(JSON.stringify(data)))
  }
})

import { festival,village } from '../src/village.js'
import { available } from '../src/gallery.js'

test('Version 2 bleibt spielbar und bekommt Platz für Kreuzungen',()=>{
  const g=newGarden()
  g.version=2
  for(const key of ['stock','album','seeds']) g[key].length=7
  delete g.glass
  const next=parseGarden(JSON.stringify(g))
  assert.equal(next.version,3)
  assert.equal(next.glass,1)
  assert.deepEqual(next.seeds,[4,4,4,1,1,1,1,0,0])
  assert.deepEqual(next.plots,g.plots)
})

test('Wasser begrenzt Offline-Wachstum. Gewächshaus schützt dauerhaft',()=>{
  const g=newGarden()
  g.tool=3
  act(g,1)
  g.tool=7
  act(g,1)
  resume(g,g.savedAt+50000)
  assert.equal(g.plots[1].stage,'dry')
  assert.equal(g.plots[1].elapsed,12000)
  g.tool=11
  act(g,1)
  g.tool=7
  act(g,1)
  grow(g,6000)
  assert.equal(g.plots[1].stage,'ripe')
  g.tool=8
  act(g,1)
  assert.equal(g.plots[1].glass,true)
  assert.equal(g.glass,0)
})

test('Unkraut, Raupen, Kompost, Gold und Automatik',()=>{
  const g=newGarden()
  g.auto=true
  g.plots[1].weed=true
  assert.equal(effectiveTool(g,g.plots[1]),9)
  act(g,1)
  assert.equal(g.compost,4)
  g.tool=10
  act(g,1)
  g.tool=0
  act(g,1,()=>0.02)
  g.plots[1].pest=true
  act(g,1)
  assert.ok(!g.plots[1].pest)
  act(g,1)
  grow(g,13000)
  act(g,1)
  assert.equal(g.stock[0],4)
  assert.equal(g.gold,1)
  assert.equal(g.compost,3)
  assert.ok(available(g,0))
})

test('Nachbarn kreuzen sich nur horizontal oder vertikal',()=>{
  const g=newGarden()
  g.tool=8
  g.plots[5]={stage:'ripe',crop:4,elapsed:0}
  g.plots[10].stage='empty'
  act(g,4)
  assert.equal(g.unlocked[1],false)
  g.plots[1]={stage:'ripe',crop:6,elapsed:0}
  act(g,0)
  assert.equal(g.seeds[7],2)
  assert.equal(g.unlocked[0],true)
  g.plots[6]={stage:'growing',crop:2,elapsed:0}
  act(g,5)
  assert.equal(g.seeds[8],2)
})

test('Markt, Werkstatt, Bestellungen, Fest und Prestige',()=>{
  const g=newGarden()
  g.stock[1]=2
  village(g,'order')
  assert.equal(g.orders,1)
  assert.equal(g.coins,40)
  g.stock[2]=9
  village(g,'make',0)
  village(g,'product',0)
  assert.equal(g.coins,54)
  village(g,'fair')
  village(g,'fair')
  assert.equal(g.medals,1)
  assert.ok(festival(g).done)
  const before=price(g,2)
  trade(g,'sell')
  assert.ok(price(g,2)<before)
  g.prestige++
  assert.equal(price(g,2),before)
})

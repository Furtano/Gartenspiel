import { t } from './lang.js'

export const orders = [
  ['Louise',1,2,20,t('Die Bäckerei öffnet morgen. Ich möchte jeden Tisch mit Sonnenblumen schmücken.','My bakery opens tomorrow. I’d love sunflowers on each table.')],
  ['Émile',0,3,22,t('Meine Enkel kommen zu Besuch. Für unsere erste Suppe fehlen noch Tomaten.','My grandchildren are visiting. I still need tomatoes for our first soup.')],
  ['Camille',2,3,18,t('Zum Picknick am Fluss bringe ich einen Erdbeerkuchen mit. Hilfst du mir?','I promised a strawberry cake for our picnic by the river. Can you help?')],
  ['Luc',4,2,24,t('Für die Wäscheschränke im Gasthaus nähe ich kleine Lavendelsäckchen.','I’m sewing lavender bags for the linen cupboards at the inn.')],
  ['Jeanne',3,2,35,t('Beim nächsten Laternenumzug sollen zwei Kürbisse vor der Schule leuchten.','I need two glowing pumpkins for the lantern parade at school.')],
]
export const recipes = [
  [t('Marmelade','Jam'),[[2,2]],14],
  [t('Blumenstrauß','Bouquet'),[[6,1],[1,1]],26],
  [t('Kräutertee','Herbal tea'),[[4,2]],25],
]
export const festivals = t(['Blütenfest','Sonnenfest','Erntedank','Lichterfest'],['Blossom fair','Sun festival','Harvest fair','Festival of lights'])
export const entries = [2,1,3,4]
export function festival(g) {
  const index = Math.floor(g.hours/48)
  const s = index%4
  return { index, name: festivals[s], crop: entries[s], goal: 3 + index%3, done:g.lastFair===index }
}
export function supply(g,needs) {
  return needs.every(([i,n])=>g.stock[i]>=n)
}
export function village(g,action,i) {
  let inputs=[], payout=0
  if (action==='order') {
    const [,crop,n,price] = orders[g.orders%orders.length]
    inputs=[[crop,n]]
    payout=price
  } else if (action==='make') inputs=recipes[i][1]
  else if (action==='product' && g.products[i]) {
    payout=g.products[i]*recipes[i][2]
    g.products[i]=0
  } else if (action==='fair') {
    const f=festival(g)
    if (f.done) return
    inputs=[[f.crop,f.goal]]
    payout=65
  } else return
  if (!supply(g,inputs)) return
  for (const [id,n] of inputs) g.stock[id]-=n
  if (action==='make') g.products[i]++
  if (action==='order') g.orders++
  if (action==='fair') {
    g.lastFair=festival(g).index
    g.medals++
  }
  g.xp+=action==='fair'?30:8
  g.coins+=payout
  return payout ? '+'+payout+t(' Münzen',' coins') : t('Hergestellt!','Crafted!')
}

export let english = false
try { if (typeof window !== 'undefined') english = localStorage.getItem('arles.lang') === 'en' } catch {}
export const t = (de,en) => english ? en : de
export const names = t(['Tomate','Sonnenblume','Erdbeere','Kürbis','Lavendel','Karotte','Rose','Sonnenrose','Honigbeere'],
  ['Tomato','Sunflower','Strawberry','Pumpkin','Lavender','Carrot','Rose','Sunrose','Honeyberry'])
export const seasons = t(['Frühling','Sommer','Herbst','Winter'],['Spring','Summer','Autumn','Winter'])

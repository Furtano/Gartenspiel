import { t } from './lang.js'
import { day } from './garden.js'

export const paintings = [
  [t('Der Garten im Morgenlicht','Garden at Dawn'),t('Erste Ernte','First harvest'),1,g=>g.harvest],
  [t('Sonnenblumen im August','August Sunflowers'),t('Sonnenblumen','Sunflowers'),50,g=>g.album[1]],
  [t('Die regnerische Provence','Rainy Provence'),t('Regentage','Rainy days'),10,g=>g.rainDays],
  [t('Ein Winter in Arles','Winter in Arles'),t('Erster Winter ab Tag 7','First winter on day 7'),7,day],
  [t('Sternennacht über dem Garten','Starry Garden'),t('Erntestücke','Crops harvested'),100,g=>g.harvest],
]
export function available(g,i) {
  return paintings[i][3](g)>=paintings[i][2]
}

export function wallpaper(scene,i) {
  const full=i===4
  const source=scene.textures.get(full?'starry':'paintings').getSourceImage()
  const canvas=document.createElement('canvas')
  canvas.width=full?1672:836
  canvas.height=full?941:470
  canvas.getContext('2d').drawImage(source,full?0:i%2*836,full?0:Math.floor(i/2)*471,canvas.width,canvas.height,0,0,canvas.width,canvas.height)
  canvas.toBlob(blob=>{
    const a=document.createElement('a')
    a.download=paintings[i][0]+'.png'
    a.href=URL.createObjectURL(blob)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  })
}

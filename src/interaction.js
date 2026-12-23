import { act,day,duration,effectiveTool,seedTool } from './garden.js'
import { t,names } from './lang.js'
import { tools,sprite } from './pages.js'
import { hint } from './ui.js'

function cursor(scene,id) {
  const [key,frame]=sprite(id)
  const f=scene.textures.getFrame(key,frame)
  const c=document.createElement('canvas')
  c.width=c.height=38
  const ctx=c.getContext('2d')
  ctx.shadowColor='#492709'
  ctx.shadowBlur=3
  ctx.drawImage(f.source.image,f.cutX,f.cutY,f.cutWidth,f.cutHeight,3,3,34,34)
  ctx.fillStyle='#ffefbc'
  ctx.strokeStyle='#422515'
  ctx.beginPath()
  ctx.moveTo(1,1)
  ctx.lineTo(13,4)
  ctx.lineTo(4,13)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  return 'url('+c.toDataURL()+') 1 1, pointer'
}

export function controls(scene) {
  const tip=document.querySelector('#tip')
  const cursors=tools.map((_,i)=>cursor(scene,i))
  const cam=scene.cameras.main
  let zoom=1, active=null,hover=null,visited=new Set(),before
  const toolAt=i=>effectiveTool(scene.g,scene.g.plots[i])
  function apply(index) {
    if(visited.has(index)||scene.ui.paused()) return
    visited.add(index)
    const pictures=scene.g.plots.map(p=>p.stage==='ripe'?p.crop:null)
    const [text,sound,count]=act(scene.g,index)
    hint(text)
    if(!sound) return
    scene.previous=before
    scene.ui.refresh()
    scene.audio.play(sound)
    scene.save()
    const {x,y}=scene.plots[index]
    if(count) {
      scene.float(x,y,'+'+count)
      pictures.forEach((id,j)=>{
        if(id===null||scene.g.plots[j].stage!=='empty') return
        const plot=scene.plots[j]
        const [key,f]=sprite(seedTool(id))
        const prize=scene.add.image(plot.x,plot.y,key,f).setDisplaySize(116,116)
        scene.tweens.add({targets:prize,y:plot.y-110,x:plot.x+60,rotation:(id%2?1:-1)*.7,scale:0,alpha:0,duration:540+id*65,onComplete:()=>prize.destroy()})
      })
    }
    if(sound==='water') for(let i=0;i<10;i++) {
      const bead=scene.add.circle(x+Math.random()*85-42,y-65,5,0x83ebff)
      scene.tweens.add({targets:bead,y:y+40,alpha:0,duration:450,delay:i*50,onComplete:()=>bead.destroy()})
    }
  }
  scene.plots.forEach(({zone,soil},i)=>{
    zone.on('pointerdown',pointer=>{
      if(scene.ui.paused()) return
      active=pointer.id
      before=structuredClone(scene.g)
      visited=new Set()
      apply(i)
    }).on('pointerover',pointer=>{
      hover=i
      soil.setStrokeStyle(5,0xffeda1)
      if(pointer.isDown&&active===pointer.id) apply(i)
    }).on('pointerout',()=>{
      soil.setStrokeStyle(3,0xffc97d,.55)
      if(hover===i) hover=null
    })
  })
  const release=()=>{active=null}
  scene.input.on('pointerup',release).on('pointerupoutside',release).on('gameout',()=>{hover=null;release()})
  scene.undo=()=>{
    if(!scene.previous||scene.ui.paused()) return
    const saved=scene.previous
    const g=scene.g
    const sameDay=day(g)===day(saved)
    for(const key of ['hours','tool','auto','rainDays','lastRain','lastTrouble']) saved[key]=g[key]
    if(!sameDay) {saved.daily=g.daily;saved.supply=g.supply}
    scene.g=saved
    scene.previous=null
    scene.save()
    scene.ui.refresh()
    hint(t('Letzte Feldaktion rückgängig gemacht.','Last plot action undone.'))
  }
  scene.zoom=step=>{
    zoom=Math.max(1,Math.min(1.6,zoom+step*.15))
    cam.zoomTo(zoom,350,'Sine.inOut',true)
  }
  return ()=>{
    const pointer=scene.input.activePointer
    const paused=scene.ui.paused()
    const plot=scene.g.plots[hover]
    const canvas=scene.game.canvas
    const rect=canvas.getBoundingClientRect()
    if(!paused && cam.zoom>1.001) {
      const fx=Math.max(-1,Math.min(1,(pointer.x-836)/360))
      const fy=Math.max(-1,Math.min(1,(pointer.y-470)/280))
      const k=1-1/cam.zoom
      cam.scrollX+=((fx*605*k)-cam.scrollX)*.045
      cam.scrollY+=((fy*370*k)-cam.scrollY)*.045
    } else if(!paused) cam.setScroll(0,0)
    const id=plot?toolAt(hover):scene.g.tool
    canvas.style.cursor=cursors[id]
    tip.hidden=paused||!plot||pointer.wasTouch
    if(tip.hidden) return
    const desc=[plot.crop===null?t('Freies Feld','Empty plot'):names[plot.crop]]
    if(plot.stage==='dry') desc.push(t('Wasser nötig','Needs water'))
    if(plot.stage==='ripe') desc.push(t('Reif','Ripe'))
    if(plot.stage==='growing') desc.push(Math.ceil((duration(scene.g,plot)-plot.elapsed)/1000)+' s',plot.glass?'∞':t('Wasser ','Water ')+Math.ceil((plot.water??12000)/1000)+' s')
    if(plot.pest) desc.push(t('Raupe','Caterpillar'))
    if(plot.weed) desc.push(t('Unkraut','Weed'))
    if(plot.variant) desc.push(plot.variant===2?'Gold':t('Selten','Rare'))
    if(plot.compost) desc.push('+1')
    if(plot.glass) desc.push(tools[11])
    if(plot.pollinated) desc.push('★')
    if(scene.g.auto) desc.push('→ '+tools[id])
    const label=desc.join(' · ')
    if(tip.textContent!==label) tip.textContent=label
    tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-5,rect.left+pointer.x/1672*rect.width+14))+'px'
    tip.style.top=Math.max(4,rect.top+pointer.y/941*rect.height-tip.offsetHeight-12)+'px'
  }
}

import { season,raining } from './garden.js'

export function atmosphere(scene) {
  const fish=scene.add.image(1500,450,'nature',0).setDisplaySize(78,66)
  const frog=scene.add.image(1370,570,'nature',1).setDisplaySize(72,72)
  const bird=scene.add.image(0,0,'nature',2).setDisplaySize(95,85)
  const mist=scene.add.graphics()
  const glow=scene.add.graphics().setPosition(440,160)
  for(let r=165;r>=15;r-=10) glow.fillStyle(0xffcb45,0.038).fillCircle(0,0,r)
  const leaves=Array.from({length:20},()=>scene.add.image(0,0,'nature',8).setScale(0.06))
  return function update(g,time,night) {
    const s=season(g)
    const h=g.hours%24
    const rain=raining(g)
    const t=time/1000
    const pond=g.background<0 && s!==3
    fish.setVisible(pond).setPosition(1510+74*Math.sin(t),453+65*Math.cos(t)).setFlipX(Math.cos(t)<0).setAlpha(.74)
    fish.rotation=Math.sin(t*5)*.11
    const jump=Math.max(0,Math.sin(t*2))**8
    frog.setVisible(pond).setPosition(1387+24*jump,560-39*jump)
    bird.setVisible(night<.4).setPosition(t*103%2200-140,151+44*Math.sin(t*1.6))
    bird.scaleY=.18+.035*Math.cos(t*18)
    glow.setVisible(g.decor[0]).setAlpha(night*(.93+.07*Math.sin(t*5)))
    mist.clear()
    const fog=Math.max(0,1-Math.abs(h-6.7)/1.9)
    if(fog) for(let i=0;i<34;i++) {
      mist.fillStyle(0xdce9fe,.035*fog).fillEllipse((i*121+t*24)%2200-280,130+i*19,740,137)
    }
    leaves.forEach((leaf,i)=>{
      leaf.setVisible(s===2)
      if(s===2) {
        leaf.setPosition((150*i+t*46+45*Math.sin(i+t))%1672,(i*243+t*72)%960)
        leaf.rotation=t+i
      }
    })
    for(let i=0;i<92;i++) {
      const x=(i*175+t*25+Math.sin(i+t)*22)%1672
      const y=(i*211+t*(s===3?66:14))%945
      if(s===3) mist.fillStyle(0xffffff,.85).fillCircle(x,y,2+i%4)
      else if(s<2 && !rain && night<.5) mist.fillStyle(0xffe890,.7).fillCircle(x,y,1+i%3)
      if(rain && s!==3) {
        const a=(t*2+i*.31)%1
        mist.lineStyle(2,0xe3f6ff,(1-a)*.53).strokeEllipse((i*163)%1672,172+(i*87)%660,4+22*a,2+9*a)
      }
    }
  }
}

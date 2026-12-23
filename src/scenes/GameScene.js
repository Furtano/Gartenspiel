import { atmosphere } from '../atmosphere.js'
import { controls } from '../interaction.js'
import { t } from '../lang.js'
import { sprite } from '../pages.js'
import { Sync } from '../sync.js'
import { Scene } from 'phaser'
import { fireflies, light } from '../art.js'
import { loadSlot, read, resume, write } from '../save.js'
import { advance, duration, raining, season, seedTool } from '../garden.js'
import { hint, clock, initUI } from '../ui.js'
import { Soundscape } from '../audio.js'

export default class GameScene extends Scene {
  preload() {
    this.load.image('garden', 'day.png')
    this.load.image('starry','starry.png')
    for (const [name,w,h] of [['hybrids',724,724],['nature',418,418],['paintings',836,470],['sprites',512,512],['extras',418,418],['young',443,443],['seasons',836,470]]) {
      this.load.spritesheet(name, name+'.png', {frameWidth:w,frameHeight:h})
    }
  }

  create() {
    this.slot = [1,2,3].includes(+read('slot')) ? +read('slot') : 1
    this.g = loadSlot(this.slot)
    this.garden = this.add.image(0,0,'garden').setOrigin(0)
    this.fade=this.add.image(0,0,'garden').setOrigin(0).setAlpha(0)
    this.moon = this.add.image(0,0,'seasons',3).setOrigin(0).setDisplaySize(1672,941)
    this.pond = this.add.graphics()
    this.atmosphere=atmosphere(this)
    this.bed=this.add.image(0,0,'garden').setOrigin(0).setCrop(322,195,988,543)
    this.decor = [[440,160],[1210,162],[1260,755]].map(([x,y],i) =>
      this.add.image(x,y,'extras',6+i).setDisplaySize(125,125))
    this.plots = Array.from({length:15}, (_,i) => this.makePlot(465+i%5*181,313+Math.floor(i/5)*151,i))
    this.flies = fireflies(this)
    this.rain = this.add.graphics()
    this.insects = [4,5].map((frame,i) => {
      const bug = this.add.image(220+1250*i,300,'extras',frame).setScale(0.13)
      this.tweens.add({targets:bug,scaleX:0.065,duration:i?160:65,yoyo:true,repeat:-1})
      return bug
    })
    this.audio = new Soundscape(this)
    this.sync=new Sync(this)
    this.ui = initUI(this)
    this.interact=controls(this)
    this.switchGarden(this.slot,this.g)
    this.time.addEvent({ delay:1000,loop:true,callback:() => this.save() })
    window.addEventListener('pagehide',() => this.save())
    document.addEventListener('visibilitychange',() => {
      if (document.hidden) this.save()
      else {
        const ready = resume(this.g)
        if (ready) hint(ready+t(' Pflanzen sind inzwischen reif.',' plants have ripened.'))
      }
    })
  }

  save() {
    if (!document.hidden || !this.hiddenAt) this.g.savedAt = Date.now()
    this.hiddenAt = document.hidden
    document.querySelector('#save-warning').hidden = write(this.slot, JSON.stringify(this.g))
  }

  switchGarden(slot,g) {
    if (slot !== this.slot) this.save()
    this.slot = slot
    write('slot',String(slot))
    this.g = g
    const ready = resume(g)
    this.minute = -1
    for (const bug of this.insects) bug.flight?.stop()
    this.nextVisit = 0
    this.previous=null
    this.sync.reset()
    this.ui.refresh(true)
    hint(ready ? ready+t(' Pflanzen sind inzwischen reif!',' plants have ripened!') : t('Garten ','Garden ')+slot+t(' · Wähle Samen, Gießkanne oder Erntekorb.',' · Choose seeds, watering can or basket.'))
    this.save()
  }

  makePlot(x,y,index) {
    const soil = this.add.ellipse(x,y+21,145,82,0x321309,0.5).setStrokeStyle(3,0xffc97d,0.55)
    const shadow = this.add.ellipse(x,y+44,100,30,0x130c16,0.43)
    const plus = this.add.text(x,y+18,'+',{font:'50px Georgia',color:'#ffdfa2'}).setOrigin(0.5)
    const plant = this.add.image(x,y+57,'sprites',3).setOrigin(0.5,0.96)
    const drop = this.add.graphics().setPosition(x+50,y-34)
    drop.fillStyle(0x56deff).fillTriangle(-13,0,0,-25,13,0).fillCircle(0,3,13)
    drop.fillStyle(0xffffff).fillCircle(-5,5,4)
    const bonus = this.add.text(x+38,y-65,'★',{font:'34px Georgia',color:'#ffe977',stroke:'#60260b',strokeThickness:4})
    const bar = this.add.rectangle(x-49,y+59,98,8,0x99ecff).setOrigin(0,0.5)
    const zone=this.add.zone(x,y,180,150).setInteractive()
    const trouble=this.add.image(x+32,y+13,'nature',6).setDisplaySize(75,75)
    const glass=this.add.image(x,y,'nature',4).setDisplaySize(171,148).setAlpha(.38)
    const status=this.add.text(x,y+47,'',{font:'bold 20px system-ui',color:'#fff7c0',backgroundColor:'#132728cf',padding:{x:5,y:2}}).setOrigin(.5)
    return {x,y,soil,shadow,plus,plant,drop,bonus,bar,zone,trouble,glass,status}
  }

  float(x,y,label) {
    const text = this.add.text(x,y,label,{font:'bold 45px Georgia',color:'#ffed81',stroke:'#392315',strokeThickness:6}).setOrigin(0.5)
    this.tweens.add({targets:text,y:y-85,alpha:0,duration:900,onComplete:()=>text.destroy()})
  }

  drawPlot(i,time,tint,hour) {
    const p = this.g.plots[i]
    const {x,soil,shadow,plus,plant,drop,bonus,bar,trouble,glass,status}=this.plots[i]
    const empty=p.stage==='empty'
    const growing=p.stage==='growing'
    const ripe=p.stage==='ripe'
    plus.setVisible(empty&&!p.weed)
    plant.setVisible(!empty)
    glass.setVisible(!!p.glass)
    trouble.setVisible(!!(p.weed||p.pest)).setFrame(p.weed?6:7)
    shadow.setVisible(!empty).setX(x+(hour-12)*4)
    soil.setFillStyle(growing?0x101722:p.compost?0x452908:0x321309,growing?.7:.48)
    drop.setVisible(p.stage==='dry')
    bar.setVisible(growing)
    bonus.setVisible(!!p.pollinated)
    const label=[p.compost?'+1':'',p.variant===2?'◆':p.variant===1?'✦':'',growing?Math.ceil((duration(this.g,p)-p.elapsed)/1000)+'s':''].filter(Boolean).join(' ')
    status.setVisible(!!label)
    if(status.text!==label) status.setText(label)
    if(empty) return
    const progress=growing?p.elapsed/duration(this.g,p):0
    bar.scaleX=progress
    const [texture,frame]=ripe?sprite(seedTool(p.crop)):progress>.3?['young',Math.min(p.crop,7)]:['sprites',3]
    if(plant.texture.key!==texture || +plant.frame.name!==frame) plant.setTexture(texture,frame)
    if(ripe && p.variant===2) plant.setTintFill(0xffcd39)
    else plant.setTint(p.variant===1?0xdd88ff:tint)
    const size = ripe ? 141 : 75+progress*53
    plant.setDisplaySize(size,size)
    plant.rotation = Math.sin(time/585+i*0.65)*0.041
  }

  visit(time,active) {
    this.insects.forEach(b => b.setVisible(active))
    if (!active || time<this.nextVisit) return
    this.nextVisit = time+6500
    const candidates = this.g.plots.map((p,i)=>i).filter(i=>{
      const p = this.g.plots[i]
      return !p.pollinated && ['growing','ripe'].includes(p.stage)
    })
    this.insects.forEach((bug,i)=>{
      const index = candidates.splice(Math.floor(Math.random()*candidates.length),1)[0]
      const target = this.g.plots[index]
      const {x,y} = this.plots[index] ?? {x:200+1200*i,y:200+Math.random()*440}
      bug.flight = this.tweens.add({targets:bug,x,y:y-40,duration:3000+i*800,ease:'Sine.inOut',onComplete:()=>{
        if (target && this.g.plots[index]===target && bug.visible && !this.ui.paused()) {
          target.pollinated = true
          this.float(x,y,'★')
          this.save()
        }
      }})
    })
  }

  update(time,delta) {
    this.interact()
    if (document.hidden || this.ui.paused()) return
    const g = this.g
    const ready = advance(g,delta)
    if (ready) {
      hint(t('Erntezeit! Wähle den Korb.','Harvest time! Choose the basket.'))
      this.save()
    }
    const hour = g.hours%24
    const wet = raining(g)
    const darkness = Math.max(0,Math.min(1,(Math.abs(hour-12)-6)/3))
    const tint = light(hour)
    if (this.minute !== Math.floor(g.hours*60)) {
      this.minute = Math.floor(g.hours*60)
      clock(g)
      this.audio.sync(g)
      const s=season(g)
      const id=g.background<0?'season'+s:'painting'+g.background
      if(this.scenery!==id) {
        this.tweens.killTweensOf(this.fade)
        this.fade.setTexture(this.garden.texture.key,this.garden.frame.name).setDisplaySize(1672,941).setAlpha(this.scenery?1:0)
        this.tweens.add({targets:this.fade,alpha:0,duration:3200,ease:'Sine.inOut'})
        if(g.background===4) this.garden.setTexture('starry')
        else if(g.background>=0) this.garden.setTexture('paintings',g.background)
        else if(s===1) this.garden.setTexture('garden')
        else this.garden.setTexture('seasons',[0,0,1,2][s])
        this.garden.setDisplaySize(1672,941)
        this.scenery=id
      }
    }
    this.garden.setTint(wet?0xabbad0:tint)
    this.fade.setTint(tint)
    this.moon.setAlpha(g.background<0?darkness*.82:0)
    this.bed.setVisible(g.background>=0).setTint(tint)
    this.atmosphere(g,time,darkness)
    this.decor.forEach((obj,i) => obj.setVisible(g.decor[i]).setTint(i?tint:0xffffff))
    this.plots.forEach((_,i)=>this.drawPlot(i,time,darkness>0.65?0xb7caff:tint,hour))
    this.flies.forEach((fly,i)=>fly.setAlpha(darkness*(0.6+0.4*Math.sin(time/450+i))))
    this.visit(time,!wet && darkness<0.25)
    this.pond.clear()
    if (g.background<0 && (season(g)!==3 || darkness>0.5)) {
      for (let i=0;i<14;i++) {
        const phase = time/620+i*5
        const x = 1510+Math.cos(i*11)*90+Math.sin(phase)*12
        const y = 365+i*14
        this.pond.lineStyle(3,0xfff9bd,0.28+0.26*Math.sin(phase)).lineBetween(x,y,x+28,y-3)
      }
    }
    this.rain.clear()
    if (wet && season(g)!==3) {
      this.rain.lineStyle(2,0xd7f4ff,0.55)
      for (let i=0;i<160;i++) {
        const x = (i*1171-time*0.17%1700+1700)%1700
        const y = (i*283+time*0.83)%970
        this.rain.lineBetween(x,y,x-5,y+24)
      }
    }
  }
}

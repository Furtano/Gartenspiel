import { read } from './save.js'
import { raining } from './garden.js'

export class Soundscape {
  constructor(scene) {
    this.enabled = [true, true, true]
    try {
      const flags = JSON.parse(read('audio'))
      if (Array.isArray(flags) && flags.length === 3) this.enabled = flags
    } catch { /* Standardwerte verwenden */ }
    this.volumes = [30,17,45]
    try {
      const values = JSON.parse(read('volume'))
      if (Array.isArray(values) && values.length===3 && values.every(n=>Number.isFinite(n)&&n>=0&&n<=100)) this.volumes = values
    } catch {}
    this.tracks = {}
    for (const name of ['music','birds','rain','night','seed','water','harvest']) {
      const track = new Audio('sound/'+name+'.wav')
      track.loop = ['music','birds','rain','night'].includes(name)
      track.volume = this.volumes[name === 'music' ? 0 : track.loop ? 1 : 2]/100
      this.tracks[name] = track
    }
    const unlock = () => {
      this.active = true
      this.sync(scene.g)
    }
    window.addEventListener('pointerdown',unlock,{once:true})
    window.addEventListener('keydown',unlock,{once:true})
    document.addEventListener('visibilitychange',() => this.sync(scene.g))
  }

  sync(g) {
    const h = g.hours % 24
    const ambience = raining(g) ? 'rain' : h >= 20 || h < 6 ? 'night' : 'birds'
    for (const [name,track] of Object.entries(this.tracks)) {
      track.volume = this.volumes[name === 'music' ? 0 : track.loop ? 1 : 2]/100
      if (!track.loop) continue
      const play = name === 'music' ? this.enabled[0] : this.enabled[1] && name === ambience
      if (!this.active || document.hidden || !play) track.pause()
      else if (track.paused) track.play().catch(() => {})
    }
  }

  play(name) {
    if (!this.enabled[2]) return
    const sound = this.tracks[name]
    sound.currentTime = 0
    sound.play().catch(() => {})
  }
}

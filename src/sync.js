import { read,write,parseGarden } from './save.js'
import { t } from './lang.js'

// A revision belongs to a single slot. Never overwrite an unseen remote revision.
export const Sync = import.meta.env.MODE==='pages' ? class {
  available=false
  reset() {}
} : class Sync {
  constructor(scene) {
    this.scene=scene
    this.available=true
    this.key=read('key')||''
    this.status=''
    this.busy=false
    this.conflict=false
    setInterval(()=>{if(!document.hidden && !scene.ui.paused()) this.run()},12000)
    window.addEventListener('online',()=>this.run())
  }
  reset() {
    this.conflict=false
    this.status=''
  }
  setKey(key) {
    if(this.busy) return
    this.key=key.trim()
    write('key',this.key)
    this.reset()
    for(const slot of [1,2,3]) write('rev'+slot,'0')
  }
  async run(mode='auto') {
    if(!this.key||this.busy||(mode==='auto'&&this.conflict)) return
    this.busy=true
    const scene=this.scene
    const slot=scene.slot
    const state=scene.g
    const revision=+read('rev'+slot)||0
    const headers={Authorization:'Bearer '+this.key}
    const url='./api/garden/'+slot
    const request=async options=>{
      const response=await fetch(url,{headers,cache:'no-store',signal:AbortSignal.timeout(6000),...options})
      if(response.status===401) throw Error('key')
      if(response.status===412) throw Error('conflict')
      if(!response.ok) throw Error()
      return response.json()
    }
    try {
      const remote=await request({})
      if(scene.g!==state) return
      if(!Number.isSafeInteger(remote.revision)) throw Error()
      let next=remote.revision
      if(mode==='pull') {
        if(!remote.garden) {this.status=t('Server ist leer.','Empty server slot.');return}
        scene.switchGarden(slot,parseGarden(JSON.stringify(remote.garden)))
      } else {
        if(mode!=='push' && revision!==remote.revision) throw Error('conflict')
        scene.save()
        headers['If-Match']='"'+remote.revision+'"'
        headers['Content-Type']='application/json'
        next=(await request({method:'PUT',body:JSON.stringify(state)})).revision
      }
      write('rev'+slot,String(next))
      this.conflict=false
      this.status=t('Gesichert · Version ','Saved · revision ')+next
    } catch(error) {
      this.conflict=error.message==='conflict'
      this.status=this.conflict?t('Zwei Versionen. Bitte im Menü auswählen.','Two versions. Choose one in settings.'):
        error.message==='key'?t('Schlüssel ungültig.','Invalid access key.'):t('Sync offline. Lokal gespeichert.','Sync offline. Saved locally.')
    } finally {
      this.busy=false
      if(this.conflict) document.querySelector('#hint').textContent=this.status
    }
  }
}

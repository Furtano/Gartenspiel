import { t,names,seasons,english } from './lang.js'
import { season,level,trade,day,raining,seedId } from './garden.js'
import { write,loadSlot,parseGarden,read } from './save.js'
import { tools,icon,market,journal,villagePage,settings,help,gallery } from './pages.js'
import { village } from './village.js'
import { wallpaper,available } from './gallery.js'

const $=s=>document.querySelector(s)
const dialog=$('dialog')
const section=$('section')
const message=$('#message')
const pages={market,village:villagePage,journal,gallery,settings,help}
const labels=t(['Markt','Dorf','Tagebuch','Galerie','Menü','Hilfe'],['Market','Village','Journal','Gallery','Settings','Help'])
export function hint(text) { $('#hint').textContent=text }

export function initUI(scene) {
  const nav=$('nav')
  document.documentElement.lang=t('de','en')
  document.title=$('h1').textContent=t('Garten in Arles','Garden in Arles')
  $('#save-warning').textContent=t('Speichern im Browser nicht möglich.','Unable to save in this browser.')
  nav.setAttribute('aria-label',t('Gartenwerkzeuge','Garden tools'))
  const buttons=Object.keys(pages).slice(0,5).map((page,i)=>'<button data-menu="'+page+'">'+labels[i]+'</button>').join('')
  $('aside').innerHTML=buttons
  $('.tabs').innerHTML=buttons+'<button id="close" aria-label="'+t('Schließen','Close')+'">×</button>'
  $('#undo').title=t('Rückgängig','Undo')
  let care=false
  function select(i) {
    if(dialog.open) return
    const g=scene.g
    g.tool=i
    care=i>=9
    hint(tools[i]+' · '+(seedId(i)>=0?t('Auf einem freien Feld säen.','Sow in an empty plot.'):t('Feld auswählen.','Choose a plot.')))
    scene.save()
    refresh()
  }
  nav.onclick=e=>{
    const button=e.target.closest('button')
    if(!button) return
    if(button.dataset.tool!==undefined) select(+button.dataset.tool)
    else {care=!care;refresh()}
  }
  scene.input.keyboard.on('keydown',e=>{
    if(dialog.open) return
    if(/^[1-9]$/.test(e.key)) select(+e.key-1)
    if(e.key==='+'||e.key==='-') scene.zoom(e.key==='+'?1:-1)
    if((e.ctrlKey||e.metaKey)&&e.key==='z') scene.undo()
  })
  $('#undo').onclick=()=>scene.undo()
  $('#in').onclick=()=>scene.zoom(1)
  $('#out').onclick=()=>scene.zoom(-1)
  function refresh(reset=false) {
    const g=scene.g
    if(reset) care=g.tool>=9
    const list=care?[9,10,11,12,...[13,14].filter(i=>g.unlocked[i-13]),7,8]:[0,1,2,3,4,5,6,7,8]
    nav.innerHTML=list.map(i=>{
      const n=i===10?g.compost:i===11?g.glass:g.seeds[seedId(i)]
      return `<button data-tool="${i}" aria-pressed="${i===g.tool}">${icon(i)}${tools[i]}<small>${n??''}</small></button>`
    }).join('')+'<button class="more"><b>⇄</b>'+(care?t('Saatgut','Seeds'):t('Pflege','Care'))+'</button>'
    $('#score').textContent=g.harvest
    $('#coins').textContent=g.coins
    $('#undo').disabled=!scene.previous
    $('aside [data-menu="journal"]').textContent=labels[2]+' · '+level(g)
  }

  let page
  function show(next,text='') {
    const scroll=page===next&&dialog.open?dialog.scrollTop:0
    page=next
    message.textContent=text||''
    document.querySelectorAll('.tabs [data-menu]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.menu===page)))
    section.innerHTML=pages[page](scene)
    if($('#sync-status')) $('#sync-status').textContent=scene.sync.status
    if(!dialog.open) dialog.showModal()
    dialog.scrollTop=scroll
  }
  document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>show(b.dataset.menu))
  $('#close').onclick=()=>dialog.close()
  dialog.onclose=()=>{if(page==='help') write('intro','done')}
  section.oninput=e=>{
    if(!e.target.matches('[data-volume]')) return
    scene.audio.volumes[e.target.dataset.volume]=+e.target.value
    write('volume',JSON.stringify(scene.audio.volumes))
    scene.audio.sync(scene.g)
  }
  section.onchange=e=>{
    if(e.target.matches('[data-auto]')) {
      scene.g.auto=e.target.checked
      scene.save()
    }
    if(!e.target.matches('[data-audio]')) return
    scene.audio.enabled[e.target.dataset.audio]=e.target.checked
    write('audio',JSON.stringify(scene.audio.enabled))
    scene.audio.sync(scene.g)
  }
  section.onclick=async e=>{
    const {action,index}=e.target.dataset
    if(!action) return
    const i=+index
    const g=scene.g
    if(action==='start') return dialog.close()
    if(action==='help') return show('help')
    if(action==='language') {
      scene.save()
      try {localStorage.setItem('arles.lang',english?'de':'en');location.reload()} catch {message.textContent='Storage unavailable'}
      return
    }
    if(['push','pull','connect','disconnect'].includes(action)) {
      if(scene.sync.busy) return
      if(action==='connect') {
        const key=$('#access').value.trim()
        if(!/^[a-f0-9]{64}$/.test(key)) return show(page,t('Ungültiger Schlüssel','Invalid key'))
        scene.sync.setKey(key)
      } else if(action==='disconnect') {
        scene.sync.setKey('')
        return show(page)
      } else if(!confirm(action==='push'?t('Serverstand ersetzen?','Replace remote save?'):t('Lokalen Stand ersetzen?','Replace local save?'))) return
      await scene.sync.run(action)
      if(dialog.open&&page==='settings') show(page,scene.sync.status)
      return
    }
    if(action==='full') {
      try {
        if(document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
        dialog.close()
      } catch { message.textContent=t('Vollbild ist nicht verfügbar.','Fullscreen unavailable.') }
    } else if(action==='slot') {
      scene.switchGarden(i,loadSlot(i))
      dialog.close()
    } else if(action==='export') {
      scene.save()
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(g)],{type:'application/json'}))
      a.download='arles-'+scene.slot+'.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    } else if(action==='import') $('#file').click()
    else if(action==='wallpaper'&&available(g,i)) wallpaper(scene,i)
    else {
      let result=''
      if(action==='background') {
        if(i===-1||available(g,i)) g.background=i
        scene.minute=-1
      } else if(action==='prestige') {
        if(level(g)<10||!confirm(t('Stufe auf 1 setzen? Du behältst alles außer EP und erhältst dauerhaft +1 Münze pro verkauftem Erntestück.','Reset to level 1? Keep everything except XP and permanently gain +1 coin per crop sale.'))) return
        g.xp=0
        g.prestige++
      } else if(page==='village') result=village(g,action,i)
      else if(page==='market') result=trade(g,action,i)
      scene.previous=null
      scene.save()
      refresh()
      show(page,result)
    }
  }
  $('#file').onchange=async e=>{
    const file=e.target.files[0]
    if(!file) return
    e.target.value=''
    try {
      if(file.size>100000) throw Error()
      const imported=parseGarden(await file.text())
      if(confirm(t('Aktiven Spielstand ersetzen?','Replace active garden?'))) {
        scene.switchGarden(scene.slot,imported)
        dialog.close()
      }
    } catch {message.textContent=t('Ungültiger Spielstand.','Invalid save file.')}
  }
  if(!read('intro')&&!read(scene.slot)&&!scene.g.harvest) show('help')
  return {refresh,paused:()=>dialog.open}
}

export function clock(g) {
  const h=g.hours%24
  const pad=n=>String(Math.floor(n)).padStart(2,'0')
  $('#clock').textContent=t('Tag ','Day ')+day(g)+' · '+pad(h)+':'+pad(h%1*60)
  $('#season').textContent=seasons[season(g)]+(raining(g)?season(g)===3?t(' · Schnee',' · Snow'):t(' · Regen',' · Rain'):'')
  $('#sun').textContent=raining(g)?season(g)===3?'❄':'☂':h>=20||h<6?'☾':'☀'
}

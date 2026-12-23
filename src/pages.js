import { t,names,seasons } from './lang.js'
import { crops,price,upgrades,decorations,decorLevel,day,level,season,seedTool,sellValue,tasks,badges } from './garden.js'
import { orders,recipes,festival,supply } from './village.js'
import { paintings,available } from './gallery.js'
import { loadSlot } from './save.js'

export const tools=[...names.slice(0,7),...t(['Gießen','Ernten','Hacken','Kompost','Glashaus','Marienkäfer'],['Water','Harvest','Hoe','Compost','Glasshouse','Ladybug']),...names.slice(7)]
export function sprite(i) {
  if(i<3) return ['sprites',i,3,2]
  if(i<7) return ['extras',i-3,3,3]
  if(i<9) return ['sprites',i-3,3,2]
  if(i===9||i>=13) return ['hybrids',i===9?2:i-13,3,1]
  return ['nature',i-7,3,3]
}
export function icon(i) {
  const [file,f,w,h]=sprite(i)
  return `<i style="background-image:url('./${file}.png');background-size:${w*100}% ${h*100}%;background-position:${f%w*50}% ${h===1?0:Math.floor(f/w)*100/(h-1)}%"></i>`
}
const title=text=>'<h2>'+text+'</h2>'
const row=(label,sub,end='',image='')=>`<div class="row">${image}<div><b>${label}</b><small>${sub}</small></div>${end}</div>`
const button=(label,action,i=0,disabled=false)=>`<button data-action="${action}" data-index="${i}" ${disabled?'disabled':''}>${label}</button>`
const checked=flag=>flag?'checked':''
const buy=t('Kaufen','Buy')
const coins=t(' Münzen',' coins')
const lv=t('Stufe ','Level ')
const xp=t(' EP',' XP')
const needs=list=>list.map(([i,n])=>n+' × '+names[i]).join(' + ')

export function market({g}) {
  return title(t('Wochenmarkt','Market')+' · '+g.coins+coins)+
    row(t('Ernte verkaufen','Sell harvest'),g.stock.map((n,i)=>n?n+' × '+names[i]:'').filter(Boolean).join(', ')||t('Dein Korb ist leer.','Your basket is empty.'),
      button(t('Alle','All')+' · +'+sellValue(g),'sell',0,!sellValue(g)))+
    title(t('Saatgut','Seeds'))+t('Tägliche Nachfrage hebt Preise an. Große Verkäufe senken sie. ★ bedeutet 25 % kürzere Wachstumszeit.','Daily demand raises prices. Bulk sales lower them. ★ means 25% less growing time.')+
    crops.map((c,i)=>i>=7&&!g.unlocked[i-7]?'':row(c.name+' × '+g.seeds[i],
      c.seconds+' s · '+t('Verkauf ','Sell ')+price(g,i)+coins+' · '+seasons[c.season]+(season(g)===c.season?' ★':''),
      button(buy+' · '+c.cost,'seed',i,g.coins<c.cost),icon(seedTool(i)))).join('')+
    title(t('Werkzeuge','Tools'))+
    row(tools[10]+' × '+g.compost,t('Eine Ernte mit +1 Ertrag.','+1 for one harvest.'),button(buy+' · 3','compost',0,g.coins<3),icon(10))+
    row(tools[11]+' × '+g.glass,t('Dauerhaft auf einem Feld. Saisonbonus und Schutz.','Permanent on one plot. Season bonus and protection.'),button(buy+' · 25','glass',0,g.coins<25),icon(11))+
    upgrades.map(([name,desc,cost,key],i)=>row(name,desc,button(g[key]?'✓':buy+' · '+cost,'upgrade',i,g[key]||g.coins<cost))).join('')+
    title(t('Dekoration','Decorations'))+decorations.map((name,i)=>{
      const locked=!g.prestige && level(g)<decorLevel[i]
      return row(name,i===2?t('Hält Raupen fern.','Repels caterpillars.'):t('Im Garten aufstellen.','Place in the garden.'),
        button(g.decor[i]?'✓':locked?lv+decorLevel[i]:buy+' · 15','decor',i,locked||g.decor[i]||g.coins<15),
        '<i class="extra" style="background-position:'+i*50+'% 100%"></i>')
    }).join('')
}

export function villagePage({g}) {
  const [name,crop,n,reward,story]=orders[g.orders%orders.length]
  const f=festival(g)
  return title(t('Dorfplatz','Village square')+' · '+g.coins+coins)+
    title(t('Auftrag von ','Order from ')+name)+story+
    row(needs([[crop,n]]),g.stock[crop]+'/'+n,button(t('Liefern','Deliver')+' · +'+reward,'order',0,g.stock[crop]<n),icon(seedTool(crop)))+
    title(t('Werkstatt','Workshop'))+recipes.map(([product,list,value],i)=>
      row(product+' × '+g.products[i],needs(list),button(t('Herstellen','Craft'),'make',i,!supply(g,list))+
      (g.products[i]?button(t('Verkauf','Sell')+' +'+value*g.products[i],'product',i):''))).join('')+
    title(f.name+' · '+g.medals+t(' Medaillen',' medals'))+
    t('Übertriff die Dorfbestmarke bis zum Ende der Jahreszeit. Der Sieger erhält 65 Münzen und 30 EP.','Beat the village record by the end of the season to win 65 coins and 30 XP.')+
    row(names[f.crop]+' · '+g.stock[f.crop]+'/'+f.goal,t('Rekord ','Record ')+(f.goal-1),button(f.done?t('Gewonnen','Won'):t('Einreichen','Enter'),'fair',0,f.done||g.stock[f.crop]<f.goal),icon(f.crop))
}

export function journal({g}) {
  return title(lv+level(g)+' · '+g.xp+xp+' · Prestige '+g.prestige)+
    (level(g)<10?(50-g.xp%50)+xp+t(' bis zur nächsten Stufe.',' to next level.'):
      button(t('Prestige aufsteigen','Advance prestige'),'prestige'))+
    title(t('Tag ','Day ')+day(g)+' · '+seasons[season(g)])+t('Pro Tagesziel erhältst du 5 Münzen und 10 EP.','Each goal earns 5 coins and 10 XP.')+
    tasks.map(([label,goal],i)=>row(label,'',g.daily[i]===goal?'✓':g.daily[i]+' / '+goal)).join('')+
    title(t('Erfolge','Achievements'))+badges.map(([name,test],i)=>row(name,t(['Einmal ernten','10 Stück verkaufen','7 Grundsorten ernten','Stufe 5 erreichen','Alle Dekorationen kaufen'],['Harvest a plant','Sell 10 crops','Harvest all 7 base crops','Reach level 5','Buy all decorations'])[i],test(g)?'✓':'○')).join('')+
    title(t('Pflanzenalbum','Plant album')+' · '+g.album.filter(Boolean).length+' / 9')+
    t('Für eine Kreuzung zwei Sorten direkt nebeneinander anbauen. Ernte eine, während die andere wächst oder reif ist.','To cross two crops, plant them side by side. Harvest one while the other is growing or ripe.')+
    crops.map((c,i)=>row(c.name,i<7?seasons[c.season]:i===7?names[1]+' + '+names[6]:names[2]+' + '+names[4],
      i>=7&&!g.unlocked[i-7]?t('Gesperrt','Locked'):g.album[i]+t(' geerntet',' harvested'),icon(seedTool(i)))).join('')+
    row(t('Seltene Farben · +1','Rare colours · +1'),'',g.rare)+row(t('Goldfrüchte · +2','Golden crops · +2'),'',g.gold)
}

export function gallery({g}) {
  return title(t('Galerie von Arles','Gallery of Arles'))+button(t('Jahreszeiten anzeigen','Use seasonal scenery'),'background',-1,g.background===-1)+
    paintings.map(([name,goal,n,value],i)=>{
      const open=available(g,i)
      return title(name)+`<div class="artwork ${open?'':'locked'}" style="background-image:url('./${i===4?'starry':'paintings'}.png');background-position:${i%2*100}% ${i>1?100:0}%;background-size:${i===4?100:200}% auto"></div>`+
        row(goal,Math.min(value(g),n)+' / '+n,open?button(g.background===i?'✓':t('Hintergrund','Background'),'background',i)+button('PNG ↓','wallpaper',i):t('Gesperrt','Locked'))
    }).join('')
}

export function settings(scene) {
  const g=scene.g
  return title(t('Einstellungen','Settings'))+button(t('English','Deutsch'),'language')+button(t('Anleitung','Tutorial'),'help')+
    button(document.fullscreenElement?t('Vollbild beenden','Exit fullscreen'):t('Vollbild','Fullscreen'),'full')+
    '<label><input type="checkbox" data-auto '+checked(g.auto)+'>'+t('Automatische Werkzeugwahl','Automatic tool selection')+'</label>'+
    t(['Musik','Naturgeräusche','Aktionen'],['Music','Nature','Actions']).map((name,i)=>
      `<div class="row"><div><label><input type="checkbox" data-audio="${i}" ${checked(scene.audio.enabled[i])}>${name}</label></div><input aria-label="${name}" type="range" min="0" max="100" data-volume="${i}" value="${scene.audio.volumes[i]}"></div>`).join('')+
    title(t('Spielstände','Save slots'))+
    [1,2,3].map(i=>{
      const slot=i===scene.slot?g:loadSlot(i)
      return row(t('Garten ','Garden ')+i,t('Tag ','Day ')+day(slot)+' · '+t('Ernte ','Harvest ')+slot.harvest,button(i===scene.slot?t('Aktiv','Active'):t('Öffnen','Open'),'slot',i,i===scene.slot))
    }).join('')+
    '<p>'+button(t('Exportieren','Export'),'export')+button(t('Importieren','Import'),'import')+'</p>'+
    (!scene.sync.available ? '<p>'+t('Auf GitHub Pages werden Spielstände nur lokal gespeichert.','On GitHub Pages saves are local only.')+'</p>' : title(t('Geräteabgleich','Device sync'))+
    t('Der aktive Garten wird alle 12 Sekunden an den eigenen Server gesendet. Den privaten Schlüssel findest du in .arles-data/access.txt auf deinem Server.','The active garden is sent to your server every 12 seconds. Find your private key in .arles-data/access.txt on your server.')+
    (scene.sync.key?'<p>'+button(t('Serverstand laden','Load remote'),'pull')+button(t('Lokal behalten','Keep local'),'push')+button(t('Trennen','Disconnect'),'disconnect')+'</p>':
      '<p><input id="access" type="password" autocomplete="off" placeholder="'+t('Schlüssel','Access key')+'">'+button(t('Verbinden','Connect'),'connect')+'</p>')+
    '<p id="sync-status"></p>')
}

export function help() {
  const lines=t([
    'Wähle Samen und tippe auf ein Plus. Ziehe für mehrere Felder mit gedrückter Taste oder dem Finger über das Beet.',
    'Gieße bei einem blauen Tropfen. Nach 12 Sekunden ist neues Wasser nötig. Regen und Schnee helfen. Im Glashaus reicht einmal Gießen.',
    'Wechsle unten zu Pflege. Eine Hacke entfernt Unkraut und gibt Kompost. Ein Marienkäfer vertreibt Raupen. Kompost steigert die nächste Ernte.',
    'Ernte reife Pflanzen mit dem Korb. Ein Stern bedeutet Bestäubung und ein zusätzliches Stück. Unter Markt verkaufst du deine Ernte.',
    'Im Dorf warten Aufträge und Feste. Im Tagebuch findest du Kreuzungen. Unter Menü kannst du die automatische Werkzeugwahl aktivieren.',
    'Mit + und − zoomst du. Am Rand schwenkt die Kamera. ↶ nimmt die letzte Feldaktion zurück.'
  ],[
    'Choose seeds and tap a plus. Drag across several plots with your finger or mouse to tend them together.',
    'Water blue drops. Moisture lasts 12 seconds. Rain and snow help. Water once in a greenhouse.',
    'Switch to Care below. Hoe weeds for compost. Ladybugs clear caterpillars. Compost increases your next yield.',
    'Harvest ripe plants with the basket. Stars mark pollinated crops with one extra item. Sell your harvest at the market.',
    'Visit the village for orders and festivals, the journal for hybrids and settings for automatic tool selection.',
    'Zoom with + and −. Move near the edge to pan. ↶ undoes the last plot action.'
  ])
  return title(t('Willkommen in Arles','Welcome to Arles'))+'<ol>'+lines.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+button(t('Zum Garten','Start gardening'),'start')
}

const cacheName = 'arles-v3'
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const html = await (await fetch('./')).text()
    const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m => m[1])
    await cache.addAll(['./','./index.html','./garden.webmanifest','./wood.svg','./icon-192.png','./icon-512.png',
      ...assets, ...['day','sprites','extras','young','seasons','nature','paintings','starry','hybrids'].map(n => './'+n+'.png'),
      ...['music','birds','rain','night','seed','water','harvest'].map(n => './sound/'+n+'.wav')])
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.url.includes('/api/') || request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const hit = await cache.match(request)
    if (hit && request.headers.has('range')) {
      const bytes = await hit.arrayBuffer()
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range'))
      if (range) {
        const start = +range[1]
        const end = range[2] ? Math.min(+range[2],bytes.byteLength-1) : bytes.byteLength-1
        return new Response(bytes.slice(start,end+1),{status:206,headers:{
          'Content-Type':'audio/wav','Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,
          'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'
        }})
      }
    }
    if (hit && request.mode !== 'navigate') return hit
    try {
      const response = await fetch(request)
      if (response.ok && response.status === 200) await cache.put(request,response.clone())
      return response
    } catch { return hit || Response.error() }
  })())
})

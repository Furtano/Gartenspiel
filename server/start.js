import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { syncHandler } from './sync.js'

const api=syncHandler()
const types={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',wav:'audio/wav',webmanifest:'application/manifest+json'}
createServer((req,res)=>api(req,res,()=>{
  const path=req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]
  if(!/^\/(?:assets\/|sound\/)?[a-zA-Z0-9_-]+\.[a-z]+$/.test(path) || !['HEAD','GET'].includes(req.method)) {
    res.writeHead(404).end()
    return
  }
  const stat=statSync('dist'+path,{throwIfNoEntry:false})
  if(!stat?.isFile()) return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':types[path.split('.').pop()]||'application/octet-stream','Content-Length':stat.size})
  if(req.method==='HEAD') return res.end()
  createReadStream('dist'+path).on('error',()=>res.destroy()).pipe(res)
})).listen(Number(process.env.PORT||4180),process.env.HOST||'127.0.0.1')

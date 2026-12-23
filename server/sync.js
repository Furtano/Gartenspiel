import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { join } from 'node:path'
import { parseGarden } from '../src/save.js'

export function syncHandler(dir=process.env.ARLES_DATA || '.arles-data') {
  mkdirSync(dir,{recursive:true,mode:0o700})
  const file=join(dir,'access.txt')
  if(!existsSync(file)) writeFileSync(file,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
  const token=readFileSync(file,'utf8').trim()
  if(!/^[a-f0-9]{64}$/.test(token)) throw Error('Invalid access.txt')
  const expected=Buffer.from('Bearer '+token)
  return async (req,res,next)=>{
    const match=/^\/api\/garden\/([123])$/.exec(req.url)
    if(!match) return next()
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    const send=(status,body={})=>{res.writeHead(status);res.end(JSON.stringify(body))}
    const auth=Buffer.from(req.headers.authorization||'')
    if(auth.length!==expected.length || !timingSafeEqual(auth,expected)) return send(401)
    const path=join(dir,match[1]+'.json')
    try {
      if(!['GET','PUT'].includes(req.method)) return send(405)
      let data
      if(req.method==='PUT') {
        const chunks=[]
        let length=0
        for await(const part of req) {
          length+=part.length
          if(length>100000) return send(413)
          chunks.push(part)
        }
        try {data=parseGarden(Buffer.concat(chunks).toString())} catch {return send(400)}
      }
      const current=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{revision:0,garden:null}
      if(req.method==='GET') return send(200,current)
      if(req.headers['if-match']!=='"'+current.revision+'"') return send(412)
      const revision=current.revision+1
      writeFileSync(path+'.tmp',JSON.stringify({revision,garden:data}),{mode:0o600})
      renameSync(path+'.tmp',path)
      send(200,{revision})
    } catch {send(500)}
  }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync,readFileSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { syncHandler } from '../server/sync.js'
import { newGarden } from '../src/garden.js'

test('Sync trennt Speicherplätze und lehnt veraltete Änderungen ab',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'arles-test-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  const api=syncHandler(dir)
  const token=readFileSync(join(dir,'access.txt'),'utf8')
  async function request(slot, body=null, rev=0, key=token) {
    const req=Readable.from(body?[Buffer.from(body)]:[])
    req.url='/api/garden/'+slot
    req.method=body?'PUT':'GET'
    req.headers={authorization:'Bearer '+key,'if-match':'"'+rev+'"'}
    const response={}
    await api(req,{setHeader(){},writeHead(status){response.status=status},end(raw){response.data=JSON.parse(raw)}})
    return response
  }
  assert.equal((await request(1,null,0,'')).status,401)
  const g=newGarden()
  assert.equal((await request(1,'{}')).status,400)
  assert.equal((await request(1,JSON.stringify(g))).data.revision,1)
  assert.equal((await request(1,JSON.stringify(g))).status,412)
  assert.deepEqual((await request(1)).data.garden,g)
  assert.equal((await request(2)).data.garden,null)
  assert.equal((await request(1,JSON.stringify(g),1)).data.revision,2)
})

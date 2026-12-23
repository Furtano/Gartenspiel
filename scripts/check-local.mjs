import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const key=readFileSync('.arles-data/access.txt','utf8')
for (const port of [5173,4180]) {
  const url='http://127.0.0.1:'+port+'/api/garden/1'
  assert.equal((await fetch(url)).status,401)
  const result=await fetch(url,{headers:{Authorization:'Bearer '+key}})
  assert.equal(result.status,200)
  assert.ok(Number.isInteger((await result.json()).revision))
  console.log(port, 'Sync erreichbar')
}

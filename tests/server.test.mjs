import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../scripts/serve.mjs';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
const server=createServer();
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
test.after(()=>server.close());
test('all public files are served, including legacy photo URLs',async()=>{
 function walk(dir,prefix=''){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>statSync(resolve(dir,e.name)).isDirectory()?walk(resolve(dir,e.name),prefix+e.name+'/'):[prefix+e.name]);}
 for(const file of walk(resolve('frontend')).filter(f=>!f.split('/').some(p=>p.startsWith('.')))){
  const response=await fetch(base+'/'+file.split('/').map(encodeURIComponent).join('/'));
  assert.equal(response.status,200,file);await response.arrayBuffer();
 }
});
test('repository, secrets and database files are not publicly served',async()=>{
 for(const file of ['/.env','/.git/config','/backend/supabase/schema.sql','/local/data/find360.sqlite','/package.json','/README.md','/%2e%2e%5clocal%5c.env']){
  const response=await fetch(base+file);assert.ok([403,404].includes(response.status),file);
 }
});
test('HEAD, unsupported methods, malformed paths, and missing routes',async()=>{
 assert.equal((await fetch(base+'/',{method:'HEAD'})).status,200);
 assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
 assert.equal((await fetch(base+'/%ZZ')).status,400);
 assert.equal((await fetch(base+'/missing.html')).status,404);
});

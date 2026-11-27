import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const {NextRequest}=require('next/server');
// Exercise the actual route without overwriting the running development server's build directory.
const source=fs.readFileSync(new URL('../../app/api/campaign/[...path]/route.js',import.meta.url),'utf8')
 .replace('"next/server"',JSON.stringify(pathToFileURL(require.resolve('next/server')).href))
 .replace('"@/lib/campaign/gateway.mjs"',JSON.stringify(new URL('../../lib/campaign/gateway.mjs',import.meta.url).href));
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const context={params:Promise.resolve({path:['session','clear']})};
test('completed-participant reset clears only the browser cookie without deleting server records',async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async()=>{throw new Error('Clearing the browser session must not mutate a backend registration, attempt or reward');};
 try{
  const request=new NextRequest('https://adesahq.com/api/campaign/session/clear',{method:'POST',headers:{Origin:'https://adesahq.com','Content-Type':'application/json',Cookie:'adesa_campaign_session=completed-participant'},body:'{}'});
  const response=await POST(request,context);
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{cleared:true});
  const cookie=response.headers.get('set-cookie');assert.match(cookie,/Max-Age=0/);assert.match(cookie,/Path=\/api\/campaign/);assert.match(cookie,/HttpOnly/);
 }finally{globalThis.fetch=original;}
});
test('another website cannot clear a participant cookie',async()=>{
 const request=new NextRequest('https://adesahq.com/api/campaign/session/clear',{method:'POST',headers:{Origin:'https://untrusted.example.test','Content-Type':'application/json'},body:'{}'});
 const response=await POST(request,context);assert.equal(response.status,403);assert.equal(response.headers.get('set-cookie'),null);
});

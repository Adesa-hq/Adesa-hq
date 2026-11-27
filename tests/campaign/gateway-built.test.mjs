// Run after next build. Exercises the real compiled Next route with a stubbed transport,
// without opening sockets, allocating rewards or contacting an email provider.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {NextRequest}=require('next/server');
const {routeModule}=require('../../.next/server/app/api/campaign/[...path]/route.js');
const route=routeModule.userland;
const key='synthetic-gateway-test-secret-not-for-production';
const originalFetch=globalThis.fetch;
const originalEnv={...process.env};
const context={params:Promise.resolve({path:['event','demo','register']})};
test.after(()=>{globalThis.fetch=originalFetch;for(const name of ['CAMPAIGN_ENABLED','CAMPAIGN_GATEWAY_KEY','CAMPAIGN_BACKEND_URL','CAMPAIGN_PUBLIC_ORIGIN']){if(originalEnv[name]===undefined)delete process.env[name];else process.env[name]=originalEnv[name];}});
test('compiled gateway sets a secure HttpOnly participant cookie and strips raw credentials',async()=>{
 process.env.CAMPAIGN_ENABLED='true';process.env.CAMPAIGN_GATEWAY_KEY=key;process.env.CAMPAIGN_BACKEND_URL='https://backend.example.test';
 let captured;
 globalThis.fetch=async(url,options)=>{captured={url,options};return Response.json({session:'synthetic-participant-token',participant:{full_name:'Synthetic Participant'}});};
 const request=new NextRequest('https://adesahq.com/api/campaign/event/demo/register',{method:'POST',headers:{Origin:'https://adesahq.com','Content-Type':'application/json',Cookie:'JSESSIONID=private-staff-cookie'},body:'{}'});
 const response=await route.POST(request,context);assert.equal(response.status,200);assert.equal((await response.json()).session,undefined);
 const cookie=response.headers.get('set-cookie');for(const expected of ['adesa_campaign_session=synthetic-participant-token','HttpOnly','Secure','SameSite=strict','Path=/api/campaign'])assert.ok(cookie.includes(expected));
 assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(captured.url,'https://backend.example.test/api/v1/campaign/public/event/demo/register');assert.equal(captured.options.headers['X-Campaign-Gateway'],key);assert.equal(captured.options.headers.Cookie,undefined);assert.equal(captured.options.redirect,'error');
});
test('compiled gateway refuses cross-origin mutations before invoking the backend',async()=>{
 globalThis.fetch=async()=>{throw new Error('Backend must not be reached');};
 const request=new NextRequest('https://adesahq.com/api/campaign/event/demo/register',{method:'POST',headers:{Origin:'https://untrusted.example.test','Content-Type':'application/json'},body:'{}'});
 assert.equal((await route.POST(request,context)).status,403);
});
test('compiled gateway forwards participant bearer credentials but never staff cookies',async()=>{
 globalThis.fetch=async(url,options)=>{assert.equal(options.headers.Authorization,'Bearer participant-only');assert.equal(options.headers.Cookie,undefined);return Response.json({participant:{},attempt:null});};
 const request=new NextRequest('https://adesahq.com/api/campaign/state',{headers:{Cookie:'adesa_campaign_session=participant-only; JSESSIONID=private-staff-cookie'}});
 const response=await route.GET(request,{params:Promise.resolve({path:['state']})});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
});

test('compiled gateway handles a public HTTPS origin behind an internal HTTP address',async()=>{
 process.env.CAMPAIGN_PUBLIC_ORIGIN='https://adesahq.com';
 globalThis.fetch=async()=>Response.json({session:'proxy-participant-token'});
 const request=new NextRequest('http://127.0.0.1:3000/api/campaign/event/demo/register',{method:'POST',headers:{Origin:'https://adesahq.com','Content-Type':'application/json'},body:'{}'});
 const response=await route.POST(request,context);assert.equal(response.status,200);assert.ok(response.headers.get('set-cookie').includes('Secure'));
});

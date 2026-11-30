import test from 'node:test';import assert from 'node:assert/strict';import {allowed,settings,boundedBody} from '../../lib/vendor/gateway.mjs';import fs from 'node:fs';import{createRequire}from'node:module';import{pathToFileURL}from'node:url';
const require=createRequire(import.meta.url);const {NextRequest}=require('next/server');
const source=fs.readFileSync(new URL('../../app/api/vendor/[site]/[...path]/route.js',import.meta.url),'utf8').replace(/(['"])next\/server\1/,JSON.stringify(pathToFileURL(require.resolve('next/server')).href)).replace(/(['"])@\/lib\/vendor\/gateway.mjs\1/,JSON.stringify(new URL('../../lib/vendor/gateway.mjs',import.meta.url).href));
const {GET,POST}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('public gateway cannot reach management, files or arbitrary subsidiaries',()=>{for(const code of ['HOLDINGS','ENERGY','MEDIA','SERVICES','DISTRIBUTION'])assert.equal(allowed(code,['open'],'POST','HOLDINGS'),true);assert.equal(allowed('MEDIA',['open'],'POST','ENERGY'),false);for(const path of [['admin','overview'],['documents','id'],['applications','id','pdf'],['..','admin']])assert.equal(allowed('HOLDINGS',path,'GET'),false);assert.equal(allowed('ENERGY',['session'],'GET','ENERGY'),true);});
test('vendor service is disabled unless explicitly configured with a private gateway key',()=>{assert.throws(()=>settings(new Request('https://adesahq.com/vendors/register'),{}));assert.throws(()=>settings(new Request('https://adesahq.com'),{VENDOR_ENABLED:'true',VENDOR_GATEWAY_KEY:'x'.repeat(24),VENDOR_BACKEND_URL:'http://unsafe.example.test'}));});
test('upload chunks stay below hosting limits and oversized bodies are rejected',async()=>{assert.equal(await boundedBody(new Request('https://adesahq.com',{method:'POST',body:'{}'})),'{}');await assert.rejects(()=>boundedBody(new Request('https://adesahq.com',{method:'POST',body:'x'.repeat(730001)})),RangeError);});
test('open uses server-selected subsidiary, protects credentials and never forwards staff cookies',async()=>{const old={...process.env},fetcher=globalThis.fetch;Object.assign(process.env,{VENDOR_ENABLED:'true',VENDOR_SITE:'HOLDINGS',VENDOR_PUBLIC_ORIGIN:'https://adesahq.com',VENDOR_BACKEND_URL:'https://private-backend.example.test',VENDOR_GATEWAY_KEY:'synthetic-key-for-private-vendor-tests'});try{globalThis.fetch=async(url,options)=>{assert.equal(options.headers['X-Vendor-Site'],'ENERGY');assert.equal(options.headers.Cookie,undefined);assert.equal(options.redirect,'error');return Response.json({session:'private-participant-credential',context:{subsidiary:'ENERGY'}});};const request=new NextRequest('http://127.0.0.1:3110/api/vendor/ENERGY/open',{method:'POST',headers:{Origin:'https://adesahq.com','Content-Type':'application/json',Cookie:'JSESSIONID=private-staff'},body:JSON.stringify({token:'invite',subsidiary:'MEDIA'})});const response=await POST(request,{params:Promise.resolve({site:'ENERGY',path:['open']})});assert.equal(response.status,200);assert.equal((await response.json()).session,undefined);assert.match(response.headers.get('set-cookie'),/HttpOnly/);assert.match(response.headers.get('set-cookie'),/Secure/);assert.match(response.headers.get('set-cookie'),/Path=\/api\/vendor\/ENERGY/);assert.equal(response.headers.get('cache-control'),'no-store');}finally{globalThis.fetch=fetcher;for(const key of ['VENDOR_ENABLED','VENDOR_SITE','VENDOR_PUBLIC_ORIGIN','VENDOR_BACKEND_URL','VENDOR_GATEWAY_KEY']){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];}}});

test('anonymous session lookup preserves the invitation prompt without a vendor credential', async (t) => {
  for (const [key, value] of Object.entries({
    VENDOR_ENABLED: 'true',
    VENDOR_SITE: 'HOLDINGS',
    VENDOR_PUBLIC_ORIGIN: 'https://adesahq.com',
    VENDOR_BACKEND_URL: 'https://private-backend.example.test',
    VENDOR_GATEWAY_KEY: 'synthetic-key-for-private-vendor-tests',
  })) {
    const original = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    });
  }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://private-backend.example.test/api/v1/vendor/public/session');
    assert.equal(options.headers['X-Vendor-Site'], 'MEDIA');
    assert.equal(options.headers.Authorization, undefined);
    return Response.json({ invitationRequired: true });
  });
  const request = new NextRequest('https://adesahq.com/api/vendor/MEDIA/session');
  const response = await GET(request, {params: Promise.resolve({site: 'MEDIA', path: ['session']})});

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { invitationRequired: true });
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

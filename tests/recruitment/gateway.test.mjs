import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import {recruitmentConfig,allowedRecruitment,recruitmentBody} from '../../lib/recruitment/gateway.mjs';
const require=createRequire(import.meta.url);const {NextRequest}=require('next/server');
const source=fs.readFileSync(new URL('../../app/api/recruitment/[...path]/route.js',import.meta.url),'utf8').replace(/(['"])next\/server\1/,JSON.stringify(pathToFileURL(require.resolve('next/server')).href)).replace(/(['"])@\/lib\/recruitment\/gateway.mjs\1/,JSON.stringify(new URL('../../lib/recruitment/gateway.mjs',import.meta.url).href));
const {GET,POST}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const config={RECRUITMENT_ENABLED:'true',RECRUITMENT_APPLICATIONS_ENABLED:'true',RECRUITMENT_GATEWAY_KEY:'synthetic-recruitment-gateway-key-only',RECRUITMENT_BACKEND_URL:'https://private.example.test',RECRUITMENT_PUBLIC_ORIGIN:'https://energy.example.test',RECRUITMENT_SITE:'ENERGY'};
async function configured(action, overrides={}){const previous={};for(const [key,value] of Object.entries({...config,...overrides})){previous[key]=process.env[key];process.env[key]=value;}const fetcher=globalThis.fetch;try{await action();}finally{globalThis.fetch=fetcher;for(const key of Object.keys(config)){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}}}
test('configuration fails closed and binds to a verified site',()=>{assert.throws(()=>recruitmentConfig({}));assert.throws(()=>recruitmentConfig({...config,RECRUITMENT_SITE:'UNKNOWN'}));assert.throws(()=>recruitmentConfig({...config,RECRUITMENT_BACKEND_URL:'http://untrusted.example'}));assert.equal(recruitmentConfig(config).subsidiary,'ADESA Energy');});
test('public gateway cannot reach private candidate records or arbitrary paths',()=>{const id='00000000-0000-0000-0000-000000000001';assert.equal(allowedRecruitment(['vacancies'],'GET'),true);assert.equal(allowedRecruitment(['vacancies',id,'applications'],'POST'),true);for(const path of [['applications',id,'cv'],['access','grants'],['..','admin'],['vacancies',id,'notes']])assert.equal(allowedRecruitment(path,'POST'),false);assert.equal(allowedRecruitment(['vacancies'],'DELETE'),false);});
test('oversized CV payloads are rejected before forwarding',async()=>{assert.equal(await recruitmentBody(new Request('https://energy.example.test',{method:'POST',body:'{}'})),'{}');await assert.rejects(()=>recruitmentBody(new Request('https://energy.example.test',{method:'POST',headers:{'Content-Length':'4400001'},body:'{}'})),RangeError);});
test('subsidiary filters are server-bound and staff cookies are never forwarded',async()=>configured(async()=>{globalThis.fetch=async(url,options)=>{assert.equal(new URL(url).searchParams.get('subsidiary'),'ADESA Energy');assert.equal(options.headers.Cookie,undefined);assert.equal(options.headers.Authorization,undefined);assert.equal(options.redirect,'error');return Response.json([]);};const response=await GET(new NextRequest('https://energy.example.test/api/recruitment/vacancies?subsidiary=ADESA+Media',{headers:{Cookie:'JSESSIONID=private-staff'}}),{params:Promise.resolve({path:['vacancies']})});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');}));
test('cross-origin applications are rejected before contacting the backend',async()=>configured(async()=>{let called=false;globalThis.fetch=async()=>{called=true;throw Error('Unexpected forwarding');};const response=await POST(new NextRequest('https://energy.example.test/api/recruitment/vacancies/00000000-0000-0000-0000-000000000001/applications',{method:'POST',headers:{Origin:'https://untrusted.example','Content-Type':'application/json'},body:'{}'}),{params:Promise.resolve({path:['vacancies','00000000-0000-0000-0000-000000000001','applications']})});assert.equal(response.status,403);assert.equal(called,false);}));
test('a subsidiary cannot apply to another subsidiary vacancy by changing its ID',async()=>configured(async()=>{let calls=0;globalThis.fetch=async()=>{calls++;return Response.json({subsidiary:'ADESA Media'});};const response=await POST(new NextRequest('https://energy.example.test/api/recruitment/vacancies/00000000-0000-0000-0000-000000000001/applications',{method:'POST',headers:{Origin:'https://energy.example.test','Content-Type':'application/json'},body:'{}'}),{params:Promise.resolve({path:['vacancies','00000000-0000-0000-0000-000000000001','applications']})});assert.equal(response.status,404);assert.equal(calls,1);}));

test("listing mode serves vacancies and blocks same-origin application submissions", async () => {
  await configured(async () => {
    let upstreamCalls = 0;
    globalThis.fetch = async () => {
      upstreamCalls++;
      return Response.json([]);
    };
    const list = await GET(new NextRequest("https://energy.example.test/api/recruitment/vacancies"),
      { params: Promise.resolve({ path: ["vacancies"] }) });
    assert.equal(list.status, 200);
    const id = "00000000-0000-0000-0000-000000000001";
    const blocked = await POST(new NextRequest(`https://energy.example.test/api/recruitment/vacancies/${id}/applications`, {
      method: "POST",
      headers: { Origin: "https://energy.example.test", "Content-Type": "application/json" },
      body: "{",
    }), { params: Promise.resolve({ path: ["vacancies", id, "applications"] }) });
    assert.equal(blocked.status, 403);
    assert.deepEqual(await blocked.json(), { message: "Applications are not open yet." });
    assert.equal(upstreamCalls, 1);
  }, { RECRUITMENT_APPLICATIONS_ENABLED: "false" });
});

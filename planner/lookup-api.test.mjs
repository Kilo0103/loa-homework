import assert from 'node:assert/strict';
import {lookup,CENTRAL_URL,API_BASE,lookupMode,lookupErrorMessage} from './lookup-api.mjs';
import {siblings,profile,errorMessage} from './roster-api.mjs';
import {fetchArmory} from './growth-generator.mjs';
const char={CharacterName:'테스트1',ServerName:'테스트서버',CharacterClassName:'바드',ItemAvgLevel:'1710',CombatPower:'1099.95'};
const aggregate={ArmoryProfile:char,ArmoryEquipment:[],ArmorySkills:[],ArmoryEngraving:{Effects:[]},ArkGrid:{Slots:[]}};
const seen=[];
const mock=async(url,opts)=>{seen.push({url,opts});const u=new URL(url),kind=u.searchParams.get('kind');return {ok:true,json:async()=>kind==='siblings'?[char]:kind==='armory'?aggregate:char}};
const roster=await siblings('테스트1','',undefined,mock);assert.equal(roster[0].name,'테스트1');assert.equal((await profile(roster[0],'',undefined,mock)).power,1099.95);assert.equal((await fetchArmory('테스트1','',{fetcher:mock})).base.p,1099.95);
assert.equal(seen.length,3);for(const [i,kind] of ['siblings','profile','armory'].entries()){const {url,opts}=seen[i],u=new URL(url);assert.equal(u.origin+u.pathname,CENTRAL_URL);assert.deepEqual([...u.searchParams.keys()].sort(),['kind','name']);assert.equal(u.searchParams.get('kind'),kind);assert.equal(u.searchParams.get('name'),'테스트1');assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(opts.redirect,'error');assert.equal(opts.headers,undefined)}
const personal='SYNTHETIC_PRIVATE_TEST_TOKEN';let directCalls=0;const direct=async(url,opts)=>{directCalls++;assert(url.startsWith(API_BASE));assert(!url.includes(personal));assert.equal(opts.headers.authorization,'bearer '+personal);return {ok:true,json:async()=>url.endsWith('siblings')?[char]:url.includes('filters=')?aggregate:char}};
await siblings('테스트1',personal,undefined,direct);await profile(roster[0],personal,undefined,direct);await fetchArmory('테스트1',personal,{fetcher:direct});assert.equal(directCalls,3);
assert.equal(lookupMode('  '),'central');assert.equal(lookupMode('Bearer '),'personal');
await assert.rejects(lookup('armory','테스트1','Bearer ',{fetcher:()=>assert.fail('invalid key must not call Worker')}),e=>e.code==='key'&&e.mode==='personal');
await assert.rejects(lookup('profile','../foo','',{fetcher:()=>assert.fail('unsafe input')}),e=>e.code===400&&e.mode==='central');
await assert.rejects(lookup('history','테스트1','',{fetcher:()=>assert.fail('unapproved kind')}),e=>e.code===400);
for(const status of [403,429,503,502,404]){
 await assert.rejects(fetchArmory('테스트1','',{fetcher:async()=>({ok:false,status,headers:{get:()=>status===429?'73':null},json:()=>assert.fail('do not echo response body')})}),e=>e.code===status&&e.mode==='central'&&!lookupErrorMessage(e).includes('API 키가 올바르지')&&(status!==429||lookupErrorMessage(e).includes('73초')));
}
await assert.rejects(siblings('테스트1','',undefined,async()=>({ok:false,status:429,headers:{get:()=> '10'}})),e=>e.mode==='central'&&errorMessage(e).includes('10초'));
let fallback=0;await assert.rejects(fetchArmory('테스트1',personal,{fetcher:async(url)=>{fallback++;assert(url.startsWith(API_BASE));return {ok:false,status:401}}}),e=>e.mode==='personal'&&lookupErrorMessage(e).includes('API 키가 올바르지'));assert.equal(fallback,1);
await assert.rejects(fetchArmory('테스트1','',{fetcher:async()=>{throw Error('upstream raw data')}}),e=>e.code==='network'&&e.mode==='central'&&!e.message.includes('upstream raw'));
await assert.rejects(fetchArmory('테스트1','',{fetcher:async()=>({ok:true,json:async()=>({error:'invalid'})})}),e=>e.code==='shape'&&e.mode==='central');
console.log('PASS lookup routing: no-header public Worker, private direct-only, kind/name guard, public errors/retry, no secret echo/fallback, profile/siblings/aggregate normalization');

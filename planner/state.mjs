export const KEY='loa-planner-v2';
export const SOURCE='https://lostark.game.onstove.com/News/Notice/Views/13623';
export const ASSETS=['귀속 골드','유통 골드','실링','즉시 완료권','생명의 파괴석','생명의 수호석','루멘테르 융화재료','보석','무기 조율석','방어구 조율석','보구 조율석','장신구 조율석','각인 비법서','에스더의 기운','위대한 바늘'];
export const DEFAULT_PREFS={target:'maximum',circulatingCap:null,boundFirst:true,topUp:false,topUpCap:0,forecastMaterialsEnabled:false,instantBoundOnly:true,instantReserveEnabled:false,instantReserve:0,weeklyIncomeEnabled:false,weeklyIncome:0,deadline:null};
const n=(v,d=0)=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):d;
export const uuid=()=>globalThis.crypto?.randomUUID?.()||'c-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const str=(v,d='')=>typeof v==='string'?v.slice(0,300):d;
export function cycles(now=Date.now()){const d=new Date(now+3*3600000),day=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+4)%7);return {day,week:d.toISOString().slice(0,10)}}
export function fresh(now=Date.now()){return {version:2,...cycles(now),savedAt:null,characters:[],disabledServers:[],resourceOwner:null,resourcesAmbiguous:false,serverResources:[],assets:Object.fromEntries(ASSETS.map(k=>[k,0])),prefs:{...DEFAULT_PREFS},migration:{sources:[],pendingPersonal:[]}}}
export function task(t={},period='daily'){
  const target=Math.min(99,Math.max(1,Math.floor(n(t.target,1))));
  const done=Math.min(target,Math.floor(n(t.done)));
  const direct=Math.min(done,Math.floor(n(t.direct,done)));
  return {id:str(t.id)||uuid(),name:str(t.name,'숙제'),kind:period==='weekly'&&t.kind==='raid'?'raid':'custom',raidId:str(t.raidId),difficulty:str(t.difficulty),mode:['companion','party','solo','matching','unknown'].includes(t.mode)?t.mode:'unknown',gold:!!t.gold,more:!!t.more,target,done,direct,active:t.active!==false,reward:{boundGold:t.reward?.boundGold==null?null:n(t.reward.boundGold),circulatingGold:t.reward?.circulatingGold==null?null:n(t.reward.circulatingGold),gem:t.reward?.gem==null?null:n(t.reward.gem),chestCost:t.reward?.chestCost==null?null:n(t.reward.chestCost),materials:Array.isArray(t.reward?.materials)?t.reward.materials.filter(x=>x&&typeof x.name==='string').map(x=>({name:str(x.name),qty:x.qty==null?null:n(x.qty),bound:x.bound==null?null:!!x.bound})):[],source:str(t.reward?.source),asOf:str(t.reward?.asOf)}};
}
export function character(c={}){
  const seen=new Set(),unique=(arr,p)=>Array.isArray(arr)?arr.slice(0,100).filter(x=>x&&typeof x==='object').map(x=>{let t=task(x,p);if(seen.has(t.id))t.id=uuid();seen.add(t.id);return t}):[];
  const weekly=unique(c.weekly,'weekly');for(const t of weekly)if(t.kind!=='raid')t.gold=false
  return {id:str(c.id)||uuid(),name:str(c.name,'새 캐릭터'),aliases:Array.isArray(c.aliases)?[...new Set(c.aliases.filter(x=>typeof x==='string').map(x=>str(x)))].slice(0,20):[],job:str(c.job),server:str(c.server).trim().normalize('NFC'),external:c.external&&typeof c.external==='object'?{key:str(c.external.key),name:str(c.external.name),server:str(c.external.server),group:str(c.external.group),siblingsAt:str(c.external.siblingsAt)||null,profileAt:str(c.external.profileAt)||null,profilePowerKnown:c.external.profilePowerKnown===true}:null,level:n(c.level),power:c.power==null?null:n(c.power),rewardPower:c.rewardPower==null?null:n(c.rewardPower),gold:!!c.gold,archived:c.archived===true,archivedAt:str(c.archivedAt)||null,archiveSnapshot:c.archiveSnapshot&&typeof c.archiveSnapshot==='object'?{day:str(c.archiveSnapshot.day),week:str(c.archiveSnapshot.week),daily:Array.isArray(c.archiveSnapshot.daily)?c.archiveSnapshot.daily.slice(0,100).map(t=>({id:str(t.id),done:n(t.done),direct:n(t.direct)})):[],weekly:Array.isArray(c.archiveSnapshot.weekly)?c.archiveSnapshot.weekly.slice(0,100).map(t=>({id:str(t.id),done:n(t.done)})):[]}:null,story:c.story===true,daily:unique(c.daily,'daily'),weekly}
}
export const serverKey=value=>str(typeof value==='object'&&value!==null?value.server:value).trim().normalize('NFC');
export const serverLabel=key=>key||'서버 미입력';
export const serverEnabled=(s,key)=>!(s.disabledServers||[]).includes(serverKey(key));
export const serverCharacters=(s,key)=>s.characters.filter(c=>!c.archived&&serverKey(c)===serverKey(key));
export const activeCharacters=s=>s.characters.filter(c=>!c.archived&&serverEnabled(s,c));
export function serverGroups(s){const groups=new Map();for(const c of s.characters.filter(c=>!c.archived)){const k=serverKey(c);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c)}return [...groups].map(([key,characters])=>({key,characters,enabled:serverEnabled(s,key)}))}
export function setServerEnabled(s,key,enabled){key=serverKey(key);s.disabledServers=[...new Set(s.disabledServers||[])].filter(x=>x!==key);if(!enabled)s.disabledServers.push(key)}
export const designatedCount=(s,c)=>serverCharacters(s,c).filter(x=>x.gold).length;
export const directCount=(s,c)=>serverCharacters(s,c).filter(ready).flatMap(x=>x.daily.filter(t=>t.active)).reduce((n,t)=>n+t.direct,0);
const emptyAssets=()=>Object.fromEntries(ASSETS.map(k=>[k,0]));
function normalizedResources(raw={}){const assets=emptyAssets(),prefs={...DEFAULT_PREFS};for(const k of ASSETS)assets[k]=n(raw.assets?.[k]);const p=raw.prefs||{};for(const k of ['topUp','instantReserveEnabled','weeklyIncomeEnabled','forecastMaterialsEnabled'])prefs[k]=p[k]===true;
 for(const k of ['instantReserve','weeklyIncome','topUpCap'])prefs[k]=n(p[k]);prefs.target=p.target==='maximum'?'maximum':str(p.target,'maximum');prefs.circulatingCap=p.circulatingCap==null?null:n(p.circulatingCap);prefs.deadline=typeof p.deadline==='string'?p.deadline:null;return {assets,prefs}}
export function establishResourceOwner(s){const keys=[...new Set(s.characters.map(serverKey))];if(s.resourceOwner==null){if(keys.length>1)s.resourcesAmbiguous=true;else if(keys.length===1&&!s.resourcesAmbiguous&&!s.serverResources?.length)s.resourceOwner=keys[0]}}
export function resourcesFor(s,key,{write=false}={}){
 const legacy={assets:s.assets,prefs:s.prefs};if(key===null)return legacy;key=serverKey(key);
 if(s.resourceOwner===key||s.resourceOwner==null&&!s.resourcesAmbiguous&&serverGroups(s).length===1&&serverGroups(s)[0].key===key)return legacy;
 const found=(s.serverResources||[]).find(x=>x.server===key);if(found)return {assets:found.assets,prefs:found.prefs};
 const r=normalizedResources();if(write){s.serverResources??=[];s.serverResources.push({server:key,...r})}return r
}
export function normalize(raw,now=Date.now()){
 const s=fresh(now);if(!raw||raw.version!==2||!Array.isArray(raw.characters))throw new Error('지원하지 않는 백업 형식');
 s.day=typeof raw.day==='string'?raw.day:s.day;s.week=typeof raw.week==='string'?raw.week:s.week;s.savedAt=str(raw.savedAt)||null;
 const seen=new Set();s.characters=raw.characters.slice(0,100).filter(x=>x&&typeof x==='object').map(character).map(c=>{if(seen.has(c.id))c.id=uuid();seen.add(c.id);return c});
 Object.assign(s,normalizedResources(raw));s.disabledServers=Array.isArray(raw.disabledServers)?[...new Set(raw.disabledServers.filter(x=>typeof x==='string').slice(0,100).map(serverKey))]:[];
 s.resourceOwner=typeof raw.resourceOwner==='string'?serverKey(raw.resourceOwner):null;s.resourcesAmbiguous=raw.resourcesAmbiguous===true;
 const keys=new Set();s.serverResources=(Array.isArray(raw.serverResources)?raw.serverResources:[]).filter(x=>x&&typeof x.server==='string').slice(0,100).map(x=>({server:serverKey(x.server),...normalizedResources(x)})).filter(x=>x.server!==s.resourceOwner&&!keys.has(x.server)&&keys.add(x.server));
 establishResourceOwner(s);
 s.migration.sources=Array.isArray(raw.migration?.sources)?raw.migration.sources.filter(x=>typeof x==='string'):[];s.migration.pendingPersonal=Array.isArray(raw.migration?.pendingPersonal)?raw.migration.pendingPersonal.slice(0,100).filter(x=>x&&typeof x==='object').map(x=>({id:str(x.id),name:str(x.name),level:n(x.level),story:!!x.story,daily:Array.isArray(x.daily)?x.daily.filter(v=>v==='m'||v==='d').slice(0,5):[],raids:Array.isArray(x.raids)?x.raids.slice(0,2).map(Boolean):[],frontier:!!x.frontier})):[];rollover(s,now);return s
}
export function rollover(s,now=Date.now()){const p=cycles(now);let changed=false;for(const period of ['day','week'])if(s[period]!==p[period]){for(const c of s.characters.filter(c=>!c.archived))for(const t of c[period==='day'?'daily':'weekly']){t.done=0;t.direct=0}if(period==='day')s.migration.pendingPersonal.forEach(x=>x.daily=[]);else s.migration.pendingPersonal.forEach(x=>{x.raids=[];x.frontier=false});s[period]=p[period];changed=true}return changed}
export const ready=c=>!c.archived&&c.level>=1700&&c.story;
export function progress(c,period){const a=ready(c)?c[period].filter(t=>t.active):[];return {done:a.reduce((n,t)=>n+t.done,0),total:a.reduce((n,t)=>n+t.target,0)}}
export function migrateLegacy(storage,now=Date.now()){
  const s=fresh(now);const read=k=>{try{return JSON.parse(storage.getItem(k)||'null')}catch{return null}};
  for(const key of ['loa-homework-v12','loa-homework-v9','loa-homework-v8']){
    const v=read(key);if(!Array.isArray(v?.activeCharacters))continue;
    s.migration.sources.push(key);const sameDay=v.meta?.dailyCycle===s.day,sameWeek=v.meta?.weeklyCycle===s.week;
    s.characters=v.activeCharacters.map((c,i)=>character({id:str(c.key)||uuid(),name:c.characterName,job:c.characterClassName,server:c.serverName,level:String(c.itemAvgLevel||c.itemAvgLevelText||0).replaceAll(',',''),gold:c.goldCharacter??i<6,story:c.story===true,daily:(c.dailyTasks||[]).map(t=>({id:t.id,name:t.name,target:t.target,done:sameDay?t.current:0,active:t.active})),weekly:(c.weeklyTasks||[]).map(t=>({id:t.id,name:t.name||t.raidId||'주간 숙제',kind:t.raidId?'raid':'custom',raidId:t.raidId,difficulty:t.difficultyId,gold:t.goldEnabled!==false&&!!t.raidId,target:Array.isArray(t.gates)?t.gates.length:1,done:sameWeek?(Array.isArray(t.gates)?t.gates.filter(g=>g.done).length:Number(!!t.done)):0,active:t.active}))}));break;
  }
  const p=read('loa-personal-progress-v1');
  if(p&&typeof p==='object'){s.migration.sources.push('loa-personal-progress-v1');const ids=[...new Set([...(Array.isArray(p.order)?p.order:[]),...Object.keys(p.levels||{}),...Object.keys(p.story||{}),...Object.keys(p.daily||{}),...Object.keys(p.weekly||{})])];for(const id of ids){const x={id,name:str(p.nicknames?.[id]),level:n(p.levels?.[id]),story:p.story?.[id]===true,daily:p.day===s.day?p.daily?.[id]||[]:[],raids:p.week===s.week?p.weekly?.[id]?.raids||[]:[],frontier:p.week===s.week&&p.weekly?.[id]?.frontier};s.migration.pendingPersonal.push(x)}}
  return normalize(s,now)
}
export function adoptPersonal(s,id,cid){const p=s.migration.pendingPersonal.find(x=>x.id===id),c=s.characters.find(x=>x.id===cid);if(!p||!c)return false;if(p.name&&p.name!==c.name&&!c.aliases.includes(p.name))c.aliases.push(p.name);if(p.level)c.level=p.level;c.story=c.story||p.story;if(p.daily.length){const t=task({name:'이전 일일 진행도',target:5,done:p.daily.length,direct:p.daily.filter(x=>x==='m').length});c.daily.push(t)}p.raids.forEach((done,i)=>c.weekly.push(task({name:'이전 레이드 '+(i+1)+' (실제 콘텐츠 선택 필요)',done:Number(done),kind:'raid'},'weekly')));if(p.frontier)c.weekly.push(task({name:'전선',done:1},'weekly'));s.migration.pendingPersonal=s.migration.pendingPersonal.filter(x=>x.id!==id);return true}
// Planner selections are freely editable; actual payout is unresolved while game-limit selections conflict.
export function goldPlanConflict(s,c){return designatedCount(s,c)>6||c.weekly.filter(t=>t.active&&t.kind==='raid'&&t.gold).length>2}
export function rewardPlan(s){
 const groups=serverGroups(s).filter(g=>g.enabled);
 const one=groups.length===1?resourcesFor(s,groups[0].key):null;
 return {asOf:s.savedAt,patch:'2026-12-23',source:SOURCE,assets:one?{...one.assets}:null,prefs:one?{...one.prefs}:null,servers:groups.map(g=>({server:g.key,...resourcesFor(s,g.key)})),characters:activeCharacters(s).filter(ready).map(c=>{const conflict=goldPlanConflict(s,c),designated=designatedCount(s,c),goldPolicy=conflict?'selection-conflict':c.gold?'designated':designated===6?'extra-character-bound':'not-designated';return {id:c.id,server:serverKey(c),level:c.level,power:c.power,rewardPower:c.rewardPower,gold:c.gold,actualRoutes:[...c.daily.map(t=>({...t,period:'daily'})),...c.weekly.map(t=>({...t,period:'weekly'}))].filter(t=>t.active).map(t=>{const eligible=t.period==='weekly'&&t.kind==='raid'&&t.gold;return {...t,goldEligible:!conflict&&eligible&&(c.gold||designated===6),goldPolicy,projectedGold:conflict||!eligible?{bound:null,circulating:null}:c.gold?{bound:t.reward.boundGold,circulating:t.reward.circulatingGold}:designated===6?{bound:t.reward.boundGold==null||t.reward.circulatingGold==null?null:t.reward.boundGold+t.reward.circulatingGold,circulating:0}:{bound:0,circulating:0},known:t.reward.boundGold!==null&&t.reward.circulatingGold!==null&&t.reward.gem!==null&&!!t.reward.source}})}})}
}

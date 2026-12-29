export const KEY='loa-planner-v2';
export const SOURCE='https://lostark.game.onstove.com/News/Notice/Views/13623';
export const ASSETS=['귀속 골드','유통 골드','실링','즉시 완료권','생명의 파괴석','생명의 수호석','루멘테르 융화재료','보석','무기 조율석','방어구 조율석','보구 조율석','장신구 조율석','각인 비법서','에스더의 기운','위대한 바늘'];
export const DEFAULT_PREFS={target:'maximum',circulatingCap:null,boundFirst:true,topUp:false,topUpCap:0,forecastMaterialsEnabled:false,instantBoundOnly:true,instantReserveEnabled:false,instantReserve:0,weeklyIncomeEnabled:false,weeklyIncome:0,deadline:null};
const n=(v,d=0)=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):d;
export const uuid=()=>globalThis.crypto?.randomUUID?.()||'c-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const str=(v,d='')=>typeof v==='string'?v.slice(0,300):d;
export function cycles(now=Date.now()){const d=new Date(now+3*3600000),day=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+4)%7);return {day,week:d.toISOString().slice(0,10)}}
export function fresh(now=Date.now()){return {version:2,...cycles(now),savedAt:null,characters:[],assets:Object.fromEntries(ASSETS.map(k=>[k,0])),prefs:{...DEFAULT_PREFS},migration:{sources:[],pendingPersonal:[]}}}
export function task(t={},period='daily'){
  const target=Math.min(99,Math.max(1,Math.floor(n(t.target,1))));
  const done=Math.min(target,Math.floor(n(t.done)));
  const direct=Math.min(done,Math.floor(n(t.direct,done)));
  return {id:str(t.id)||uuid(),name:str(t.name,'숙제'),kind:period==='weekly'&&t.kind==='raid'?'raid':'custom',raidId:str(t.raidId),difficulty:str(t.difficulty),mode:['companion','party','solo','matching','unknown'].includes(t.mode)?t.mode:'unknown',gold:!!t.gold,more:!!t.more,target,done,direct,active:t.active!==false,reward:{boundGold:t.reward?.boundGold==null?null:n(t.reward.boundGold),circulatingGold:t.reward?.circulatingGold==null?null:n(t.reward.circulatingGold),gem:t.reward?.gem==null?null:n(t.reward.gem),chestCost:t.reward?.chestCost==null?null:n(t.reward.chestCost),materials:Array.isArray(t.reward?.materials)?t.reward.materials.filter(x=>x&&typeof x.name==='string').map(x=>({name:str(x.name),qty:x.qty==null?null:n(x.qty),bound:x.bound==null?null:!!x.bound})):[],source:str(t.reward?.source),asOf:str(t.reward?.asOf)}};
}
export function character(c={}){
  const seen=new Set(),unique=(arr,p)=>Array.isArray(arr)?arr.slice(0,100).filter(x=>x&&typeof x==='object').map(x=>{let t=task(x,p);if(seen.has(t.id))t.id=uuid();seen.add(t.id);return t}):[];
  const weekly=unique(c.weekly,'weekly');let count=0;for(const t of weekly){if(t.kind==='raid'&&t.gold){if(++count>2)t.gold=false;}else t.gold=false}
  return {id:str(c.id)||uuid(),name:str(c.name,'새 캐릭터'),aliases:Array.isArray(c.aliases)?[...new Set(c.aliases.filter(x=>typeof x==='string').map(x=>str(x)))].slice(0,20):[],job:str(c.job),level:n(c.level),power:c.power==null?null:n(c.power),rewardPower:c.rewardPower==null?null:n(c.rewardPower),gold:!!c.gold,story:c.story===true,daily:unique(c.daily,'daily'),weekly}
}
export function normalize(raw,now=Date.now()){
  const s=fresh(now);if(!raw||raw.version!==2||!Array.isArray(raw.characters))throw new Error('지원하지 않는 백업 형식');
  s.day=typeof raw.day==='string'?raw.day:s.day;s.week=typeof raw.week==='string'?raw.week:s.week;s.savedAt=str(raw.savedAt)||null;
  let gold=0;const seen=new Set();s.characters=raw.characters.slice(0,100).filter(x=>x&&typeof x==='object').map(character).map(c=>{if(seen.has(c.id))c.id=uuid();seen.add(c.id);if(c.gold&&++gold>6)c.gold=false;return c});
  for(const k of ASSETS)s.assets[k]=n(raw.assets?.[k]);const p=raw.prefs||{};for(const k of ['topUp','instantReserveEnabled','weeklyIncomeEnabled','forecastMaterialsEnabled'])s.prefs[k]=p[k]===true;
  for(const k of ['instantReserve','weeklyIncome','topUpCap'])s.prefs[k]=n(p[k]);s.prefs.target=p.target==='maximum'?'maximum':str(p.target,'maximum');s.prefs.circulatingCap=p.circulatingCap==null?null:n(p.circulatingCap);s.prefs.deadline=typeof p.deadline==='string'?p.deadline:null;
  s.migration.sources=Array.isArray(raw.migration?.sources)?raw.migration.sources.filter(x=>typeof x==='string'):[];s.migration.pendingPersonal=Array.isArray(raw.migration?.pendingPersonal)?raw.migration.pendingPersonal.slice(0,100).filter(x=>x&&typeof x==='object').map(x=>({id:str(x.id),name:str(x.name),level:n(x.level),story:!!x.story,daily:Array.isArray(x.daily)?x.daily.filter(v=>v==='m'||v==='d').slice(0,5):[],raids:Array.isArray(x.raids)?x.raids.slice(0,2).map(Boolean):[],frontier:!!x.frontier})):[];rollover(s,now);return s
}
export function rollover(s,now=Date.now()){const p=cycles(now);let changed=false;for(const period of ['day','week'])if(s[period]!==p[period]){for(const c of s.characters)for(const t of c[period==='day'?'daily':'weekly']){t.done=0;t.direct=0}if(period==='day')s.migration.pendingPersonal.forEach(x=>x.daily=[]);else s.migration.pendingPersonal.forEach(x=>{x.raids=[];x.frontier=false});s[period]=p[period];changed=true}return changed}
export const ready=c=>c.level>=1700&&c.story;
export function progress(c,period){const a=ready(c)?c[period].filter(t=>t.active):[];return {done:a.reduce((n,t)=>n+t.done,0),total:a.reduce((n,t)=>n+t.target,0)}}
export function migrateLegacy(storage,now=Date.now()){
  const s=fresh(now);const read=k=>{try{return JSON.parse(storage.getItem(k)||'null')}catch{return null}};
  for(const key of ['loa-homework-v12','loa-homework-v9','loa-homework-v8']){
    const v=read(key);if(!Array.isArray(v?.activeCharacters))continue;
    s.migration.sources.push(key);const sameDay=v.meta?.dailyCycle===s.day,sameWeek=v.meta?.weeklyCycle===s.week;
    s.characters=v.activeCharacters.map((c,i)=>character({id:str(c.key)||uuid(),name:c.characterName,job:c.characterClassName,level:String(c.itemAvgLevel||c.itemAvgLevelText||0).replaceAll(',',''),gold:c.goldCharacter??i<6,story:c.story===true,daily:(c.dailyTasks||[]).map(t=>({id:t.id,name:t.name,target:t.target,done:sameDay?t.current:0,active:t.active})),weekly:(c.weeklyTasks||[]).map(t=>({id:t.id,name:t.name||t.raidId||'주간 숙제',kind:t.raidId?'raid':'custom',raidId:t.raidId,difficulty:t.difficultyId,gold:t.goldEnabled!==false&&!!t.raidId,target:Array.isArray(t.gates)?t.gates.length:1,done:sameWeek?(Array.isArray(t.gates)?t.gates.filter(g=>g.done).length:Number(!!t.done)):0,active:t.active}))}));break;
  }
  const p=read('loa-personal-progress-v1');
  if(p&&typeof p==='object'){s.migration.sources.push('loa-personal-progress-v1');const ids=[...new Set([...(Array.isArray(p.order)?p.order:[]),...Object.keys(p.levels||{}),...Object.keys(p.story||{}),...Object.keys(p.daily||{}),...Object.keys(p.weekly||{})])];for(const id of ids){const x={id,name:str(p.nicknames?.[id]),level:n(p.levels?.[id]),story:p.story?.[id]===true,daily:p.day===s.day?p.daily?.[id]||[]:[],raids:p.week===s.week?p.weekly?.[id]?.raids||[]:[],frontier:p.week===s.week&&p.weekly?.[id]?.frontier};s.migration.pendingPersonal.push(x)}}
  return normalize(s,now)
}
export function adoptPersonal(s,id,cid){const p=s.migration.pendingPersonal.find(x=>x.id===id),c=s.characters.find(x=>x.id===cid);if(!p||!c)return false;if(p.name&&p.name!==c.name&&!c.aliases.includes(p.name))c.aliases.push(p.name);if(p.level)c.level=p.level;c.story=c.story||p.story;if(p.daily.length){const t=task({name:'이전 일일 진행도',target:5,done:p.daily.length,direct:p.daily.filter(x=>x==='m').length});c.daily.push(t)}p.raids.forEach((done,i)=>c.weekly.push(task({name:'이전 레이드 '+(i+1)+' (실제 콘텐츠 선택 필요)',done:Number(done),kind:'raid'},'weekly')));if(p.frontier)c.weekly.push(task({name:'전선',done:1},'weekly'));s.migration.pendingPersonal=s.migration.pendingPersonal.filter(x=>x.id!==id);return true}
export function rewardPlan(s){return {asOf:s.savedAt,patch:'2026-12-23',source:SOURCE,assets:{...s.assets},prefs:{...s.prefs},characters:s.characters.filter(ready).map(c=>({id:c.id,level:c.level,power:c.power,rewardPower:c.rewardPower,gold:c.gold,actualRoutes:[...c.daily.map(t=>({...t,period:'daily'})),...c.weekly.map(t=>({...t,period:'weekly'}))].filter(t=>t.active).map(t=>({...t,goldEligible:t.period==='weekly'&&t.kind==='raid'&&t.gold&&(c.gold||s.characters.filter(x=>x.gold).length===6),goldPolicy:c.gold?'designated':s.characters.filter(x=>x.gold).length===6?'extra-character-bound':'not-designated',projectedGold: (t.period!=='weekly'||t.kind!=='raid'||!t.gold)?{bound:null,circulating:null}:c.gold?{bound:t.reward.boundGold,circulating:t.reward.circulatingGold}:s.characters.filter(x=>x.gold).length===6?{bound:t.reward.boundGold==null||t.reward.circulatingGold==null?null:t.reward.boundGold+t.reward.circulatingGold,circulating:0}:{bound:0,circulating:0},known: t.reward.boundGold!==null&&t.reward.circulatingGold!==null&&t.reward.gem!==null&&!!t.reward.source}))}))}}

import {freshSelection,normalizeSelection} from './companion-selection-core.mjs';
export const COMPANION_KEY='loa-companion-v1';
export const MILESTONES=[1,25,50,75,100,125,150];
const COSTS=[[207526,40],[669560,85],[1108746,150],[1522512,225],[2175347,375],[3087170,375]];
const NINA=[.1,.1,.2,.2,.3,.3,.5];
export const GOALS=[['recruit','동료 영입 · 합류 요청서'],['reputation','평판 · 원정대 일일 5회'],['battle','직접 전투 동료 3인'],['expedition','탐사 배치 및 해금'],['research','연구·토벌·무구 진행'],['dispatch','파견 지도 · 자연 충전 상한 확인'],['season','시즌 종료 전 미수령 보상 확인']];
export const amount=v=>v==null||String(v).trim()===''?null:Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
const whole=v=>Number.isSafeInteger(amount(v))?amount(v):null;
const txt=v=>typeof v==='string'?v.trim().slice(0,120):'';
const level=v=>{const n=whole(v);return n>=1&&n<=150?n:null};
const grade=v=>['heroic','legendary','other'].includes(v)?v:'other';
export function newPlan(id){return {id,name:'',grade:'other',current:null,target:null,confirmed:false,apConfirmed:false,apOld:null,apNew:null,selected:false,combatRole:'unknown',combatNote:'',exploreNote:''}}
export function freshCompanion(){return {version:1,stock:{growth:0,awakening:0},forecast:{enabled:false,growth:0,awakening:0,source:''},plans:[],operands:{},goals:{},note:'',expedition:{stage:null,target:null,note:''},selection:freshSelection()}}
export function normalizeCompanion(raw,includeScopes=true){
 const s=freshCompanion();if(raw?.version!==1)return s;
 for(const k of ['growth','awakening']){s.stock[k]=whole(raw.stock?.[k])??0;s.forecast[k]=whole(raw.forecast?.[k])??0}
 s.forecast.enabled=raw.forecast?.enabled===true;s.forecast.source=txt(raw.forecast?.source);s.note=txt(raw.note);
 const seen=new Set();s.plans=(Array.isArray(raw.plans)?raw.plans:[]).slice(0,40).filter(p=>p&&txt(p.id)&&!seen.has(p.id)&&seen.add(p.id)).map(p=>({id:txt(p.id),name:txt(p.name),grade:grade(p.grade),current:level(p.current),target:level(p.target),confirmed:p.confirmed===true,apConfirmed:p.apConfirmed===true,apOld:amount(p.apOld),apNew:amount(p.apNew),selected:p.selected===true,combatRole:['dealer','support','none'].includes(p.combatRole)?p.combatRole:'unknown',combatNote:txt(p.combatNote),exploreNote:txt(p.exploreNote)}));
 if(raw.operands&&typeof raw.operands==='object')for(const [id,x] of Object.entries(raw.operands).slice(0,100))if(txt(id)&&x&&typeof x==='object')Object.defineProperty(s.operands,txt(id),{value:{p:amount(x.p),orb:amount(x.orb),baseRate:amount(x.baseRate),confirmed:x.confirmed===true},enumerable:true,writable:true,configurable:true});
 for(const [k] of GOALS)s.goals[k]=raw.goals?.[k]===true;s.expedition={stage:whole(raw.expedition?.stage),target:whole(raw.expedition?.target),note:txt(raw.expedition?.note)};s.selection=normalizeSelection(raw.selection);
 if(includeScopes){if(Object.hasOwn(raw,'legacyServer'))s.legacyServer=typeof raw.legacyServer==='string'?raw.legacyServer.trim().normalize('NFC').slice(0,300):null;
  const seen=new Set();s.serverScopes=(Array.isArray(raw.serverScopes)?raw.serverScopes:[]).slice(0,100).filter(x=>x&&typeof x.server==='string'&&x.data?.version===1).map(x=>({server:x.server.trim().normalize('NFC').slice(0,300),data:normalizeCompanion(x.data,false)})).filter(x=>!seen.has(x.server)&&seen.add(x.server));
 }return s
}
export function loadCompanion(storage){try{return normalizeCompanion(JSON.parse(storage.getItem(COMPANION_KEY)||'null'))}catch{return freshCompanion()}}
export function saveCompanion(storage,s){storage.setItem(COMPANION_KEY,JSON.stringify(normalizeCompanion(s)))}
// Prior unscoped records remain intact. A known single-server owner can continue using the legacy fields.
const ownerFor=(all,board)=>Object.hasOwn(all,'legacyServer')?all.legacyServer:board?.resourceOwner??null;
export function loadCompanionFor(storage,board,key){
 const all=loadCompanion(storage),owner=ownerFor(all,board);if(key===owner||key===null&&owner===null)return normalizeCompanion(all,false);
 return normalizeCompanion(all.serverScopes?.find(x=>x.server===key)?.data,false)
}
export function saveCompanionFor(storage,board,key,data){
 let all=loadCompanion(storage),owner=ownerFor(all,board);const next=normalizeCompanion(data,false);
 if(key===owner||key===null&&owner===null){all={...all,...next}}
 else if(key===null){throw Error('서버 범위를 먼저 선택하세요.')}
 else{all.serverScopes=[...(all.serverScopes||[]).filter(x=>x.server!==key),{server:key,data:next}]}
 if(owner!==null||board?.resourcesAmbiguous)all.legacyServer=owner;
 saveCompanion(storage,all)
}
export function milestoneCost(p){
 const a=MILESTONES.indexOf(p.current),b=MILESTONES.indexOf(p.target);
 if(!['heroic','legendary'].includes(p.grade)||!p.confirmed||a<0||b<a)return null;
 const [growth,awakening]=COSTS.slice(a,b).reduce(([g,w],[x,y])=>[g+x,w+y],[0,0]);return {growth,awakening}
}
export function planAP(p){
 if(p.current==null||p.target==null||p.current>p.target||!p.apConfirmed)return null;
 // Only the explicitly verified legendary Nina milestone observations.
 const a=MILESTONES.indexOf(p.current),b=MILESTONES.indexOf(p.target);
 if(p.grade==='legendary'&&p.name.trim()==='니나브'&&a>=0&&b>=0)return {old:NINA[a],next:NINA[b],delta:NINA[b]-NINA[a],basis:'전설 니나브 관측'};
 const old=amount(p.apOld),next=amount(p.apNew);if(old===null||next===null||next<old)return null;
 return {old,next,delta:next-old,basis:'인게임 수동 확인'}
}
export function stockResult(cost,stock){
 if(!cost)return null;return {feasible:cost.growth<=stock.growth&&cost.awakening<=stock.awakening,missing:{growth:Math.max(0,cost.growth-stock.growth),awakening:Math.max(0,cost.awakening-stock.awakening)}}
}
export function rosterImpact(chars,operands,delta){
 const rows=chars.filter(c=>!c.archived).map(c=>{
 const p=amount(c.power),o=Object.hasOwn(operands,c.id)?operands[c.id]:null;
 if(delta==null||p==null||!o?.confirmed||o.p!==p||o.orb==null||o.orb>p||o.baseRate==null)return {id:c.id,name:c.name,p,after:null,delta:null};
 const after=(p-o.orb)*(1+(o.baseRate+delta)/100)/(1+o.baseRate/100)+o.orb;
 return {id:c.id,name:c.name,p,after,delta:after-p}
 });
 const known=rows.filter(r=>r.delta!==null);return {rows,known:known.length,total:known.reduce((a,r)=>a+r.delta,0),complete:rows.length>0&&known.length===rows.length}
}
export function evaluateCompanion(s,chars){
 const plans=s.plans.map(p=>{const cost=milestoneCost(p),ap=planAP(p);return {...p,cost,ap,feasibility:stockResult(cost,s.stock),impact:rosterImpact(chars,s.operands,ap?.delta??null)}});
 const chosen=plans.filter(p=>p.selected),duplicate=chosen.some((p,i)=>!p.name||chosen.slice(0,i).some(x=>x.name===p.name));
 const cost=chosen.length&&!duplicate&&chosen.every(p=>p.cost)?chosen.reduce((a,p)=>({growth:a.growth+p.cost.growth,awakening:a.awakening+p.cost.awakening}),{growth:0,awakening:0}):null;
 const delta=chosen.length&&!duplicate&&chosen.every(p=>p.ap)?chosen.reduce((a,p)=>a+p.ap.delta,0):null;
 const future=s.forecast.enabled&&s.forecast.source?{growth:s.stock.growth+s.forecast.growth,awakening:s.stock.awakening+s.forecast.awakening}:null;
 return {plans,chosen:chosen.length,duplicate,cost,delta,impact:rosterImpact(chars,s.operands,delta),feasibility:stockResult(cost,s.stock),future:future?stockResult(cost,future):null}
}

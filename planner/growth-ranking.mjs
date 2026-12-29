// Independent, deliberately partial, public UI observations (2026-12-29/30, patch 12/23).
// Unknown price/effect never replaced by zero. Expected costs are NOT guaranteed/pity costs.
// Source: public LoaLab simulator observations + official 12/23 rules. Values are stage/slot
// conditional and dated; not a complete official table, nor profile-fixture deltas.
import {ENG_SLOT_COST,apValue,relativePower} from './growth-generator.mjs';
import {qty,initial,pay,solve} from './efficiency-core.mjs';
export const OBSERVED_COST_SOURCE='12/29~30 공개 시뮬레이터 조건부 실측 · 12/23 패치';
const W=new Set(['weapon','vambrace','sigil','relic']);
const ARMOR=new Set(['helmet','shoulder','chest','pants','gloves','belt']);
const n=v=>qty(v), valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const price=(x,prices)=>n(x.unitPrice??x.unit??prices[x.name]);
const getPrices=o=>o&&typeof o==='object'?o:{};
const cost0=()=>({direct:0,market:0,books:0,silver:0,amount:0,eligible:'unknown',materials:[]});
export function growthMetrics(baseP,deltaP,gold,{upper=false,relativePercent=null}={}){
 const p=n(baseP),d=n(deltaP),g=n(gold),positive=p!==null&&p>0&&d!==null&&d>0;
 const percent=positive?100*d/p:null,per=positive&&g!==null&&g>0?g/percent:null,per100=positive&&g!==null&&g>0?100000*d/g:null;
 return {deltaP:upper?null:d,deltaPUpper:upper?d:null,percent:upper?null:percent,percentUpper:upper?percent:null,relativePercent,
  goldPerPercent:upper?null:per,goldPerPercentLower:upper?per:null,deltaPer100k:upper?null:per100,deltaPer100kUpper:upper?per100:null,
  goldBasis:'순골드(직접+거래재료 부족분) · 귀속/유통 분리',zeroGold:g===0};
}
// Includes known direct gold even when an untradeable ingredient is unavailable.
// Explicit price 0 is respected but an omitted price is null. Distribution means per-attempt input.
export function requiredCost(actionOrCost,prefs={},opts={}){
 const prices=getPrices(opts.prices),a=actionOrCost||{},c=a.cost||a;
 const e=a.distribution?.expected??c.expectedAttempts??1,alreadyExpected=c.expected===true;
 const expected=alreadyExpected||a.distribution!=null;
 const mult=alreadyExpected?1:e;
 const missing=[],blocked=[],owned=prefs.materials||{};
 const vals=Object.fromEntries(['direct','market','books','silver'].map(k=>[k,n(c[k])]));
 for(const [k,v] of Object.entries(vals))if(v===null)missing.push(k+' 비용 미확인');else vals[k]=v*mult;
 let spec=Array.isArray(c.materials)?c.materials.slice():[];
 if(n(c.amount)>0&&c.material)spec.push({name:c.material,amount:n(c.amount),unitPrice:c.unitPrice??c.unit,required:c.required===true});
 if(!spec.length&&n(c.amount)===null&&!alreadyExpected&&!Array.isArray(c.materials))missing.push('재료 수량 미확인');
 if(n(c.amount)>0&&!c.material)missing.push('재료 종류 미확인');
 // Avoid using the same inventory twice if a vector repeats an ingredient.
 const reserved={},materials=[];let expectedApprox=false;
 let extra=0;
 for(const x of spec){
  if(typeof x.name!=='string'||!x.name||n(x.amount)===null){missing.push('재료 수량/종류 미확인');continue}
  const count=x.amount*mult,have=Math.max(0,(n(owned[x.name])??0)-(reserved[x.name]||0));
  // Exact expected shortage for the known discrete distribution (not shortage of the mean).
  // Observed expectation-only stage costs have no known distribution: retained as conditional.
  const shortByDist=!alreadyExpected&&Array.isArray(a.distribution?.out)?a.distribution.out.reduce((sum,v)=>sum+v.prob*Math.max(0,x.amount*v.n-have),0):null;
  const shortage=shortByDist??Math.max(0,count-have),use=Math.max(0,count-shortage);
  reserved[x.name]=(reserved[x.name]||0)+use;if(alreadyExpected&&have>0&&count>0)expectedApprox=true;
  const unitPrice=price(x,prices),required=x.required===true;
  materials.push({name:x.name,amount:count,unitPrice,owned:use,shortage,required});
  if(shortage>0&&required)blocked.push(x.name+' 부족');
  else if(shortage>0&&unitPrice===null)missing.push(x.name+' 단가 미확인');
  else if(shortage>0)extra+=shortage*unitPrice;
 }
 for(const [k,v] of [['각인 비법서',vals.books],['실링',vals.silver]])if(v!==null&&v>(n(owned[k])??0))blocked.push(k+' 부족');
 const market=vals.market===null?null:vals.market+extra,direct=vals.direct;
 const gold=missing.length||market===null||direct===null?null:market+direct;
 let b=0,topup=0,g=gold;
 if(gold!==null&&prefs.boundEntered&&direct>0){
  if(c.eligible==='unknown'||!['bound','trade'].includes(c.eligible)){blocked.push('직접 골드 결제 구분 미확인');g=b=topup=null}
  else if(c.eligible==='bound'){
   b=!alreadyExpected&&Array.isArray(a.distribution?.out)?a.distribution.out.reduce((sum,v)=>sum+v.prob*Math.min(n(prefs.bound)??0,n(c.direct)*v.n),0):Math.min(n(prefs.bound)??0,direct);topup=direct-b;g=market+topup;
   if(prefs.reserveOn&&(n(prefs.bound)??0)-b<(n(prefs.reserve)??0))blocked.push('즉시파견 예비비 침범');
   if(topup>0&&(!prefs.topupOn||topup>(n(prefs.topupCap)??0)))blocked.push('유통 보충 금지 또는 한도 초과');
  }
 }
 if(g!==null&&n(prefs.tradeBudget)!==null&&g>n(prefs.tradeBudget)+1e-8)blocked.push('유통 골드 예산 부족');
 if(expected)blocked.push('기대 소모량 · 실제 재고/천장 보장 아님');
 if(expectedApprox)blocked.push('관측 평균 수량에서 보유량 차감한 근사 · 실제 부족분 기댓값 미확정');
 return {known:gold!==null,gold,market:missing.length?null:market,direct,silver:vals.silver,books:vals.books,materials,missing,missingPrice:missing.some(x=>x.includes('단가')),expected,expectedApprox,expectedAttempts:expected?e:null,conditional:expected||c.conditional===true,trade:g,bound:b,topup,blocked,resourceFit:{ok:gold!==null&&!blocked.length,reason:[...missing,...blocked].join(' · ')||null,g,b,topup}};
}
// T4 heroic identical equipment costs were observed on all 8 gear and all 8 accessory slots.
// Weapon/gauntlet/sigil/relic are the higher cost weapon-AP groups. Same item input remains needed.
export function heroicPolishCost(r,next=r.next){
 if(r.family!=='polish'||r.grade!=='heroic'||r.tier!==4||!valid(r.current)||!valid(next)||next<=r.current||next>5||!r.label)return null;
 const step=next-r.current;
 return {...cost0(),direct:(W.has(r.slot)?2000:600)*step,materials:[{name:'미연마 영웅 '+r.label,amount:step,required:true}],conditional:true,source:OBSERVED_COST_SOURCE+' · 동일 부위/등급 재료'};
}
// Observed no-assistance armor 10→11: pity 0%, expected 4.6564 attempts.
// Raw per-attempt rate/pity precision not independently confirmed, so not route eligible.
export function armor10ExpectedCost(r){
 if(r.family!=='honing'||r.tier!==4||!ARMOR.has(r.slot)||r.current!==10||r.next!==11)return null;
 return {...cost0(),direct:13606.01,silver:203708.3,expected:true,expectedAttempts:4.6564,conditional:true,
  materials:[{name:'생명의 수호석',amount:2006.9095},{name:'루멘테르 융화재료',amount:55.8768}],source:OBSERVED_COST_SOURCE+' · 장인의 기운 0%, 바늘 미사용'};
}
// Exact conditional AP transition under validated user-supplied aggregate factors.
// Fallback uses a strict upper bound; no O=0 imputation and no inferred chaos or stat multiplier.
export function armorHoningRatio({honingMultiplier,baseAP,chaosAP,role}){
 const H=n(honingMultiplier),A=n(baseAP),C=n(chaosAP);
 if(!(H>=1))return {ratio:null,upper:1+28/14000}; // all accumulated amplification nonnegative; model upper only
 const upper=1+28/(14000*H);
 if(role==='support')return {ratio:upper,upper:null};
 if(role==='dealer'&&A!==null&&A>0&&C!==null)return {ratio:1+(upper-1)*A/(A+C),upper:null};
 return {ratio:null,upper};
}
const HELMET_HERO_S={0:0,1:3385,2:6867,5:17914};
function heroicHelmetRatio(r,g,next=r.next){
 if(r.grade!=='heroic'||r.tier!==4||r.slot!=='helmet'||!(r.current in HELMET_HERO_S)||!(next in HELMET_HERO_S)||next<=r.current)return {ratio:null,upper:null};
 const delta=HELMET_HERO_S[next]-HELMET_HERO_S[r.current],a=g.apBefore||{},before=apValue(a,g.role),after=apValue({...a,mainStat:n(a.mainStat)===null?null:n(a.mainStat)+delta},g.role);
 if(before>0&&after>0)return {ratio:after/before,upper:null};
 // Equipment subtotal is not necessarily the effective main-stat total. If there is no complete
 // subtotal, no bound. Nonnegative extra stat/fixed positive AP dilute the same pure S change.
 const S=n(g.derived?.mainStat);
 return {ratio:null,upper:S>0?Math.sqrt(1+delta/S):null};
}
// 7→8 광휘 observation: affected gem factor +.0061, basic AP increase +.002.
// Two 7 and nine 8 gems yielded F=1.5125/Bgem=.084. Individual coefficients inferred
// under same-level/type assumption (.0416/.0477). Only this 7/8 family preview is supported;
// missing/unidentified/shared gems, no verified tradeability, and other levels remain unknown.
function gem7Ratio(r,g){
 if(r.family!=='gem'||r.current!==7||r.next!==8||typeof r.gemName!=='string'||!r.gemName.includes('광휘'))return {ratio:null,upper:null};
 const skills=g.skills||[],complete=skills.length===11&&skills.every(s=>typeof s.name==='string'&&s.name.includes('광휘')&&[7,8].includes(s.level));
 const inferred=complete?1+skills.reduce((sum,s)=>sum+(s.level===7?.0416:.0477),0):null;
 const F=n(g.gemFactor)??inferred,B=n(g.apBefore?.basicMultiplier),A=n(g.derived?.baseAP),C=n(g.apBefore?.chaosAP);
 if(F===null||F<1)return {ratio:null,upper:null};
 const E=1+.0061/F;
 if(B!==null&&B>=1&&A!==null&&A>0&&(g.role==='support'||g.role==='dealer'&&C!==null)){
  return {ratio:E*(1+.002/B*(g.role==='dealer'?A/(A+C):1)),upper:null};
 }
 return {ratio:null,upper:E*1.002};
}
function gem7Cost(r){
 return r.family==='gem'&&r.current===7&&r.next===8&&typeof r.gemName==='string'&&r.gemName.includes('광휘')?
 {...cost0(),eligible:'trade',materials:[{name:'8레벨 광휘의 보석',amount:1}],conditional:true,source:OBSERVED_COST_SOURCE+' · 8레벨 매수가, 기존 보석 매각 미반영'}:null;
}
function bookRows(g){
 return (g.engravingStates||[]).filter(e=>e.modelVerified&&e.bookRank<4).map(e=>({id:e.id+':book',group:e.id,title:e.name+' 각인서',family:'engraving-book',kind:'engraving-book',bookRank:e.bookRank,slot:e.slotLevel,stageFrom:'유물 '+e.bookRank+'단계',stageTo:'유물 '+(e.bookRank+1)+'단계',ratio:(e.factor+.0075)/e.factor,oldFactor:e.factor,
  deltaP:null,missing:[],status:'conditional',costEstimate:{...cost0(),eligible:'trade',materials:[{name:'유물 '+e.name+' 각인서',amount:5}],source:OBSERVED_COST_SOURCE+' · 5권, 시장단가 직접 입력'}}));
}
function withKnownEvidence(r,g){
 let cost=r.cost||r.costEstimate||null,ratio=r.ratio??null,upperRatio=null,delta=n(r.deltaP);
 if(r.family==='polish'){
  cost??=heroicPolishCost(r);
  if(ratio===null){const x=heroicHelmetRatio(r,g);ratio=x.ratio;upperRatio=x.upper}
 }else if(r.family==='honing'&&ARMOR.has(r.slot)&&r.tier===4&&r.current===10&&r.next===11){
  cost??=armor10ExpectedCost(r);
  if(ratio===null){const a=g.apBefore||{},x=armorHoningRatio({honingMultiplier:a.honingMultiplier??(g.derived?.honingAmplification!=null?1+g.derived.honingAmplification/14000:null),baseAP:g.derived?.baseAP,chaosAP:a.chaosAP,role:g.role});ratio=x.ratio;upperRatio=x.upper}
 }else if(r.family==='gem'){
  cost??=gem7Cost(r);
  if(ratio===null){const x=gem7Ratio(r,g);ratio=x.ratio;upperRatio=x.upper}
 }
 if(delta===null&&ratio!==null){const p=relativePower(g.base.p,g.base.orb,ratio);if(p!==null)delta=p-g.base.p;else upperRatio=ratio}
 const max=upperRatio!==null&&valid(g.base.p)?Math.max(0,(g.base.p-(n(g.base.orb)??0))*(upperRatio-1)):null;
 return {cost,ratio,delta,max};
}
export function rankGrowth(generated,prefs={},opts={}){
 if(!generated||!generated.base)return [];
 const g=generated,original=g.rows||[],extras=bookRows(g);
 // Group cost preview: aggregate confirmed pieces and exact remaining material/step sum.
 // Full group's attack stat/effect transition is not established, so never reuse one profile delta.
 for(const [id,title,slots] of [['gear','장비 연마 · 영웅',new Set([...ARMOR,'weapon','vambrace'])],['acc','장신구 연마 · 영웅',new Set(['necklace','earring','ring','bracelet','sigil','relic'])]]){
  const wants=original.filter(r=>r.family==='polish'&&r.grade==='heroic'&&r.tier===4&&slots.has(r.slot)&&valid(r.current)&&r.current<5);
  // Duplicate slots count separately. Do not call this all 8 if some are already max/not known.
  if(wants.length<2)continue;
  const costs=wants.map(r=>heroicPolishCost(r,5));
  if(costs.some(c=>!c))continue;
  const materialMap=new Map();for(const c of costs)for(const m of c.materials){const old=materialMap.get(m.name);materialMap.set(m.name,{...m,amount:m.amount+(old?.amount||0)})}
  const direct=costs.reduce((v,c)=>v+c.direct,0),steps=[...materialMap.values()].reduce((v,m)=>v+m.amount,0);
  extras.push({id:'heroic:group:'+id,title:title+' · '+wants.length+'부위',family:'polish',kind:'group-preview',group:'heroic:group:'+id,status:'conditional',deltaP:null,ratio:null,
    stageFrom:Math.min(...wants.map(r=>r.current))+'~'+Math.max(...wants.map(r=>r.current))+'연마',stageTo:'5연마',costEstimate:{...cost0(),direct,materials:[...materialMap.values()],conditional:true,source:OBSERVED_COST_SOURCE+' · '+steps+'회/동일 장비 '+steps+'개'},missing:['그룹 전체 전투력 전이 미확정 · 수량/직접 비용만 집계']});
 }

 // Observed full-to-five helmet 0/1→5 candidate. It is an alternative (same group), not an
 // independent additional upgrade. Other slots/stages without stat anchors remain cost-only.
 for(const r of original)if(r.family==='polish'&&r.grade==='heroic'&&r.tier===4&&r.slot==='helmet'&&[0,1].includes(r.current)){
  extras.push({...r,id:r.id+':to5',title:r.label+' 연마 '+r.current+'→5',next:5,deltaP:null,ratio:null,cost:null,status:'conditional',missing:['동일 장비 확보 · 5연마 원시 수치 실측 비교']});
 }
 return [...original,...extras].map(r=>{
  const x=withKnownEvidence(r,g),costView=x.cost?requiredCost({cost:x.cost,distribution:r.distribution},prefs,opts):requiredCost({},prefs,opts);
  const upper=x.delta===null&&x.max!==null,metrics=growthMetrics(g.base.p,upper?x.max:x.delta,costView.gold,{upper,relativePercent:x.ratio!==null?(x.ratio-1)*100:null});
  const ranking=x.delta!==null&&costView.known&&r.status==='ready'&&!costView.conditional?'verified':
    (x.delta!==null||x.max!==null)&&costView.known?'conditional':'unknown';
  return {...r,stageFrom:r.stageFrom??r.current??r.slot??r.phase??null,stageTo:r.stageTo??r.next??(r.family==='engraving'&&r.slot!==null?r.slot+1:null),
   deltaP:x.delta,ratio:x.ratio,costEstimate:x.cost,metrics,costView,resourceFit:costView.resourceFit,ranking,
   source:x.cost?.source||r.costSource||r.origin,missing:[...new Set([...(r.missing||[]),...costView.missing,...(upper?['절대 전투력 상한: 보주·공격력 입력 미확정']:[])])]};
 }).sort((a,b)=>{
  const band={verified:0,conditional:1,unknown:2};let v=band[a.ranking]-band[b.ranking];if(v)return v;
  if(a.metrics.zeroGold!==b.metrics.zeroGold)return a.metrics.zeroGold?-1:1;
  const A=a.metrics.goldPerPercent??a.metrics.goldPerPercentLower??Infinity,B=b.metrics.goldPerPercent??b.metrics.goldPerPercentLower??Infinity;
  return A-B||((b.metrics.deltaP??b.metrics.deltaPUpper??-1)-(a.metrics.deltaP??a.metrics.deltaPUpper??-1))||a.id.localeCompare(b.id);
 });
}
// Each cumulative bundle represents one *alternative* for an engraving. It consumes all
// intermediate materials and computes the exact end-to-start factor; original group prevents
// taking an alternate or the same bundle twice. Unknown O remains out of the target solver.
export function buildCumulativeEngravingRaw(generated,{prices={}}={}){
 const base=generated?.base,orb=n(base?.orb),p=n(base?.p);
 if(orb===null||p===null||p<=orb)return [];
 const out=[];
 for(const e of generated.engravingStates||[]){
  if(!e.modelVerified||!valid(e.factor)||e.factor<=0)continue;
  const fromS=e.slotLevel,fromB=e.bookRank;
  for(let slot=fromS;slot<=7;slot++)for(let rank=fromB;rank<=4;rank++){
   const ds=slot-fromS,db=rank-fromB;
   if(ds+db===0||ds===1&&db===0)continue; // single next slot already in auto rows
   let books=0,silver=0;for(let i=fromS;i<slot;i++){books+=ENG_SLOT_COST[i][0];silver+=ENG_SLOT_COST[i][1]}
   const material=db?'유물 '+e.name+' 각인서':'',amount=5*db,unitPrice=db?n(prices[material]):null;
   const delta=(p-orb)*.0075*(ds+db)/e.factor;
   const parts=[...(ds?[{kind:'slot',from:fromS,to:slot,books,silver}]:[]),...(db?[{kind:'book',from:fromB,to:rank,material,amount}]:[])];
   out.push({id:'bundle:'+e.id+':'+slot+':'+rank,name:e.name+' '+[ds?'슬롯 '+fromS+'→'+slot:'',db?'유물서 '+fromB+'→'+rank:''].filter(Boolean).join(' / '),kind:'manual',group:e.id,locked:false,combine:true,costConfirmed:true,baseP:p,baseName:base.name,
    deltaP:String(delta),deltaQ:'',direct:'0',market:'0',books:String(books),silver:String(silver),amount:String(amount),material,unitPrice:unitPrice===null?'':String(unitPrice),required:false,eligible:'trade',
    basis:'유물 각인 독립 상대식 · 연속 슬롯/각인서 비용 합계',stageFrom:'슬롯 '+fromS+' / 유물서 '+fromB,stageTo:'슬롯 '+slot+' / 유물서 '+rank,parts});
  }
 }
 return out;
}

// Show only inputs pertinent to the discovered candidates, preserving the user's persisted keys.
export function materialCatalog(generated){
 const result=new Map();
 for(const r of rankGrowth(generated,{materials:{}}))for(const m of r.costView.materials){const old=result.get(m.name);result.set(m.name,{name:m.name,required:m.required&&(!old||old.required),priceEditable:!m.required||old?.priceEditable===true})}
 return [...result.values()].sort((a,b)=>a.name.localeCompare(b.name,'ko'));
}
// Cumulative grouped search. Each group is traversed once; alternative bundles never combine
// with another bundle in the same slot. Bounded beam is declared, not presented as exact global optimum.
export function solveCumulativeRoutes(base,prefs,actions,{mode='max',target=null,maxDepth=8,maxStates=1200}={}){
 if(!actions.some(a=>a.id?.startsWith('bundle:'))||mode==='q'||n(base.orb)===null)return solve(base,prefs,actions,{mode,target,maxDepth,maxStates});
 if(!(n(base.p)>0))return {error:'현재 전투력 입력 필요',routes:[],partial:true};
 const start=initial(base,prefs),groups=new Map(),single=[],blocked=[];
 let states=[start],total=1,truncated=false;
 const block=(a,reason)=>{if(blocked.length<200)blocked.push({name:a.name,reason})};
 const next=(s,a)=>{
  if(s.path.length>=maxDepth)return null;
  const r=pay(s,a.cost,prefs);if(!r.ok){block(a,r.reason);return null}
  const power=a.combine?(s.p-s.orb)*a.ratio+s.orb:s.p+a.deltaP;
  const q=valid(s.q)&&valid(a.deltaQ)&&!s.path.length?s.q+a.deltaQ:null;
  return {...r.state,p:power,q,path:[...s.path,a.id],groups:a.group?[...s.groups,a.group]:s.groups,approx:s.approx||a.kind!=='engraving'};
 };
 for(const a of actions){
  if(a.locked||a.distribution||!valid(a.deltaP))continue;
  if(a.combine&&a.group&&valid(a.ratio)&&a.ratio>0){
   const arr=groups.get(a.group)||[];arr.push(a);groups.set(a.group,arr)
  }else{const t=next(start,a);if(t)single.push(t)}
 }
 const costSort=(a,b)=>a.g-b.g||a.b-b.b||a.topup-b.topup||b.p-a.p;
 const key=s=>[Math.round(s.p*1e8),s.g,s.b,s.topup,JSON.stringify(s.materials)].join('|');
 function prune(pool){
  const unique=[...new Map(pool.map(s=>[key(s),s])).values()];if(unique.length<=maxStates)return unique;
  truncated=true;
  // Retain top attainable power, cheapest target-reaching paths, and a stratified spectrum
  // of sub-target states; keeps nonzero/zero-gold alternatives even if target not yet reached.
  const bucket=mode==='p'&&target>start.p?(target-start.p)/40:Math.max(.01,(Math.max(...unique.map(s=>s.p))-start.p)/40);
  const bins=new Map();
  for(const s of unique){
   const k=mode==='p'&&s.p>=target?'hit':Math.floor((s.p-start.p)/Math.max(bucket,.001));
   const arr=bins.get(k)||[];arr.push(s);bins.set(k,arr)
  }
  const kept=new Map(),limit=Math.max(1,Math.floor(maxStates/(bins.size+2)));
  const add=s=>{if(kept.size<maxStates)kept.set(key(s),s)};
  unique.sort((a,b)=>b.p-a.p||costSort(a,b)).slice(0,Math.ceil(maxStates/10)).forEach(add);
  if(mode==='p')unique.filter(s=>s.p>=target).sort(costSort).slice(0,Math.ceil(maxStates/5)).forEach(add);
  for(const arr of bins.values())arr.sort(costSort).slice(0,limit).forEach(add);
  unique.sort(costSort).forEach(add);
  return [...kept.values()];
 }
 for(const arr of groups.values()){
  const pool=states.slice();
  for(const s of states){
   if(s.path.length>=maxDepth){truncated=true;continue}
   if(mode==='p'&&s.p>=target)continue;
   for(const a of arr){const t=next(s,a);if(t)pool.push(t)}
  }
  total+=pool.length-states.length;states=prune(pool)
 }
 states=prune([...states,...single]);
 const candidates=mode==='max'?states:states.filter(s=>s.p>=target);
 const dominates=(a,b)=>{
  const mats=new Set([...Object.keys(a.used),...Object.keys(b.used)]);
  const aa=[...(mode==='max'?[-a.p]:[]),a.g,a.b,a.topup,...[...mats].map(k=>a.used[k]||0)];
  const bb=[...(mode==='max'?[-b.p]:[]),b.g,b.b,b.topup,...[...mats].map(k=>b.used[k]||0)];
  return aa.every((v,i)=>v<=bb[i]+1e-8)&&aa.some((v,i)=>v<bb[i]-1e-8);
 };
 const frontier=candidates.filter(s=>!candidates.some(t=>t!==s&&dominates(t,s)));
 frontier.sort((a,b)=>mode==='max'?b.p-a.p||costSort(a,b):costSort(a,b)||a.p-b.p);
 return {routes:frontier.slice(0,20),maxVerifiedP:Math.max(...states.map(s=>s.p)),partial:true,truncated,states:total,blocked,
  note:'확인된 독립 성장/누적 각인 대안만 탐색. 입력된 자원과 귀속 우선 차감 적용. 확률형·미확정 제외'+(truncated?' · 탐색 제한으로 최적/최대 보장하지 않음':'')+' · 전체 게임 최대/최저가 보장 아님.'};
}

import {RAID_ROWS,knownReward,DATA_SOURCE as RAID_SOURCE} from './catalog.mjs';
import {goldPlanConflict,serverEnabled,designatedCount} from './state.mjs';
// Independent, browser-side, verified formulas. No fixture character deltas applied to users.
export const SOURCE='https://lostark.game.onstove.com/News/Notice/Views/13623';
export const PHASE_SOURCE='https://lostark.game.onstove.com/Probability/%EB%A7%88%EB%A0%A5%20%EC%A3%BC%EC%9E%85';
export const REWARD_SOURCE='https://lostark.game.onstove.com/Probability/%ED%99%A9%EA%B8%88%20%EB%82%98%EC%B9%A8%EB%B0%98';
export const Q_CUTS=[0,1100,2200,4750,6100,7500,9600,12700,16100];
export const MATERIALS=['각인 비법서','실링','장신구 마력핵','보구 마력핵','미연마 희귀 투구','미연마 영웅 투구','미연마 전설 투구','생명의 파괴석','생명의 수호석','루멘테르 융화재료','보석','기타'];
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const nn=v=>finite(v)&&v>=0;
export const qty=v=>v===''||v==null?null:(nn(Number(v))?Number(v):null);
export function nextQ(q){if(!nn(q))return {tier:null,next:null,known:false};const tier=Q_CUTS.filter(x=>x<=q).length;return {tier,next:Q_CUTS[tier]??null,known:true}}
export function phaseDistribution(stage,xp=0){
 if(!Number.isInteger(stage)||stage<1||stage>10)return null;
 const H=10000+(stage-1)*1000,[p,e]=stage<=4?[.027,180]:stage<=7?[.018,140]:[.01,100];
 if(!nn(xp)||xp>=H)return null;
 const max=Math.ceil((H-xp)/e),out=[];let q=1;
 for(let n=1;n<=max;n++){const prob=n===max?q:q*p;out.push({n,prob});q*=1-p}
 return {p,e,H,max,expected:out.reduce((a,v)=>a+v.n*v.prob,0),out};
}
const bad=(reason)=>({ok:false,reason});
export function buildCandidate(raw,base){
 if(!nn(base.p)||base.p<=0)return bad('현재 전투력 필요');
 if(raw.baseP!=null&&(raw.baseP!==base.p||raw.baseName!==base.name))return bad('기준 캐릭터/전투력이 변경됨 · 성장 후보 재확인 필요');
 const a={...raw,group:raw.group?.trim()||'',name:raw.name?.trim()||'',deltaQ:qty(raw.deltaQ),basis:raw.basis?.trim()||'사용자 입력',combine:false,distribution:null};
 if(!a.name)return bad('행동 이름 필요');
 const O=qty(base.orb);
 if(a.kind==='engraving'){
  const e=qty(raw.engFactor);
  if(O===null||O>base.p||e===null||e<=0)return bad('보주 가산점과 현재 각인 효과 인자 필요');
  a.ratio=(e+.0075)/e;a.deltaP=(base.p-O)*(a.ratio-1);a.combine=!!a.group;
  a.basis='공개 계산기 각인 +0.0075 실측 상대식 (해당 효과 인자가 확인된 경우)';
 }else{
  const delta=raw.deltaP===''||raw.deltaP==null?NaN:Number(raw.deltaP);
  if(!finite(delta))return bad('전투력 변화 직접 입력 필요');
  a.deltaP=delta;
  if(raw.combine===true&&a.group&&O!==null&&base.p>O&&delta>0){a.ratio=1+delta/(base.p-O);a.combine=true;}
 }
 const direct=qty(raw.direct),market=qty(raw.market),books=qty(raw.books),silver=qty(raw.silver),amount=qty(raw.amount),unit=qty(raw.unitPrice);
 if(direct===null||market===null||books===null||silver===null||amount===null)return bad('비용 미확정: 0 또는 실제 비용을 입력');
 if(amount>0&&!raw.material)return bad('재료 종류를 선택');
 a.cost={direct,market,books,silver,amount,material:raw.material||'',unit,required:raw.required===true,eligible:raw.eligible||'unknown'};
 if(a.kind==='phase'){
  const stage=qty(raw.phaseStage),xp=qty(raw.phaseXP);
  if(xp===null)return bad('현재 위상 경험치 필요');
  if(stage===0){a.basis='0→1 일회 변경 (직접 입력한 비용/효과 값)';}
  else{const d=phaseDistribution(stage,xp);if(!d)return bad('공식 위상 1~10과 유효 경험치 필요');a.distribution=d;a.basis='공식 위상 확률·경험치 + 직접 입력된 효과 및 1회 비용';a.combine=false}
 }
 return {ok:true,action:a};
}
export const emptyInventory=()=>Object.fromEntries(MATERIALS.map(k=>[k,0]));
export function initial(base,prefs){return {p:base.p,q:nn(base.q)?base.q:null,orb:base.orb,trade:prefs.tradeBudget,bound:prefs.boundEntered?prefs.bound:0,materials:{...emptyInventory(),...prefs.materials},g:0,b:0,topup:0,booksUsed:0,silverUsed:0,used:{},path:[],groups:[],approx:false}}
export function pay(s,cost,prefs,n=1){
 let used={...s.used},mats={...s.materials};
 for(const [k,v] of [['각인 비법서',cost.books*n],['실링',cost.silver*n]]){if((mats[k]||0)<v)return bad(k+' 부족');mats[k]-=v;if(v)used[k]=(used[k]||0)+v}
 let market=cost.market*n,matQty=cost.amount*n;
 if(matQty){let have=mats[cost.material]||0,u=Math.min(have,matQty),short=matQty-u;
  if(short>0&&cost.required)return bad(cost.material+' 부족 (대체 구매 미지원)');
  if(short>0&&cost.unit===null)return bad('재료 가격 미확인');
  mats[cost.material]=have-u;if(u)used[cost.material]=(used[cost.material]||0)+u;market+=short*(cost.unit||0)
 }
 let b=0,topup=0,direct=cost.direct*n,systemTrade=direct;
 if(prefs.boundEntered&&direct>0){
  if(cost.eligible==='unknown')return bad('귀속 결제 여부 미확인');
  if(cost.eligible==='bound'){
   b=Math.min(s.bound,direct);if(prefs.reserveOn&&s.bound-b<prefs.reserve)return bad('즉시 파견 예비비 침범');
   topup=direct-b;systemTrade=0;if(topup&&(!prefs.topupOn||s.topup+topup>prefs.topupCap))return bad('유통 보충 금지 또는 한도 초과')
  }
 }
 const g=market+systemTrade+topup;
 if(s.trade!==null&&g>s.trade+1e-8)return bad('유통 골드 예산 부족');
 return {ok:true,state:{...s,trade:s.trade===null?null:s.trade-g,bound:s.bound-b,materials:mats,g:s.g+g,b:s.b+b,topup:s.topup+topup,used}}
}
function transition(s,a,multiple=false){
 if(multiple&&!a.combine)return null;
 if(a.group&&s.groups.includes(a.group))return null;
 if(s.path.includes(a.id))return null;
 const p=a.combine?(s.p-s.orb)*a.ratio+s.orb:s.p+a.deltaP;
 const q=nn(s.q)&&nn(a.deltaQ)&&!s.path.length?s.q+a.deltaQ:null; // no inferred multi-action reward power
 return {...s,p,q,path:[...s.path,a.id],groups:a.group?[...s.groups,a.group]:s.groups,approx:s.approx||a.kind!=='engraving'};
}
export function singleAnalysis(base,prefs,a){
 const s=initial(base,prefs);
 if(!a.distribution){const r=pay(s,a.cost,prefs);if(!r.ok)return r;return {ok:true,exact:true,state:transition(r.state,a),successProbability:1}}
 let chance=0,g=0,b=0,topup=0,valid=[], reasons=new Set();
 for(const {n,prob} of a.distribution.out){const r=pay(s,a.cost,prefs,n);if(r.ok){chance+=prob;g+=prob*r.state.g;b+=prob*r.state.b;topup+=prob*r.state.topup;valid.push({n,prob,state:r.state})}else reasons.add(r.reason)}
 const worst=pay(s,a.cost,prefs,a.distribution.max);
 // Budget-limited failures can consume resources; successful outcome averages ONLY.
 return {ok:chance>0,exact:false,successProbability:chance,expectedAttempts:a.distribution.expected,maxAttempts:a.distribution.max,
  conditionalSpend:chance?{g:g/chance,b:b/chance,topup:topup/chance}:null,worst:worst.ok?worst.state:null,
  reasons:[...reasons],state:chance>0?{p:base.p+a.deltaP,q:nn(base.q)&&nn(a.deltaQ)?base.q+a.deltaQ:null}:null}
}
const vec=s=>[s.g,s.b,s.topup];
function dominates(a,b,maxMode){const keys=[...new Set([...Object.keys(a.used),...Object.keys(b.used)])];const aa=[...(maxMode?[-a.p]:[]),...vec(a),...keys.map(k=>a.used[k]||0)],bb=[...(maxMode?[-b.p]:[]),...vec(b),...keys.map(k=>b.used[k]||0)];return aa.every((v,i)=>v<=bb[i]+1e-8)&&aa.some((v,i)=>v<bb[i]-1e-8)}
export function solve(base,prefs,actions,{mode='max',target=null,maxDepth=8,maxStates=6000}={}){
 if(!nn(base.p)||base.p<=0)return {error:'현재 전투력 입력 필요',routes:[],partial:true};
 const ss=initial(base,prefs),states=[ss],goals=[],visited=new Set(),blocked=[],limit=Math.min(actions.length,maxDepth);
 let truncated=false;
 function walk(s,combineOnly){
  if(states.length>=maxStates){truncated=true;return}
  const hit=mode==='p'?s.p>=target:mode==='q'?nn(s.q)&&s.q>=target:false;
  if(hit){goals.push(s);return}
  if(s.path.length>=limit){if(limit<actions.length)truncated=true;return}
  for(const a of actions){
   if(a.locked||a.distribution||a.deltaP<0||s.path.includes(a.id)||s.path.length&&(!combineOnly||!a.combine))continue;
   if(mode==='q'&&s.path.length)continue;
   const p=pay(s,a.cost,prefs);if(!p.ok){blocked.push({name:a.name,reason:p.reason});continue}
   const t=transition(p.state,a,s.path.length>0);if(!t)continue;
   const key=[...t.path].sort().join('|')+'|'+Math.round(t.p*1e8)+'|'+t.q+'|'+t.g+'|'+t.b+'|'+JSON.stringify(t.materials);
   if(visited.has(key))continue;visited.add(key);states.push(t);walk(t,a.combine)
  }
 }
 walk(ss,true);
 const candidates=mode==='max'?states:goals,frontier=candidates.filter(s=>!candidates.some(t=>dominates(t,s,mode==='max')));
 frontier.sort((a,b)=>mode==='max'?b.p-a.p||a.g-b.g:a.g-b.g||a.b-b.b||a.p-b.p);
 return {routes:frontier.slice(0,20),maxVerifiedP:Math.max(...states.map(x=>x.p)),partial:true,truncated,states:states.length,blocked,
  note:'등록된 검증 가능·독립 행동만. 무작위 성장 및 확인되지 않은 전이는 정확 경로에서 제외. 전체 게임 최대/최저가 보장 아님.'}
}
export function projectedRoutes(dashboard,id){
 const c=dashboard.characters.find(x=>x.id===id);if(!c||c.archived||!serverEnabled(dashboard,c)||c.level<1700||!c.story)return {fixed:0,trade:0,unknown:0,materials:[],chestCost:0,eligible:false};
 let fixed=0,unknown=0,materials=[],chestCost=0,trade=0;const designated=designatedCount(dashboard,c);
 for(const t of c.weekly.filter(t=>t.active&&!t.retired&&t.done<t.target&&t.kind==='raid'&&t.gold)){
  if(goldPlanConflict(dashboard,c)){unknown++;continue}
  let r=t.reward,partial=t.done>0;
  if(partial){const official=RAID_ROWS.find(x=>x.id===t.raidId),verified=knownReward(t)?.gates;if(!official||t.target!==2||t.done!==1||r?.source!==RAID_SOURCE||!verified||JSON.stringify(verified)!==JSON.stringify(r.gates)){unknown++;continue}r={...r.gates[1],source:r.source}}
  if(r?.boundGold==null||r?.circulatingGold==null||!r?.source){unknown++;continue}
  if(c.gold){fixed+=r.boundGold;trade+=r.circulatingGold}else if(designated===6)fixed+=r.boundGold+r.circulatingGold;
  if(t.more){if(r.chestCost==null){unknown++;continue}chestCost+=r.chestCost}
  if(!partial){for(const m of r.materials||[])if(m.qty!=null)materials.push({name:m.name,qty:m.qty,bound:m.bound});if(r.gem!=null)materials.push({name:'보석',qty:r.gem,bound:null})}
 }return {fixed,trade,unknown,materials,chestCost,eligible:true}
}

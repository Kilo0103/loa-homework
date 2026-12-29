// Curated identity/role/element/region facts and verified utility, not a DPS formula.
const make=(name,grade,element,role,region=null,utility=[],expedition=null,description='')=>({name,grade,element,role,region,utility,expedition,description});
export const COMPANIONS=[
 make('니나브','전설','뇌','dealer','엘가시아',['counter','stagger'],null,'카운터 및 무력화 상 스킬, 엘가시아 치명타 태그'),
 make('라하르트','전설','성','dealer','베른',['stagger','counter','shield'],null,'무력화 최상·카운터·보호막, 방어력 감소 및 각성기 피격 피해 증가'),
 make('에아달린','전설','성','support','베른',['heal','shield'],null,'회복·보호막·공격 지원, 베른 태그'),
 make('검은이빨','전설','암','dealer','바다',[],null,'바다 태그 단독 효과, 체력이 낮은 적 대상 각성기 특징'),
 make('다르시','전설','토','dealer','로웬',[],null,'부위 파괴·방어력 감소, 로웬 무력 태그'),
 make('아델','전설','화','dealer','베른',[],null,'각성기 후 파티 공격력 증가 효과'),
 make('아자키엘','영웅','수','support','엘가시아',[],null,'지원 역할·파티 공격력/방어력 효과 및 엘가시아 태그'),
 make('티엔','영웅','뇌','dealer','엘가시아',[],null,'치명타 시 추가 뇌속성 효과'),
 make('유즈','영웅','암','dealer','림레이크',[],null,'방어력 감소·각성 후 파티 피해 증가 효과 관측'),
 make('아르노','영웅','암','dealer','로웬',[],null,'자신의 공격력 증가 효과'),
 make('바스키아','영웅','화','dealer','로웬',[],null,'비각성기 스킬 피해 증가 효과'),
 ...[
 ['갈기파도 항구 네리아','화','attack'],['유클리드','화','research-time'],['레온하트 네리아','수','explore'],['벨루마테','수'],['칸다리아 네리아','뇌','research-cost'],['루테란 성 네리아','토'],['위대한 성 네리아','토','crit'],['슈테른 네리아','암','speed'],['키르케','암'],['칼리나리 네리아','성','research-time'],['로잘린 베디체','성','research-cost']
 ].map(([n,e,t])=>make(n,'희귀',e,'expedition',null,[],t||null)),
 ...[['하템','화','attack'],['포포','수','explore'],['키에사','수','speed'],['파파','뇌'],['코니','뇌','speed'],['욤','토','attack'],['아나벨','암','research-cost'],['기드온','성','crit']].map(([n,e,t])=>make(n,'고급',e,'expedition',null,[],t||null)),
 ...[['참크리','화','explore'],['사피아노','화','research-cost'],['페일린','수','crit'],['샐리','수','speed'],['루드벡','뇌','attack'],['토토이끼','토','research-time'],['판다푸푸','토'],['창조의 알','성','research-cost'],['나루니','암','speed'],['나비','암']].map(([n,e,t])=>make(n,'일반',e,'expedition',null,[],t||null))
];
export const GOALS={balanced:'일반 전투 · 균형',healing:'안정성 · 회복/보호막',stagger:'무력화',counter:'카운터',element:'보스 약점 속성',region:'지역 태그 조합',collection:'신규 동료 영입',exploration:'원정대 탐사',research:'원정대 연구'};
export const ELEMENTS=['화','수','뇌','토','성','암'];
export const EXPEDITION={attack:'원정대 공격력',explore:'탐사 생산량', 'research-time':'연구 시간','research-cost':'연구 비용',speed:'원정대 공격 속도',crit:'원정대 치명타'};
const id=v=>typeof v==='string'?v.trim().slice(0,80):'';
const names=v=>Array.isArray(v)?[...new Set(v.map(id).filter(Boolean))].slice(0,60):[];
export function freshSelection(){return {owned:[],offers:[],ownedConfirmed:false,offersConfirmed:false,playerRole:'unknown',goal:'balanced',element:'',team:[],custom:[],duplicates:{},levels:{}}}
export function normalizeSelection(raw){
 const s=freshSelection();if(!raw||typeof raw!=='object')return s;
 s.custom=names(raw.custom).filter(n=>!COMPANIONS.some(x=>x.name===n)).slice(0,20);
 const valid=new Set([...COMPANIONS.map(c=>c.name),...s.custom]);s.owned=names(raw.owned).filter(n=>valid.has(n));s.offers=names(raw.offers).filter(n=>valid.has(n));
 s.team=names(raw.team).filter(n=>s.owned.includes(n)).slice(0,3);
 for(const n of s.owned){const lv=raw.levels&&Object.hasOwn(raw.levels,n)?raw.levels[n]:null;if(Number.isInteger(lv)&&lv>=1&&lv<=150)Object.defineProperty(s.levels,n,{value:lv,enumerable:true,writable:true,configurable:true})}
 s.ownedConfirmed=raw.ownedConfirmed===true;s.offersConfirmed=raw.offersConfirmed===true;
 s.playerRole=['dealer','support'].includes(raw.playerRole)?raw.playerRole:'unknown';s.goal=Object.hasOwn(GOALS,raw.goal)?raw.goal:'balanced';s.element=ELEMENTS.includes(raw.element)?raw.element:'';
 for(const n of s.offers.filter(n=>s.owned.includes(n))){const val=raw.duplicates&&Object.hasOwn(raw.duplicates,n)?raw.duplicates[n]:null;if(val&&typeof val==='object'){const amount=typeof val.amount==='number'&&Number.isSafeInteger(val.amount)&&val.amount>=0?val.amount:null;Object.defineProperty(s.duplicates,n,{value:{amount,binding:val.binding==='specific'?'specific':val.binding==='shared'?'shared':'unknown',confirmed:val.confirmed===true},enumerable:true,writable:true,configurable:true})}}
 return s
}
export function catalog(s){return [...COMPANIONS,...s.custom.map(n=>make(n,'미확인',null,'unknown'))]}
function combo(pool,max=3){const out=[[]];for(let i=0;i<pool.length;i++){out.push([pool[i]]);for(let j=i+1;j<pool.length;j++){out.push([pool[i],pool[j]]);if(max>=3)for(let k=j+1;k<pool.length;k++)out.push([pool[i],pool[j],pool[k]])}}return out}
const isCombat=c=>c.role==='dealer'||c.role==='support';
const legal=team=>team.filter(x=>x.role==='support').length<=1&&team.length<=3;
function facts(team,s){
 const count=tag=>team.filter(c=>c.utility.includes(tag)).length;
 const regions={};for(const c of team)if(c.region)regions[c.region]=(regions[c.region]||0)+1;
 const matching=Object.entries(regions).filter(([k,v])=>v>=2&&k!=='바다');
 const maxRegion=Math.max(0,...matching.map(([,n])=>n));
 const support=team.some(x=>x.role==='support'),full=team.length;
 const preferredRole=s.playerRole==='support'?(support?0:1):(support?1:0);
 return {support,full,preferredRole,heal:count('heal'),shield:count('shield'),stagger:count('stagger'),counter:count('counter'),rowen:regions['로웬']||0,element:s.element?team.filter(c=>c.element===s.element).length:0,matching,maxRegion,sea:regions['바다']===1,retain:team.filter(c=>s.team.includes(c.name)).length}
}
// Lexicographic criteria only; no weighted scores, DPS/CP conversion or claims of utility completeness.
function criteria(f,s){
 const base=[f.full,f.preferredRole];
 const regional=[f.maxRegion,f.matching.length];
 switch(s.goal){
  case 'healing':return [f.full,Number(f.heal>0),Number(f.shield>0),f.preferredRole,...regional,f.retain];
  case 'stagger':return [f.full,Number(f.stagger>0),Number(f.rowen>=2),f.stagger,...regional,f.preferredRole,f.retain];
  case 'counter':return [f.full,Number(f.counter>0),f.counter,f.preferredRole,...regional,f.retain];
  case 'element':return [f.full,f.element,f.preferredRole,...regional,f.retain];
  case 'region':return [f.full,...regional,f.preferredRole,f.retain];
  default:return [...base,...regional,Number(f.heal>0),Number(f.stagger>0),Number(f.counter>0),f.retain]
 }
}
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d}return 0};
function best(pool,s,required=null){
 let result=null;
 for(const t of combo(pool.filter(isCombat)).filter(legal)){
  if(required&&!t.some(x=>x.name===required))continue;
  const f=facts(t,s),c=criteria(f,s);
  if(!result||cmp(c,result.criteria)>0)result={team:t.map(x=>x.name),facts:f,criteria:c}
 }return result
}
export function recommendSelection(input){
 const s=normalizeSelection(input),all=catalog(s),by=new Map(all.map(c=>[c.name,c]));
 if(!s.ownedConfirmed||!s.offersConfirmed||!s.offers.length)return {rows:[],reason:'보유 동료 전체 목록과 실제 선택권 후보를 확인하고 저장하세요.'};
 const combatGoal=!['collection','exploration','research'].includes(s.goal);
 if(combatGoal&&s.playerRole==='unknown')return {rows:[],reason:'본 캐릭터 역할을 확인하세요.'};
 if(s.goal==='element'&&!s.element)return {rows:[],reason:'실제 보스 약점 속성을 선택하세요.'};
 const pool=s.owned.map(n=>by.get(n)),base=best(pool,s),current=s.team.map(n=>by.get(n));
 if(current.some(c=>!isCombat(c))||!legal(current))return {rows:[],reason:'현재 팀 구성 확인: 직접 전투 동료 최대 3명, 서포터 최대 1명.'};
 const rows=s.offers.map(n=>{
  const c=by.get(n),owned=s.owned.includes(n);
  if(owned){const d=s.duplicates[n];return {name:n,companion:c,type:'duplicate',tier:'중복 · 별도 확인',reason:'이미 보유한 동료입니다. 중복 합류 요청서의 실제 각성의 비약 수량·전용/공용 여부 확인이 필요하며, 새 팀 슬롯/영입 이득으로 계산하지 않음.',duplicate:d?.confirmed&&d.amount!=null&&d.binding!=='unknown'?d:null}}
  if(c.role==='unknown')return {name:n,companion:c,type:'unknown',tier:'미확인',reason:'도감에서 확인되지 않은 실제 선택지. 역할·효과 확인 전 추천 보류.'};
  if(!combatGoal){
   const relevant=s.goal==='collection'||s.goal==='exploration'&&c.expedition==='explore'||s.goal==='research'&&['research-time','research-cost'].includes(c.expedition);
   return {name:n,companion:c,type:'recruit',rank:relevant?[1]:[0],tier:relevant?'목표 부합':'신규 영입',reason:s.goal==='collection'?'보유하지 않은 동료 신규 영입. 실제 AP/정량 효과는 확인 필요.':relevant?'원정대 '+EXPEDITION[c.expedition]+' 관련 검증 태그. 획득량·시간 절감은 미확인.':'신규 영입 및 원정대 활용 가능. 선택한 목표의 정량 효과는 미확인.'}
  }
  if(!isCombat(c))return {name:n,companion:c,type:'recruit',tier:'원정대 운영',reason:'직접 전투 파티에 참여하지 않는 등급. 탐사·연구 등 원정대에서 활용.'};
  const next=best([...pool,c],s,n),improved=next&&base&&cmp(next.criteria,base.criteria)>0;
  const f=next.facts,added=next.team.filter(x=>!s.team.includes(x)),removed=s.team.filter(x=>!next.team.includes(x));
  const reasons=[c.description||'확인된 직접 전투 역할 및 속성', '합법 팀 '+next.team.join(' · ')];
  if(f.matching.length)reasons.push('지역 태그 '+f.matching.map(([k,v])=>k+' '+v+'명').join(' / ')+' (개별 동료 효과, 팀 전체 피해 단정 금지)');
  if(f.sea)reasons.push('바다 태그 동료 1명');
  if(s.element&&f.element)reasons.push('선택한 보스 약점 '+s.element+'속성 '+f.element+'명');
  if(f.heal||f.shield)reasons.push('확인된 회복 '+f.heal+'명·보호막 '+f.shield+'명');
  if(f.stagger||f.counter)reasons.push('확인된 무력 '+f.stagger+'명·카운터 '+f.counter+'명');
  if(s.playerRole==='support'&&f.support)reasons.push('캐릭터가 서포터: 동료 서포터의 공격 지원 효과 제외, 기본 피해 상승');
  if(!improved)reasons.push('현재 보유 동료만의 비교 결과보다 목표 우선순위가 개선되지 않음');
  return {name:n,companion:c,type:'recruit',rank:next.criteria,tier:improved?'목표 개선 후보':'대안 / 동급 후보',reason:reasons.join(' · '),team:next.team,added,removed,improved}
 });
 rows.sort((a,b)=>a.rank&&b.rank?cmp(b.rank,a.rank):a.rank?-1:b.rank?1:0);
 const ranked=rows.filter(r=>r.rank&&r.rank[0]>0&&(combatGoal?r.improved:r.tier==='목표 부합'));
 const leaders=ranked.length?ranked.filter(r=>cmp(r.rank,ranked[0].rank)===0).map(r=>r.name):[];
 return {rows,leaders,base:combatGoal?base:null,current:s.team,reason:leaders.length?'선택한 목표 기준의 우선 후보 (동률 포함)':'현재 증거와 실제 선택지에서 명확한 우선 후보가 없습니다. 중복 보상·신규 영입 가치·실전 성능을 별도 확인하세요.'}
}

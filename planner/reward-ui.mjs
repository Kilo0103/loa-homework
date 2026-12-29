import {compassSlots,compassGearGrade,compassCutProgress,rewardBundle,compareActualOffers,creditOptimizerPrefs,commissionGold,forecastLedger,externalActualBundle,frontierGemForecast} from './compass-rewards.mjs';
import {buildCandidate,nextQ,qty,MATERIALS} from './efficiency-core.mjs';
import {solveCumulativeRoutes} from './growth-ranking.mjs';
const $=id=>document.getElementById(id), h=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),fmt=v=>v==null?'미확인':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:2});
const label={weapon:'무기',gauntlet:'완갑',head:'투구',chest:'상의',legs:'하의',shoulder:'견갑',gloves:'장갑',belt:'허리띠',seal:'인장',relic:'성물',necklace:'목걸이',earring:'귀걸이',ring:'반지',bracelet:'팔찌',boundGold:'캐릭터 귀속 골드',arkGridGem:'아크 그리드 젬',relicManaCore:'보구 마력핵',accessoryManaCore:'장신구 마력핵',gem:'1레벨 광휘의 보석',relicEngravingBag:'유물 각인서 랜덤 주머니',cardPack:'카드 팩',engravingManual:'각인 비법서',silver:'실링',fusion:'루멘테르 융화재료'};
const charTypes=Object.keys(label).slice(0,18), rosterTypes=['gem','relicEngravingBag','cardPack','engravingManual','silver','fusion'];
const bindings={unknown:'귀속 미확인',tradeable:'거래 가능','roster-bound':'원정대 귀속','character-bound':'캐릭터 귀속'};
const assetMap={'relic-mana-core':'보구 마력핵','accessory-mana-core':'장신구 마력핵','engraving-manual':'각인 비법서','lumenter-fusion':'루멘테르 융화재료'};
const assetLabel={...assetMap,'gem-lv1':'1레벨 광휘의 보석','relic-engraving-bag':'유물 각인서 랜덤 주머니','ark-grid-gem:heroic-random':'영웅 아크 그리드 젬 랜덤','ark-grid-gem:heroic-choice':'영웅 아크 그리드 젬 선택','ark-grid-gem:heroic-fixed-option':'옵션 고정 영웅 젬'};
const gradeLabel={rare:'희귀',heroic:'영웅',legendary:'전설',relic:'유물',ancient:'고대'};
const defaultCompass=()=>({scope:'character',settlementDate:'',q:null,lastQ:null,xp:0,blessing:false,eligible:true,gearAverage:null,accessoryAverage:null,offers:[],serial:0});
const defaultLedger=()=>({q:null,selectedCount:0,dispatchCount:0,unitCost:null,tickets:0,receivedGold:0,plannedGold:0,conditionalGold:0});
const STORE='loa-reward-comparison-v1';let saved={};try{const s=JSON.parse(localStorage.getItem(STORE)||'{}');if(s&&typeof s==='object'&&!Array.isArray(s))saved=s}catch{}
let snapshot=null,record=null,active=null,activeRoster=null;
const rosterStorageKey=()=>activeRoster===null?'__rosterCompass:manual:'+active:'__rosterCompass:'+JSON.stringify(activeRoster);
const readRosterCompass=()=>saved[rosterStorageKey()]??(activeRoster===snapshot.legacyRosterKey&&snapshot.legacyRosterKey!=null?saved.__rosterCompass:undefined);
function store(){try{if(record.compass.scope==='roster')saved[rosterStorageKey()]=record.compass;else record.charCompass=record.compass;saved[active]=record;localStorage.setItem(STORE,JSON.stringify(saved));}catch{}}
function message(id,text){$(id).textContent=text}
function selectOptions(items,labels){return items.map(x=>'<option value="'+h(x)+'">'+h(labels[x]??x)+'</option>').join('')}
function renderCompassInputs(){
 const c=record.compass;
 $('cm-scope').value=c.scope;$('cm-date').value=c.settlementDate||'';$('cm-grade').value=c.q??'';$('cm-last-q').value=c.lastQ??'';$('cm-xp').value=c.xp;$('cm-blessing').checked=c.blessing;$('cm-eligible').checked=c.eligible;
 $('cm-gear').value=c.gearAverage??'';$('cm-acc').value=c.accessoryAverage??'';$('cm-type').innerHTML=selectOptions(c.scope==='character'?charTypes:rosterTypes,label);
 $('cm-gear-fields').hidden=c.scope==='roster';$('cm-binding').innerHTML=selectOptions(Object.keys(bindings),bindings);
 showOffers();
}
function readCompass(){
 const c=record.compass;c.settlementDate=$('cm-date').value;c.q=qty($('cm-grade').value);c.lastQ=qty($('cm-last-q').value);c.xp=qty($('cm-xp').value)??0;c.blessing=$('cm-blessing').checked;c.eligible=$('cm-eligible').checked;c.gearAverage=qty($('cm-gear').value);c.accessoryAverage=qty($('cm-acc').value);return c;
}
function context(){const c=record.compass;return {scope:c.scope,owner:active,q:c.q,gearAverage:c.gearAverage,accessoryAverage:c.accessoryAverage};}
function bundleText(v){
 const s=[];
 for(const [k,n] of Object.entries(v.boundGold||{}))if(n)s.push('귀속 골드 '+fmt(n)+' G'+(k===active?'':' (다른 캐릭터)'));
 if(v.circulatingGold)s.push('유통 골드 '+fmt(v.circulatingGold)+' G');
 if(v.silver)s.push('실링 '+fmt(v.silver));
 for(const a of v.items||[])s.push((assetLabel[a.asset]||a.asset)+' '+fmt(a.quantity)+'개 · '+(bindings[a.binding]||'귀속 미확인'));
 for(const a of v.gear||[])s.push((gradeLabel[a.grade]||'미확인')+' '+(label[a.slot]||a.slot)+' '+fmt(a.quantity)+'개 · '+fmt(a.baseLevel)+' (기본 레벨)'+(a.specialVariantProbability?' · 특수 고대 여부 확인':''));
 for(const a of v.unresolved||[])if(!v.items.some(x=>x.asset===a.asset))s.push((label[a.asset]||a.asset)+' · '+a.reason);
 return s.length?s.map(x=>'<span>'+h(x)+'</span>').join(''):'<span>확정 재화 없음</span>';
}
function showOffers(){
 const c=record.compass;const q=nextQ(c.lastQ);
 const last=q.known?'입력한 지난주 Q '+fmt(c.lastQ)+' → 관측 기준 '+q.tier+'단계'+(c.q!=null&&c.q!==q.tier?' · 실제 보상 단계 입력과 다름 (사용자가 게임에서 확인한 단계만 보상 비교에 사용)':''):'지난주 마지막 보상 Q 미입력 · 현재 P/Q로 자동 추정하지 않음';
 const recordGear=c.scope==='character'?['장비','장신구'].map((label,i)=>{const v=i?c.accessoryAverage:c.gearAverage,g=compassGearGrade(v);return label+' 최고 기록 '+fmt(v)+' · '+(g.known?gradeLabel[g.grade]+(g.specialVariantProbability?' (특수 고대 가능)':''):'등급 미확인')}).join(' / '):'원정대 보상 Q는 지난주 접속 캐릭터의 최고 기록';
 message('cm-record-check',last+' · '+recordGear);
 try{
 const slots=compassSlots(c);message('cm-meta',slots.eligible?'기본 '+slots.baseSlots+'칸 / 선택지 '+slots.slots+'칸 / 최대 '+slots.picks+'개 선택 · 입력 '+c.offers.length+'칸'+(slots.needsConfirmation?' · 축복만 적용된 상태는 게임 확인':''):'현재 나침반 대상 아님');
 $('cm-offers').innerHTML=c.offers.length?c.offers.map(o=>{
  let desc='';try{desc='<div class="result-stats">'+bundleText(rewardBundle(o,context()))+'</div>'}catch(e){desc='<small class="bad">'+h(e.message)+'</small>'}
  return '<article class="result-row"><div class="rowline"><h3>'+h(label[o.type])+' · '+(o.tier==='special'?'스페셜':'노말')+'</h3><button type="button" data-remove-offer="'+h(o.id)+'" class="small">삭제</button></div>'+desc+'</article>';
 }).join(''):'<p class="notice">정산 후 실제 표시된 보상만 등록하세요. 입력된 재고는 자동 변경되지 않습니다.</p>';
 }catch(e){message('cm-meta',e.message)}
 $('cm-result').innerHTML='';
}
function routeContext(){const {base,settings,prefs,actions}=snapshot;let mode=settings.targetMode||'max',target=settings.target;
 if(mode==='q')target=nextQ(base.q).next;
 return {base,mode,target,prefs,actions:actions.map(a=>buildCandidate(a,base)).filter(x=>x.ok).map(x=>x.action)};
}
function evalBundle(bundle){
 const r=routeContext();
 if(!Number.isFinite(r.base.p)||r.base.p<=0)return {error:'성장 탭의 현재 전투력 입력 필요',pending:bundle.unresolved||[]};
 if(r.mode!=='max'&&r.target==null)return {error:'성장 탭의 목표 전투력 또는 다음 보상 전투력 확인 필요',pending:bundle.unresolved||[]};
 if(Object.values(bundle.boundGold||{}).some(n=>n>0)&&!r.prefs.boundEntered)return {error:'성장 탭에 현재 캐릭터 귀속 골드 잔액을 먼저 입력하세요. 0도 명시해야 합니다.',pending:bundle.unresolved||[]};
 const x=creditOptimizerPrefs(r.prefs,bundle,{charId:active,assetMap});
 // Do not convert gem / unknown gear actual drop into speculative P.
 const result=solveCumulativeRoutes(r.base,x.prefs,r.actions,{mode:r.mode,target:r.target,maxStates:1200,maxDepth:8});
 if(result.error)return {error:result.error,pending:x.pending};
 const paths=result.routes||[],path=paths[0];
 return {result,paths,feasible:paths.length>0,requiredCirculating:path?.g,requiredBound:path?.b,credited:x.credited,pending:x.pending,mode:r.mode,nActions:r.actions.length};
}
function evaluationText(e){
 if(!e)return '<p class="notice">성장 엔진 비교 없음.</p>';
 if(e.error)return '<p class="notice">'+h(e.error)+'</p>';
 const pending=e.pending?.length||0;
 let out='<p class="task-meta">확인된 성장 후보 '+fmt(e.nActions)+'개 · '+(pending?'미반영 항목 '+pending+'건: 아래 결과는 확인된 자산만 적용한 하한':'등록 자산만 적용한 비교')+(e.result.truncated?' · 탐색 한도 도달':'')+'</p>';
 if(!e.nActions)out+='<p class="notice">성장 탭에서 비용 및 증가량이 확인된 행동을 등록해야 선택이 의미 있어집니다.</p>';
 if(e.mode==='max')out+='<p>등록 후보 범위 최대 P <b>'+fmt(e.result.maxVerifiedP)+'</b></p>';
 else out+=e.feasible?'<p>입력된 후보 범위 안에서 목표 달성 가능</p>':'<p class="notice">확인된 후보에서 목표 경로 없음</p>';
 if(e.paths.length)out+='<div class="result-list">'+e.paths.slice(0,5).map(p=>'<div class="result-row"><b>'+fmt(p.p)+' P · Q '+fmt(p.q)+'</b><p>'+h(p.path.map(id=>snapshot.actions.find(x=>x.id===id)?.name||id).join(' → ')||'현재 상태')+'</p><div class="result-stats"><span>유통 소모 '+fmt(p.g)+' G</span><span>귀속 소모 '+fmt(p.b)+' G</span><span>유통 보충 '+fmt(p.topup)+' G</span></div></div>').join('')+'</div>';
 if(pending)out+='<details><summary>미반영 항목 상세</summary><ul>'+e.pending.map(a=>'<li>'+h(assetLabel[a.asset]||label[a.slot]||a.asset||a.slot||'자산')+' · '+h(a.reason)+'</li>').join('')+'</ul></details>';
 return out;
}
function compare(){
 const c=readCompass();store();
 try{
  if(!c.settlementDate)throw Error('정산 일자를 입력하세요. 다른 주차 선택지와 섞이지 않게 확인합니다.');
  const r=compareActualOffers({context:context(),offers:c.offers,xp:c.xp,blessing:c.blessing,eligible:c.eligible,evaluate:(_,v)=>evalBundle(v)});
  const baseline=evalBundle({boundGold:{},circulatingGold:0,silver:0,materials:{},gear:[],items:[],unresolved:[]});
  let out='<article class="result-row"><h3>현재 자산만 (비교 기준)</h3>'+evaluationText(baseline)+'</article>';
  if(!r.complete)out+='<p class="notice">입력되지 않은 선택지 '+r.missingOffers+'칸이 있습니다. 모든 가능성을 비교한 결과가 아닙니다.</p>';
  if(!r.candidates.length)out+='<p class="notice">실제 나타난 선택지를 먼저 등록하세요.</p>';
  // Across all routes, show complete confirmed candidates only; not a scalar score.
  const all=r.candidates.flatMap(c=>!c.unresolved&&!c.evaluation?.pending?.length&&!c.evaluation?.error&&c.evaluation?.nActions?c.evaluation.paths.map(p=>({c,p})):[]);
  const mode=routeContext().mode;
  function dom(a,b){const ks=[...new Set([...Object.keys(a.p.used||{}),...Object.keys(b.p.used||{})])];const aa=[...(mode==='max'?[-a.p.p]:[]),a.p.g,a.p.b,a.p.topup,...ks.map(k=>a.p.used?.[k]||0)],bb=[...(mode==='max'?[-b.p.p]:[]),b.p.g,b.p.b,b.p.topup,...ks.map(k=>b.p.used?.[k]||0)];return aa.every((x,i)=>x<=bb[i])&&aa.some((x,i)=>x<bb[i]);}
  const frontier=new Set(all.filter(b=>!all.some(a=>a!==b&&dom(a,b))).map(a=>a.c));
  out+=r.candidates.map(c=>'<article class="result-row"><h3>'+h(c.optionIds.map(id=>{const x=record.compass.offers.find(o=>o.id===id);return label[x.type]+' '+(x.tier==='special'?'스페셜':'노말')}).join(' + '))+'</h3><div class="result-stats">'+bundleText(c.bundle)+'</div>'+(r.complete&&frontier.has(c)?'<p class="good">확인된 비용·목표 비교에서 비지배 선택지 (단일 순위 아님)</p>':'')+evaluationText(c.evaluation)+'</article>').join('');
  $('cm-result').innerHTML=out;
 }catch(e){message('cm-result','입력 확인: '+e.message)}
}
function renderLedger(){
 const d=record.ledger;for(const[k,id]of Object.entries({q:'dl-grade',selectedCount:'dl-count',dispatchCount:'dl-dispatch',unitCost:'dl-cost',tickets:'dl-tickets',receivedGold:'dl-received',plannedGold:'dl-planned',conditionalGold:'dl-conditional'}))$(id).value=d[k]??'';
 message('dl-result','아래 계산 버튼으로 주간 수입 예상 및 예비비를 합산합니다.');
}
function ledger(){
 const d=record.ledger;for(const[k,id]of Object.entries({q:'dl-grade',selectedCount:'dl-count',dispatchCount:'dl-dispatch',unitCost:'dl-cost',tickets:'dl-tickets',receivedGold:'dl-received',plannedGold:'dl-planned',conditionalGold:'dl-conditional'}))d[k]=qty($(id).value);store();
 try{
  let selected=d.selectedCount||0,dispatch=d.dispatchCount||0,tickets=d.tickets||0;
  if(!Number.isInteger(selected)||!Number.isInteger(dispatch)||!Number.isInteger(tickets)||selected>49||dispatch>49)throw Error('주간 횟수 0~49 정수 확인 (기본 35회 + 서비스 추가 포함)');
  const events=[];
  // Planned income never reduces conservative weekly reserve. Actual receipts already included in entered current balance are not double counted.
  if(selected)events.push({type:'boundIncome',plan:true,amount:commissionGold(d.q,selected)});
  if(d.plannedGold)events.push({type:'boundIncome',plan:true,amount:d.plannedGold});
  if(d.conditionalGold)events.push({type:'boundIncome',amount:d.conditionalGold});
  for(let i=0;i<dispatch;i++)events.push({type:'dispatch',ticket:i<tickets,cost:d.unitCost});
  const l=forecastLedger({characterId:active,openingBound:snapshot.prefs.boundEntered?snapshot.prefs.bound:0,events});
  $('dl-result').innerHTML='<div class="result-stats"><span>추가 예정 귀속 수입 '+fmt(l.plannedGross)+' G</span><span>입력한 조건부 (합산 제외) '+fmt(l.conditionalGross)+' G</span><span>실제 수령 참고 '+fmt(d.receivedGold||0)+' G</span><span>확인된 파견 비용 '+fmt(l.plannedCost)+' G</span><span>예비비 '+fmt(l.reserve.knownMinimumOpeningReserve)+' G'+(l.unknownCosts?' + 미확인 '+l.unknownCosts+'회':'')+'</span><span>현재 잔액 기준 성장 가능 '+(snapshot.prefs.boundEntered?fmt(l.reserve.safeToSpendNow):'잔액 미입력')+' G</span><span>예상 순수입(미확정 비용 제외) '+fmt(l.plannedNet)+' G</span></div><p>실제 골드 의뢰를 선택할 예정인 횟수만 입력. 수령한 골드는 현재 잔액과 중복 가산하지 않습니다. 5회 원정대 직접 완료 후 파견 가능합니다. 성장 탭 설정은 자동 변경되지 않습니다.</p>';
 }catch(e){message('dl-result','입력 확인: '+e.message)}
}
function external(prefix){
 try{
 const cost=qty($(prefix+'-cost').value)||0;
 if(cost>0){message(prefix+'-result','유료 보상은 실제 결제 유형·비용을 성장 행동으로 별도 등록한 뒤 비교하세요. 이 화면의 무료 보상 비교에는 포함하지 않습니다.');return;}
 if(!$(prefix+'-free').checked){message(prefix+'-result','실제로 무료 선택인지 확인 체크 후 비교하세요.');return;}
 const values=[['boundGold','bound'],['circulatingGold','trade'],['silver','silver']].map(([k,id])=>[k,qty($(prefix+'-'+id).value)||0]);
 const items=[];const key=$(prefix+'-material').value,n=qty($(prefix+'-qty').value)||0;if(key&&n)items.push({asset:key,quantity:n,binding:$(prefix+'-binding').value,owner:active});
 const {bundle}=externalActualBundle({id:prefix,characterId:active,source:'사용자 인게임 확인',items,...Object.fromEntries(values)});
 $(prefix+'-result').innerHTML='<article class="result-row"><div class="result-stats">'+bundleText(bundle)+'</div>'+evaluationText(evalBundle(bundle))+'</article>';
 }catch(e){message(prefix+'-result','입력 확인: '+e.message)}
}

function gemForecast(){
 const f=record.frontierStage=qty($('wk-frontier').value);store();
 const current=frontierGemForecast([f]);
 const ids=snapshot.characterIds||[active];
 const result=frontierGemForecast(ids.map(id=>id===active?f:saved[id]?.frontierStage??snapshot.frontierByCharacter?.[id]??null));
 $('wk-gems').innerHTML='<div class="result-stats"><span>선택 캐릭터 '+fmt(current.unknown?null:current.units)+'개</span><span>같은 서버 확인된 단계 합계 '+fmt(result.units)+'개</span><span>미입력 '+fmt(result.unknown)+'캐릭터</span></div><p>1레벨 광휘 보석 기준 · 가디언 프론티어에서 해당 주 최고 완료 단계 한 종, 점검 우편 수령 예정. 황금 나침반/월드 보스/기타 확률 보상은 여기에 미포함. 거래 가능 여부를 실제 수령 시 확인하고 재고에 반영하세요.</p>';
}
function setup(){
 $('wk-gem-calc').onclick=gemForecast;
 $('cm-scope').onchange=()=>{const old=record.compass.scope,newScope=$('cm-scope').value;if(old===newScope)return;readCompass();if(old==='character')record.charCompass=record.compass;else saved[rosterStorageKey()]=record.compass;record.compass={...defaultCompass(),...(newScope==='character'?record.charCompass:readRosterCompass()),scope:newScope};store();renderCompassInputs()};
  $('cm-date').onchange=()=>{const old=record.compass.settlementDate||'',newDate=$('cm-date').value;if(record.compass.offers.length&&old&&newDate!==old){if(!confirm('정산 일자를 변경하면 현재 선택지 목록을 비웁니다. 진행할까요?')){$('cm-date').value=old;return;}record.compass.offers=[];}readCompass();store();showOffers()};
 for(const id of ['cm-grade','cm-last-q','cm-xp','cm-blessing','cm-eligible','cm-gear','cm-acc'])$(id).onchange=()=>{readCompass();store();showOffers()};
 $('cm-add').onclick=()=>{try{
 const c=readCompass(),meta=compassSlots(c),type=$('cm-type').value,tier=$('cm-tier').value;
 if(c.offers.length>=meta.slots)throw Error('활성화된 보상 슬롯을 초과합니다.');
 if(c.offers.some(o=>o.type===type&&o.tier===tier))throw Error('같은 등급에서 동일 보상 유형은 중복되지 않습니다.');
 const o={id:'offer-'+(++c.serial),type,tier,binding:$('cm-binding').value,unpolishedConfirmed:$('cm-gear-verified').checked};
 rewardBundle(o,context());c.offers.push(o);store();showOffers();
 }catch(e){message('cm-meta','입력 확인: '+e.message)}};
 $('cm-offers').onclick=e=>{const b=e.target.closest('[data-remove-offer]');if(!b)return;record.compass.offers=record.compass.offers.filter(x=>x.id!==b.dataset.removeOffer);store();showOffers()};
 $('cm-compare').onclick=compare;
 $('cm-clear').onclick=()=>{if(!confirm('현재 선택된 범위에 등록한 나침반 선택지만 삭제하시겠습니까?'))return;record.compass.offers=[];store();showOffers()};
 $('dl-calculate').onclick=ledger;
 for(const p of ['hell','naraka']){
  $(p+'-material').innerHTML='<option value="">없음</option>'+selectOptions(Object.keys(assetMap),assetLabel);
  $(p+'-binding').innerHTML=selectOptions(Object.keys(bindings),bindings);$(p+'-compare').onclick=()=>external(p);
 }
}
function showCurrentCuts(s){
 const a=s.currentAverages||{},nodes=[['장비',a.gearAverage],['장신구',a.accessoryAverage]];
 $('cm-current-cuts').innerHTML=nodes.map(([label,v])=>{const g=compassCutProgress(v);
 if(!g.known)return '<article class="result-row"><h3>'+label+'</h3><p>현재 평균 미확인 · 공식 캐릭터 조회 필요</p></article>';
 const now=g.current.known?gradeLabel[g.current.grade]+(g.current.specialVariantProbability?' · 특수 고대 가능':''):'공개 등급표 미만';
 const next=g.next===null?'공개 최고 구간':g.next>=1825?'1825 특수 고대 확률 구간':fmt(g.next)+' '+gradeLabel[g.nextGrade.grade];
 return '<article class="result-row"><h3>'+label+' · '+fmt(g.average)+'</h3><p>현재 평균 기준 '+h(now)+' → '+h(next)+'</p>'+(g.next===null?'':'<div class="result-stats"><span>8부위 총 IL +'+fmt(g.sumGap)+'</span><span>연마 +5 기준 '+fmt(g.stepEquivalents)+'단계 상당 (이론)</span></div>')+'</article>'
 }).join('')
}
export function updateRewardUI(s){
 snapshot=s;showCurrentCuts(s);
 if(active!==s.current||activeRoster!==(s.rosterKey??null)||!record){
  active=s.current;activeRoster=s.rosterKey??null;
  const found=saved[active]||{};record={...found,compass:{...defaultCompass(),...(found.compass?.scope==='roster'?{...readRosterCompass(),scope:'roster'}:found.compass||{})},ledger:{...defaultLedger(),...(found.ledger||{})}};
  if(!Array.isArray(record.compass.offers))record.compass.offers=[];
  renderCompassInputs();renderLedger();$('wk-frontier').value=record.frontierStage??s.frontierByCharacter?.[active]??'';message('wk-gems',record.frontierStage==null&&s.frontierByCharacter?.[active]!=null?'같은 서버 숙제판에 등록한 단계를 초기 표시했습니다. 실제 최고 완료 단계와 다르면 수정하세요.':'최고 완료 단계를 입력하세요.');for(const p of ['hell','naraka'])message(p+'-result','');
 }else {
  // Preserve input state; invalidate previous plan results when the underlying simulator changes.
  $('cm-result').innerHTML=''; message('dl-result','성장 설정이 변경되었습니다. 다시 계산하세요.');
  for(const p of ['hell','naraka'])message(p+'-result','성장 설정 변경 · 다시 비교하세요.');
 }
}
setup();

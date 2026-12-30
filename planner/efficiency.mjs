import {lookupMode,lookupErrorMessage} from './lookup-api.mjs';
import {fetchArmory,generateGrowth,asSolverRaw,engravingRelativePreview} from './growth-generator.mjs';
import {updateRewardUI} from './reward-ui.mjs';
import {KEY,fresh,normalize,goldPlanConflict,serverKey,serverLabel,serverEnabled,serverCharacters,serverGroups,activeCharacters,resourcesFor} from './state.mjs';
import {MATERIALS,Q_CUTS,emptyInventory,qty,nextQ,buildCandidate,singleAnalysis,solve,projectedRoutes} from './efficiency-core.mjs';
import {rankGrowth,materialCatalog,buildCumulativeEngravingRaw,solveCumulativeRoutes} from './growth-ranking.mjs';
import {CATEGORIES,builtDisplay,rankingMarkup,routeMarkup} from './efficiency-table.mjs';
const $=id=>document.getElementById(id),h=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),fmt=v=>v==null?'미확인':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:2}),num=id=>qty($(id).value),checked=id=>$(id).checked;
const STORE='loa-efficiency-v1',cuid=()=>crypto.randomUUID?.()||Math.random().toString(36).slice(2);
let board=fresh();try{const s=localStorage.getItem(KEY);if(s)board=normalize(JSON.parse(s))}catch{}
const active=activeCharacters(board),currentRoster=id=>active.find(c=>c.id===id),scopeFor=(id,knownServer='')=>currentRoster(id)&&(!knownServer||knownServer===serverKey(currentRoster(id)))?serverKey(currentRoster(id)):null;
let all={version:1,selected:'manual',records:{}};try{const s=JSON.parse(localStorage.getItem(STORE)||'null');if(s?.version===1&&s.records&&typeof s.records==='object')all=s}catch{}
const defaults=id=>{const scope=scopeFor(id),r=scope===null?{prefs:fresh().prefs,assets:{}}:resourcesFor(board,scope),p=r.prefs;return {base:{name:'',job:'',server:'',level:null,p:null,q:null,orb:null},settings:{tradeBudget:p.circulatingCap??null,bound:null,topupOn:p.topUp===true,topupCap:p.topUpCap??0,reserveOn:p.instantReserveEnabled===true,reserve:p.instantReserve||0,tickets:r.assets['즉시 완료권']||0,instantCount:0,instantCost:null,weeklyOn:p.weeklyIncomeEnabled===true,manualIncome:p.weeklyIncome||0,forecastMaterialOn:p.forecastMaterialsEnabled===true,targetMode:'max',target:null},materials:{...emptyInventory(),...Object.fromEntries(MATERIALS.filter(k=>Object.hasOwn(r.assets,k)).map(k=>[k,qty(r.assets[k])??0]))},prices:{},actions:[]}};
const requestedCharacter=new URLSearchParams(location.search).get('character'),linkedCharacter=active.some(c=>c.id===requestedCharacter)?requestedCharacter:null;let linkedPending=!!linkedCharacter;
let current=linkedCharacter||(all.selected==='manual'||active.some(c=>c.id===all.selected)?all.selected:'manual'),rec;const baseKeys=['name','job','level','p','q','orb'];
function newRecord(id){const r=defaults(id),c=currentRoster(id);if(c)r.base={...r.base,name:c.name,job:c.job,server:serverKey(c),level:c.level,p:c.power,q:c.rewardPower};return r}
function validRecord(x,id){const r=newRecord(id);if(!x||typeof x!=='object')return r;r.base={...r.base,...(x.base||{})};r.settings={...r.settings,...(x.settings||{})};r.materials={...r.materials,...(x.materials||{})};r.prices=Object.fromEntries(Object.entries(x.prices&&typeof x.prices==='object'?x.prices:{}).filter(([k,v])=>validMaterialName(k)&&qty(v)!==null).slice(0,128).map(([k,v])=>[k,qty(v)]));r.actions=Array.isArray(x.actions)?x.actions.filter(a=>a&&typeof a.id==='string').slice(0,40):[];return r}
function save(){try{all.records[current]=rec;all.selected=current;localStorage.setItem(STORE,JSON.stringify(all));return true}catch{toast('저장 실패 · 브라우저 저장공간을 확인하세요');return false}}
const sessions=new Map();let inspected=null,autoRanking=[],autoMaterials=[],routeExtras=[],rankFilter='all',routeChoiceKey=null,lastRoutes=[],materialSignature='';const openRankRows=new Set();
let timer;function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3200)}
function showWorkspace(open,manual=false){
 document.body.dataset.view=open?'results':'landing';$('eff-workspace').hidden=!open;const slot=open?$('header-search-slot'):$('landing-search-slot');slot.appendChild($('lookup-form'));$('header-search-slot').hidden=!open;
 if(manual){$('profile-edit').open=true;requestAnimationFrame(()=>$('p').focus())}
}
function hasProfile(){return !!rec.base.name&&rec.base.p!==null&&rec.base.p!==''&&Number.isFinite(Number(rec.base.p))}
function renderProfile(){
 $('profile-title').textContent=rec.base.name||'직접 계산';
 $('profile-meta').textContent=rec.base.job||'직업 미입력';
 const c=currentRoster(current);$('profile-meta').textContent+=(rec.base.server||c?' · '+serverLabel(rec.base.server||serverKey(c)):'')+(!c&&rec.base.server&&!serverEnabled(board,rec.base.server)?' · 꺼진 서버 · 숙제판 수급 제외':c&&rec.base.server!==serverKey(c)&&rec.base.server?' · 숙제판 서버 확인 필요 · 수급 제외':'');
 $('profile-p').textContent=fmt(rec.base.p);$('profile-q').textContent=fmt(rec.base.q);$('profile-level').textContent=fmt(rec.base.level);
}
function loadRecordFields(){const s=rec.settings;renderMaterialInputs(true);
 $('target-mode').value=s.targetMode||'max';$('target').value=s.target??'';$('trade').value=s.tradeBudget??'';$('bound').value=s.bound??'';$('topup-on').checked=s.topupOn===true;$('topup-cap').value=s.topupCap??0;$('reserve-on').checked=s.reserveOn===true;$('reserve').value=s.reserve??0;$('tickets').value=s.tickets??0;$('instant-count').value=s.instantCount??0;$('instant-cost').value=s.instantCost??'';$('weekly-on').checked=s.weeklyOn===true;$('manual-income').value=s.manualIncome??0;$('forecast-material-on').checked=s.forecastMaterialOn===true;
 for(const input of $('holdings').querySelectorAll('[data-material]'))input.value=rec.materials[input.dataset.material]??0;
 for(const input of $('holdings').querySelectorAll('[data-unit-price]'))input.value=rec.prices[input.dataset.unitPrice]??'';
}
function loadRecord(id){
 rec=validRecord(all.records[id],id);routeChoiceKey=null;rankFilter='all';openRankRows.clear();autoRanking=[];autoMaterials=[];routeExtras=[];
 const linked=linkedPending&&id===linkedCharacter,c=linked?currentRoster(id):null;
 if(c){const same=rec.base.name===c.name&&rec.base.p===c.power&&rec.base.server===serverKey(c);rec.base={...rec.base,name:c.name,job:c.job,server:serverKey(c),level:c.level,p:c.power,q:c.rewardPower,orb:same?rec.base.orb:null};linkedPending=false;save()}
 loadFields();loadRecordFields();render();showWorkspace(!!linked||hasProfile()&&Object.hasOwn(all.records,id))
}
function capture(){
 if(rec.base.name!==$('name').value.trim()&&current==='manual')rec.base.server='';
 for(const k of baseKeys)rec.base[k]=['name','job'].includes(k)?$(k).value.trim():num(k);
 rec.settings={targetMode:$('target-mode').value,target:num('target'),tradeBudget:num('trade'),bound:num('bound'),topupOn:checked('topup-on'),topupCap:num('topup-cap')??0,reserveOn:checked('reserve-on'),reserve:num('reserve')??0,tickets:num('tickets')??0,instantCount:num('instant-count')??0,instantCost:num('instant-cost'),weeklyOn:checked('weekly-on'),manualIncome:num('manual-income')??0,forecastMaterialOn:checked('forecast-material-on')};
 for(const input of $('holdings').querySelectorAll('[data-material]'))rec.materials[input.dataset.material]=qty(input.value)??0;
 rec.prices=Object.fromEntries([...$('holdings').querySelectorAll('[data-unit-price]')].map(input=>[input.dataset.unitPrice,qty(input.value)]).filter(([,v])=>v!==null));
}
function prefs(){const s=rec.settings;return {tradeBudget:s.tradeBudget,boundEntered:s.bound!==null,bound:s.bound??0,topupOn:s.topupOn,topupCap:s.topupCap,reserveOn:s.reserveOn,reserve:Math.max(s.reserve,s.reserveOn&&s.instantCount>s.tickets&&s.instantCost==null?(s.bound??0):s.instantCost==null?0:Math.max(0,s.instantCount-s.tickets)*s.instantCost),materials:rec.materials}}
const columns=(s)=>'<div class="result-stats"><span>유통 '+fmt(s.g)+' G</span><span>귀속 '+fmt(s.b)+' G</span><span>유통 보충 '+fmt(s.topup)+' G</span>'+Object.entries(s.used||{}).filter(([,v])=>v>0).map(([k,v])=>'<span>'+h(k)+' '+fmt(v)+'</span>').join('')+'</div>';
function renderQ(){
 const q=nextQ(rec.base.q);$('q-status').textContent=q.known?'보상 Q '+fmt(rec.base.q)+' · '+q.tier+'단계'+(q.next==null?' (최고 단계)':' · 다음 컷 '+fmt(q.next)+'까지 '+fmt(q.next-rec.base.q)+' 필요')+' · 공개 인게임 기반 컷, 게임에서 최종 확인':'보상 Q 미입력: 표시 전투력(P)과 다릅니다. 게임 캐릭터 정보의 보상 전투력 값을 직접 입력하세요.';
 $('target-field').hidden=rec.settings.targetMode!=='p';$('q-cut-strip').innerHTML=Q_CUTS.map((cut,i)=>'<span '+(q.known&&q.tier===i+1?'aria-current="true"':'')+'><b>'+(i+1)+'단계</b><strong>'+fmt(cut)+'+</strong></span>').join('');
}
function renderForecast(){
 const s=rec.settings,p=projectedRoutes(board,scopeFor(current,rec.base.server)===null?'':current);
 const e=$('forecast');e.hidden=!s.weeklyOn&&!s.forecastMaterialOn&&!s.reserveOn;
 if(e.hidden)return;
 let lines=[];
 if(s.reserveOn)lines.push('즉시 파견 귀속 예비비 '+fmt(prefs().reserve)+' G · '+(s.instantCount>s.tickets&&s.instantCost==null?'파견 예정 비용 미입력: 수동 예비비를 확인하세요.':'계산된 비용과 수동 예비비 중 큰 값 적용'));
 const character=currentRoster(current);
 if(s.weeklyOn&&character&&goldPlanConflict(board,character))lines.push('골드 지정 한도 초과 · 충돌한 레이드는 주간 확정 수입에서 제외했습니다.');
 if(s.weeklyOn&&!p.eligible)lines.push('활성 원정대 캐릭터를 선택해야 숙제판 수급 전망을 반영합니다.');
 if(s.weeklyOn&&p.eligible)lines.push('현재 예산에는 미포함 · 숙제판의 이번 주 미완료 전체 레이드 예상 귀속 '+fmt(p.fixed)+' G / 유통 '+fmt(p.trade||0)+' G'+(p.unknown?' · '+p.unknown+'건 산정 불가':'')+' · 추가 입력 '+fmt(s.manualIncome)+' G. 실제 수령 전 예상치. 더보기 비용 별도 '+fmt(p.chestCost||0)+' G (실제 차감 재화 미확인).');
 if(s.forecastMaterialOn)lines.push('미래 재료/보석: '+(p.materials.length?p.materials.map(m=>h(m.name)+' '+fmt(m.qty)).join(' · '):'입력 자료 없음')+' · 수령·사용처 확인 후 보유량에 반영하세요.');
 e.innerHTML=lines.join('<br>');
}
function validMaterialName(k){return typeof k==='string'&&k.length>0&&k.length<=100&&!['__proto__','constructor','prototype','귀속 골드','유통 골드','즉시 완료권'].includes(k)}
function renderMaterialInputs(force=false){
 const found=autoMaterials.map(m=>m.name);
 const keys=[...new Set([...MATERIALS,...found,...Object.keys(rec?.materials||{}),...Object.keys(rec?.prices||{}),...(rec?.actions||[]).map(a=>a.material)])].filter(validMaterialName).slice(0,128);
 const signature=keys.join('|');if(!force&&signature===materialSignature)return;materialSignature=signature;
 $('holdings').innerHTML='<div class="material-heading"><span>재료</span><span>보유량</span><span>개당 G</span></div>'+keys.map(k=>'<div class="material-line"><span>'+h(k)+'</span><input type="number" min="0" step="1" value="'+h(rec?.materials?.[k]??0)+'" inputmode="numeric" aria-label="'+h(k)+' 보유량" data-material="'+h(k)+'">'+(['각인 비법서','실링'].includes(k)||k.startsWith('미연마')||autoMaterials.find(m=>m.name===k)?.priceEditable===false?'<span class="no-price">—</span>':'<input type="number" min="0" step=".01" value="'+h(rec?.prices?.[k]??'')+'" placeholder="미확인" inputmode="decimal" aria-label="'+h(k)+' 개당 유통가" data-unit-price="'+h(k)+'">')+'</div>').join('');
 const chosen=$('material').value;$('material').innerHTML='<option value="">없음</option>'+keys.filter(k=>!['실링','각인 비법서'].includes(k)).map(k=>'<option value="'+h(k)+'">'+h(k)+'</option>').join('');if(keys.includes(chosen))$('material').value=chosen;
}
function renderDashboardContext(){
 const c=currentRoster(current),scope=scopeFor(current,rec.base.server),box=$('dashboard-context');
 if(!c||scope===null){box.innerHTML='<h3>개별 캐릭터 계산</h3><p class="task-meta">같은 서버 숙제판과 연결된 캐릭터를 선택하면 실제 숙제 계획·수급·자산을 반영합니다. 개별 조회의 자산은 공유하지 않습니다.</p><a href="./">숙제 현황판</a>';return}
 const daily=c.daily.filter(t=>t.active),weekly=c.weekly.filter(t=>t.active),progress=items=>items.reduce((a,t)=>a+t.done,0)+'/'+items.reduce((a,t)=>a+t.target,0);
 const info=projectedRoutes(board,current);
 box.innerHTML='<div class="rowline"><h3>숙제 현황판 조건 반영</h3><span class="chip">'+h(serverLabel(scope))+'</span></div><b>'+h(c.name)+'</b><p class="task-meta">일일 '+h(progress(daily))+' · 주간 '+h(progress(weekly))+' · '+(info.eligible?'실제 콘텐츠 기준 수급 전망':'콘텐츠 개방 조건 확인 필요')+'</p><details><summary>현재 등록된 실제 숙제</summary><ul>'+[...daily,...weekly].map(t=>'<li>'+h(t.name)+' · '+t.done+'/'+t.target+'</li>').join('')+'</ul></details><a href="./?character='+encodeURIComponent(c.id)+'">이 캐릭터 숙제판 열기</a><small>현황판에 수동 입력한 자산은 최초 계산에 반영합니다. 이후 재료값 가져오기로 갱신하며 원본 기록을 차감하지 않습니다.</small>';
}
function withCommonPrice(raw){
 const price=qty(rec.prices?.[raw.material]);
 if(!raw.required&&raw.material&&qty(raw.amount)>0&&qty(raw.unitPrice)===null&&price!==null)return {...raw,unitPrice:String(price),commonPrice:true};
 return raw
}
function renderProjected(route){
 const p=route?.p,base=rec.base.p,dp=typeof p==='number'&&Number.isFinite(p)&&typeof base==='number'?p-base:null;
 $('profile-projected').textContent=dp===null?'—':fmt(p);
 $('profile-delta').textContent=dp===null?'—':(dp>=0?'+':'')+fmt(dp)+' P';
 $('profile-delta-percent').textContent=dp===null||!(base>0)?'':(dp>=0?'+':'')+fmt(dp/base*100)+'%';
}
function render(){
 renderProfile();renderQ();renderForecast();renderDashboardContext();const auto=renderAuto();renderMaterialInputs();const p=prefs(),raws=[...rec.actions,...auto].map(withCommonPrice),
 built=raws.map(raw=>{const b=buildCandidate(raw,rec.base);return {raw,b,r:b.ok?singleAnalysis(rec.base,p,b.action):{ok:false}}});
 const rankRows=built.map(item=>builtDisplay(item,rec.base,p,rec.prices)),autoKeys=new Set(auto.map(raw=>raw.id.replace(/^auto:/,'')));
 rankRows.push(...autoRanking.filter(row=>!autoKeys.has(row.id)));
 $('rank-filters').innerHTML=CATEGORIES.map(([id,label])=>'<button type="button" data-rank-filter="'+id+'" aria-pressed="'+(rankFilter===id)+'">'+label+'</button>').join('');
 const wasOpen=$('action-results').querySelector('[data-unranked]')?.open;
 const ranking=rankingMarkup(rankRows,{filter:rankFilter,sort:$('sort').value,opened:openRankRows});
 $('action-results').innerHTML=ranking.html;
 if(wasOpen&&$('action-results').querySelector('[data-unranked]'))$('action-results').querySelector('[data-unranked]').open=true;
 $('rank-summary').textContent='현재 P '+fmt(rec.base.p)+' · 검증 비용 비교 '+ranking.rankCount+'개 · 조건부 '+ranking.conditionalCount+'개 · 보류 '+ranking.unknownCount+'개';
 const extra=routeExtras.map(withCommonPrice),routeBuilt=extra.map(raw=>buildCandidate(raw,rec.base)).filter(x=>x.ok).map(x=>x.action);
 const actions=[...built.filter(x=>x.b.ok).map(x=>x.b.action),...routeBuilt],mode=rec.settings.targetMode,qt=nextQ(rec.base.q),target=mode==='q'?qt.next:rec.settings.target;
 let out='',selected=null;lastRoutes=[];$('route-status').textContent='확인된 후보 범위';
 if(mode==='q'&&target==null)out='<p class="notice">'+(qt.known?'이미 공개 기준 최고 보상 단계입니다.':'보상 전투력 Q를 입력해야 합니다.')+'</p>';
 else if(mode==='p'&&target==null)out='<p class="notice">목표 전투력을 입력하세요.</p>';
 else{const res=solveCumulativeRoutes(rec.base,p,actions,{mode,target,maxStates:1200,maxDepth:8});
  if(res.error)out='<p class="notice">'+h(res.error)+'</p>';
  else {
   lastRoutes=res.routes||[];
   let selectedIndex=routeChoiceKey===null?0:lastRoutes.findIndex(route=>route.path.join('|')===routeChoiceKey);if(selectedIndex<0)selectedIndex=0;
   selected=lastRoutes[selectedIndex]||null;
   $('route-status').textContent=fmt(res.states)+'개 상태'+(res.truncated?' · 탐색 한도 도달':' · 검증된 범위');
   if(mode==='max')out+='<p class="task-meta">입력·지원 후보 범위의 최대 전투력: <strong>'+fmt(res.maxVerifiedP)+'</strong> (전체 게임 최대 미확정)</p>';
   if(!selected)out+='<p class="notice">현재 입력과 확인된 후보 안에서 목표 달성 경로가 없습니다. 다른 성장·재료를 확인하세요.</p>';
   else out+=routeMarkup(res,rec.base,p,actions,selectedIndex);
   out+='<p class="task-meta">'+h(res.note)+'</p>';
  }
 }
 $('routes').innerHTML=out;renderProjected(selected);
 renderRewards([...raws,...extra])
}
function renderRewards(actions){
 const scope=scopeFor(current,rec.base.server),rewardId=current==='manual'&&rec.base.server?'manual:'+JSON.stringify([serverKey(rec.base),rec.base.name]):current,localChars=scope===null?[]:serverCharacters(board,scope),frontierByCharacter=Object.fromEntries(localChars.map(c=>[c.id,Math.max(0,...c.weekly.filter(t=>t.active&&t.contentId==='frontier'&&Number.isInteger(t.frontierStage)&&t.frontierStage>=1&&t.frontierStage<=15).map(t=>t.frontierStage))]).filter(([,v])=>v>0));updateRewardUI({current:rewardId,rosterKey:scope,legacyRosterKey:board.resourceOwner,characterIds:scope===null?[rewardId]:localChars.map(c=>c.id),frontierByCharacter,base:rec.base,settings:rec.settings,prefs:prefs(),actions,currentAverages:autoSession()?.snapshot.derived||null});
 const c=scope===null?null:currentRoster(current);
 const strategy=$('daily-strategy');strategy.hidden=!(c?.weekly?.some(t=>t.active&&t.kind==='raid'&&t.done<t.target)&&c?.daily?.some(t=>t.active&&t.done<t.target));if(!strategy.hidden)strategy.textContent='레이드와 일일 의뢰가 모두 남아 있습니다. 실제 레이드 장비 획득·연마 등으로 보상 단계 상승이 가능한 경우 레이드 → 성장 → 일일 의뢰 순서를 비교하세요. 현재 P 상승이 Q 상승을 보장하지 않으므로 게임 보상 단계를 확인하고, 일일 초기화·평판 기회를 놓치지 마세요.';
 const projected=projectedRoutes(board,scope===null?'':current);$('weekly-summary').textContent=!projected.eligible?'숙제판 캐릭터 또는 콘텐츠 개방 조건을 먼저 확인하세요.': '미완료 주간 경로 예상: 귀속 '+fmt(projected.fixed)+' G · 유통 '+fmt(projected.trade||0)+' G · 더보기 '+fmt(projected.chestCost||0)+' G · 미확인 '+fmt(projected.unknown||0)+'건. 실제 수령 전 예상치.'+(c&&goldPlanConflict(board,c)?' 골드 지정 한도 초과: 충돌한 레이드는 확정 수입에서 제외했습니다.':'');
 for(const key of ['daily','weekly']){$(key+'-rows').innerHTML=c?.[key]?.length?'<div class="result-list">'+c[key].filter(x=>x.active).map(t=>'<article class="result-row"><h3>'+h(t.name)+'</h3><small>완료 '+t.done+'/'+t.target+' · 귀속 '+fmt(t.reward?.boundGold)+'G · 유통 '+fmt(t.reward?.circulatingGold)+'G · 더보기 '+fmt(t.reward?.chestCost)+'G</small></article>').join('')+'</div>':'<div class="notice">숙제 현황에서 캐릭터별 실제 콘텐츠를 먼저 선택하세요.</div>'}
 const q=nextQ(rec.base.q),highest=scope===null?-1:Math.max(-1,...serverCharacters(board,scope).filter(x=>typeof x.rewardPower==='number').map(x=>x.rewardPower),rec.base.q??-1),hq=nextQ(highest>=0?highest:null),reward=[15000,16500,19500,24000,31500,36000,40500,45000,52500];
 $('compass-info').innerHTML='<div class="result-row"><h3>현재 입력한 캐릭터 Q (지난주 기록 아님)</h3><p>'+h(q.known?q.tier+'단계 · 다음 Q '+(q.next??'최고'):'보상 전투력 미확인')+'</p>'+(q.known?'<p>귀속 골드 보상이 제시될 경우 일반 '+fmt(reward[q.tier-1])+' / 스페셜 '+fmt(2*reward[q.tier-1])+' G (선택한 경우만)</p>':'')+'<h3>현재 같은 서버 원정대의 최고 Q (지난주 기록 아님)</h3><p>'+h(hq.known?fmt(highest)+' Q · '+hq.tier+'단계':'미확인')+' · 다른 캐릭터 미입력 시 실제 최고 미확정</p></div>';
}
$('character').innerHTML='<option value="manual">별도 수동 계산</option>'+active.map(c=>'<option value="'+h(c.id)+'">'+h(c.name)+(serverGroups(board).length>1?' · '+h(serverLabel(serverKey(c))):'')+'</option>').join('');$('character').value=current;
$('character').onchange=()=>{capture();save();current=$('character').value;loadRecord(current)};
$('save-profile').onclick=$('save-settings').onclick=()=>{capture();if(save())toast('저장했습니다');if(rec.base.name)$('lookup-name').value=rec.base.name;render()};
$('from-dashboard').onclick=()=>{const c=currentRoster(current);if(!c)return toast('숙제판 캐릭터를 선택하세요');rec.base={...rec.base,name:c.name,job:c.job,server:serverKey(c),level:c.level,p:c.power,q:c.rewardPower};loadFields();capture();save();render()};
function loadFields(){for(const k of baseKeys)$(k).value=rec.base[k]??'';$('lookup-name').value=rec.base.name||''}
$('import-assets').onclick=()=>{const scope=scopeFor(current,rec.base.server);if(scope===null)return toast('활성 숙제판 캐릭터를 선택해야 같은 서버 자산을 가져올 수 있습니다.');const r=resourcesFor(board,scope);for(const input of $('holdings').querySelectorAll('[data-material]'))if(Object.hasOwn(r.assets,input.dataset.material))input.value=r.assets[input.dataset.material];capture();save();render();toast(serverLabel(scope)+' 원정대 재료값을 복사했습니다')};
$('candidate').onsubmit=e=>{e.preventDefault();capture();const f=new FormData(e.target),raw=Object.fromEntries(f);for(const key of ['required','combine','locked','costConfirmed'])raw[key]=f.has(key);raw.id=cuid();raw.baseP=rec.base.p;raw.baseName=rec.base.name;if(!raw.name.trim())return toast('행동 이름을 입력하세요');if(!raw.costConfirmed)return toast('비용을 확인했거나 미확정으로 남길지 확인하세요');rec.actions.push(raw);save();e.target.reset();$('orb').value=rec.base.orb??'';render();toast('후보를 추가했습니다')};
$('polish-example').onclick=()=>{let f=$('candidate').elements;f.kind.value='polish';f.name.value='희귀 투구 연마 다음 단계';f.direct.value=0;f.market.value=0;f.silver.value=1500;f.books.value=0;f.material.value='미연마 희귀 투구';f.amount.value=1;f.required.checked=true;f.basis.value='희귀 투구 동일 미연마 1개+실링1500 공개 실측; 실제 조건 확인';f.deltaP.value='';};
$('phase-example').onclick=()=>{let f=$('candidate').elements;f.kind.value='phase';f.name.value='팔찌 위상 0→1';f.phaseStage.value=0;f.phaseXP.value=0;f.direct.value=1000;f.market.value=0;f.books.value=0;f.silver.value=0;f.material.value='장신구 마력핵';f.amount.value=10;f.required.checked=false;f.unitPrice.value='';f.basis.value='팔찌 위상0→1 비용 실측; 실제 초기 상태 확인';f.deltaP.value='';};
$('rank-filters').onclick=e=>{const b=e.target.closest('[data-rank-filter]');if(!b)return;rankFilter=b.dataset.rankFilter;render();$('rank-filters').querySelector('[data-rank-filter="'+rankFilter+'"]')?.focus()};
$('routes').onclick=e=>{const b=e.target.closest('[data-route-index]');if(!b)return;const route=lastRoutes[Number(b.dataset.routeIndex)];if(route){routeChoiceKey=route.path.join('|');render()}};
$('action-results').onclick=e=>{
 const toggle=e.target.closest('[data-row-toggle]');
 if(toggle){const id=toggle.dataset.rowToggle,open=!openRankRows.has(id);if(open)openRankRows.add(id);else openRankRows.delete(id);toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'▴':'▾';const detail=$(toggle.getAttribute('aria-controls'));if(detail)detail.hidden=!open;return}
 const edit=e.target.closest('[data-edit-auto]'),st=autoSession();
 if(edit&&st){const row=generated(st).rows.find(x=>x.id===edit.dataset.editAuto);if(row){editAuto(row,st);$('auto-edit').scrollIntoView({block:'start'})}else{$('material-prices').open=true;$('material-prices').scrollIntoView({block:'start'});toast('해당 후보의 단가·보유 재료를 확인하고 보주 조건을 입력하세요.')}return}
 const b=e.target.closest('[data-remove],[data-lock]');if(!b)return;const id=b.dataset.remove||b.dataset.lock;if(b.dataset.remove)rec.actions=rec.actions.filter(a=>a.id!==id);else if(id.startsWith('auto:')){const st=sessions.get(current);if(st){st.locks.has(id)?st.locks.delete(id):st.locks.add(id)}}else{const a=rec.actions.find(a=>a.id===id);if(a)a.locked=!a.locked}capture();save();render()};
$('sort').onchange=render;document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x===b?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));document.querySelectorAll('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==b.dataset.tab)});
for(const id of ['name','job','level','p','q','orb','target-mode','target','trade','bound','topup-on','topup-cap','reserve-on','reserve','tickets','instant-count','instant-cost','weekly-on','manual-income','forecast-material-on'])$(id).addEventListener('change',()=>{capture();save();render()});
$('holdings').onchange=()=>{capture();save();render()};
$('manual-start').onclick=()=>{
 if(!rec.base.name&&$('lookup-name').value.trim()){$('name').value=$('lookup-name').value.trim();capture();save();render()}
 showWorkspace(true,true)
};
$('lookup-form').onsubmit=async e=>{e.preventDefault();
 if($('lookup').disabled)return;
 const key=$('api-key').value.trim(),name=$('lookup-name').value.trim(),mode=lookupMode(key);$('api-key').value='';if(!name){$('lookup-status').textContent='캐릭터 닉네임을 입력하세요.';return}
 $('lookup').disabled=true;$('lookup-status').textContent=(mode==='central'?'공용':'개인 키')+' 공식 캐릭터 장비·각인 조회 중…';$('lookup-info').textContent='';
 const owner=current;
 try{const snapshot=await fetchArmory(name,key,{signal:AbortSignal.timeout(15000)});
 if(current!==owner||$('lookup-name').value.trim()!==name){$('lookup-status').textContent='선택 캐릭터 변경 · 이전 조회는 반영하지 않았습니다.';return}
 capture();save();
 // Never attach another server's assets or records to a lookup. Disabled server lookups are independent manual simulations.
 const selected=currentRoster(current),match=active.find(c=>c.name===snapshot.base.name&&serverKey(c)===serverKey(snapshot.base))||(selected&&!serverKey(selected)&&selected.name===snapshot.base.name?selected:null);
 const next=match?.id||'manual';
 if(current!==next){current=next;$('character').value=current;loadRecord(current)}
 if(current==='manual'&&rec.base.name&&(rec.base.name!==snapshot.base.name||serverKey(rec.base)!==serverKey(snapshot.base))){
   const oldKey='lookup:'+JSON.stringify([serverKey(rec.base),rec.base.name]),newKey='lookup:'+JSON.stringify([serverKey(snapshot.base),snapshot.base.name]);all.records[oldKey]=rec;rec=validRecord(all.records[newKey],'manual');loadFields();loadRecordFields();
 }
 $('profile-edit').open=false;
 rec.base={...rec.base,name:snapshot.base.name,job:snapshot.base.job||'',server:serverKey(snapshot.base),level:snapshot.base.level,p:snapshot.base.p,q:null,orb:null};
 sessions.set(current,{snapshot,supp:{role:null,mapping:{engravingConfirmed:true},engravings:{},slots:{},apBefore:{mainStat:snapshot.derived?.mainStat??null,weaponAP:snapshot.derived?.weaponAP??null}},locks:new Set()});inspected=null;
 loadFields();save();render();showWorkspace(true);$('lookup-status').textContent='공식 프로필 조회 성공 ('+(mode==='central'?'공용':'개인 키')+') · 장비/각인 성장 후보에서 확인하세요. Q와 보주 가산점은 직접 입력';
 $('lookup-info').textContent='조회: '+new Date().toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST · '+String(snapshot.base.server||'')+' · 기존 숙제판 데이터는 변경하지 않았습니다.';
 }catch(e){$('lookup-status').textContent='조회 실패: '+lookupErrorMessage(e)+' · 이전 입력은 유지됩니다. 수동 입력도 가능합니다.'}finally{$('lookup').disabled=false}
};

const apNames={mainStat:'원본 주스탯',weaponAP:'무기 공격력',statMultiplier:'주스탯 배율',fixedAP:'고정 공격력',basicMultiplier:'기본 공격력 배율',honingMultiplier:'재련 배율',chaosAP:'혼돈 공격력 가산',gridMultiplier:'그리드 공격력 배율'};
const inp=(key,label,value='',min=0)=>'<label>'+h(label)+'<input name="'+h(key)+'" type="number" step="any" '+(min===null?'':'min="'+min+'"')+' value="'+h(value??'')+'"></label>';
const check=(key,label,value)=>'<label><input type="checkbox" name="'+key+'" '+(value?'checked':'')+'>'+h(label)+'</label>';
function autoSession(){const st=sessions.get(current);return st&&st.snapshot.base.name===rec.base.name&&serverKey(st.snapshot.base)===serverKey(rec.base)&&st.snapshot.base.p===rec.base.p?st:null}
function generated(st){return generateGrowth(st.snapshot,{...st.supp,orb:rec.base.orb,q:rec.base.q})}
function rawLabel(r,st){const x=st.snapshot.engravings.find(v=>v.id===r.group)||st.snapshot.equipment.find(v=>v.id===r.group);return x?[x.apiGrade,x.name,...(x.derived?[['아이템 레벨',x.derived.ilvl],['티어',x.derived.tier],['재련',x.derived.honing],['연마',x.derived.polish],['위상',x.derived.phase]].map(([k,v])=>k+' '+(v??'미확인')):Object.entries(x.rawFields).map(([k,v])=>k+' '+(v??'미확인')))].filter(Boolean).join(' · '):''}
function renderAuto(){
 const st=autoSession();$('auto-controls').hidden=!st;autoRanking=[];autoMaterials=[];routeExtras=[];
 if(!st){$('auto-status').textContent=sessions.has(current)?'프로필 변경됨 · 다시 공식 조회해야 자동 후보를 계산할 수 있습니다.':'공식 캐릭터를 조회하면 장비, 각인, 보석, 아크 그리드의 다음 후보를 발견합니다. (조회 세션 내)';return []}
 $('auto-role').value=st.supp.role||'';$('auto-orb').value=rec.base.orb??'';$('auto-map-engr').checked=!!st.supp.mapping.engravingConfirmed;
 const g=generated(st);
 autoRanking=rankGrowth(g,prefs(),{prices:rec.prices});autoMaterials=materialCatalog(g);routeExtras=buildCumulativeEngravingRaw(g,{prices:rec.prices}).map(raw=>({...raw,locked:st.locks.has(raw.id)||g.rows.some(row=>row.group===raw.group&&st.locks.has('auto:'+row.id))}));
 $('auto-status').textContent='조회 발견 '+g.rows.length+'개 · 계산 가능 '+g.ready.length+'개 · 추가 확인 '+g.unresolved.length+'개 · '+g.coverage;
 const d=st.snapshot.derived||{};$('auto-derived').textContent='공식 툴팁 확인 · 장비 '+(d.equipmentCount??0)+'/16 슬롯 · 장비 평균 '+fmt(d.gearAverage)+' · 장신구 평균 '+fmt(d.accessoryAverage)+' · 장비 주스탯 합 '+fmt(d.mainStat)+' · 무기 공격력 합 '+fmt(d.weaponAP)+' · 프로필 기본 AP '+fmt(d.baseAP)+' · 미확인은 추정하지 않음';
 const previews=engravingRelativePreview(g);
 $('auto-relative').hidden=!previews.length;$('auto-relative').innerHTML=previews.length?'<h3>각인 상대 성장률 미리보기 (절대 P/Q 미확인)</h3><p>보주 제외 부분의 상대 증가율만 계산합니다. 보주 O를 한 번 확인하면 절대 P 계산이 가능해집니다. 다음 값은 효율/목표 경로에서 제외됩니다.</p>'+previews.map(r=>'<p>'+h(r.title)+' · +'+Number(r.relativePercent).toFixed(4)+'% · '+fmt(r.books)+' 비법서 / '+fmt(r.silver)+' 실링'+'</p>').join(''):'';
 $('auto-ap').innerHTML=Object.entries(apNames).map(([k,v])=>inp(k,v,st.supp.apBefore[k])).join('');
 $('auto-list').innerHTML=g.rows.length?g.rows.map(r=>'<article class="result-row"><div class="rowline"><h3>'+h(r.title)+'</h3><button type="button" data-auto-id="'+h(r.id)+'">확인 · 설정</button></div><b class="'+(r.status==='ready'?'success':'bad')+'">'+(r.status==='ready'?'계산 가능':r.status==='conditional'?'조건부 · 경로 제외':'확인 필요')+'</b> · '+(r.deltaP==null?'P 미확인':fmt(r.deltaP)+' P')+'<small>'+h(r.missing.join(' · '))+'</small><small>'+h(rawLabel(r,st))+'</small></article>').join(''):'<p class="notice">장비/각인 상세 필드가 반환되지 않았거나 추가 후보가 없습니다. 수동 후보를 사용하세요.</p>';
 if(inspected&&g.rows.some(r=>r.id===inspected))editAuto(g.rows.find(r=>r.id===inspected),st);else $('auto-edit').hidden=true;
 return g.ready.map(row=>{const raw=asSolverRaw(row,g.base);return raw?{...raw,displayFamily:row.family,displaySlot:row.slot,stageFrom:row.current??row.slotLevel??row.phase,stageTo:row.next,locked:st.locks.has(raw.id)}:null}).filter(Boolean)
}
function editAuto(r,st){
 inspected=r.id;const box=$('auto-edit');box.hidden=false;
 let fields='',checks='',sub=r.family==='engraving'?st.supp.engravings[r.group]||{}:st.supp.slots[r.group]||{},next=sub;
 if(r.family==='engraving'){fields+=inp('bookRank','비법서 단계 (0~4)',sub.bookRank??r.bookRank)+inp('slotLevel','슬롯 단계 (0~6)',sub.slotLevel??r.slot)+inp('oldFactor','현재 개별 각인 전투력 계수',sub.oldFactor??r.oldFactor)}
 else if(['polish','honing','phase'].includes(r.family)){
  next=sub[r.family+'Next']||{};fields+=inp('tier','장비 티어',sub.tier??r.tier);
  if(r.family==='phase'){fields+=inp('phase','현재 위상',sub.phase??r.phase)+inp('phaseXP','현재 XP',sub.phaseXP??r.xp);checks+=check('retainsStoredOptions','기존 저장 효과 유지 확인',next.retainsStoredOptions)}
  else fields+=inp(r.family,'현재 단계',sub[r.family]??r.current);
  fields+=inp('oldEffect','현재 상대 인자',next.oldEffect)+inp('newEffect','다음 상대 인자',next.newEffect);
  fields+=Object.entries(apNames).map(([k,v])=>inp('d_'+k,v+' 변화량',next.apDelta?.[k],null)).join('');
  checks+=check('effectVerified','실제 변경 효과 및 상대식 확인',next.effectVerified);
  if(r.family==='polish')checks+=check('randomOption','무작위 신규 연마 옵션 포함',next.randomOption);
  if(r.family==='phase'&&['bracelet','relic'].includes(r.slot))checks+=check('firstCostConfirmed','첫 주입 비용 조건 일치',next.firstCostConfirmed);
 }else{box.innerHTML='<p class="notice">'+h(r.title)+' · 현재 자동 효과/비용 테이블 미확정. 직접 후보 입력을 이용하세요.</p>';return}
 const c=next.cost||{},materialOptions='<option value="">없음</option>'+MATERIALS.filter(x=>!['실링','각인 비법서'].includes(x)).map(x=>'<option '+(c.material===x?'selected':'')+'>'+h(x)+'</option>').join('');
 fields+=inp('direct','직접 골드',c.direct)+inp('market','시장 골드',c.market)+inp('books','비법서',c.books)+inp('silver','실링',c.silver)+'<label>소모 재료<select name="material">'+materialOptions+'</select></label>'+inp('amount','수량',c.amount)+inp('unitPrice','재료 단가',c.unitPrice)+'<label>결제 유형<select name="eligible">'+[['unknown','확인 필요'],['bound','귀속 우선'],['trade','유통 전용']].map(([k,v])=>'<option value="'+k+'" '+(c.eligible===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
 checks+=check('required','재료 구매 대체 불가',c.required)+check('costConfirmed','입력한 비용과 결제 조건 확인 (비용 0은 0 입력)',next.costConfirmed);
 box.innerHTML='<form id="auto-form"><h3>'+h(r.title)+'</h3><p class="task-meta">'+h(rawLabel(r,st))+'</p><small class="task-meta">효과/비용 미확인 값은 빈칸으로 남기세요. AP 변화량은 위 기본 공격력 입력과 함께 사용하며 1회 비용은 확률형 단계에만 적용합니다.</small><div class="fields">'+fields+'</div><div class="checks">'+checks+'</div><button class="primary">확인한 조건 적용</button></form>';
 $('auto-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),n=k=>qty(f.get(k)),signed=k=>f.get(k)==null||String(f.get(k)).trim()===''?null:Number(f.get(k)),cost={direct:n('direct'),market:n('market'),books:n('books'),silver:n('silver'),material:f.get('material'),amount:n('amount'),unitPrice:n('unitPrice'),eligible:f.get('eligible'),required:f.has('required')};
 const verified=f.has('costConfirmed')&&['direct','market','books','silver','amount'].every(k=>cost[k]!==null);
 if(f.has('costConfirmed')&&!verified){toast('비용 확인: 골드·실링·비법서·수량(없으면 0)을 입력하세요');return}
 const settings={cost,costConfirmed:verified};
 if(r.family==='engraving')st.supp.engravings[r.group]={...sub,...settings,bookRank:n('bookRank'),slotLevel:n('slotLevel'),oldFactor:n('oldFactor')};
 else {const apDelta=Object.fromEntries(Object.keys(apNames).map(k=>[k,signed('d_'+k)]).filter(([,v])=>v!==null&&Number.isFinite(v)));
 st.supp.slots[r.group]={...sub,tier:n('tier'),[r.family]:n(r.family),...(r.family==='phase'?{phaseXP:n('phaseXP')}:{}) ,[r.family+'Next']:{...settings,oldEffect:n('oldEffect'),newEffect:n('newEffect'),apDelta:Object.keys(apDelta).length?apDelta:null,effectVerified:f.has('effectVerified'),randomOption:f.has('randomOption'),retainsStoredOptions:f.has('retainsStoredOptions'),firstCostConfirmed:f.has('firstCostConfirmed'),unitPrice:cost.unitPrice,eligible:cost.eligible,useOwnedOnly:cost.required}}}
 inspected=null;render();toast('자동 후보 조건을 적용했습니다. 조회 세션에서 계산합니다.')};
}
$('auto-list').onclick=e=>{const b=e.target.closest('[data-auto-id]'),st=autoSession();if(b&&st){const r=generated(st).rows.find(x=>x.id===b.dataset.autoId);if(r){editAuto(r,st);$('auto-edit').scrollIntoView({block:'start'})}}};
for(const id of ['auto-role','auto-map-engr','auto-orb'])$(id).onchange=()=>{const st=autoSession();if(!st)return;st.supp.role=$('auto-role').value;st.supp.mapping={engravingConfirmed:$('auto-map-engr').checked};$('orb').value=$('auto-orb').value;capture();save();render()};
$('auto-ap-save').onclick=()=>{const st=autoSession();if(!st)return;st.supp.apBefore=Object.fromEntries([...$('auto-ap').querySelectorAll('input')].map(x=>[x.name,qty(x.value)]));render();toast('기본 공격력 인자를 적용했습니다')};
loadRecord(current)

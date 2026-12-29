import {updateRewardUI} from './reward-ui.mjs';
import {KEY,fresh,normalize} from './state.mjs';
import {MATERIALS,emptyInventory,qty,nextQ,buildCandidate,singleAnalysis,solve,projectedRoutes} from './efficiency-core.mjs';
const $=id=>document.getElementById(id),h=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),fmt=v=>v==null?'미확인':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:2}),num=id=>qty($(id).value),checked=id=>$(id).checked;
const STORE='loa-efficiency-v1',cuid=()=>crypto.randomUUID?.()||Math.random().toString(36).slice(2);
let board=fresh();try{const s=localStorage.getItem(KEY);if(s)board=normalize(JSON.parse(s))}catch{}
board.characters=board.characters.filter(c=>!c.archived);
let all={version:1,selected:'manual',records:{}};try{const s=JSON.parse(localStorage.getItem(STORE)||'null');if(s?.version===1&&s.records&&typeof s.records==='object')all=s}catch{}
const defaults=()=>({base:{name:'',job:'',level:null,p:null,q:null,orb:null},settings:{tradeBudget:board.prefs.circulatingCap??null,bound:null,topupOn:board.prefs.topUp===true,topupCap:board.prefs.topUpCap??0,reserveOn:board.prefs.instantReserveEnabled===true,reserve:board.prefs.instantReserve||0,tickets:board.assets['즉시 완료권']||0,instantCount:0,instantCost:null,weeklyOn:board.prefs.weeklyIncomeEnabled===true,manualIncome:board.prefs.weeklyIncome||0,forecastMaterialOn:board.prefs.forecastMaterialsEnabled===true,targetMode:'max',target:null},materials:emptyInventory(),actions:[]});
let current=all.selected==='manual'||board.characters.some(c=>c.id===all.selected)?all.selected:'manual',rec;const baseKeys=['name','job','level','p','q','orb'];
function newRecord(id){const r=defaults(),c=board.characters.find(x=>x.id===id);if(c)r.base={...r.base,name:c.name,job:c.job,level:c.level,p:c.power,q:c.rewardPower};return r}
function validRecord(x,id){const r=newRecord(id);if(!x||typeof x!=='object')return r;r.base={...r.base,...(x.base||{})};r.settings={...r.settings,...(x.settings||{})};r.materials={...r.materials,...(x.materials||{})};r.actions=Array.isArray(x.actions)?x.actions.filter(a=>a&&typeof a.id==='string').slice(0,40):[];return r}
function save(){try{all.records[current]=rec;all.selected=current;localStorage.setItem(STORE,JSON.stringify(all));return true}catch{toast('저장 실패 · 브라우저 저장공간을 확인하세요');return false}}
let timer;function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3200)}
function loadRecord(id){rec=validRecord(all.records[id],id);for(const k of baseKeys)$(k).value=rec.base[k]??'';const s=rec.settings;
 $('target-mode').value=s.targetMode||'max';$('target').value=s.target??'';$('trade').value=s.tradeBudget??'';$('bound').value=s.bound??'';$('topup-on').checked=s.topupOn===true;$('topup-cap').value=s.topupCap??0;$('reserve-on').checked=s.reserveOn===true;$('reserve').value=s.reserve??0;$('tickets').value=s.tickets??0;$('instant-count').value=s.instantCount??0;$('instant-cost').value=s.instantCost??'';$('weekly-on').checked=s.weeklyOn===true;$('manual-income').value=s.manualIncome??0;$('forecast-material-on').checked=s.forecastMaterialOn===true;
 for(const input of $('holdings').querySelectorAll('input'))input.value=rec.materials[input.dataset.material]??0;
 render()
}
function capture(){
 for(const k of baseKeys)rec.base[k]=['name','job'].includes(k)?$(k).value.trim():num(k);
 rec.settings={targetMode:$('target-mode').value,target:num('target'),tradeBudget:num('trade'),bound:num('bound'),topupOn:checked('topup-on'),topupCap:num('topup-cap')??0,reserveOn:checked('reserve-on'),reserve:num('reserve')??0,tickets:num('tickets')??0,instantCount:num('instant-count')??0,instantCost:num('instant-cost'),weeklyOn:checked('weekly-on'),manualIncome:num('manual-income')??0,forecastMaterialOn:checked('forecast-material-on')};
 for(const input of $('holdings').querySelectorAll('input'))rec.materials[input.dataset.material]=qty(input.value)??0;
}
function prefs(){const s=rec.settings;return {tradeBudget:s.tradeBudget,boundEntered:s.bound!==null,bound:s.bound??0,topupOn:s.topupOn,topupCap:s.topupCap,reserveOn:s.reserveOn,reserve:Math.max(s.reserve,s.reserveOn&&s.instantCount>s.tickets&&s.instantCost==null?(s.bound??0):s.instantCost==null?0:Math.max(0,s.instantCount-s.tickets)*s.instantCost),materials:rec.materials}}
const columns=(s)=>'<div class="result-stats"><span>유통 '+fmt(s.g)+' G</span><span>귀속 '+fmt(s.b)+' G</span><span>유통 보충 '+fmt(s.topup)+' G</span>'+Object.entries(s.used||{}).filter(([,v])=>v>0).map(([k,v])=>'<span>'+h(k)+' '+fmt(v)+'</span>').join('')+'</div>';
function renderQ(){
 const q=nextQ(rec.base.q);$('q-status').textContent=q.known?'보상 Q '+fmt(rec.base.q)+' · '+q.tier+'단계'+(q.next==null?' (최고 단계)':' · 다음 컷 '+fmt(q.next)+'까지 '+fmt(q.next-rec.base.q)+' 필요')+' · 공개 인게임 기반 컷, 게임에서 최종 확인':'보상 Q 미입력: 표시 전투력(P)과 다릅니다. 게임 캐릭터 정보의 보상 전투력 값을 직접 입력하세요.';
 $('target-field').hidden=rec.settings.targetMode!=='p';
}
function renderForecast(){
 const s=rec.settings,p=projectedRoutes(board,current);
 const e=$('forecast');e.hidden=!s.weeklyOn&&!s.forecastMaterialOn&&!s.reserveOn;
 if(e.hidden)return;
 let lines=[];
 if(s.reserveOn)lines.push('즉시 파견 귀속 예비비 '+fmt(prefs().reserve)+' G · '+(s.instantCount>s.tickets&&s.instantCost==null?'파견 예정 비용 미입력: 수동 예비비를 확인하세요.':'계산된 비용과 수동 예비비 중 큰 값 적용'));
 if(s.weeklyOn)lines.push('현재 예산에는 미포함 · 숙제판의 이번 주 미완료 전체 레이드 예상 귀속 '+fmt(p.fixed)+' G / 유통 '+fmt(p.trade||0)+' G'+(p.unknown?' · '+p.unknown+'건 산정 불가':'')+' · 추가 입력 '+fmt(s.manualIncome)+' G. 실제 수령 전 예상치. 더보기 비용 별도 '+fmt(p.chestCost||0)+' G (실제 차감 재화 미확인).');
 if(s.forecastMaterialOn)lines.push('미래 재료/보석: '+(p.materials.length?p.materials.map(m=>h(m.name)+' '+fmt(m.qty)).join(' · '):'입력 자료 없음')+' · 수령·사용처 확인 후 보유량에 반영하세요.');
 e.innerHTML=lines.join('<br>');
}
function resultRow(raw,br,r){
 const remove='<button type="button" data-remove="'+h(raw.id)+'" class="small">삭제</button><button type="button" data-lock="'+h(raw.id)+'" class="small">'+(raw.locked?'잠금 해제':'잠금')+'</button>';
 if(!br.ok)return '<article class="result-row"><div class="rowline"><h3>'+h(raw.name||'후보')+'</h3><div>'+remove+'</div></div><span class="bad">'+h(br.reason)+'</span></article>';
 const a=br.action,dp=a.deltaP;
 let text='';
 if(raw.locked)text+='<span class="bad">잠금 · 경로 제외</span>';
 if(r.exact){text+=columns(r.state)+'<small>결정적 비용 · '+(a.kind==='engraving'?'검증된 상대식':'직접 입력 변화량')+'</small>'}
 else if(a.distribution){text+='<p>기대 시도 '+fmt(r.expectedAttempts)+' / 최대 '+fmt(r.maxAttempts)+' · 현재 예산에서 단계 달성 가능 확률 '+fmt(r.successProbability*100)+'%</p>';
 if(r.conditionalSpend)text+='<div class="result-stats"><span>성공한 경우 평균 유통 '+fmt(r.conditionalSpend.g)+' G</span><span>귀속 '+fmt(r.conditionalSpend.b)+' G</span><span>보충 '+fmt(r.conditionalSpend.topup)+' G</span></div>';
 text+=r.worst?'<p>천장 비용: 유통 '+fmt(r.worst.g)+' G / 귀속 '+fmt(r.worst.b)+' G</p>':'<p class="bad">천장 예산 미충족 · 중간 실패에도 비용이 소모될 수 있음</p>';
 if(r.reasons?.length)text+='<small>'+h(r.reasons.join(' · '))+'</small>';
 text+='<small>확률 성장: 결정적 경로에서 제외. 평균은 성공한 결과만의 조건부 값이며 실패분 손실은 별도.</small>';
 }else if(!r.ok)text+='<span class="bad">'+h(r.reason)+'</span>';
 return '<article class="result-row"><div class="rowline"><h3>'+h(a.name)+'</h3><div>'+remove+'</div></div><b class="'+(dp>=0?'success':'bad')+'">'+(dp>=0?'+':'')+fmt(dp)+' P → '+fmt(rec.base.p+dp)+'</b><small>Q 변화 '+(a.deltaQ==null?'미확인':fmt(a.deltaQ))+' · '+h(a.basis)+'</small>'+text+'</article>';
}
function render(){
 renderQ();renderForecast();const p=prefs(),built=rec.actions.map(raw=>{const b=buildCandidate(raw,rec.base);return {raw,b,r:b.ok?singleAnalysis(rec.base,p,b.action):{ok:false}}});
 const sort=$('sort').value;built.sort((x,y)=>{const v=row=>{if(!row.b.ok)return sort==='power'?-Infinity:Infinity;if(sort==='power')return row.b.action.deltaP;const k=sort==='trade'?'g':'b';return row.r.state?.[k]??row.r.conditionalSpend?.[k]??Infinity};return sort==='power'?v(y)-v(x):v(x)-v(y)});
 $('action-results').innerHTML=built.length?'<div class="result-list">'+built.map(x=>resultRow(x.raw,x.b,x.r)).join('')+'</div>':'<div class="empty"><p>등록된 성장 후보가 없습니다. 현재 캐릭터의 성장 변화를 추가하세요.</p></div>';
 const actions=built.filter(x=>x.b.ok).map(x=>x.b.action),mode=rec.settings.targetMode,qt=nextQ(rec.base.q),target=mode==='q'?qt.next:rec.settings.target;
 let out='';if(mode==='q'&&target==null)out='<p class="notice">'+(qt.known?'이미 공개 기준 최고 보상 단계입니다.':'보상 전투력 Q를 입력해야 합니다.')+'</p>';
 else if(mode==='p'&&target==null)out='<p class="notice">목표 전투력을 입력하세요.</p>';
 else{const res=solve(rec.base,p,actions,{mode,target,maxStates:1200,maxDepth:8});
 if(res.error)out='<p class="notice">'+h(res.error)+'</p>';
 else {
  out='<p class="task-meta">'+h(res.note)+(res.truncated?' · 탐색 한도 도달':'')+' · '+fmt(res.states)+' 상태</p>';
  if(mode==='max')out+='<p>입력·지원 후보 범위의 최대 전투력: <strong>'+fmt(res.maxVerifiedP)+'</strong> (전체 게임 최대 미확정)</p>';
  if(!res.routes.length)out+='<p class="notice">현재 입력과 확인된 후보 안에서 목표 달성 경로가 없습니다. 다른 성장·재료를 확인하세요.</p>';
  else out+='<div class="result-list">'+res.routes.map(s=>'<article class="result-row"><b>'+fmt(s.p)+' P'+(s.q==null?' · Q 미확인':' · Q '+fmt(s.q))+'</b><p>'+h(s.path.map(id=>rec.actions.find(x=>x.id===id)?.name||id).join(' → ')||'현재 상태')+'</p>'+columns(s)+(s.approx?'<small>직접 입력 값 사용 · 게임에서 최종 확인</small>':'')+'</article>').join('')+'</div>';
 }}
 $('routes').innerHTML=out;
 renderRewards()
}
function renderRewards(){
 updateRewardUI({current,characterIds:board.characters.length?board.characters.map(c=>c.id):[current],base:rec.base,settings:rec.settings,prefs:prefs(),actions:rec.actions});
 const c=board.characters.find(x=>x.id===current);
 const projected=projectedRoutes(board,current);$('weekly-summary').textContent=!projected.eligible?'숙제판 캐릭터 또는 콘텐츠 개방 조건을 먼저 확인하세요.': '미완료 주간 경로 예상: 귀속 '+fmt(projected.fixed)+' G · 유통 '+fmt(projected.trade||0)+' G · 더보기 '+fmt(projected.chestCost||0)+' G · 미확인 '+fmt(projected.unknown||0)+'건. 실제 수령 전 예상치.';
 for(const key of ['daily','weekly']){$(key+'-rows').innerHTML=c?.[key]?.length?'<div class="result-list">'+c[key].filter(x=>x.active).map(t=>'<article class="result-row"><h3>'+h(t.name)+'</h3><small>완료 '+t.done+'/'+t.target+' · 귀속 '+fmt(t.reward?.boundGold)+'G · 유통 '+fmt(t.reward?.circulatingGold)+'G · 더보기 '+fmt(t.reward?.chestCost)+'G</small></article>').join('')+'</div>':'<div class="notice">숙제 현황에서 캐릭터별 실제 콘텐츠를 먼저 선택하세요.</div>'}
 const q=nextQ(rec.base.q),highest=Math.max(-1,...board.characters.filter(x=>typeof x.rewardPower==='number').map(x=>x.rewardPower),rec.base.q??-1),hq=nextQ(highest>=0?highest:null),reward=[15000,16500,19500,24000,31500,36000,40500,45000,52500];
 $('compass-info').innerHTML='<div class="result-row"><h3>현재 캐릭터</h3><p>'+h(q.known?q.tier+'단계 · 다음 Q '+(q.next??'최고'):'보상 전투력 미확인')+'</p>'+(q.known?'<p>귀속 골드 보상이 제시될 경우 일반 '+fmt(reward[q.tier-1])+' / 스페셜 '+fmt(2*reward[q.tier-1])+' G (선택한 경우만)</p>':'')+'<h3>입력된 캐릭터 중 원정대 최고</h3><p>'+h(hq.known?fmt(highest)+' Q · '+hq.tier+'단계':'미확인')+' · 다른 캐릭터 미입력 시 실제 최고 미확정</p></div>';
}
$('character').innerHTML='<option value="manual">별도 수동 계산</option>'+board.characters.map(c=>'<option value="'+h(c.id)+'">'+h(c.name)+'</option>').join('');$('character').value=current;
$('holdings').innerHTML=MATERIALS.map(k=>'<label>'+h(k)+'<input type="number" min="0" step="1" value="0" data-material="'+h(k)+'"></label>').join('');
$('material').innerHTML='<option value="">없음</option>'+MATERIALS.filter(k=>!['실링','각인 비법서'].includes(k)).map(k=>'<option value="'+h(k)+'">'+h(k)+'</option>').join('');
$('character').onchange=()=>{capture();save();current=$('character').value;loadRecord(current)};
$('save-profile').onclick=$('save-settings').onclick=()=>{capture();if(save())toast('저장했습니다');render()};
$('from-dashboard').onclick=()=>{const c=board.characters.find(x=>x.id===current);if(!c)return toast('숙제판 캐릭터를 선택하세요');rec.base={...rec.base,name:c.name,job:c.job,level:c.level,p:c.power,q:c.rewardPower};loadFields();capture();save();render()};
function loadFields(){for(const k of baseKeys)$(k).value=rec.base[k]??''}
$('import-assets').onclick=()=>{for(const input of $('holdings').querySelectorAll('input'))if(Object.hasOwn(board.assets,input.dataset.material))input.value=board.assets[input.dataset.material];capture();save();render();toast('숙제판에 입력된 공용 재료값을 복사했습니다')};
$('candidate').onsubmit=e=>{e.preventDefault();capture();const f=new FormData(e.target),raw=Object.fromEntries(f);for(const key of ['required','combine','locked','costConfirmed'])raw[key]=f.has(key);raw.id=cuid();raw.baseP=rec.base.p;raw.baseName=rec.base.name;if(!raw.name.trim())return toast('행동 이름을 입력하세요');if(!raw.costConfirmed)return toast('비용을 확인했거나 미확정으로 남길지 확인하세요');rec.actions.push(raw);save();e.target.reset();$('orb').value=rec.base.orb??'';render();toast('후보를 추가했습니다')};
$('polish-example').onclick=()=>{let f=$('candidate').elements;f.kind.value='polish';f.name.value='희귀 투구 연마 다음 단계';f.direct.value=0;f.market.value=0;f.silver.value=1500;f.books.value=0;f.material.value='미연마 희귀 투구';f.amount.value=1;f.required.checked=true;f.basis.value='희귀 투구 동일 미연마 1개+실링1500 공개 실측; 실제 조건 확인';f.deltaP.value='';};
$('phase-example').onclick=()=>{let f=$('candidate').elements;f.kind.value='phase';f.name.value='팔찌 위상 0→1';f.phaseStage.value=0;f.phaseXP.value=0;f.direct.value=1000;f.market.value=0;f.books.value=0;f.silver.value=0;f.material.value='장신구 마력핵';f.amount.value=10;f.required.checked=false;f.unitPrice.value='';f.basis.value='팔찌 위상0→1 비용 실측; 실제 초기 상태 확인';f.deltaP.value='';};
$('action-results').onclick=e=>{const b=e.target.closest('[data-remove],[data-lock]');if(!b)return;const id=b.dataset.remove||b.dataset.lock;if(b.dataset.remove)rec.actions=rec.actions.filter(a=>a.id!==id);else{const a=rec.actions.find(a=>a.id===id);if(a)a.locked=!a.locked}capture();save();render()};
$('sort').onchange=render;document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x===b?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));document.querySelectorAll('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==b.dataset.tab)});
for(const id of ['name','job','level','p','q','orb','target-mode','target','trade','bound','topup-on','topup-cap','reserve-on','reserve','tickets','instant-count','instant-cost','weekly-on','manual-income','forecast-material-on'])$(id).addEventListener('change',()=>{capture();save();render()});
$('holdings').onchange=()=>{capture();save();render()};
$('lookup').onclick=async()=>{
 const key=$('api-key').value.trim().replace(/^bearer\s+/i,''),name=$('name').value.trim();$('api-key').value='';if(!key||!name){$('lookup-status').textContent='닉네임과 개인 API 키를 입력하세요.';return}
 $('lookup').disabled=true;$('lookup-status').textContent='공식 프로필 조회 중…';$('lookup-info').textContent='';
 try{const r=await fetch('https://developer-lostark.game.onstove.com/armories/characters/'+encodeURIComponent(name)+'/profiles',{headers:{Accept:'application/json',Authorization:'bearer '+key},signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const data=await r.json();if(!data?.CharacterName)throw Error('프로필 응답 없음');
 capture();rec.base.name=String(data.CharacterName);rec.base.job=String(data.CharacterClassName||'');rec.base.level=qty(String(data.ItemAvgLevel??'').replaceAll(',',''));rec.base.p=qty(String(data.CombatPower??'').replaceAll(',',''));rec.base.q=null;rec.base.orb=null;loadFields();save();render();$('lookup-status').textContent='공식 프로필 조회 성공 · Q와 보주 가산점은 직접 입력';
 $('lookup-info').textContent='조회: '+new Date().toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST · '+String(data.ServerName||'')+' · 기존 숙제판 데이터는 변경하지 않았습니다.';
 }catch(e){$('lookup-status').textContent='조회 실패: '+(/^HTTP \d+$/.test(e.message)?e.message:'네트워크 또는 응답 오류')+' · 수동 입력을 이용하세요.'}finally{$('lookup').disabled=false}
};
loadRecord(current)

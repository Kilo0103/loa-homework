import {renderSelection} from './companion-selection-ui.mjs';
import {KEY,fresh,normalize,serverGroups,serverCharacters,serverLabel} from './state.mjs';
import {COMPANION_KEY,amount,loadCompanionFor,saveCompanionFor,newPlan,evaluateCompanion,rosterImpact} from './companion-core.mjs';
import {stockMarkup,applyStock,goalsMarkup,applyGoals,fmt} from './companion-ui.mjs';
const $=id=>document.getElementById(id),h=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let board=fresh(),scope=null,s,timer,allDisabled=false;
const openPlans=new Set();
function readBoard(){try{board=normalize(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{board=fresh()}}
function scopeChoices(initial=false){const allGroups=serverGroups(board),groups=allGroups.filter(g=>g.enabled),keys=groups.map(g=>g.key);allDisabled=allGroups.length>0&&groups.length===0;for(const section of document.querySelectorAll('main>.card.compact'))if(!section.querySelector('#cp-server'))section.hidden=allDisabled;
 if(initial||scope!==null&&!keys.includes(scope))scope=groups[0]?.key??null;
 const opts=[...groups.map(g=>[g.key,serverLabel(g.key)]),...(board.resourceOwner===null||!groups.length?[[null,'서버 미지정 · 기존 기록']]:[])];
 if(scope===null&&!opts.some(x=>x[0]===null))scope=groups[0]?.key??null;
 $('cp-server').innerHTML=opts.map(([key,label])=>'<option value="'+h(JSON.stringify(key))+'" '+(key===scope?'selected':'')+'>'+h(label)+'</option>').join('');
 $('cp-server').disabled=allDisabled;
 $('cp-server-note').textContent=allDisabled?'모든 서버 원정대가 꺼져 있습니다. 숙제 현황에서 사용할 서버를 켜세요.':scope===null?'기존 서버 미지정 기록입니다. 다른 서버 보유량이나 전투력과 합산하지 않습니다.':'선택한 서버의 보유량·동료 목표·캐릭터 효과만 계산합니다.';
}
readBoard();scopeChoices(true);s=loadCompanionFor(localStorage,board,scope);
const input=(name,label,v,step='any',max='')=>'<label>'+h(label)+'<input type="number" name="'+name+'" step="'+step+'" min="0" '+(max?'max="'+max+'"':'')+' value="'+h(v)+'"></label>';
const check=(name,label,v)=>'<label><input type="checkbox" name="'+name+'" '+(v?'checked':'')+'>'+h(label)+'</label>';
const vector=c=>c?'성장 '+fmt(c.growth)+'개 · 각성 '+fmt(c.awakening)+'개':'비용 미확인';
const feas=f=>!f?'미확인':f.feasible?'현재 보유량 충족':'부족 '+vector(f.missing);
function notify(t){$('cp-toast').textContent=t;$('cp-toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('cp-toast').hidden=true,3000)}
function save(){try{saveCompanionFor(localStorage,board,scope,s);s=loadCompanionFor(localStorage,board,scope);render();notify('저장했습니다. 게임 재화는 변경하지 않았습니다.')}catch{notify('저장 실패')}}
function rosterText(impact){return impact.known?'합계 '+(impact.complete?'':'(확인된 '+impact.known+'/'+impact.rows.length+'명만) ')+'+'+fmt(impact.total)+' P':'캐릭터 P 변화 미확인'}
function render(){
 if(allDisabled)return;
 for(const d of $('cp-plans').querySelectorAll('[data-plan-edit]')){if(d.open)openPlans.add(d.dataset.planEdit);else openPlans.delete(d.dataset.planEdit)}
 const chars=scope===null?[]:serverCharacters(board,scope),e=evaluateCompanion(s,chars);
 renderSelection($('cp-selection-input'),$('cp-selection-output'),s.selection,v=>{s.selection=v;save()},notify);
 $('companion-stock').innerHTML=stockMarkup(s,true);
 $('companion-stock').querySelector('form').onsubmit=ev=>{ev.preventDefault();applyStock(s,new FormData(ev.target),true);save()};
 $('companion-goals').innerHTML=goalsMarkup(s);$('companion-goals').querySelector('form').onsubmit=ev=>{ev.preventDefault();applyGoals(s,new FormData(ev.target));save()};
 $('cp-plans').innerHTML=e.plans.length?e.plans.map(p=>'<article class="result-row"><div class="rowline"><h3>'+h(p.name||'동료 목표')+'</h3><span class="chip">'+(p.selected?'묶음 포함':'개별 목표')+'</span></div><span class="task-meta">'+h(p.current??'미확인')+' → '+h(p.target??'미확인')+' Lv.</span><details class="cp-plan-edit" data-plan-edit="'+h(p.id)+'" '+(openPlans.has(p.id)?'open':'')+'><summary>목표 수정 · 상세 조건</summary><form data-plan="'+h(p.id)+'"><div class="fields"><label>동료명<input name="name" maxlength="120" value="'+h(p.name)+'"></label><label>등급<select name="grade">'+[['other','기타 / 미확인'],['heroic','영웅'],['legendary','전설']].map(([k,v])=>'<option value="'+k+'" '+(p.grade===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+input('current','현재 레벨',p.current,'1','150')+input('target','목표 레벨',p.target,'1','150')+input('apOld','현재 해당 동료 AP 증가율(%)',p.apOld)+input('apNew','목표 해당 동료 AP 증가율(%)',p.apNew)+'<label>직접 전투 역할<select name="combatRole">'+[['unknown','미확인'],['dealer','딜러'],['support','서포터'],['none','원정대 전용']].map(([k,v])=>'<option value="'+k+'" '+(p.combatRole===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>실제 패시브/태그 메모<input name="combatNote" maxlength="120" value="'+h(p.combatNote)+'"></label><label>탐사/파견 배치 메모<input name="exploreNote" maxlength="120" value="'+h(p.exploreNote)+'"></label></div><div class="checks">'+check('confirmed','관측 구간의 실제 비용 조건 일치 확인',p.confirmed)+check('apConfirmed','실제 AP 증가율 확인 (전설 니나브는 관측표)',p.apConfirmed)+check('selected','선택 묶음에 포함',p.selected)+'</div><div class="form-actions"><button class="primary">목표 저장</button><button type="button" class="danger" data-delete="'+h(p.id)+'">삭제</button></div></form></details><div class="result-stats"><span>'+vector(p.cost)+'</span><span>'+feas(p.feasibility)+'</span><span>AP '+(p.ap?'+'+fmt(p.ap.delta)+'%p ('+h(p.ap.basis)+')':'미확인')+'</span><span>성장 비약 100만당 AP '+fmt(p.ap&&p.cost?.growth?p.ap.delta*1000000/p.cost.growth:null)+'%p</span><span>각성 비약 100당 AP '+fmt(p.ap&&p.cost?.awakening?p.ap.delta*100/p.cost.awakening:null)+'%p</span><span>'+rosterText(p.impact)+'</span></div><small>개별 비교는 동일한 현재 보유량 가정 · 선택 묶음 효율에 합산</small></article>').join(''):'<p class="notice">현재 동료와 하나 이상의 목표 레벨을 수동으로 추가하세요.</p>';
 for(const f of $('cp-plans').querySelectorAll('form'))f.onsubmit=ev=>{ev.preventDefault();const d=new FormData(f),p=s.plans.find(x=>x.id===f.dataset.plan);Object.assign(p,{name:d.get('name'),grade:d.get('grade'),current:amount(d.get('current')),target:amount(d.get('target')),apOld:amount(d.get('apOld')),apNew:amount(d.get('apNew')),confirmed:d.has('confirmed'),apConfirmed:d.has('apConfirmed'),selected:d.has('selected'),combatRole:d.get('combatRole'),combatNote:d.get('combatNote'),exploreNote:d.get('exploreNote')});save()};
 $('cp-total').innerHTML='<p>선택 '+e.chosen+'개 · '+(e.duplicate?'동료 명칭 중복/미입력: 동일 동료 중복 계산 제외':vector(e.cost))+'</p><p>'+feas(e.feasibility)+'</p><p>원정대 공통 기본 AP '+(e.delta==null?'미확인':'+'+fmt(e.delta)+'%p')+' · '+rosterText(e.impact)+'</p>'+(s.forecast.enabled?'<p>미래 수급 가정: '+(e.future?feas(e.future):'확인된 수급처 또는 비용 미입력')+' · 현재 보유량 변경 없음</p>':'')+'<small>보상 Q, 실제 동료 DPS 및 원정대 시즌 전용 능력은 별도. 재화별 실제 사용량을 비교하며 임의 골드 가치 환산은 하지 않습니다.</small>';
 $('cp-chars').innerHTML=chars.length?chars.map(c=>{const o=Object.hasOwn(s.operands,c.id)?s.operands[c.id]:{},r=e.impact.rows.find(x=>x.id===c.id);return '<article class="result-row"><form data-char="'+h(c.id)+'"><h3>'+h(c.name)+' · 현재 '+fmt(c.power)+' P</h3><div class="fields">'+input('orb','보주 가산점 O',o.orb)+input('baseRate','현재 전체 기본 AP 증가율(%)',o.baseRate)+'</div><div class="checks">'+check('confirmed','현재 P 기준 실제 인자 확인',o.confirmed&&o.p===c.power)+'</div><button>인자 저장</button></form><p>선택 묶음: '+(r?.after==null?'미확인 (또는 P 변경으로 재확인 필요)':fmt(r.after)+' P · +'+fmt(r.delta)+' P')+'</p></article>'}).join(''):'<p class="notice">숙제 현황에서 원정대 캐릭터를 추가하세요. 캐릭터 정보는 숙제판의 수동/공식 조회 P를 사용합니다.</p>';
 for(const f of $('cp-chars').querySelectorAll('form'))f.onsubmit=ev=>{ev.preventDefault();const d=new FormData(f),c=chars.find(x=>x.id===f.dataset.char);s.operands[c.id]={p:c.power,orb:amount(d.get('orb')),baseRate:amount(d.get('baseRate')),confirmed:d.has('confirmed')};save()}
}
$('cp-add').onclick=()=>{if(s.plans.length>=40)return notify('최대 40개 목표');const p=newPlan(crypto.randomUUID?.()||Math.random().toString(36).slice(2));s.plans.push(p);openPlans.add(p.id);save()};
$('cp-plans').onclick=e=>{const b=e.target.closest('[data-delete]');if(b){s.plans=s.plans.filter(x=>x.id!==b.dataset.delete);save()}};
$('cp-server').onchange=e=>{scope=JSON.parse(e.target.value);openPlans.clear();readBoard();scopeChoices();s=loadCompanionFor(localStorage,board,scope);render()};
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===COMPANION_KEY){readBoard();scopeChoices();s=loadCompanionFor(localStorage,board,scope);render()}});
render()

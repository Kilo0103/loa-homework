import {initial,pay} from './efficiency-core.mjs';
import {requiredCost,growthMetrics} from './growth-ranking.mjs';
const h=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const n=(v,d=2)=>finite(v)?v.toLocaleString('ko-KR',{maximumFractionDigits:d}):'—';
const plus=(v,d=2)=>finite(v)?(v>=0?'+':'')+n(v,d):'—';
const roundEq=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a),Math.abs(b));
const accessory=new Set(['necklace','earring1','earring2','ring1','ring2','bracelet','seal','relic']);
export const CATEGORIES=[['all','전체','•'],['honing','재련','재'],['gear-polish','장비 연마','연'],['accessory-polish','장신구 연마','장'],['phase','마력 주입','마'],['engraving','각인','각'],['gem','보석','보'],['grid','코어·젬','코'],['manual','기타','기']];
export function category(row){
 const family=row.displayFamily||row.family||row.kind||'',title=String(row.title||row.name||'');
 if(family==='engraving'||title.includes('각인'))return 'engraving';
 if(family==='honing'||title.includes('재련'))return 'honing';
 if(family==='phase'||/위상|마력 주입/.test(title))return 'phase';
 if(family==='polish'||title.includes('연마'))return accessory.has(row.displaySlot||row.slot)||/장신구|목걸이|귀걸이|반지|팔찌|인장|성물/.test(title)?'accessory-polish':'gear-polish';
 if(family==='gem'||family==='skill-gem'||title.includes('보석'))return 'gem';
 if(family==='grid'||/아크 그리드|코어|젬/.test(title))return 'grid';
 return 'manual';
}
export function stageText(row){
 const title=String(row.title||row.name||'');
 if(row.stageFrom!=null&&row.stageTo!=null){const stage=v=>typeof v==='number'?n(v,0):String(v);return stage(row.stageFrom)+' → '+stage(row.stageTo)}
 const match=title.match(/(?:\d+(?:\.\d+)?)(?:강|단계|레벨|Lv\.)?\s*(?:→|->)\s*(?:\d+(?:\.\d+)?)(?:강|단계|레벨|Lv\.)?/);
 if(match)return match[0].replace(/\s*(?:→|->)\s*/,' → ');
 if(row.phaseStage!==''&&row.phaseStage!=null&&Number.isInteger(Number(row.phaseStage))&&row.kind==='phase')return Number(row.phaseStage)+' → '+(Number(row.phaseStage)+1);
 return '직접 확인';
}
const catLabel=k=>CATEGORIES.find(x=>x[0]===k)?.[1]||'기타';
function icon(k){return '<span class="candidate-icon icon-'+h(k)+'" aria-hidden="true">'+h(CATEGORIES.find(x=>x[0]===k)?.[2]||'기')+'</span>'}
function materialText(c){
 const parts=[];
 if(finite(c?.books)&&c.books>0)parts.push(n(c.books)+' 각인 비법서');
 if(finite(c?.silver)&&c.silver>0)parts.push(n(c.silver)+' 실링');
 for(const m of c?.materials||[])if(finite(m.amount)&&m.amount>0)parts.push(h(m.name)+' '+n(m.amount)+'개'+(finite(m.shortage)&&m.shortage>0?' (부족 '+n(m.shortage)+'개)':''));
 return parts.join(' · ');
}
function fitFrom(result){
 if(result?.exact&&result.ok)return {ok:true,g:result.state.g,b:result.state.b,topup:result.state.topup};
 if(result?.conditionalSpend&&result.successProbability>=1-1e-8)return {ok:true,conditional:true,g:result.conditionalSpend.g,b:result.conditionalSpend.b,topup:result.conditionalSpend.topup};
 if(result?.conditionalSpend)return {ok:false,conditional:true,reason:'현재 예산 성공률 '+n(result.successProbability*100,2)+'%',g:null,b:null,topup:null};
 return {ok:false,reason:result?.reason||(result?.reasons||[]).join(' · ')||'조건 확인 필요'};
}
export function builtDisplay(item,base,prefs,prices={}){
 const {raw,b,r}=item,a=b.ok?b.action:null;
 if(!a)return {id:raw.id,title:raw.name,raw,b,r,displayFamily:raw.displayFamily,displaySlot:raw.displaySlot,ranking:'unknown',reason:b.reason};
 let c=requiredCost(a,prefs,{prices,baseP:base.p}),m=growthMetrics(base.p,a.deltaP,c?.known?c.gold:null);
 const confirmed=raw.costConfirmed===true;
 return {id:raw.id,title:a.name,raw,b,r,displayFamily:raw.displayFamily,displaySlot:raw.displaySlot,stageFrom:raw.stageFrom,stageTo:raw.stageTo,
   costView:c,metrics:m,resourceFit:fitFrom(r),ranking:confirmed&&c?.known&&finite(a.deltaP)&&a.deltaP>0?(c.conditional||a.distribution?'conditional':'verified'):'unknown',
   locked:raw.locked===true,expected:!!a.distribution||c?.expected===true,basis:a.basis,reason:!confirmed?'확인된 비용 입력 필요':!c?.known?'소모 비용/단가 미확인':a.deltaP<=0?'양수 증가량 없음':''};
}
function costLines(row){
 const c=row.costView||{},fit=row.resourceFit||{},parts=[];
 if(finite(c.gold))parts.push('<strong>'+n(c.gold,2)+' G</strong>');
 else parts.push('<span class="rank-muted">미확인</span>');
 if(finite(fit.g)&&finite(fit.b))parts.push('<small>유통 '+n(fit.g,0)+' · 귀속 '+n(fit.b,0)+'</small>');
 else if(finite(c.trade)&&finite(c.bound))parts.push('<small>필요 유통 '+n(c.trade,2)+' · 귀속 '+n(c.bound,2)+'</small>');
 else if(finite(c.direct)&&finite(c.market))parts.push('<small>직접 '+n(c.direct,2)+' · 시장 '+n(c.market,2)+'</small>');
 if(finite(c.silver)&&c.silver>0)parts.push('<small>'+n(c.silver,0)+' 실링</small>');
 if(c.expectedApprox)parts.push('<small>평균 수량 근사</small>');else if(row.expected||row.distribution||c.expected)parts.push('<small>기대 비용</small>');
 return parts.join('');
}
function effectLines(row){
 const m=row.metrics||{},upper=!finite(m.deltaP)&&finite(m.deltaPUpper),dp=upper?m.deltaPUpper:m.deltaP,percent=upper?m.percentUpper:m.percent;
 return '<strong class="rank-effect">'+(upper?'≤ ':'')+plus(dp,2)+(finite(dp)?' P':'')+'</strong><small>'+(upper?'상한 ':'')+plus(percent,4)+(finite(percent)?'%':'')+'</small>'+(finite(dp)&&upper?'<small>효과 상한 · 미확인 인자</small>':'');
}
function metricLines(row){
 const m=row.metrics||{},upper=!finite(m.deltaP)&&finite(m.deltaPUpper),g=row.costView?.gold;
 if(g===0&&finite(g))return '<strong class="rank-eff">'+(upper?'골드 0 G · 효율 미확인':'0 G / 1%')+'</strong><small>10만 G당: 해당 없음</small>';
 const goldPer=upper?m.goldPerPercentLower:m.goldPerPercent,per100=upper?m.deltaPer100kUpper:m.deltaPer100k;
 const value=finite(goldPer)?(upper?'≥ ':'')+n(goldPer,2)+' G':'—';
 const per=finite(per100)?(upper?'≤ ':'')+plus(per100,2)+' P':'—';
 return '<strong class="rank-eff">'+value+'<span class="sr-only"> 1%당 골드</span></strong><small>10만 G당 '+per+'</small>';
}
function stateBadge(row){
 if(row.locked)return '<span class="rank-state muted-state">잠금 · 경로 제외</span>';
 if(row.ranking==='conditional'||row.conditional)return '<span class="rank-state warn-state">조건부 · 경로 제외</span>';
 const fit=row.resourceFit||{};
 if(!fit.ok)return '<span class="rank-state warn-state">'+h(fit.reason||'보유량 부족 · 경로 제외')+'</span>';
 if(row.expected||row.distribution)return '<span class="rank-state warn-state">기댓값 · 결정 경로 제외</span>';
 return '<span class="rank-state good-state">현재 조건 충족</span>';
}
function controls(row){
 if(row.raw){
  const id=h(row.raw.id);
  return '<div class="form-actions">'+(row.raw.id.startsWith('auto:')?'<span class="task-meta">자동 후보</span>':'<button type="button" data-remove="'+id+'" class="small">삭제</button>')+'<button type="button" data-lock="'+id+'" class="small">'+(row.locked?'잠금 해제':'잠금')+'</button></div>';
 }
 return '<button type="button" class="small" data-edit-auto="'+h(row.id)+'">확인 · 설정</button>';
}
function details(row){
 const a=row.b?.action,c=row.costView||{},m=row.metrics||{},r=row.r,items=materialText(c),missing=Array.isArray(c.missing)?c.missing.join(' · '):c.missing;
 return '<div class="rank-detail"><p><b>'+h(row.title||row.name||'후보')+'</b> · '+h(row.source||row.basis||row.origin||a?.basis||'수동 입력')+'</p>'+
 (items?'<p>재료 및 실링: '+items+'</p>':'')+
 (row.raw?.commonPrice?'<p>가격: 이 캐릭터에서 입력한 공통 재료 단가</p>':'')+
 (missing?'<p class="rank-muted">'+h(missing)+'</p>':'')+
 (row.resourceFit?.reason?'<p class="bad">'+h(row.resourceFit.reason)+'</p>':'')+
 (r?.exact&&r.ok?'<p>실제 현재 재고/예산 기준 유통 '+n(r.state.g,0)+' G · 귀속 '+n(r.state.b,0)+' G · 유통 보충 '+n(r.state.topup,0)+' G</p>':'')+
 (a?.distribution?'<p>평균 시도 '+n(r?.expectedAttempts,2)+'회 · 천장 '+n(r?.maxAttempts,0)+'회 · 현재 예산 성공률 '+n((r?.successProbability??0)*100,2)+'%'+(r?.conditionalSpend?' · 성공 시 평균 유통 '+n(r.conditionalSpend.g,0)+' G / 귀속 '+n(r.conditionalSpend.b,0)+' G':'')+'</p>':'')+
 (a?.deltaQ!=null?'<p>입력한 Q 변화 '+plus(a.deltaQ)+' (해당 행동 한정)</p>':'<p class="task-meta">Q 변화는 확인되지 않았습니다.</p>')+
 '<p class="task-meta">비용 효율은 확인된 지급 골드(귀속+유통 합계)만 비교합니다. 실링/비법서/구매 불가 재료는 골드로 임의 환산하지 않습니다.</p>'+controls(row)+'</div>';
}
function comparable(row){return row.ranking==='verified'&&finite(row.metrics?.deltaP)&&row.metrics.deltaP>0&&finite(row.costView?.gold)}
function conditional(row){return row.ranking==='conditional'&&finite(row.metrics?.deltaPUpper??row.metrics?.deltaP)&&finite(row.costView?.gold)}
export function rankingMarkup(rows,{filter='all',sort='efficiency',opened=new Set()}={}){
 let selected=rows.filter(r=>filter==='all'||category(r)===filter);
 const rank=selected.filter(comparable),conditionalRows=selected.filter(r=>!comparable(r)&&conditional(r)),unknown=selected.filter(r=>!comparable(r)&&!conditional(r));
 const value=row=>{
  if(sort==='power')return -(row.metrics?.deltaP??-Infinity);
  if(sort==='trade'&&finite(row.resourceFit?.g))return row.resourceFit.g;
  if(sort==='bound'&&finite(row.resourceFit?.b))return row.resourceFit.b;
  if(sort==='cost')return row.costView?.gold??Infinity;
  if(sort==='per100k')return row.costView?.gold===0?-Infinity:-(row.metrics?.deltaPer100k??-Infinity);
  return row.costView?.gold===0?0:row.metrics?.goldPerPercent??Infinity;
 };
 rank.sort((a,b)=>value(a)-value(b)||String(a.title).localeCompare(String(b.title),'ko'));
 let html='<div class="eff-table-shell"><table class="eff-rank-table"><thead><tr><th scope="col">순위 · 성장 대상</th><th scope="col">단계</th><th scope="col">예상 골드·실링</th><th scope="col">전투력 증가</th><th scope="col">1%당 골드</th><th scope="col">상세</th></tr></thead><tbody>';
 const all=[...rank,...conditionalRows];
 if(!all.length)html+='<tr class="rank-empty"><td colspan="6">검증 가능한 전투력·비용 후보가 없습니다. 아래 보류 목록과 조건을 확인하세요.</td></tr>';
 all.forEach((row,i)=>{
  const family=category(row),title=row.title||row.name||'후보',id='rank-detail-'+i,open=opened.has(row.id),rankNo=i<rank.length?(row.locked?'—':String(i+1)):'조건';
  html+='<tr class="rank-main'+(i>=rank.length?' conditional-row':'')+'"><td data-label="성장 대상"><div class="rank-name"><span class="rank-position">'+rankNo+'</span>'+icon(family)+'<span><strong>'+h(title)+'</strong><small>'+h(catLabel(family))+' · '+stateBadge(row)+'</small></span></div></td>'+
   '<td data-label="단계" class="rank-stage">'+h(stageText(row.raw?{...row.raw,...row}:row))+'</td><td data-label="예상 골드·실링">'+costLines(row)+'</td><td data-label="전투력 증가">'+effectLines(row)+'</td><td data-label="1%당 골드">'+metricLines(row)+'</td>'+
   '<td class="rank-toggle-cell"><button type="button" class="rank-expand" aria-label="'+h(title)+' 상세" aria-expanded="'+open+'" aria-controls="'+id+'" data-row-toggle="'+h(row.id)+'">'+(open?'▴':'▾')+'</button></td></tr>'+
   '<tr class="rank-detail-row" id="'+id+'" '+(open?'':'hidden')+'><td colspan="6">'+details(row)+'</td></tr>';
 });
 html+='</tbody></table></div>';
 if(unknown.length)html+='<details class="rank-unresolved" data-unranked><summary>보류 · 검증되지 않은 후보 '+unknown.length+'개</summary><div class="rank-unknown-list">'+unknown.map(row=>'<article class="rank-unknown"><div><b>'+h(row.title||row.name||'후보')+'</b><small>'+h(row.reason||row.missing?.join?.(' · ')||row.resourceFit?.reason||'효과 또는 비용 미확인')+'</small><small>'+ (finite(row.costView?.gold)?'알려진 골드 '+n(row.costView.gold,2)+' G · ':'')+(finite(row.metrics?.deltaP)?'알려진 효과 '+plus(row.metrics.deltaP)+' P':'')+'</small></div>'+controls(row)+'</article>').join('')+'</div></details>';
 return {html,rankCount:rank.length,conditionalCount:conditionalRows.length,unknownCount:unknown.length};
}
export function traceRoute(base,prefs,actions,route){
 const by=new Map(actions.map(a=>[a.id,a])),steps=[];let state=initial(base,prefs);
 for(const id of route.path||[]){
  const a=by.get(id);if(!a||a.distribution)return null;
  const paid=pay(state,a.cost,prefs);if(!paid.ok)return null;
  const p=a.combine?(state.p-state.orb)*a.ratio+state.orb:state.p+a.deltaP;
  if(!finite(p))return null;
  steps.push({id,title:a.name,category:category(a),stage:stageText(a),p,deltaP:p-state.p,g:paid.state.g-state.g,b:paid.state.b-state.b,topup:paid.state.topup-state.topup,
   silver:(paid.state.used?.['실링']||0)-(state.used?.['실링']||0),cumulativeG:paid.state.g,cumulativeB:paid.state.b});
  state={...paid.state,p,path:[...state.path,id]};
 }
 if(!roundEq(state.p,route.p)||!roundEq(state.g,route.g)||!roundEq(state.b,route.b))return null;
 return steps;
}
const routeSummary=s=>'<div class="route-cost-line"><span>유통 <b>'+n(s.g,0)+' G</b></span><span>귀속 <b>'+n(s.b,0)+' G</b></span><span>실링 <b>'+n(s.used?.['실링']||0,0)+'</b></span>'+(s.topup?'<span>유통 보충 '+n(s.topup,0)+' G</span>':'')+'</div>';
export function routeMarkup(res,base,prefs,actions,selected=0){
 if(!res?.routes?.length)return '';
 const index=Math.min(Math.max(0,selected),res.routes.length-1),route=res.routes[index],trace=traceRoute(base,prefs,actions,route),dp=route.p-base.p;
 let html='<div class="route-top"><div><span class="rank-muted">선택 경로 최종 전투력</span><b class="route-final">'+n(route.p)+' P</b><small>'+plus(dp)+' P · '+plus(base.p>0?dp/base.p*100:null,3)+'%'+(route.q==null?' · Q 미확인':' · Q '+n(route.q))+'</small></div><span class="rank-state '+(route.path.length?'good-state':'muted-state')+'">'+(route.path.length?route.path.length+'단계 검증 경로':'검증된 변화 없음')+'</span></div>'+routeSummary(route);
 if(trace?.length)html+='<ol class="route-steps" aria-label="추천 성장 순서">'+trace.map((s,i)=>{
  const g=s.g+s.b,per=g>0?s.deltaP*100000/g:null,tip=(i+1)+'단계 '+s.title+' · 비용 유통 '+n(s.g,0)+' G, 귀속 '+n(s.b,0)+' G · 전투력 '+plus(s.deltaP)+' P · 10만 G당 '+(finite(per)?plus(per)+' P':'해당 없음');
  return '<li><details class="route-step"><summary title="'+h(tip)+'" aria-label="'+h(tip)+'"><span class="route-number">'+(i+1)+'</span>'+icon(s.category)+'<span><b>'+h(s.title)+'</b><small>'+plus(s.deltaP)+' P</small></span></summary><div class="route-step-info"><span>변화 '+h(s.stage)+'</span><span>단계 비용 '+n(g,0)+' G (유통 '+n(s.g,0)+' · 귀속 '+n(s.b,0)+')</span><span>실링 '+n(s.silver,0)+'</span><span>누적 '+n(s.p)+' P</span><span>10만 G당 '+(finite(per)?plus(per)+' P':'해당 없음')+'</span></div></details></li>';
 }).join('')+'</ol>';
 else if(route.path.length)html+='<p class="task-meta">단계별 상태 재검증이 필요합니다. 검증된 최종 합계: '+h(route.path.map(id=>actions.find(a=>a.id===id)?.name||id).join(' → '))+'</p>';
 if(res.routes.length>1)html+='<details class="route-alternatives"><summary>다른 검증 경로 '+(res.routes.length-1)+'개 비교</summary><div class="route-alt-list">'+res.routes.map((s,i)=>i===index?'':'<button type="button" data-route-index="'+i+'"><span>'+n(s.p)+' P · '+s.path.length+'단계</span><small>유통 '+n(s.g,0)+' G · 귀속 '+n(s.b,0)+' G</small></button>').join('')+'</div></details>';
 return html;
}

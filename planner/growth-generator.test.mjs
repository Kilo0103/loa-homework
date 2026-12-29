import assert from 'node:assert/strict';
import {normalizeArmory,parseEquipmentTooltip,fetchArmory,engravingRelativePreview,engravingFactor,apValue,relativePower,generateGrowth,buildSolverActions,simulateOperandChanges} from './growth-generator.mjs';
import {emptyInventory,solve,singleAnalysis} from './efficiency-core.mjs';
const tooltip=(ilvl,fields,labels=[])=>JSON.stringify({Element_001:{type:'ItemTitle',value:{leftStr2:'<FONT>아이템 레벨 '+ilvl+' (티어 4)</FONT>'}},Element_004:{type:'ItemPartBox',value:{Element_000:'기본 효과',Element_001:fields}},...Object.fromEntries(labels.map((x,i)=>['Element_'+(6+i),{type:'ItemPartBox',value:{Element_000:x,Element_001:'IGNORED_SECRET_HTML'}}]))});
const fixture={
 ArmoryProfile:{CharacterName:'Synthetic fixture',ServerName:'Test',CharacterClassName:'브레이커',ItemAvgLevel:'1,710.00',CombatPower:'1,099.95',Stats:[{Type:'Prowess',Value:'500',Tooltip:['<private>']},{Type:'AttackPower',Value:'304,810'}]},
 ArmoryEquipment:[{Type:'Helmet',Name:'희귀 투구',Grade:'Rare',EnhanceLevel:5,EnhanceTier:4,EnchantLevel:0,Tooltip:tooltip(1700,'힘 +100000<BR>민첩 +100000<BR>지능 +100000',['[재련] 5단계','[연마] 0단계'])},{Type:'Belt',Name:'허리띠',Grade:'Rare',EnhanceLevel:0,EnhanceTier:4,EnchantLevel:0,Tooltip:tooltip(1700,'힘 +100000<BR>민첩 +100000<BR>지능 +100000',['[재련] 0단계','[연마] 0단계'])},{Type:'Bracelet',Name:'팔찌',Grade:'Rare',EnhanceLevel:0,EnchantLevel:0},{Type:'Necklace',Name:'목걸이',Grade:'Rare',EnhanceLevel:0,EnchantLevel:0},{Type:'Ring',Name:'반지 A',Grade:'Rare'},{Type:'Ring',Name:'반지 B',Grade:'Rare'},{Type:'mystery',Name:'미확인 장착물'}],
 ArmoryEngraving:{Effects:[{Name:'저주받은 인형',Grade:'Relic',Level:0,EnhanceLevel:0},{Name:'원한',Grade:'Relic',Level:4,EnhanceLevel:1},{Name:'타격의 대가',Grade:'Relic',Level:3,EnhanceLevel:1},{Name:'전문의',Grade:'Relic',Level:4,EnhanceLevel:0},{Name:'기타',Grade:'Relic',Level:4,EnhanceLevel:7}]},
 ArmorySkills:[{Name:'Test skill',DamageGem:{Name:'피해',Level:'10',Grade:'Relic'},HasteGem:{Name:'가속',Level:'11',Grade:'Ancient'}}],ArkGrid:{Slots:[{},{}]}
};
const s=normalizeArmory(fixture,{asOf:'2026-12-29T00:00:00Z'});
assert.equal(s.base.p,1099.95);assert.equal(s.base.level,1710);assert.equal(s.base.q,null);assert.equal(s.stats[0].type,'Prowess');
assert(!JSON.stringify(s).includes('<private>'));assert(!JSON.stringify(s).includes('IGNORED_SECRET_HTML'));assert.equal(s.equipment.filter(x=>x.slot==='ring').length,2);assert.notEqual(s.equipment[4].id,s.equipment[5].id);
assert.equal(s.equipment[4].rawFields.EnhanceLevel,null);assert.equal(s.equipment.find(x=>x.apiType==='mystery').slot,null);
assert.equal(s.skills.length,2);assert.equal(s.present.arkgrid,true);
const gearTypes=['무기','투구','견갑','상의','하의','장갑','허리띠','완갑','목걸이','귀걸이','귀걸이','반지','반지','팔찌','인장','성물'];
let si=0,wi=0;
const realShape={ArmoryProfile:{CharacterName:'Synthetic schema v11',CombatPower:'1099.95',Stats:[{Type:'공격력',Value:'304810',Tooltip:['힘, 민첩, 지능과 무기 공격력을 기반으로 증가한 기본 공격력은 303837 입니다.','SECRET_NOT_RETAINED']}]},ArmoryEquipment:gearTypes.map((Type,i)=>{
 const w=['무기','완갑','인장','성물'].includes(Type),n=w?(++wi===4?84082:80000):(++si===12?153596:100000);
 const fields=w?'무기 공격력 +'+n:'힘 +'+n+'<BR>민첩 +'+n+'<BR>지능 +'+n;
 const labels=['[연마] '+(Type==='무기'?4:1)+'단계'];
 if(i<8)labels.push('[재련] '+(Type==='무기'?9:5)+'단계');
 if(Type==='인장')labels.push('[마력 주입] 위상 2단계');
 return {Type,Grade:'희귀',EnhanceLevel:i<8?9:0,EnhanceTier:i<8?4:0,EnchantLevel:i<8?0:1,Tooltip:tooltip(i<8?1720:1705,fields,labels)}
})};
const observed=normalizeArmory(realShape);
assert.equal(observed.derived.equipmentCount,16);assert.equal(observed.derived.mainStat,1253596);assert.equal(observed.derived.weaponAP,324082);assert.equal(observed.derived.baseAP,303837);assert.equal(observed.derived.gearAverage,1720);assert.equal(observed.derived.accessoryAverage,1705);assert(!JSON.stringify(observed).includes('SECRET_NOT_RETAINED'));assert(!JSON.stringify(observed).includes('IGNORED_SECRET_HTML'));
assert.equal(observed.equipment[0].derived.polish,4);assert.equal(observed.equipment[0].derived.honing,9);assert.equal(observed.equipment[0].derived.tier,4);assert.equal(observed.equipment.find(e=>e.slot==='bracelet').derived.phase,null);assert.equal(observed.equipment.find(e=>e.slot==='relic').derived.phase,null);assert.equal(observed.equipment.find(e=>e.slot==='sigil').derived.phase,2);
let actualGen=generateGrowth(observed);assert(actualGen.rows.some(r=>r.title==='무기 연마 4→5'));assert(actualGen.rows.some(r=>r.title==='무기 재련 9→10'));assert(actualGen.rows.some(r=>r.title==='인장 위상 2→3'));assert(actualGen.rows.some(r=>r.slot==='relic'&&r.family==='phase'&&r.phase===null));
const partial=normalizeArmory({...realShape,ArmoryEquipment:realShape.ArmoryEquipment.slice(0,15)});assert.equal(partial.derived.mainStat,null);assert.equal(partial.derived.weaponAP,null);assert.equal(partial.derived.accessoryAverage,null);
const wrong=normalizeArmory({...realShape,ArmoryEquipment:realShape.ArmoryEquipment.map((e,i)=>i===1?{...e,Tooltip:tooltip(1720,'힘 +10<BR>민첩 +20<BR>지능 +30',['[연마] 1단계'])}:e)});assert.equal(wrong.derived.mainStat,null);
assert.equal(parseEquipmentTooltip(tooltip(1700,'힘 +1<BR>민첩 +1<BR>지능 +1',['[연마] 1단계','[연마] 2단계'])).polish,null);
assert.equal(parseEquipmentTooltip('<not-json>').tier,null);
let gen=generateGrowth(s);
assert.equal(gen.ready.length,0);
const previewGen=generateGrowth(s,{mapping:{engravingConfirmed:true}}),preview=engravingRelativePreview(previewGen);assert(preview.length>0);assert(preview.every(x=>x.relativePercent>0&&x.books>0&&x.silver>0));assert.equal(previewGen.ready.length,0);assert.equal(buildSolverActions(previewGen).length,0);assert.equal(engravingRelativePreview(generateGrowth(s,{orb:0,mapping:{engravingConfirmed:true}})).length,0);assert(gen.rows.some(r=>r.deltaP===null&&r.missing.includes('슬롯 레벨 확인 (공식 API 원시값 의미)')));
assert(gen.rows.some(r=>r.family==='phase'&&r.phase===null));assert(gen.rows.some(r=>r.family==='unknown'));assert.equal(generateGrowth(s,{mapping:{equipmentConfirmed:true}}).rows.find(r=>r.id===s.equipment[2].id+':polish').current,null);
assert.equal(generateGrowth(normalizeArmory({CharacterName:'Manual only',CombatPower:'N/A'})).base.p,null);
assert.throws(()=>normalizeArmory({}));
const ap={mainStat:1253596,weaponAP:324082,statMultiplier:1,fixedAP:0,basicMultiplier:1.0123,honingMultiplier:(14000+1388)/14000,chaosAP:0,gridMultiplier:1.0032};
assert(apValue(ap,'dealer')>0);assert.equal(apValue({...ap,chaosAP:null},'dealer'),null);assert(apValue({...ap,chaosAP:null},'support')>0);
const sup={orb:0,role:'dealer',mapping:{equipmentConfirmed:true,engravingConfirmed:true},apBefore:ap,slots:{
 [s.equipment[0].id]:{tier:4,polishNext:{effectVerified:true,apDelta:{mainStat:2943},apDeltasAdditiveConfirmed:true}},
 [s.equipment[1].id]:{tier:4,honingNext:{effectVerified:true,apDelta:{honingMultiplier:22/14000}}},
 [s.equipment[2].id]:{phase:0,phaseXP:0,phaseNext:{firstCostConfirmed:true,unitPrice:253,eligible:'bound',effectVerified:true,oldEffect:1,newEffect:1.002,retainsStoredOptions:true}},
 [s.equipment[3].id]:{phase:1,phaseXP:0,phaseNext:{costConfirmed:true,cost:{direct:1000,market:0,books:0,silver:0,amount:10,material:'장신구 마력핵',unitPrice:253,required:false,eligible:'bound'},effectVerified:true,oldEffect:1,newEffect:1.002,retainsStoredOptions:true}}
},engravings:{[s.engravings[0].id]:{costConfirmed:true,cost:{direct:0,market:0,books:100,silver:50000,amount:0,eligible:'trade'}}}};
gen=generateGrowth(s,sup);
const find=(id)=>gen.rows.find(x=>x.id===id);
const helmet=find(s.equipment[0].id+':polish');assert.equal(helmet.status,'ready');assert.equal(helmet.cost.material,'미연마 희귀 투구');assert.equal(helmet.cost.silver,1500);assert.equal(helmet.cost.direct,0);assert(Math.abs(helmet.deltaP-1.29)<.005);
const belt=find(s.equipment[1].id+':honing');assert.equal(belt.status,'conditional');assert(Math.abs(belt.deltaP-1.57)<.005);
const bracelet=find(s.equipment[2].id+':phase');assert.equal(bracelet.status,'conditional');assert.equal(bracelet.cost.direct,1000);assert.equal(bracelet.cost.amount,10);assert(!gen.ready.includes(bracelet));
const necklace=find(s.equipment[3].id+':phase');assert.equal(necklace.status,'ready');assert(Math.abs(necklace.distribution.expected-29.0395)<.001);
const engr=find(s.engravings[0].id+':slot');assert(Math.abs(engr.deltaP-7.17)<.005);assert.equal(engr.status,'ready');
const a=find(s.engravings[1].id+':slot'),b=find(s.engravings[2].id+':slot');assert.equal(a.status,'ready');assert.equal(b.status,'ready');
assert.equal(a.cost.books,140);assert.equal(a.cost.silver,100000);
for(const [slot,books,silver] of [[0,100,50000],[1,140,100000],[2,180,200000],[3,240,500000],[4,300,1000000],[5,360,2000000],[6,450,5000000]]){const gg=generateGrowth(s,{orb:0,engravings:{[s.engravings[1].id]:{bookRank:0,slotLevel:slot}}});const row=gg.rows.find(x=>x.group===s.engravings[1].id);assert.equal(row.cost.books,books);assert.equal(row.cost.silver,silver)}
assert.equal(generateGrowth(s,{orb:0,engravings:{[s.engravings[1].id]:{bookRank:0,slotLevel:7}}}).rows.find(x=>x.group===s.engravings[1].id),undefined);
assert.equal(find(s.engravings[3].id+':slot').status,'needs-input');assert.equal(find(s.engravings[4].id+':slot'),undefined);
assert.equal(engravingFactor(3,1),1.18);assert.equal(engravingFactor(4,1),1.1875);
const combined=simulateOperandChanges(gen.base,'dealer',ap,[helmet,a,b]);assert(combined.ok);assert(combined.p>gen.base.p+helmet.deltaP+a.deltaP+b.deltaP);assert.equal(combined.q,null);
assert.equal(simulateOperandChanges(gen.base,'dealer',ap,[helmet,helmet]).ok,false);
assert.equal(simulateOperandChanges(gen.base,'dealer',ap,[belt]).ok,false);
const actions=buildSolverActions(gen);assert(actions.some(a=>a.name.includes('투구')));assert(actions.some(a=>a.distribution));
const prefs={tradeBudget:null,boundEntered:false,bound:0,topupOn:false,topupCap:0,reserveOn:false,reserve:0,materials:{...emptyInventory(),'미연마 희귀 투구':1,'실링':1500}};
assert(solve(gen.base,prefs,actions,{mode:'p',target:1100}).routes.some(r=>r.g===0));
assert.equal(solve(gen.base,prefs,actions,{mode:'q',target:1100}).routes.length,0);
const phaseAction=actions.find(a=>a.distribution);
const expected=singleAnalysis(gen.base,{...prefs,materials:emptyInventory()},phaseAction);assert(expected.successProbability>.999999);assert(Math.abs(expected.conditionalSpend.g-3530*necklace.distribution.expected)<.01);
const missing=generateGrowth(s,{...sup,apBefore:{...ap,mainStat:null}});assert.equal(missing.rows.find(r=>r.id===helmet.id).deltaP,null);
assert.equal(relativePower(1000,1100,1.1),null);
let calls=0;const longKey='x'.repeat(501),looked=await fetchArmory('Synthetic fixture',longKey,{fetcher:async(url,opts)=>{calls++;assert(!url.includes(longKey));assert.equal(opts.headers.authorization,'bearer '+longKey);assert(url.includes('filters=profiles%2Bequipment'));return {ok:true,json:async()=>fixture}}});
assert(calls===1);assert.equal(looked.base.p,1099.95);assert(!JSON.stringify(looked).includes(longKey));
await assert.rejects(()=>fetchArmory('x','abc',{fetcher:async()=>({ok:false,status:401})}),/HTTP 401/);
await assert.rejects(()=>fetchArmory('x','abc',{fetcher:async()=>{throw Error('SECRET abc')}}),/네트워크 오류/);
console.log('PASS: official schema normalization; raw fields gated; zero/unknown distinction; engraving, AP ratio, rare helmet, phase expected, first infusion stochastic, Q and role separation, no stored API token, exact solver adapter');

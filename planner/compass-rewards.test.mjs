import assert from 'node:assert/strict';
import {compassSlots,averageGearLevels,compassGearGrade,compassCutProgress,rewardBundle,mergeVectors,compareActualOffers,dispatchReserve,commissionGold,commissionDay,creditOptimizerPrefs} from './compass-rewards.mjs';
let n=0;function test(fn){fn();n++}
test(()=>assert.equal(compassSlots({scope:'character',xp:600}).slots,6));
test(()=>assert.equal(compassSlots({scope:'roster',xp:400,blessing:true}).picks,2));
test(()=>assert.equal(compassSlots({scope:'roster',xp:800,blessing:true}).slots,6));
test(()=>assert.equal(compassSlots({scope:'character',xp:1000,eligible:false}).slots,0));
test(()=>assert.equal(compassSlots({scope:'character',xp:99,blessing:true}).needsConfirmation,true));
test(()=>assert.equal(averageGearLevels([1700,1700,1700,1700,1725,1725,1725,1725]),1712.5));
test(()=>assert.equal(compassGearGrade(1799.99).grade,'relic'));
test(()=>assert.equal(compassGearGrade(1825,'special').specialVariantProbability,.05));
const char={scope:'character',owner:'c1',q:9,gearAverage:1800,accessoryAverage:1775};
const roster={scope:'roster',owner:'c1',q:9};
const offer=(id,type,tier='normal',binding='unknown')=>({id,type,tier,binding});
test(()=>assert.equal(rewardBundle(offer('a','boundGold','special'),char).boundGold.c1,105000));
test(()=>assert.equal(rewardBundle(offer('a','weapon','special'),char).gear[0].quantity,2));
test(()=>assert.equal(rewardBundle(offer('a','ring'),char).gear[0].grade,'relic'));
test(()=>assert.equal(rewardBundle(offer('a','ring'),{...char,q:undefined}).gear[0].grade,'relic'));
test(()=>assert.equal(rewardBundle(offer('a','gem','special','tradeable'),roster).gemUnits1,126));
test(()=>assert.equal(rewardBundle(offer('a','gem','special'),roster).gemUnits1,0));
test(()=>assert.equal(rewardBundle(offer('a','gem','special','character-bound'),roster).gemUnits1,0));
test(()=>assert.equal(rewardBundle(offer('a','arkGridGem','special'),char).items[0].asset,'ark-grid-gem:heroic-fixed-option'));
test(()=>assert.equal(rewardBundle(offer('a','silver','special'),{...roster,q:2}).silver,3500000));
test(()=>assert.equal(rewardBundle(offer('a','accessoryManaCore','special'),char).items[0].quantity,126));
test(()=>assert.throws(()=>rewardBundle(offer('a','boundGold'),{...char,q:10})));
test(()=>assert.throws(()=>rewardBundle(offer('a','gem'),char)));
test(()=>assert.equal(mergeVectors(rewardBundle(offer('a','boundGold'),char),rewardBundle(offer('b','boundGold','special'),char)).boundGold.c1,157500));
test(()=>assert.throws(()=>compareActualOffers({context:char,xp:600,offers:[offer('a','boundGold'),offer('b','boundGold')]})));
test(()=>{
 const offers=[offer('a','boundGold'),offer('b','boundGold','special'),offer('c','weapon')];
 const r=compareActualOffers({context:char,xp:100,blessing:true,offers,
 evaluate:(_,v)=>({feasible:true,requiredCirculating:1,requiredBound:100000-(v.boundGold.c1||0)})});
 assert.equal(r.candidates.length,3);assert.deepEqual(r.paretoIds,[['a','b']]);assert.equal(r.complete,true);
});
test(()=>assert.equal(compareActualOffers({context:char,xp:600,offers:[offer('a','boundGold')]}).complete,false));
test(()=>assert.equal(commissionGold(1,7),9800));
test(()=>assert.equal(commissionDay({directByChar:{a:5},dispatchByChar:{b:5}}).feasible,true));
test(()=>assert.equal(commissionDay({directByChar:{a:4},dispatchByChar:{b:5}}).feasible,false));
test(()=>assert.throws(()=>commissionDay({dispatchByChar:{b:6}})));
test(()=>{
 const r=dispatchReserve({characterId:'c1',openingBound:100,events:[
 {type:'dispatch',cost:300},{type:'boundIncome',confirmed:false,amount:99999},{type:'boundIncome',confirmed:true,amount:500},
 {type:'dispatch',ticket:true},{type:'dispatch',cost:300}]});
 assert.equal(r.knownAdditionalReserve,200);assert.equal(r.knownMinimumOpeningReserve,300);assert.equal(r.knownEndingBalance,0);assert.equal(r.safeToSpendNow,0);
});
test(()=>assert.equal(dispatchReserve({characterId:'a',openingBound:500,events:[{type:'dispatch'}]}).safeToSpendNow,null));
test(()=>{
 const r=creditOptimizerPrefs({bound:100,materials:{'장신구 마력핵':5}},mergeVectors(
   rewardBundle(offer('a','boundGold'),char),rewardBundle(offer('b','accessoryManaCore','normal','character-bound'),char)),
 {charId:'c1',assetMap:{'accessory-mana-core':'장신구 마력핵'}});
 assert.equal(r.prefs.bound,52600);assert.equal(r.prefs.materials['장신구 마력핵'],68);
});
test(()=>assert.equal(creditOptimizerPrefs({bound:100},rewardBundle(offer('a','boundGold'),char),{charId:'c2'}).prefs.bound,100));
test(()=>assert.equal(creditOptimizerPrefs({materials:{}},rewardBundle(offer('a','relicManaCore'),char),{charId:'c1',assetMap:{'relic-mana-core':'보구 마력핵'}}).prefs.materials['보구 마력핵'],undefined));
console.log(n+' tests passed');
import {raidReward,forecastLedger,externalActualBundle} from './compass-rewards.mjs';
const ra={characterId:'c',raid:'세르카:하드',mode:'party',il:1715,p:2650,designated:true,allSixDesignated:true,goldChecked:true};
assert.equal(raidReward(ra).bundle.boundGold.c,31500);
assert.equal(raidReward({...ra,designated:false}).bundle.boundGold.c,42000);
assert.equal(raidReward({...ra,designated:false,allSixDesignated:false}).bundle.boundGold.c,31500);
assert.equal(raidReward({...ra,il:1700}).eligible,true);
assert.equal(raidReward({...ra,il:1700,entryRule:'2026-12-23'}).eligible,false);
assert.equal(raidReward({...ra,il:null,p:2649}).eligible,false);
assert.equal(raidReward({...ra,entryRule:'2026-12-30'}).known,true);
assert.equal(raidReward({...ra,entryRule:'2026-12-31'}).known,false);
assert.equal(forecastLedger({characterId:'c',events:[{type:'boundIncome',amount:1000,plan:true},{type:'dispatch',cost:300}]}).reserve.knownAdditionalReserve,300);
assert.equal(externalActualBundle({id:'x',characterId:'c',source:'actual tooltip',items:[{asset:'x',quantity:2,binding:'unknown'}]}).bundle.unresolved.length,1);
console.log('7 additional tests passed');
import {frontierGemForecast} from './compass-rewards.mjs';
assert.deepEqual(frontierGemForecast([1,15,0,null]).units,249);
assert.equal(frontierGemForecast([1,15,0,null]).unknown,1);
assert.equal(creditOptimizerPrefs({tradeBudget:100,materials:{}},{boundGold:{},circulatingGold:1000},{charId:'c1'}).prefs.tradeBudget,100);
assert.equal(creditOptimizerPrefs({materials:{}},rewardBundle({...offer('h','head'),unpolishedConfirmed:true},{...char,gearAverage:1700}),{charId:'c1'}).prefs.materials['미연마 희귀 투구'],1);
console.log('4 forecast/budget/inventory tests passed');

test(()=>{const r=compassCutProgress(1710);assert.equal(r.next,1725);assert.equal(r.sumGap,120);assert.equal(r.stepEquivalents,24);assert.equal(r.nextGrade.grade,'heroic')});
test(()=>{const r=compassCutProgress(1799.375);assert.equal(r.next,1800);assert.equal(r.sumGap,5);assert.equal(r.stepEquivalents,1)});
test(()=>{const r=compassCutProgress(1800);assert.equal(r.next,1825);assert.equal(r.nextGrade.specialVariantProbability,.01);assert.equal(r.stepEquivalents,40)});
test(()=>{assert.equal(compassCutProgress(1825).next,null);assert.equal(compassCutProgress(null).known,false);assert.equal(compassCutProgress('1710').known,false)});console.log('4 current cutoff distance tests passed');

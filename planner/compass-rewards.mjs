// Lost Ark KR 2부. 2026-12-29 review. No network, no scalar pricing.
export const SOURCES = Object.freeze({
  patch:'https://lostark.game.onstove.com/News/Notice/Views/13623',
  compassGuide:'https://lostark.game.onstove.com/GameGuide/Pages/황금%20나침반',
  compassProbability:'https://lostark.game.onstove.com/Probability/황금%20나침반',
  commissionGuide:'https://lostark.game.onstove.com/GameGuide/Pages/모험가%20의뢰',
  commissionProbability:'https://lostark.game.onstove.com/Probability/모험가%20의뢰',
  raidTable:'https://mokoko.co.kr/guide/gold',
});
const dailyGold = [1400,1500,1700,1800,1900,2100,2200,2400,2500];
const compassGold = [15000,16500,19500,24000,31500,36000,40500,45000,52500];
const compassGem = [35,39,42,46,49,53,56,60,63];
const compassRelicCore = [6,7,8,10,13,14,16,18,21];
const compassEngraving = [6,7,7,8,8,9,10,10,11];
const compassFusion = [40,44,52,64,84,96,108,120,140];
const compassSilver = [[1600000,3200000],[1700000,3500000],[1900000,3800000],[2000000,4100000],[2200000,4400000],[2400000,4800000],[2500000,5100000],[2700000,5400000],[2800000,5700000]];
const gridGem = [
  [['heroic-random',2],['heroic-random',4]],
  [['heroic-random',2],['heroic-random',5]],
  [['heroic-random',3],['heroic-random',6]],
  [['heroic-random',3],['heroic-choice',3]],
  [['heroic-random',4],['heroic-choice',4]],
  [['heroic-random',4],['heroic-choice',5]],
  [['heroic-choice',1],['heroic-choice',6]],
  [['heroic-choice',2],['heroic-choice',7]],
  [['heroic-choice',3],['heroic-fixed-option',2]],
];
const cards=[
 [['rare-legendary-random',10],['heroic-legendary-random',5]],
 [['rare-legendary-random',10],['heroic-legendary-random',6]],
 [['heroic-legendary-random',5],['heroic-legendary-random',7]],
 [['heroic-legendary-random',6],['legendary-random',2]],
 [['heroic-legendary-random',7],['legendary-random',2]],
 [['heroic-legendary-random',8],['legendary-random',3]],
 [['legendary-random',2],['legendary-random',3]],
 [['legendary-random',2],['legendary-random',4]],
 [['legendary-random',2],['legendary-random',4]],
];
export const CHARACTER_WEIGHTS=Object.freeze({
  weapon:5,gauntlet:5,head:5,chest:5,legs:5,shoulder:5,gloves:5,belt:5,
  seal:5,relic:5,necklace:5,earring:10,ring:10,bracelet:5,
  boundGold:5,arkGridGem:5,relicManaCore:5,accessoryManaCore:5,
});
export const ROSTER_TYPES=Object.freeze(['gem','relicEngravingBag','cardPack','engravingManual','silver','fusion']);
const EQUIPMENT=['weapon','gauntlet','head','chest','legs','shoulder','gloves','belt'];
const ACCESSORIES=['seal','relic','necklace','earring','ring','bracelet'];
const GRADE=['rare','heroic','legendary','relic','ancient'];
const GATE=[1700,1725,1750,1775,1800];
const isInt = n => Number.isSafeInteger(n) && n >= 0;
function requireInt(n,label){if(!isInt(n))throw Error(label+' must be a nonnegative safe integer');return n;}
function qIndex(q){if(!Number.isInteger(q)||q<1||q>9)throw Error('reward grade must be manually verified 1..9');return q-1;}
function requireScope(scope){if(!['character','roster'].includes(scope))throw Error('invalid scope');return scope;}
function requireTier(tier){if(!['normal','special'].includes(tier))throw Error('invalid slot grade');return tier;}
function requireId(id){if(typeof id!=='string'||!id.trim())throw Error('character id required');return id;}
export const COMPASS_TABLE=Object.freeze({dailyGold:Object.freeze(dailyGold),compassGold:Object.freeze(compassGold),compassGem:Object.freeze(compassGem)});
export const RULES=Object.freeze({
  weeklyReset:'Wednesday 06:00 KST',dailyReset:'06:00 KST',
  gradeProbability:{regular:{normal:0.7,special:0.3},blessing:{normal:0.5,special:0.5}},
  order:'special-first; no duplicate reward type within grade; previously selected type has half weight in next grade',
  cutoff:'Use previous week highest respective eight-slot averages; non-equipment uses previous week final equipment reward power; roster highest logged-in character record.',
  qThresholds:'Not hardcoded: read profile reward level. Ordinary combat power is not an interchangeable input.',
});
export function compassSlots({scope,xp,blessing=false,eligible=true}){
  requireScope(scope);requireInt(xp,'xp');
  const cap=scope==='character'?600:400;
  if(!eligible)return {eligible:false,xpCap:cap,baseSlots:0,slots:0,picks:0};
  const baseSlots=Math.floor(Math.min(xp,cap)/100);
  // No base XP reward, no forecast of blessing-only eligibility; confirm in UI.
  const slots=baseSlots?baseSlots+(blessing?2:0):0;
  return {eligible:true,xpCap:cap,baseSlots,slots,picks:Math.min(slots,blessing?2:1),
    slotGradeProbability:blessing?RULES.gradeProbability.blessing:RULES.gradeProbability.regular,
    needsConfirmation:baseSlots===0&&!!blessing};
}
export function averageGearLevels(levels){
  if(!Array.isArray(levels)||levels.length!==8||levels.some(x=>!Number.isFinite(x)||x<0))throw Error('exactly eight valid slot levels required');
  return levels.reduce((a,b)=>a+b,0)/8;
}
export function compassGearGrade(average,tier='normal'){
  requireTier(tier);
  if(!Number.isFinite(average)||average<1700)return {known:false,reason:'below disclosed 1700 table or invalid average'};
  let i=GATE.findLastIndex(n=>average>=n);
  if(average>=1825)return {known:true,grade:'ancient',baseLevel:1800,specialVariantProbability:tier==='special'?0.05:0.01,specialVariantBaseEffect:0.03};
  return {known:true,grade:GRADE[i],baseLevel:GATE[i],specialVariantProbability:0};
}
// Informational cutoff distance only. No assumption of reachable slots, item ownership, or cost.
export function compassCutProgress(average){
 if(typeof average!=='number'||!Number.isFinite(average)||average<0)return {known:false};
 const current=compassGearGrade(average),thresholds=[...GATE,1825],next=thresholds.find(x=>x>average);
 if(next===undefined)return {known:true,average,current,next:null,sumGap:0,stepEquivalents:0};
 const sumGap=Math.max(0,(next-average)*8);
 return {known:true,average,current,next,nextGrade:compassGearGrade(next),sumGap,stepEquivalents:Math.ceil(sumGap/5-1e-9)}
}
function emptyVector(){return{boundGold:{},circulatingGold:0,silver:0,materials:{},gear:[],items:[],gemUnits1:0,unresolved:[]};}
function addKey(o,k,n){requireInt(n,'quantity');o[k]=(o[k]||0)+n;}
function addAsset(v,asset,n,scope,owner,binding='unknown'){
  // Keep unresolved binding out of optimizer-spendable inventory.
  v.items.push({asset,quantity:n,scope,owner,binding});
  if(binding==='unknown')v.unresolved.push({asset,quantity:n,reason:'reward binding not disclosed; confirm actual tooltip'});
  else addKey(v.materials,asset,n);
}
export function rewardBundle(option,context) {
  const {scope,owner,q,gearAverage,accessoryAverage}=context;
  requireScope(scope);requireTier(option.tier);
  if(scope==='character')requireId(owner);
  if(!option.id)throw Error('actual offer id required');
  const sp=option.tier==='special', k=sp?2:1, v=emptyVector();
  const type=option.type;
  if(scope==='character'&&!Object.hasOwn(CHARACTER_WEIGHTS,type))throw Error('not character reward type');
  if(scope==='roster'&&!ROSTER_TYPES.includes(type))throw Error('not roster reward type');
  const binding=option.binding||'unknown';
  if(!['unknown','tradeable','roster-bound','character-bound'].includes(binding))throw Error('invalid item binding');
  if(EQUIPMENT.includes(type)||ACCESSORIES.includes(type)){
    const avg=EQUIPMENT.includes(type)?gearAverage:accessoryAverage;
    const grade=compassGearGrade(avg,option.tier);
    if(!grade.known){v.unresolved.push({asset:type,quantity:k,reason:grade.reason});return v;}
    v.gear.push({slot:type,quantity:k,owner,...grade,level:grade.baseLevel,
      variant:option.variant||'unobserved',binding:'character-bound',unpolishedConfirmed:option.unpolishedConfirmed===true});
    // 1825 actual variant not specified: cannot claim special gear or increase combat power.
    if(grade.specialVariantProbability&&(!option.variant||option.variant==='unobserved'))
      v.unresolved.push({asset:type,quantity:k,reason:'special ancient variant unobserved'});
    return v;
  }
  const i=qIndex(q);
  switch(type){
    case 'boundGold':addKey(v.boundGold,owner,compassGold[i]*k);break;
    case 'arkGridGem':{const [kind,n]=gridGem[i][sp?1:0];addAsset(v,'ark-grid-gem:'+kind,n,scope,owner,binding);break;}
    case 'relicManaCore':addAsset(v,'relic-mana-core',compassRelicCore[i]*k,scope,owner,binding);break;
    case 'accessoryManaCore':addAsset(v,'accessory-mana-core',3*compassRelicCore[i]*k,scope,owner,binding);break;
    case 'gem':{
      const n=compassGem[i]*k;
      addAsset(v,'gem-lv1',n,scope,owner,binding);
      if(binding==='tradeable')v.gemUnits1+=n;
      break;
    }
    case 'relicEngravingBag':addAsset(v,'relic-engraving-bag',k,scope,owner,binding);break;
    case 'cardPack':{const [kind,n]=cards[i][sp?1:0];addAsset(v,'card-pack:'+kind,n,scope,owner,binding);break;}
    case 'engravingManual':addAsset(v,'engraving-manual',compassEngraving[i]*k,scope,owner,binding);break;
    case 'silver':v.silver=compassSilver[i][sp?1:0];break;
    case 'fusion':addAsset(v,'lumenter-fusion',compassFusion[i]*k,scope,owner,binding);break;
  }
  return v;
}
export function mergeVectors(...vectors){
  const out=emptyVector();
  for(const v of vectors){
    for(const[k,n]of Object.entries(v.boundGold||{}))addKey(out.boundGold,k,n);
    for(const[k,n]of Object.entries(v.materials||{}))addKey(out.materials,k,n);
    for(const k of ['circulatingGold','silver','gemUnits1'])out[k]+=requireInt(v[k]||0,k);
    for(const k of ['gear','items','unresolved'])out[k].push(...(v[k]||[]));
  }
  return out;
}
function choose(items,n,start=0,prefix=[],out=[]){
  if(n===0){out.push(prefix);return out;}
  for(let i=start;i<=items.length-n;i++)choose(items,n-1,i+1,[...prefix,items[i]],out);
  return out;
}
export function compareActualOffers({context,offers,xp,blessing=false,eligible=true,evaluate,baseState}){
  const meta=compassSlots({scope:context.scope,xp,blessing,eligible});
  if(!Array.isArray(offers)||offers.length>meta.slots)throw Error('actual offers exceed unlocked slots');
  const ids=new Set(), pairs=new Set();
  for(const o of offers){
    if(ids.has(o.id))throw Error('duplicate offer id');ids.add(o.id);
    let pair=o.type+'|'+o.tier;
    if(pairs.has(pair))throw Error('duplicate reward type within same slot grade');pairs.add(pair);
  }
  const missing=meta.slots-offers.length;
  const candidates=choose(offers,Math.min(meta.picks,offers.length)).filter(xs=>xs.length).map(xs=>{
    const bundle=mergeVectors(...xs.map(o=>rewardBundle(o,context)));
    const optionIds=xs.map(o=>o.id);
    const evaluation=typeof evaluate==='function'?evaluate(baseState,bundle,{context,optionIds}):null;
    return {optionIds,bundle,evaluation,unresolved:bundle.unresolved.length>0};
  });
  return {meta,complete:missing===0,missingOffers:missing,candidates,
    // Comparison assumes evaluator returns {feasible:boolean, requiredCirculating:number, requiredBound:number}.
    // Pareto frontier, not scalar; any unresolved candidates stay visible but cannot win as verified.
    paretoIds: candidates.filter(a=>a.evaluation?.feasible===true&&!a.unresolved&&
      Number.isFinite(a.evaluation.requiredCirculating)&&Number.isFinite(a.evaluation.requiredBound)&&
      !candidates.some(b=>b!==a&&b.evaluation?.feasible===true&&!b.unresolved&&
      Number.isFinite(b.evaluation.requiredCirculating)&&Number.isFinite(b.evaluation.requiredBound)&&
      b.evaluation.requiredCirculating<=a.evaluation.requiredCirculating&&
      b.evaluation.requiredBound<=a.evaluation.requiredBound&&
      (b.evaluation.requiredCirculating<a.evaluation.requiredCirculating||
       b.evaluation.requiredBound<a.evaluation.requiredBound))).map(a=>a.optionIds),
    note:missing?'Incomplete entered offers: not all possible choices compared.':'Actual offers only; no simulated drop probabilities.'};
}
export function dispatchReserve({characterId,openingBound=0,events=[]}){
  requireId(characterId);requireInt(openingBound,'openingBound');
  // Events already sorted in real time. Income only if actually earned/cleared/selected or guaranteed.
  let minBalance=openingBound,balance=openingBound,cost=0,income=0,unknownCosts=0;
  for(const e of events){
    if(e.type==='dispatch'){
      if(e.ticket)continue;
      if(!isInt(e.cost)){unknownCosts++;continue;}
      cost+=e.cost;balance-=e.cost;minBalance=Math.min(minBalance,balance);
    }else if(e.type==='boundIncome'&&e.confirmed===true){
      const n=requireInt(e.amount,'confirmed income');income+=n;balance+=n;
    }else if(e.type==='boundIncome')continue;
    else throw Error('unsupported weekly ledger event');
  }
  // Max opening amount required to avoid dipping below zero, including already-held bound.
  const topup=Math.max(0,-minBalance);
  return {characterId,openingBound,confirmedIncome:income,knownDispatchCost:cost,
    knownAdditionalReserve:topup,knownMinimumOpeningReserve:Math.max(0,openingBound-minBalance),
    knownEndingBalance:balance,unknownCosts,fullyKnown:unknownCosts===0,
    safeToSpendNow:unknownCosts?null:Math.max(0,Math.min(openingBound,minBalance))};
}
export function commissionGold(q,selectedCount){
  requireInt(selectedCount,'selectedCount');return dailyGold[qIndex(q)]*selectedCount;
}
export function commissionDay({directByChar={},dispatchByChar={},extraByChar={},unlockRequirement=5}){
  requireInt(unlockRequirement,'unlockRequirement');
  const chars=new Set([...Object.keys(directByChar),...Object.keys(dispatchByChar),...Object.keys(extraByChar)]);
  let direct=0,dispatch=0;
  for(const id of chars){
    const d=requireInt(directByChar[id]||0,'direct'),s=requireInt(dispatchByChar[id]||0,'dispatch'),x=requireInt(extraByChar[id]||0,'extras');
    if(d+s>5+x)throw Error('daily completion cap exceeded for '+id);
    direct+=d;dispatch+=s;
  }
  return {direct,dispatch,unlocked:direct>=unlockRequirement,feasible:!dispatch||direct>=unlockRequirement};
}
// Optional bridge for optimizer preferences. Only use explicit mappings and owner.
// Does not mutate base p/q/orb or infer direct equipment power.
export function creditOptimizerPrefs(prefs,bundle,{charId,assetMap={},allowTradeableGems=false}={}){
  requireId(charId);
  const next={...prefs,materials:{...(prefs.materials||{})}};
  const credited=[],pending=[...(bundle.unresolved||[])];
  const gold=bundle.boundGold?.[charId]||0;
  if(gold){next.bound=(next.bound||0)+gold;next.boundEntered=true;credited.push({asset:'boundGold',quantity:gold});}
  const keys=Object.keys(bundle.boundGold||{}).filter(x=>x!==charId);
  for(const k of keys)pending.push({asset:'boundGold',owner:k,reason:'other character'});
  if(bundle.silver){addKey(next.materials,'실링',bundle.silver);credited.push({asset:'silver',quantity:bundle.silver});}
  if(bundle.circulatingGold){pending.push({asset:'circulatingGold',quantity:bundle.circulatingGold,reason:'유통 사용 한도는 사용자가 정한 값으로 유지합니다. 변경할 경우 성장 탭에서 입력하세요.'});}
  for(const item of bundle.items||[]){
    if(item.binding==='unknown')continue;
    if(item.binding==='character-bound'&&item.owner!==charId){pending.push({...item,reason:'other character or owner unconfirmed'});continue;}
    if(item.asset==='gem-lv1'&&(!allowTradeableGems||item.binding!=='tradeable')){pending.push({...item,reason:'gem route or merge eligibility not verified'});continue;}
    const key=assetMap[item.asset];
    if(typeof key!=='string'||!key){pending.push({...item,reason:'no verified optimizer material mapping'});continue;}
    addKey(next.materials,key,item.quantity);credited.push({...item,key});
  }
  for(const gear of bundle.gear||[]){
    const key=gear.slot==='head'&&gear.unpolishedConfirmed&&gear.owner===charId?({rare:'미연마 희귀 투구',heroic:'미연마 영웅 투구',legendary:'미연마 전설 투구'})[gear.grade]:null;
    if(key){addKey(next.materials,key,gear.quantity);credited.push({...gear,key});}
    else pending.push({...gear,reason:'verify actual item grade, polish state and target slot before credit'});
  }
  return {prefs:next,credited,pending};
}
// 12/23 currency rows retained; 12/30 entry rule removes IL threshold.
// Distinct party/companion sources: nightmare party only.
export const RAID_20261223=Object.freeze({
 '벨가르딘:노말':{il:1715,p:2000,gold:40000,partyBound:null,chest:12800},
 '벨가르딘:하드':{il:1740,p:3400,gold:50000,partyBound:25000,chest:16000},
 '벨가르딘:마스터':{il:1765,p:5700,gold:62000,partyBound:15500,chest:19840},
 '벨가르딘:나이트메어':{il:1790,p:8800,gold:75000,partyBound:0,chest:24000,companion:false},
 '세르카:노말':{il:1700,p:1250,gold:30000,partyBound:null,chest:9600},
 '세르카:하드':{il:1715,p:2650,gold:42000,partyBound:31500,chest:13440},
 '세르카:마스터':{il:1740,p:4400,gold:50000,partyBound:25000,chest:16000},
 '세르카:나이트메어':{il:1765,p:6900,gold:64000,partyBound:16000,chest:20480,companion:false},
 '지평의 성당:노말':{il:1700,p:1000,gold:30000,partyBound:null,chest:9600},
 '지평의 성당:하드':{il:1715,p:2350,gold:40000,partyBound:40000,chest:12800},
 '지평의 성당:마스터':{il:1740,p:3900,gold:50000,partyBound:50000,chest:16000},
});
export function raidReward({characterId,raid,mode,il,p,designated,allSixDesignated,goldChecked,entryRule='2026-12-30'}){
  requireId(characterId);
  const row=RAID_20261223[raid];if(!row)throw Error('unsupported raid');
  if(!['party','companion'].includes(mode))throw Error('invalid raid mode');
  if(!['2026-12-23','2026-12-30'].includes(entryRule))return {known:false,reason:'entrance rule not verified'};
  if((entryRule==='2026-12-23'&&!Number.isFinite(il))||!Number.isFinite(p))return {known:false,reason:'entry inputs missing'};
  if(entryRule==='2026-12-23'&&il<row.il||p<row.p||mode==='party'&&row.partyBound===null||mode==='companion'&&row.companion===false)
    return {known:true,eligible:false,reason:'entry threshold or mode'};
  if(typeof goldChecked!=='boolean'||typeof designated!=='boolean'||typeof allSixDesignated!=='boolean')
    return {known:false,reason:'gold-check/designation inputs missing'};
  const v=emptyVector();
  if(!goldChecked)return {known:true,eligible:true,bundle:v,bonusChestGross:row.chest};
  // If not yet 6 designated, gold check will designate this character.
  const asDesignated=designated||!allSixDesignated;
  const bound=!asDesignated||mode==='companion'?row.gold:row.partyBound;
  addKey(v.boundGold,characterId,bound);v.circulatingGold=row.gold-bound;
  return {known:true,eligible:true,bundle:v,bonusChestGross:row.chest};
}
export function forecastLedger({characterId,openingBound=0,events=[],reserveDays=7}){
  requireId(characterId);requireInt(reserveDays,'reserveDays');
  let planned=0,confirmed=0,conditional=0,plannedCosts=0,unknownCosts=0;
  const normalize=[];
  for(const e of events){
    if(e.type==='dispatch'){
      if(!e.ticket){if(isInt(e.cost))plannedCosts+=e.cost;else unknownCosts++;}
      normalize.push(e);
    }else if(e.type==='boundIncome'){
      const amount=requireInt(e.amount,'income');
      if(e.confirmed===true)confirmed+=amount;
      else if(e.plan===true)planned+=amount;
      else conditional+=amount;
      normalize.push(e);
    }else throw Error('invalid weekly ledger event');
  }
  return {reserveDays,confirmedGross:confirmed,plannedGross:planned,conditionalGross:conditional,
    plannedCost:plannedCosts,plannedNet:confirmed+planned-plannedCosts,
    conditionalExcludedFromNet:true,unknownCosts,
    reserve:dispatchReserve({characterId,openingBound,events:normalize})};
}
// Hell/Naraka etc. no authoritative finite tables in this release.
// Represent user-confirmed offered resources without reconstructing drop distributions.
export function externalActualBundle({id,characterId,items=[],boundGold=0,circulatingGold=0,silver=0,source}){
  if(!id||!source)throw Error('actual source reference required');
  requireId(characterId);
  const v=emptyVector();addKey(v.boundGold,characterId,requireInt(boundGold,'boundGold'));
  v.circulatingGold=requireInt(circulatingGold,'circulatingGold');v.silver=requireInt(silver,'silver');
  for(const x of items){
    if(typeof x.asset!=='string'||!x.asset||!['unknown','tradeable','roster-bound','character-bound'].includes(x.binding))throw Error('invalid actual item');
    addAsset(v,x.asset,requireInt(x.quantity,'item quantity'),x.scope||'character',x.owner||characterId,x.binding);
  }
  return {id,source,bundle:v,probability:null,forecast:false};
}

// Community transcribed season 1 weekly reward table; quantities shown by actual stage UI.
// This is not an official probability table; keep forecast separate from current inventory.
export const FRONTIER_GEMS=[41,45,50,70,87,100,108,116,125,133,141,149,158,166,208];
export function frontierGemForecast(stages){
  let units=0,known=0,unknown=0;
  for(const s of stages){if(s===0){known++;continue;}if(!Number.isInteger(s)||s<1||s>15){unknown++;continue;}units+=FRONTIER_GEMS[s-1];known++;}
  return {units,known,unknown,source:'https://loaup.com/information/guardian-frontier',seasonEnd:'2027-03-17',forecast:true};
}

// Official 2026-12-23 entry and two-gate gold/chest values. Do not apply announced 12/30 updates early.
export const DATA_SOURCE='https://cdn-lostark.game.onstove.com/uploadfiles/97f8fbe1de1f40a4ad8fd25d347c96f4.html';
export const PREVIOUS_DATA_SOURCE='https://mokoko.co.kr/guide/gold';
const rows=[
['belgardin-n','벨가르딘','노말',1715,2000,[16000,24000],null,[5120,7680]],['belgardin-h','벨가르딘','하드',1740,3400,[20000,30000],[10000,15000],[6400,9600]],['belgardin-m','벨가르딘','마스터',1765,5700,[24800,37200],[6200,9300],[7940,11900]],['belgardin-nm','벨가르딘','나이트메어',1790,8800,[30000,45000],[0,0],[9600,14400]],
['serka-n','세르카','노말',1700,1250,[13500,16500],null,[4320,5280]],['serka-h','세르카','하드',1715,2650,[16500,25500],[12375,19125],[5280,8160]],['serka-m','세르카','마스터',1740,4400,[20000,30000],[10000,15000],[6400,9600]],['serka-nm','세르카','나이트메어',1765,6900,[25600,38400],[6400,9600],[8190,12290]],
['cathedral-n','지평의 성당','노말',1700,1000,[13500,16500],[13500,16500],[4320,5280]],['cathedral-h','지평의 성당','하드',1715,2350,[16000,24000],[16000,24000],[5120,7680]],['cathedral-m','지평의 성당','마스터',1740,3900,[20000,30000],[20000,30000],[6400,9600]]
];
const sum=a=>a.reduce((x,y)=>x+y,0);
export const RAID_ROWS=rows.map(([id,name,difficulty,level,power,gateGold,partyBound,gateChest])=>({id,family:id.split('-')[0],name,difficulty,level,power,gateGold,partyBound,gateChest,total:sum(gateGold),bound:partyBound===null?null:sum(partyBound),chest:sum(gateChest),source:DATA_SOURCE,patch:'2026-12-23'}));
export function allowedModes(r){return !r?['unknown','companion','party','solo','matching']:r.difficulty==='노말'?['unknown','companion']:r.difficulty==='나이트메어'?['unknown','party']:['unknown','companion','party']}
export function knownReward(t){const r=RAID_ROWS.find(r=>r.id===t.raidId);if(!r)return null;const valid=allowedModes(r).includes(t.mode),split=!valid?null:t.mode==='companion'?r.gateGold:t.mode==='party'?r.partyBound:null,bound=split===null?null:sum(split);return {boundGold:bound,circulatingGold:bound===null?null:r.total-bound,gem:null,materials:[],source:DATA_SOURCE,asOf:'2026-12-23',chestCost:r.chest,gates:r.gateGold.map((v,i)=>({boundGold:split===null?null:split[i],circulatingGold:split===null?null:v-split[i],chestCost:r.gateChest[i]}))}}

import { SOURCE } from './state.mjs';
export const DATA_SOURCE='https://mokoko.co.kr/guide/gold';
export const RAID_ROWS=[
['belgardin-n','벨가르딘','노말',1715,2000,40000,null,12800],['belgardin-h','벨가르딘','하드',1740,3400,50000,25000,16000],['belgardin-m','벨가르딘','마스터',1765,5700,62000,15500,19840],['belgardin-nm','벨가르딘','나이트메어',1790,8800,75000,0,24000],
['serka-n','세르카','노말',1700,1250,30000,null,9600],['serka-h','세르카','하드',1715,2650,42000,31500,13440],['serka-m','세르카','마스터',1740,4400,50000,25000,16000],['serka-nm','세르카','나이트메어',1765,6900,64000,16000,20480],
['cathedral-n','지평의 성당','노말',1700,1000,30000,30000,9600],['cathedral-h','지평의 성당','하드',1715,2350,40000,40000,12800],['cathedral-m','지평의 성당','마스터',1740,3900,50000,50000,16000]
].map(([id,name,difficulty,level,power,total,bound,chest])=>({id,name,difficulty,level,power,total,bound,chest,source:DATA_SOURCE,patch:'2026-12-23'}));
export function allowedModes(r){return !r?['unknown','companion','party','solo','matching']:r.difficulty==='노말'?['unknown','companion']:r.difficulty==='나이트메어'?['unknown','party']:['unknown','companion','party']}
export function knownReward(t){const r=RAID_ROWS.find(r=>r.id===t.raidId);if(!r)return null;const valid=allowedModes(r).includes(t.mode);const bound=!valid?null:t.mode==='companion'?r.total:t.mode==='party'?r.bound:null;return {boundGold:bound,circulatingGold:bound===null?null:r.total-bound,gem:null,materials:[],source:DATA_SOURCE,asOf:'2026-12-27',chestCost:r.chest}};

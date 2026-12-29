import {character,uuid} from './state.mjs';
import {API_BASE,LookupError as ApiError,lookupErrorMessage,lookupMode,lookup} from './lookup-api.mjs';
export {API_BASE,ApiError};
const text=(v)=>typeof v==='string'?v.trim().slice(0,100):'';
export function numeric(v){if(v===null||v===undefined||v==='')return null;const s=String(v).replaceAll(',','').trim();if(!/^\d+(?:\.\d+)?$/.test(s))return null;const n=Number(s);return Number.isFinite(n)&&n>=0?n:null}
export const fingerprint=(server,name)=>[server,name].map(v=>text(v).normalize('NFC').toLocaleLowerCase('ko-KR')).join('::');
export function rowsFrom(raw){if(!Array.isArray(raw))throw new ApiError('shape');const seen=new Set(),result=[];for(const x of raw){const name=text(x?.CharacterName),server=text(x?.ServerName),job=text(x?.CharacterClassName),level=numeric(x?.ItemAvgLevel);if(!name||!server||level===null)continue;const key=fingerprint(server,name);if(seen.has(key))continue;seen.add(key);result.push({key,name,server,job,level})}const complete=raw.length===result.length&&result.length>0&&result.length<=100;const list=result.sort((a,b)=>b.level-a.level||a.name.localeCompare(b.name,'ko')).slice(0,100);Object.defineProperty(list,'complete',{value:complete,enumerable:false});return list}
export const errorMessage=lookupErrorMessage;
export async function siblings(name,key,signal,fetcher){
 const q=text(name),mode=lookupMode(key);if(!q)throw new ApiError(mode==='central'?400:'shape',mode);
 const raw=await lookup('siblings',q,key,{signal,fetcher});
 try{return rowsFrom(raw)}catch{throw new ApiError('shape',mode)}
}
export async function profile(row,key,signal,fetcher){
 const mode=lookupMode(key),p=await lookup('profile',row.name,key,{signal,fetcher});
 if(!p||fingerprint(p.ServerName,p.CharacterName)!==row.key)throw new ApiError('shape',mode);
 return {name:text(p.CharacterName),server:text(p.ServerName),job:text(p.CharacterClassName),level:numeric(p.ItemAvgLevel),power:numeric(p.CombatPower)}
}
export function suggestedId(row,chars){const exact=chars.filter(c=>c.external?.key===row.key||c.id===row.key||c.server&&fingerprint(c.server,c.name)===row.key);if(exact.length===1)return exact[0].id;if(exact.length>1)return '';const candidates=chars.filter(c=>(!c.server||c.server===row.server)&&(!c.job||!row.job||c.job===row.job)&&[c.name,...(c.aliases||[])].some(n=>fingerprint(row.server,n)===row.key));return candidates.length===1?candidates[0].id:''}
export function suggestGroup(rows,chars){const groups=new Set();for(const r of rows){const c=chars.find(c=>c.external?.key===r.key);if(c?.external?.group)groups.add(c.external.group)}return groups.size===1?[...groups][0]:null}
export function missingCards(rows,chars){if(!rows.complete)return [];const group=suggestGroup(rows,chars);if(!group)return [];const servers=new Set(rows.map(r=>r.server)),keys=new Set(rows.map(r=>r.key));return chars.filter(c=>!c.archived&&c.external?.group===group&&servers.has(c.external.server)&&!keys.has(c.external.key))}
export function archiveCards(state,ids,allowed,now=new Date().toISOString()){const permitted=new Set(allowed.map(c=>c.id));for(const id of ids)if(!permitted.has(id))throw new Error('보관할 수 없는 캐릭터가 포함되었습니다.');for(const c of state.characters)if(ids.includes(c.id)){c.archived=true;c.archivedAt=now;c.archiveSnapshot={day:state.day,week:state.week,daily:c.daily.map(t=>({id:t.id,done:t.done,direct:t.direct,failed:t.failed})),weekly:c.weekly.map(t=>({id:t.id,done:t.done,frontierStage:t.frontierStage}))};}return ids.length}
export function restoreCard(state,id){const c=state.characters.find(x=>x.id===id&&x.archived);if(!c)return false;if(c.archiveSnapshot?.day!==state.day)c.daily.filter(t=>!t.retired).forEach(t=>{t.done=0;t.direct=0;t.failed=0});if(c.archiveSnapshot?.week!==state.week)c.weekly.filter(t=>!t.retired).forEach(t=>{t.done=0;t.direct=0;t.frontierStage=null});c.archived=false;c.archivedAt=null;return true}
export function applyRows(state,selection,now=new Date().toISOString(),group=null){
 group=group||uuid();
 const ids=new Set(),keys=new Set(),results=[];for(const {row,targetId} of selection){if(!row?.key||keys.has(row.key))throw new Error('중복 캐릭터 선택');keys.add(row.key);if(targetId){if(ids.has(targetId)||!state.characters.some(c=>c.id===targetId))throw new Error('같은 캐릭터에 중복 연결할 수 없습니다.');ids.add(targetId)}const existing=state.characters.find(c=>c.external?.key===row.key||c.server&&fingerprint(c.server,c.name)===row.key);if(existing&&existing.id!==targetId)throw new Error('이미 연결된 캐릭터입니다. 기존 캐릭터를 선택하세요.')}
 const newCount=selection.filter(x=>!x.targetId).length;if(state.characters.length+newCount>100)throw new Error('최대 캐릭터 수는 100명입니다.');
 for(const {row,targetId} of selection){let c=state.characters.find(x=>x.id===targetId);if(c){if(c.name!==row.name)c.aliases=[...new Set([...(c.aliases||[]),c.name])].slice(-20);c.name=row.name;c.server=row.server;c.job=row.job||c.job;c.level=row.level;c.external={key:row.key,name:row.name,server:row.server,group:c.external?.group||group,siblingsAt:now,profileAt:c.external?.key===row.key?c.external?.profileAt||null:null,profilePowerKnown:c.external?.key===row.key&&c.external?.profilePowerKnown===true};if(c.archived)restoreCard(state,c.id)}else{c=character({name:row.name,server:row.server,job:row.job,level:row.level,external:{key:row.key,name:row.name,server:row.server,group,siblingsAt:now,profileAt:null}});state.characters.push(c)}results.push({row,id:c.id})}return results;
}
export function applyProfile(state,id,row,p,now=new Date().toISOString()){const c=state.characters.find(x=>x.id===id);if(!c||c.external?.key!==row.key)return false;if(p.job)c.job=p.job;if(p.level!==null)c.level=p.level;if(p.power!==null)c.power=p.power;c.external={...c.external,profileAt:now,profilePowerKnown:p.power!==null};return true}
export function renameCandidates(row,chars,p=null){
 return chars.filter(c=>(!c.server||c.server===row.server)&&c.job===row.job&&c.name!==row.name&&c.external?.key!==row.key).map(c=>{
 const ilGap=Math.abs(c.level-row.level),confirmed=c.external?.profilePowerKnown===true&&c.external?.profileAt&&c.power!==null&&p?.power!==null&&p?.power!==undefined&&c.power>0;
 const powerGap=confirmed?Math.abs(p.power-c.power)/c.power:null;
 const similarity=powerGap!==null&&powerGap<=0.15&&ilGap<=20?'전투력·레벨 유사':ilGap<=20?'레벨 유사 · 전투력 미확인/차이 있음':'동일 직업 · 수치 차이';
 return {id:c.id,name:c.name,server:c.server,level:c.level,power:c.power,confirmed:!!confirmed,ilGap,powerGap,similarity,certain:false};
 }).sort((a,b)=>Number(b.confirmed)-Number(a.confirmed)||(a.powerGap??1)-(b.powerGap??1)||a.ilGap-b.ilGap)
}

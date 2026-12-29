import {ENTRIES} from './inner-data.mjs';
export const KEY='loa-inner-v1';
const int=x=>Number.isSafeInteger(Number(x))&&Number(x)>=0?Math.min(Number(x),100000):null;
const txt=(x,max=300)=>typeof x==='string'?x.trim().slice(0,max):'';
const safeKey=k=>/^[a-zA-Z0-9_-]{1,640}$/.test(k)&&!['__proto__','prototype','constructor'].includes(k);
const uuid=()=>globalThis.crypto?.randomUUID?.()||'local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export function fresh(){return{version:1,kind:'loa-inner-v1',savedAt:null,entries:{}}}
export function getEntry(s,id){if(!safeKey(id))throw new Error('항목 ID 오류');if(!Object.hasOwn(s.entries,id))s.entries[id]={done:id==='combat-level'||id.startsWith('combat-level--'),count:null,target:null,note:'',tasks:{},claimed:{},custom:[]};return s.entries[id]}
function validEntry(raw={}){const entry={done:raw.done===true,count:raw.count==null?null:int(raw.count),target:raw.target==null?null:int(raw.target),note:txt(raw.note,1000),tasks:{},claimed:{},custom:[]};for(const name of ['tasks','claimed']){if(raw[name]&&typeof raw[name]==='object')for(const [k,v] of Object.entries(raw[name]).slice(0,300))if(safeKey(k)&&v===true)entry[name][k]=true}
 const seen=new Set();entry.custom=Array.isArray(raw.custom)?raw.custom.filter(x=>x&&typeof x==='object'&&txt(x.title)).slice(0,100).map(x=>{const id=txt(x.id,100);const valid=/^[a-zA-Z0-9_-]+$/.test(id)&&!seen.has(id)?id:uuid();seen.add(valid);return {id:valid,title:txt(x.title,100),effect:txt(x.effect,200),done:x.done===true}}):[];return entry}
export function normalize(input){const raw=input?.inner??input;if(!raw||raw.version!==1||raw.kind!=='loa-inner-v1'||!raw.entries||typeof raw.entries!=='object'||Array.isArray(raw.entries))throw new Error('지원하지 않는 내실 백업 형식');const next=fresh();next.savedAt=txt(raw.savedAt)||null;for(const [id,value] of Object.entries(raw.entries).slice(0,3000))if(safeKey(id)&&value&&typeof value==='object')next.entries[id]=validEntry(value);return next}
export function effectiveTarget(entry,record){return record.target??entry.countTarget??null}
export function effectiveCount(entry,record){return record.count??(entry.id==='breath'?entry.tasks.filter(t=>record.tasks[t.id]).length:null)}
export function progress(entry,record){const goal=effectiveTarget(entry,record),count=effectiveCount(entry,record);return{count,goal,pct:goal>0&&count!==null?Math.min(100,100*count/goal):null,manual:record.count!==null}}
export function addCustom(record,title,effect=''){if(!txt(title)||record.custom.length>=100)return false;record.custom.push({id:uuid(),title:txt(title,100),effect:txt(effect,200),done:false});return true}
export function setNumber(record,key,value){if(!['count','target'].includes(key))return false;if(value===''||value===null){record[key]=null;return true}const n=int(value);if(n===null)return false;record[key]=n;return true}
const encoded=v=>Array.from(new TextEncoder().encode(String(v).slice(0,80)),b=>b.toString(16).padStart(2,'0')).join('');
export function recordKey(entry,characterId,serverScope=null,legacyServer=null){
 if(entry.scope==='character'&&characterId)return entry.id+'--'+encoded(characterId);
 if(entry.scope!=='account'&&serverScope!==null&&serverScope!==legacyServer)return entry.id+'--server-'+encoded(serverScope);
 return entry.id
}
export function viewState(s,characterId,serverScope=null,legacyServer=null){const v={...s,entries:{...s.entries}};for(const e of ENTRIES){const key=recordKey(e,characterId,serverScope,legacyServer);if(key!==e.id)v.entries[e.id]=s.entries[key]}return v}
export function summary(s){const active=ENTRIES.filter(e=>!['obsolete','basic'].includes(e.group)),tracked=active.filter(e=>s.entries[e.id]?.done),tasks=active.flatMap(e=>[...e.tasks.map(t=>!!s.entries[e.id]?.tasks[t.id]),...(s.entries[e.id]?.custom||[]).map(t=>!!t.done)]),milestones=active.flatMap(e=>e.milestones.map(m=>!!s.entries[e.id]?.claimed[m.id]));return{active:active.length,done:tracked.length,taskDone:tasks.filter(Boolean).length,taskTotal:tasks.length,claimed:milestones.filter(Boolean).length,milestones:milestones.length,priority:active.filter(e=>e.priority===1&&!s.entries[e.id]?.done).length}}
export function ranked(s){return ENTRIES.filter(e=>e.priority!==null&&!s.entries[e.id]?.done).sort((a,b)=>a.priority-b.priority||a.title.localeCompare(b.title,'ko'))}

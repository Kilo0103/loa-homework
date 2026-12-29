// Public Worker endpoint. Never attach a personal or central credential to this request.
export const CENTRAL_URL='https://loa-homework-central-lookup.kyjkyj0816.workers.dev/v1/lookup';
export const API_BASE='https://developer-lostark.game.onstove.com';
const FILTERS='profiles+equipment+combat-skills+engravings+arkpassive+arkgrid';
const paths={siblings:n=>'/characters/'+n+'/siblings',profile:n=>'/armories/characters/'+n+'/profiles',armory:n=>'/armories/characters/'+n+'?filters='+encodeURIComponent(FILTERS)};
export const lookupMode=key=>typeof key==='string'&&key.trim()?'personal':'central';
export class LookupError extends Error{
 constructor(code,mode='personal',retry=null){super((mode==='central'?'공용 조회':'공식 API')+' '+(typeof code==='number'?'HTTP '+code:code==='network'?'네트워크 오류':'응답 오류'));this.code=code;this.mode=mode;this.retry=retry}
}
export function lookupErrorMessage(e){
 const retry=Number.isFinite(e?.retry)&&e.retry>0?Math.ceil(e.retry)+'초 후':'잠시 후';
 if(e?.mode==='central')return ({
  400:'캐릭터 이름을 확인하세요. 공용 조회는 문자·숫자 30자 이하를 지원합니다.',
  403:'공용 조회가 현재 사이트에서 허용되지 않습니다. 배포 사이트에서 다시 시도하거나 개인 API 키를 사용하세요.',
  404:'캐릭터를 찾지 못했습니다. 닉네임을 확인하세요.',
  429:'공용 조회 요청 한도에 도달했습니다. '+retry+' 다시 시도하거나 개인 API 키를 사용하세요.',
  503:'공용 조회 또는 공식 API가 잠시 사용할 수 없는 상태입니다. '+retry+' 다시 시도하거나 개인 API 키를 사용하세요.',
  502:'공용 조회 응답 형식을 확인하지 못했습니다. 개인 키로 조회하거나 수동 입력을 이용하세요.',
  401:'공용 조회 서비스를 현재 사용할 수 없습니다. 개인 키로 조회하거나 수동 입력을 이용하세요.',
  network:'공용 조회 연결에 실패했습니다. 배포 사이트에서 '+retry+' 다시 시도하거나 개인 API 키를 사용하세요.',
  shape:'공용 조회 응답 형식이 변경되었거나 비어 있습니다. 이전 정보와 수동 입력은 유지됩니다.',
  abort:'조회 요청이 취소되었습니다.'
 })[e.code]||'공용 조회 오류가 발생했습니다. 잠시 후 재시도하거나 개인 API 키를 사용하세요.';
 return ({
  401:'API 키가 올바르지 않습니다. 공식 발급 키를 다시 입력하세요.',403:'API 접근이 거부되었습니다.',404:'캐릭터를 찾지 못했습니다.',429:'요청 한도에 도달했습니다. '+(e?.retry?retry:'1분 후')+' 다시 시도하세요.',503:'점검 중입니다. 잠시 후 다시 시도하세요.',
  network:'공식 API 연결에 실패했습니다. 네트워크와 CORS 상태를 확인하세요.',shape:'공식 응답 형식이 변경되었거나 비어 있습니다.',abort:'요청이 취소되었습니다.',key:'개인 API 키 형식을 확인해 주세요.'
 })[e?.code]||'공식 API 응답 오류가 발생했습니다.'
}
export async function lookup(kind,name,personalKey,{signal,fetcher=globalThis.fetch}={}){
 const mode=lookupMode(personalKey),n=typeof name==='string'?name.trim().normalize('NFC'):'';
 if(!Object.hasOwn(paths,kind)||!n||[...n].length>100)throw new LookupError(mode==='central'?400:'shape',mode);
 const opts={method:'GET',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal};
 let url;
 if(mode==='central'){
  if([...n].length>30||!/^[\p{L}\p{N}]+$/u.test(n))throw new LookupError(400,mode);
  const u=new URL(CENTRAL_URL);u.searchParams.set('kind',kind);u.searchParams.set('name',n);url=u.toString();
  // A simple GET, no Authorization or custom headers. Browser supplies Origin.
 }else{
  const token=personalKey.trim().replace(/^bearer\s+/i,'');
  if(!token||/^bearer$/i.test(token)||/\s/.test(token))throw new LookupError('key',mode);
  url=API_BASE+paths[kind](encodeURIComponent(n));opts.headers={accept:'application/json',authorization:'bearer '+token};
 }
 let r;try{r=await fetcher(url,opts)}catch(e){throw new LookupError(e?.name==='AbortError'?'abort':'network',mode)}
 if(!r?.ok){
  const raw=r?.headers?.get?.('Retry-After'),v=raw==null?null:Number(raw),retry=Number.isFinite(v)&&v>0?Math.min(86400,v):null;
  throw new LookupError(Number.isSafeInteger(r?.status)?r.status:'shape',mode,retry)
 }
 try{return await r.json()}catch{throw new LookupError('shape',mode)}
}

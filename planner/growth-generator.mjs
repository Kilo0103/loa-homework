// Independent growth candidate discovery/calculation, patch 2026-12-23.
// Official API fields auto-normalized; semantic mappings that have not been verified stay unknown.
// No proprietary source, profile fixture deltas or hard-coded character names.
import {phaseDistribution,buildCandidate} from './efficiency-core.mjs';
import {lookup,LookupError,lookupMode} from './lookup-api.mjs';
export const PATCH='2026-12-23';
export const PROVENANCE=Object.freeze({
 schema:'https://developer-lostark.game.onstove.com/swagger-doc/endpoints/armories',
 changelog:'https://developer-lostark.game.onstove.com/changelog',
 patch:'https://lostark.game.onstove.com/News/Notice/Views/13623',
 phase:'https://lostark.game.onstove.com/Probability/%EB%A7%88%EB%A0%A5%20%EC%A3%BC%EC%9E%85',
 // public simulator cross-validation, not official game equation
 relative:'공개 시뮬레이터 독립 실측(2부 12/29), 현재 상태의 상대 추정',
 explicit:'사용자가 확인한 인게임 입력'
});
const text=v=>typeof v==='string'?v.trim().slice(0,180):null;
const number=v=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^[+-]?(?:\d+\.?\d*|\d{1,3}(?:,\d{3})+(?:\.\d+)?)$/.test(v.trim())?Number(v.trim().replaceAll(',','')):null;
const nonneg=v=>number(v)!==null&&number(v)>=0?number(v):null;
const int=v=>Number.isSafeInteger(number(v))&&number(v)>=0?number(v):null;
const positive=v=>number(v)!==null&&number(v)>0?number(v):null;
const range=(v,min,max)=>int(v)!==null&&int(v)>=min&&int(v)<=max?int(v):null;
const list=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
const key=v=>typeof v==='string'?v.trim().toLowerCase().replaceAll(' ',''):'';
const TYPE={
 'weapon':'weapon','무기':'weapon','helmet':'helmet','head':'helmet','투구':'helmet','머리':'helmet',
 'shoulder':'shoulder','견갑':'shoulder','armor':'chest','chest':'chest','상의':'chest',
 'pants':'pants','하의':'pants','gloves':'gloves','glove':'gloves','장갑':'gloves',
 'belt':'belt','허리띠':'belt','vambrace':'vambrace','완갑':'vambrace',
 'necklace':'necklace','목걸이':'necklace','earring':'earring','귀걸이':'earring',
 'ring':'ring','반지':'ring','bracelet':'bracelet','팔찌':'bracelet',
 'sigil':'sigil','인장':'sigil','holyrelic':'relic','relic':'relic','성물':'relic','보구':'relic'
};
const LABEL={weapon:'무기',helmet:'투구',shoulder:'견갑',chest:'상의',pants:'하의',gloves:'장갑',belt:'허리띠',vambrace:'완갑',necklace:'목걸이',earring:'귀걸이',ring:'반지',bracelet:'팔찌',sigil:'인장',relic:'성물'};
const GRADE={rare:'rare',희귀:'rare',epic:'heroic',heroic:'heroic',영웅:'heroic',legendary:'legendary',전설:'legendary',relic:'relic',유물:'relic',ancient:'ancient',고대:'ancient'};
const GEAR=new Set(['weapon','helmet','shoulder','chest','pants','gloves','belt','vambrace']);
const ACCESSORY=new Set(['necklace','earring','ring','bracelet','sigil','relic']);
export const ENG_SLOT_COST=[[100,50000],[140,100000],[180,200000],[240,500000],[300,1000000],[360,2000000],[450,5000000]];
const ENG_OBS=new Set(['원한','타격의 대가','저주받은 인형','슈퍼 차지','폭발물 전문가','예리한 둔기','속전속결','아드레날린']);
const roleOf=v=>v==='dealer'||v==='support'?v:null;
function indexed(rows,kind,get){
 const counts=new Map();
 return rows.map((x,i)=>{const type=get(x),token=type||'unknown',n=(counts.get(token)||0)+1;counts.set(token,n);return {x,id:kind+':'+token+':'+n,index:i}})
}
// Only localized explicit labels in allowlisted Tooltip structured blocks are interpreted.
function tooltipBlocks(raw){
 let x=raw;if(typeof x==='string'){if(x.length>200000)return [];try{x=JSON.parse(x)}catch{return []}}
 if(!x||typeof x!=='object'||Array.isArray(x))return [];
 return Object.values(x).filter(v=>v&&typeof v==='object'&&['ItemTitle','ItemPartBox'].includes(v.type)&&v.value&&typeof v.value==='object')
}
function cleanLines(x){
 if(typeof x!=='string')return [];
 return x.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]{0,300}>/g,'').replace(/&nbsp;|&#160;/gi,' ').split(/[\r\n]+/).map(t=>t.trim().replace(/\s+/g,' ')).filter(Boolean)
}
const distinct=(values)=>{const a=[...new Set(values.filter(x=>x!==null))];return a.length===1?a[0]:null};
const matchInt=(lines,rx)=>{let vals=[];for(const l of lines){let m=l.match(rx);if(m)vals.push(int(m[1]))}return distinct(vals)};
export function parseEquipmentTooltip(raw){
 const blocks=tooltipBlocks(raw),titles=blocks.filter(b=>b.type==='ItemTitle').flatMap(b=>cleanLines(b.value.leftStr2));
 const ilvl=distinct(titles.map(l=>{const m=l.match(/^아이템 레벨\s+([0-9,]+(?:\.[0-9]+)?)\s*\(티어\s+[1-5]\)$/);return m?nonneg(m[1]):null}));
 const tier=distinct(titles.map(l=>{const m=l.match(/^아이템 레벨\s+[0-9,]+(?:\.[0-9]+)?\s*\(티어\s+([1-5])\)$/);return m?int(m[1]):null}));
 const parts=blocks.filter(b=>b.type==='ItemPartBox'),labels=parts.flatMap(b=>cleanLines(b.value.Element_000));
 const polish=range(matchInt(labels,/^\[연마\]\s*(\d+)\s*단계$/),0,5),honing=range(matchInt(labels,/^\[재련\]\s*(\d+)\s*단계$/),0,25),phase=range(matchInt(labels,/^\[마력 주입\]\s*위상\s*(\d+)\s*단계$/),0,11);
 const basic=parts.filter(b=>cleanLines(b.value.Element_000).includes('기본 효과'));
 const lines=basic.flatMap(b=>cleanLines(b.value.Element_001));
 const stats={};for(const stat of ['힘','민첩','지능'])stats[stat]=matchInt(lines,new RegExp('^'+stat+'\\s*\\+\\s*([0-9,]+)$'));
 const weaponAP=matchInt(lines,/^무기 공격력\s*\+\s*([0-9,]+)$/);
 // A honing stage label alone does not imply the amplification value. Only an explicit
 // localized label in the associated structured honing block is accepted.
 const honingLines=parts.filter(b=>cleanLines(b.value.Element_000).some(l=>/^\[재련\]\s*\d+\s*단계$/.test(l))).flatMap(b=>cleanLines(b.value.Element_001));
 const honingAmplification=matchInt(honingLines,/^공격 증폭력\s*\+\s*([0-9,]+)$/);
 return {ilvl,tier,polish,honing,phase,honingAmplification,basicKnown:basic.length===1&&lines.length>0,stats,weaponAP}
}
const EXPECTED_SLOTS={weapon:1,helmet:1,shoulder:1,chest:1,pants:1,gloves:1,belt:1,vambrace:1,necklace:1,earring:2,ring:2,bracelet:1,sigil:1,relic:1};
const W_SLOTS=new Set(['weapon','vambrace','sigil','relic']);
function derivedEquipment(equipment,profileStats){
 const count=Object.fromEntries(Object.keys(EXPECTED_SLOTS).map(k=>[k,equipment.filter(e=>e.slot===k).length]));
 const complete=Object.entries(EXPECTED_SLOTS).every(([k,n])=>count[k]===n);
 const items=equipment.filter(e=>Object.hasOwn(EXPECTED_SLOTS,e.slot));
 const armor=items.filter(e=>GEAR.has(e.slot)),acc=items.filter(e=>ACCESSORY.has(e.slot));
 const average=a=>a.length===8&&a.every(e=>e.derived.ilvl!==null)?a.reduce((n,e)=>n+e.derived.ilvl,0)/8:null;
 const profileMain=profileStats.filter(s=>['힘','민첩','지능'].includes(s.type)&&s.value>0);const mainType=profileMain.length===1?profileMain[0].type:null;
 const mainValues=items.map(e=>{
  if(!e.derived.basicKnown)return null;
  const st=e.derived.stats,values=Object.values(st).filter(v=>v!==null);
  if(mainType&&st[mainType]!==null)return st[mainType];
  // Equal triplets declare the same stat for every class; choose once, not sum three attributes.
  if(values.length===3&&values.every(v=>v===values[0]))return values[0];
  // W-only basic-effect items contribute no main stat in that verified block.
  if(!values.length&&W_SLOTS.has(e.slot)&&e.derived.weaponAP!==null)return 0;
  return null
 });
 const wItems=items.filter(e=>W_SLOTS.has(e.slot));
 const wUnexpected=items.some(e=>!W_SLOTS.has(e.slot)&&e.derived.weaponAP!==null);
 const weaponAP=complete&&!wUnexpected&&wItems.length===4&&wItems.every(e=>e.derived.basicKnown&&e.derived.weaponAP!==null)?wItems.reduce((n,e)=>n+e.derived.weaponAP,0):null;
 const mainStat=complete&&mainValues.every(v=>v!==null)?mainValues.reduce((a,b)=>a+b,0):null;
 const honingAmplification=complete&&armor.length===8&&armor.every(e=>e.derived.honingAmplification!==null)?armor.reduce((sum,e)=>sum+e.derived.honingAmplification,0):null;
 return {complete,equipmentCount:items.length,mainType,mainStat,weaponAP,honingAmplification,gearAverage:average(armor),accessoryAverage:average(acc)}
}
function profileBaseAP(rawStats){
 const matches=list(rawStats).filter(s=>['공격력','AttackPower'].includes(s.Type));
 const numbers=matches.flatMap(s=>Array.isArray(s.Tooltip)?s.Tooltip.flatMap(t=>cleanLines(t)):cleanLines(s.Tooltip)).map(l=>{
  const m=l.match(/^힘,\s*민첩,\s*지능과 무기 공격력을 기반으로 증가한 기본 공격력은\s+([0-9,]+)\s*입니다\.?$/);return m?int(m[1]):null
 });return distinct(numbers)
}
export function normalizeArmory(raw,{asOf=new Date().toISOString(),q=null}={}){
 const aggregate=raw?.ArmoryProfile&&typeof raw.ArmoryProfile==='object';
 const p=aggregate?raw.ArmoryProfile:raw;
 if(!text(p?.CharacterName))throw Error('공식 캐릭터 프로필 응답 확인 필요');
 const base={name:text(p.CharacterName),job:text(p.CharacterClassName),server:text(p.ServerName),level:nonneg(p.ItemAvgLevel),p:nonneg(p.CombatPower),q:nonneg(q),orb:null};
 const equipment=indexed(list(raw?.ArmoryEquipment),'gear',x=>TYPE[key(x.Type)]||key(x.Type)).map(({x,id,index})=>({
  id,index,slot:TYPE[key(x.Type)]||null,apiType:text(x.Type),name:text(x.Name),grade: GRADE[key(x.Grade)]||null,apiGrade:text(x.Grade),
  rawFields:{EnhanceLevel:int(x.EnhanceLevel),EnhanceTier:int(x.EnhanceTier),EnchantLevel:int(x.EnchantLevel)},derived:parseEquipmentTooltip(x.Tooltip)
 }));
 const engravings=indexed(list(raw?.ArmoryEngraving?.Effects),'engr',x=>text(x.Name)||'unknown').map(({x,id,index})=>({
  id,index,name:text(x.Name),grade:GRADE[key(x.Grade)]||null,apiGrade:text(x.Grade),rawFields:{Level:int(x.Level),EnhanceLevel:int(x.EnhanceLevel)}
 }));
 const skills=list(raw?.ArmorySkills).flatMap((x,i)=>['DamageGem','HasteGem'].flatMap(field=>{const g=x[field];return g&&typeof g==='object'?[{id:'skill:'+i+':'+field,skill:text(x.Name),kind:field==='DamageGem'?'damage':'haste',name:text(g.Name),grade:text(g.Grade),level:int(g.Level)}]:[]}));
 // Stats are displayed data only. Prowess is 기량, never reward power or raw main stat.
 const stats=list(p.Stats).map(s=>({type:text(s.Type),value:number(s.Value)}));
 // Ark Grid field interpretation is not assumed; basic slot count only until verified signatures.
 const derived={...derivedEquipment(equipment,stats),baseAP:profileBaseAP(p.Stats)};
 return {patch:PATCH,asOf,base,equipment,engravings,skills,stats,derived,arkGridCount:Array.isArray(raw?.ArkGrid?.Slots)?raw.ArkGrid.Slots.length:null,
  present:{profile:true,equipment:Array.isArray(raw?.ArmoryEquipment),engravings:Array.isArray(raw?.ArmoryEngraving?.Effects),skills:Array.isArray(raw?.ArmorySkills),arkgrid:!!raw?.ArkGrid},source:PROVENANCE.schema};
}
export async function fetchArmory(name,personalKey,{fetcher=globalThis.fetch,signal}={}){
 const mode=lookupMode(personalKey),data=await lookup('armory',name,personalKey,{fetcher,signal});
 // Only normalized fields retained, not the raw response or a credential.
 try{return normalizeArmory(data)}catch{throw new LookupError('shape',mode)}
}
export function engravingFactor(bookRank,slotLevel){
 const r=range(bookRank,0,4),s=range(slotLevel,0,7);
 return r!==null&&s!==null?1.15+.0075*(r+s):null;
}
export function apValue(o,role){
 const S=positive(o?.mainStat),W=positive(o?.weaponAP),statMult=positive(o?.statMultiplier),fixed=nonneg(o?.fixedAP),
  basic=positive(o?.basicMultiplier),honing=positive(o?.honingMultiplier);
 if([S,W,statMult,fixed,basic,honing].some(x=>x===null))return null;
 const A=(Math.sqrt(S*statMult*W/6)+fixed)*basic*honing;
 if(role==='support')return A;
 if(role==='dealer'){
  const chaos=nonneg(o?.chaosAP),grid=positive(o?.gridMultiplier);
  if(chaos===null||grid===null)return null;
  return (A+chaos)*grid
 }
 return null
}
export function relativePower(p,orb,ratio){
 if(positive(p)===null||nonneg(orb)===null||number(orb)>number(p)||positive(ratio)===null)return null;
 return (number(p)-number(orb))*number(ratio)+number(orb)
}
function apRatio(before,after,role){const a=apValue(before,role),b=apValue(after,role);return a!==null&&b!==null&&a>0?b/a:null}
const EFFECT_FIELDS=['mainStat','weaponAP','statMultiplier','fixedAP','basicMultiplier','honingMultiplier','chaosAP','gridMultiplier'];
function operands(base,delta){if(!base||!delta||typeof delta!=='object')return null;const out={...base};for(const [k,v] of Object.entries(delta)){if(!EFFECT_FIELDS.includes(k)||number(v)===null||number(out[k])===null)return null;out[k]=number(out[k])+number(v)}return out}
function verifiedCost(c={}){
 const vals=['direct','market','books','silver','amount'];
 if(vals.some(k=>nonneg(c[k])===null))return null;
 if(c.amount>0&&(!text(c.material)||c.required!==true&&nonneg(c.unitPrice)===null))return null;
 if(!['bound','trade','unknown'].includes(c.eligible))return null;
 return Object.fromEntries([...vals,'unitPrice','material','required','eligible'].map(k=>[k,typeof c[k]==='number'?c[k]:c[k]??(k==='unitPrice'?null:'')]))
}
function costTemplate(overrides={}){return {direct:0,market:0,books:0,silver:0,amount:0,material:'',unitPrice:null,required:false,eligible:'unknown',...overrides}}
function row(id,family,title,origin,extra={}){return {id,family,title,origin,deltaP:null,deltaQ:null,cost:null,ratio:null,status:'needs-input',missing:[],...extra}}
function pFor(r,base,ratio){r.ratio=ratio;const p=relativePower(base.p,base.orb,ratio);if(p===null){r.missing.push('현재 P/보주 가산점 또는 상대 인자');return}r.deltaP=p-base.p}
function finish(r){
 if(r.deltaP===null&&!r.missing.length)r.missing.push('전투력 계수 미확정');
 if(!r.cost&&!r.missing.some(x=>x.includes('비용')))r.missing.push('소모 비용 미확정');
 if(r.cost?.direct>0&&r.cost.eligible==='unknown')r.missing.push('직접 비용 결제 적격 확인');
 r.status=r.deltaP!==null&&r.cost&&!(r.cost.direct>0&&r.cost.eligible==='unknown')&&!r.conditional&&r.missing.length===0?'ready':r.conditional?'conditional':'needs-input';
 return r
}
function ratioFromSupplement(s,global,role){
 if(s?.effectVerified!==true)return null;
 if(positive(s.oldEffect)!==null&&positive(s.newEffect)!==null)return number(s.newEffect)/number(s.oldEffect);
 if(s.apAfter&&global.apBefore)return apRatio(global.apBefore,s.apAfter,role);
 if(s.apDelta&&global.apBefore){const a=operands(global.apBefore,s.apDelta);return a?apRatio(global.apBefore,a,role):null}
 return null
}
function levels(e,s,map){
 // EnchantLevel is NOT polish. API values cannot replace explicit localized semantics.
 const d=e.derived||{};
 const polish=range(s?.polish,0,5)??range(d.polish,0,5);
 const honing=range(s?.honing,0,25)??range(d.honing,0,25);
 const phase=range(s?.phase,0,11)??range(d.phase,0,11);
 const xp=nonneg(s?.phaseXP);
 const tier=range(s?.tier,1,5)??range(d.tier,1,5);
 return {polish,honing,phase,xp,tier}
}
export function generateGrowth(snapshot,supplement={}){
 const base={...snapshot.base,orb:nonneg(supplement.orb)??snapshot.base.orb,q:nonneg(supplement.q)??snapshot.base.q};
 supplement={...supplement,apBefore:{mainStat:snapshot.derived?.mainStat??null,weaponAP:snapshot.derived?.weaponAP??null,honingMultiplier:snapshot.derived?.honingAmplification!=null?1+snapshot.derived.honingAmplification/14000:null,...supplement.apBefore}};
 const role=roleOf(supplement.role),maps=supplement.mapping||{},rows=[],engravingStates=[];
 // API-discovered active engraving names generate candidates even when levels are not resolved.
 for(const e of snapshot.engravings){
  const s=supplement.engravings?.[e.id]||{};
  const books=range(s.bookRank,0,4)??(maps.engravingConfirmed===true?range(e.rawFields.Level,0,4):null);
  const slot=range(s.slotLevel,0,7)??(maps.engravingConfirmed===true?range(e.rawFields.EnhanceLevel,0,7):null);
  const modelVerified=e.grade==='relic'&&ENG_OBS.has(e.name)&&slot!==null&&books!==null;
  engravingStates.push({id:e.id,name:e.name,bookRank:books,slotLevel:slot,modelVerified,factor:modelVerified?engravingFactor(books,slot):null});
  if(slot===7)continue;
  const r=row(e.id+':slot','engraving',e.name+' 슬롯 '+(slot===null?'다음 단계':slot+'→'+(slot+1)),PROVENANCE.relative,{slot,bookRank:books,group:e.id,kind:'engraving',rawFields:e.rawFields});
  if(slot===null)r.missing.push('슬롯 레벨 확인 (공식 API 원시값 의미)');
  let factor=positive(s.oldFactor);
  // Empirically confirmed family model; other names require explicit old factor, not a guessed label %.
  if(factor===null&&e.grade==='relic'&&ENG_OBS.has(e.name)&&slot!==null&&books!==null){
    factor=engravingFactor(books,slot);r.factorScope='유물의 관측 계수 모형; 미검증 조합은 인게임 비교 권장'
  }
  if(factor===null)r.missing.push('현재 각인 전투력 효과 인자');else{r.oldFactor=factor;pFor(r,base,(factor+.0075)/factor)}
  // Relic slot 0→7 observed, marginal nontradeable books/silver only.
  if(e.grade==='relic'&&slot!==null&&ENG_SLOT_COST[slot]){const [books,silver]=ENG_SLOT_COST[slot];r.cost=costTemplate({books,silver,eligible:'trade'})}
  if(s.costConfirmed===true)r.cost=verifiedCost(s.cost)||null;
  if(r.cost){r.cost.eligible='trade';r.costSource=s.costConfirmed!==true?'12/29 공개 계산기 실측 (재료/실링)':'사용자 입력'}
  rows.push(finish(r));
 }
 for(const e of snapshot.equipment){
  if(!e.slot){rows.push(finish(row(e.id+':unknown','unknown',e.name||e.apiType||'미확인 장비',PROVENANCE.schema,{missing:['슬롯 종류 매핑']})));continue}
  const s=supplement.slots?.[e.id]||{},lv=levels(e,s,maps),label=LABEL[e.slot];
  if(lv.polish!==5){
   const p=s.polishNext||{},r=row(e.id+':polish','polish',label+' 연마 '+(lv.polish===null?'다음 단계':lv.polish+'→'+(lv.polish+1)),PROVENANCE.relative,{slot:e.slot,label,grade:e.grade,tier:lv.tier,current:lv.polish,next:lv.polish===null?null:lv.polish+1,ilvlDelta:5,group:e.id,kind:'polish'});
   if(lv.polish===null)r.missing.push('연마 단계 확인');
   // Only verified rare T4 helmet cost; no extrapolation to other slots/rarities.
   if(e.slot==='helmet'&&e.grade==='rare'&&lv.tier===4&&lv.polish!==null)
    r.cost=costTemplate({material:'미연마 희귀 투구',amount:1,required:true,silver:1500,eligible:'trade'});
   if(p.costConfirmed===true)r.cost=verifiedCost(p.cost);
   const ratio=ratioFromSupplement(p,supplement,role);
   if(ratio===null)r.missing.push('변경 후 기본 공격력·효과 인자 확인');else{pFor(r,base,ratio);if(p.apDelta&&p.apDeltasAdditiveConfirmed===true)r.apDelta=p.apDelta}
   // Newly opened random option cannot be priced as deterministic; user must confirm exact specified outcome.
   if(p.randomOption===true){r.conditional=true;r.missing.push('신규 연마 옵션 확률/획득 시점')}
   rows.push(finish(r));
  }
  if(GEAR.has(e.slot)&&lv.honing!==25){
   const h=s.honingNext||{},r=row(e.id+':honing','honing',label+' 재련 '+(lv.honing===null?'다음 단계':lv.honing+'→'+(lv.honing+1)),PROVENANCE.relative,{slot:e.slot,label,grade:e.grade,tier:lv.tier,current:lv.honing,next:lv.honing===null?null:lv.honing+1,group:e.id,kind:'honing'});
   if(lv.honing===null)r.missing.push('슬롯 재련 단계 확인');
   const ratio=ratioFromSupplement(h,supplement,role);if(ratio!==null)pFor(r,base,ratio);else r.missing.push('공격력 증가/증폭 산식 입력');
   if(h.costConfirmed===true)r.cost=verifiedCost(h.cost);
   // Existing deterministic solver cannot treat one-attempt cost as total.
   r.conditional=true;r.missing.push('재련 성공률·장인의 기운·확정 시도 비용 및 보조재 정책 필요');
   rows.push(finish(r))
  }
  if(ACCESSORY.has(e.slot)&&lv.phase!==11){
   const p=s.phaseNext||{},r=row(e.id+':phase','phase',label+' 위상 '+(lv.phase===null?'단계 확인':lv.phase+'→'+(lv.phase+1)),PROVENANCE.phase,{slot:e.slot,label,grade:e.grade,tier:lv.tier,phase:lv.phase,xp:lv.xp,group:e.id,kind:'phase'});
   if(lv.phase===null)r.missing.push('현재 위상 명시 (API 연마 필드와 다름)');
   // First infusion observed per-slot examples; cost may be reused only if slot and conditions explicitly confirmed.
   if(p.firstCostConfirmed===true&&lv.phase===0&&['bracelet','relic'].includes(e.slot)){
    r.cost=costTemplate({direct:e.slot==='relic'?3000:1000,material:e.slot==='relic'?'보구 마력핵':'장신구 마력핵',amount:10,unitPrice:nonneg(p.unitPrice),eligible:p.eligible||'unknown'})
    if(r.cost.unitPrice===null&&p.useOwnedOnly!==true)r.missing.push('시장 마력핵 가격 미확인');
    if(p.useOwnedOnly===true)r.cost.required=true;
   }
   if(p.costConfirmed===true)r.cost=verifiedCost(p.cost);
   if(lv.phase===0){r.conditional=true;r.missing.push('첫 주입의 등장 3줄은 무작위: 목표 효과 확정 아님')}
   if(lv.phase!==null&&lv.phase>0){
    if(lv.xp===null)r.missing.push('현재 위상 경험치 확인');
    else{r.distribution=phaseDistribution(lv.phase,lv.xp);if(!r.distribution)r.missing.push('위상 경험치 범위 확인')}
   }
   const ratio=ratioFromSupplement(p,supplement,role);if(ratio!==null)pFor(r,base,ratio);else r.missing.push('현재/다음 위상의 기본·저장 효과 인자');
   if(p.retainsStoredOptions!==true){r.conditional=true;r.missing.push('저장 효과 유지 여부 및 변경 조건')}
   rows.push(finish(r))
  }
 }
 for(const s of snapshot.skills){if(s.level===12)continue;rows.push(finish(row(s.id+':gem','gem',s.skill+' '+(s.kind==='damage'?'피해':'가속')+' 보석 '+(s.level??'미확인')+' 성장',PROVENANCE.schema,{slot:s.kind,gemName:s.name,skill:s.skill,grade:s.grade,current:s.level,next:s.level===null?null:s.level+1,group:s.id,missing:['레벨별 전투력 효과·공유 보석·시장 가격 확인']})))}
 if(snapshot.present.arkgrid)rows.push(finish(row('arkgrid:grow','arkgrid','아크 그리드 코어·젬 성장',PROVENANCE.schema,{missing:['코어/포인트·젬 구성, 효과 테이블 및 획득 비용 미확정']})));
 return {base,role,rows,engravingStates,apBefore:supplement.apBefore,derived:snapshot.derived,skills:snapshot.skills,gemFactor:positive(supplement.gemFactor),ready:rows.filter(r=>r.status==='ready'),unresolved:rows.filter(r=>r.status!=='ready'),coverage:'부분 검증 모델; Q 자동 계산 없음, 전이/비용 미확정 후보를 순위에 포함하지 않음'}
}
// Relative preview is never passed to the absolute P/Q solver. Unknown O remains unknown.
export function engravingRelativePreview(generated){
 return (generated?.rows||[]).filter(r=>r.family==='engraving'&&r.deltaP===null&&r.slot!=null&&positive(r.oldFactor)!==null&&r.cost&&r.cost.direct===0&&r.cost.market===0&&r.cost.amount===0&&positive(r.ratio)!==null)
  .map(r=>({id:r.id,title:r.title,relativePercent:(r.ratio-1)*100,books:r.cost.books,silver:r.cost.silver}))
}
// Adapter for currently deployed solver; deterministic known or official phase XP distribution only.
export function asSolverRaw(row,base){
 if(row.status!=='ready')return null;
 const c=row.cost;
 const raw={id:'auto:'+row.id,name:row.title,kind:row.kind==='engraving'?'engraving':row.kind==='phase'?'phase':'manual',group:row.group||'',locked:false,combine:false,costConfirmed:true,
  baseP:base.p,baseName:base.name,deltaP:String(row.deltaP),deltaQ:'',engFactor:row.oldFactor==null?'':String(row.oldFactor),phaseStage:row.phase??'',phaseXP:row.xp??'',
  direct:String(c.direct),market:String(c.market),books:String(c.books),silver:String(c.silver),amount:String(c.amount),unitPrice:c.unitPrice==null?'':String(c.unitPrice),material:c.material||'',required:c.required===true,eligible:c.eligible,basis:row.origin};
 // Keep deterministic AP changes single in old solver; no multiplying overlapping AP ratios.
 return raw
}
export function buildSolverActions(generated){return generated.ready.map(r=>asSolverRaw(r,generated.base)).filter(Boolean).map(raw=>buildCandidate(raw,generated.base)).filter(x=>x.ok).map(x=>x.action)}
// Separate state-aware AP simulator: user-confirmed additive AP operand deltas, one action per slot.
export function simulateOperandChanges(base,role,apBefore,rows){
 const A0=apValue(apBefore,role);if(A0===null)return {ok:false,reason:'공격력 원시 입력값 미확정'};
 let state={...apBefore},ratioEng=1;const seen=new Set(),steps=[];
 for(const r of rows){
  if(r.status!=='ready'||r.distribution||r.conditional||seen.has(r.group))return {ok:false,reason:'미확정/중복/확률 전이 제외'};
  seen.add(r.group);
  if(r.kind==='engraving')ratioEng*=r.ratio;
  else if(r.apDelta){state=operands(state,r.apDelta);if(!state)return {ok:false,reason:'서로 다른 AP 원시값 필요'}}
  else return {ok:false,reason:'독립 상태 전이 미확인'};
  const A=apValue(state,role),p=relativePower(base.p,base.orb,A===null?null:(A/A0)*ratioEng);
  if(p===null)return {ok:false,reason:'전투력 원시 입력 미확정'};steps.push({id:r.id,p,q:null});
 }
 return {ok:true,p:steps.at(-1)?.p??base.p,q:null,steps,apAfter:state}
}

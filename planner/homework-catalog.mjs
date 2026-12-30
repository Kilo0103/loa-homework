import {RAID_ROWS} from './catalog.mjs';
export const CONTENT_SCHEMA=2;
export const PART2_TASKS={
 commission:{name:'모험가 의뢰',period:'daily',target:5,hint:'기본 5회 · 성공 직접 수행만 같은 서버 파견 개방 5회에 합산. 실패/중단 소모 횟수 별도.'},
 raid:{name:'엔드 콘텐츠',period:'weekly',target:2,hint:'2관문 · 골드 보상 캐릭터당 주간 2종. 실제 모드·난이도 선택.'},
 frontier:{name:'가디언 프론티어',period:'weekly',target:1,hint:'12/30 입장 조건 제거. 이번 주 최고 완료 단계 1종 기록 보상 · 동료 3인, 1~15단계.'},
 paradise:{name:'낙원 · 천상',period:'weekly',target:5,hint:'기본 주간 5회. 실제 추가 도전권은 목표 횟수로 입력. IL1700·나아가야 할 길 완료.'},
 proof:{name:'낙원 · 증명 주간 참여',period:'weekly',target:1,hint:'12/30부터 다음 주 지옥 열쇠: 본인 랭킹 기록 단계 이상 도전 후 보스 처치·시간 종료 또는 사망 시 기존 HP 차감 기록 초과. 중단은 인정 안 됨.'},
 compass:{name:'황금 나침반 · 캐릭터 보상',period:'weekly',target:1,hint:'지난주 XP에 따른 실제 선택지 수령 여부만 체크.'},
 guild:{name:'길드 활동 보상',period:'weekly',target:1,hint:'실제 활동·기여도 충족 후 수령 확인.'}
};
export const SHARED_TASKS=[
 {id:'island',name:'모험 섬',period:'day',scope:'account',hint:'계정 일일 1회 보상 · 06:30~익일 05:30 30분 간격'},
 {id:'worldBoss',name:'월드 보스 에온',period:'week',scope:'account',hint:'계정 주 1회 입장 · 화/금/일 11시~익일 02시 · 1700 및 세이크리아 퀘스트'},
 {id:'companionCollection',name:'동료 원정대 토벌·탐사 보상 확인',period:'day',scope:'roster',hint:'누적 보상 수령 확인용; 수급량 자동 가산 없음'},
 {id:'companionDispatch',name:'동료 원정대 파견 지도 확인',period:'day',scope:'roster',hint:'지역별 매일 1개 충전, 자연 충전 최대 3개'},
 {id:'rosterCompass',name:'황금 나침반 · 원정대 보상',period:'week',scope:'roster',hint:'서버 원정대별 실제 보상 수령 확인'}
];
const key=v=>String(v??'').replace(/[\s·:._()\-]/g,'').normalize('NFC').toLowerCase();
const deleted=new Set(['카오스 던전','쿠르잔 전선','카오스게이트','카던','카게'].map(key));
const merged=new Set(['혼돈의 균열','가디언 토벌','가디언의 잔영','에브니 큐브','큐브','할의 모래시계'].map(key));
const legacyOther=new Set(['에포나','에포나 의뢰','에포나 증표','필드보스','프로키온의 나침반','혈석','혈석 교환','실마엘 혈석','주간 에포나'].map(key));
const oldRaids=new Set(['argos','valtan','vykas','kakul','brel_legacy','brel','kayangel','akkan','ivory','thaemine','echidna','behemoth','act1','act2','act3','act4','finale','kazeros1','kazeros2','kazeros3','kazeros4','kazerosFinale','serka','cathedral','belgardin'].map(key));
const oldRaidNames=['아르고스','발탄','비아키스','쿠크세이튼','군단장','카양겔','일리아칸','혼돈의 상아탑','카멘','에키드나','베히모스','에기르','아브렐슈드','모르둠','아르모체','카제로스'].map(key);
export function contentIdFor(t,p){if(t.retired||t.contentId==='legacy')return 'legacy';if(Object.hasOwn(PART2_TASKS,t.contentId)&&PART2_TASKS[t.contentId].period===p)return t.contentId;const name=key(t.name);
 if(p==='daily'&&['모험가의뢰','일일의뢰','의뢰','이전일일진행도'].includes(name))return 'commission';
 if(p==='weekly'){if(RAID_ROWS.some(r=>r.id===t.raidId)||t.kind==='raid'&&!t.raidId&&/^레이드 선택/.test(t.name||''))return 'raid';if(['가디언프론티어','프론티어'].includes(name))return 'frontier';if(['낙원','천상','낙원천상'].includes(name))return 'paradise';if(['낙원증명주간참여','낙원증명','증명주간참여'].includes(name))return 'proof';if(['황금나침반','황금나침반캐릭터보상'].includes(name))return 'compass';if(['길드활동보상','길드보상'].includes(name))return 'guild'}return 'custom'}
export function legacyReason(t,p){if(t.retired)return t.legacyReason||'이전 숙제 기록';const name=key(t.name),raid=key(t.raidId);
 if(deleted.has(name))return '2부에서 삭제된 일상 콘텐츠';if(merged.has(name))return '2부 모험가 의뢰로 통합 · 별도 횟수 아님';
 if(name==='낙원'&&!t.contentId&&Number(t.target||1)===1)return '이전 낙원 완료 기록 · 천상 횟수 미확정';
 if(legacyOther.has(name))return '1부/기타 콘텐츠 · 2부 성장 수급 합산 제외';
 if(oldRaids.has(raid)||t.kind==='raid'&&oldRaidNames.some(v=>name.includes(v)))return '이전 입장/골드표 · 실제 2부 레이드 다시 선택';
 if(t.legacySource&&contentIdFor(t,p)==='custom')return '이전 버전에서 가져온 미확정 기록';return ''}
export const defaultTasks=()=>({daily:[{id:'p2-commission',name:PART2_TASKS.commission.name,contentId:'commission',target:5}],weekly:[
{id:'p2-raid-1',name:'레이드 선택 1',kind:'raid',contentId:'raid',target:2,active:false},{id:'p2-raid-2',name:'레이드 선택 2',kind:'raid',contentId:'raid',target:2,active:false},
{id:'p2-frontier',name:PART2_TASKS.frontier.name,contentId:'frontier',target:1},
{id:'p2-paradise',name:PART2_TASKS.paradise.name,contentId:'paradise',target:5},
{id:'p2-proof',name:PART2_TASKS.proof.name,contentId:'proof',target:1},
{id:'p2-compass',name:PART2_TASKS.compass.name,contentId:'compass',target:1,active:false},
{id:'p2-guild',name:PART2_TASKS.guild.name,contentId:'guild',target:1,active:false}]});

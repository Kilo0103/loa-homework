// Independently summarized source facts; no external navigation or remote lookup.
// Unknown rewards/thresholds are intentionally null. Current = 2026-12-23 patch as verified 2026-12-29.
export const AS_OF='2026-12-29';
export const SOURCES={
 patch:{label:'공식 12/23 업데이트 공지',url:'https://lostark.game.onstove.com/News/Notice/Views/13623',date:'2026-12-23'},
 collective:{label:'공식 수집형 포인트 가이드',url:'https://lostark.game.onstove.com/GameGuide/Pages/수집형%20포인트',date:'2026-12-23'},
 tome:{label:'공식 모험의 서 가이드',url:'https://lostark.game.onstove.com/GameGuide/Pages/모험의%20서',date:'2026-12-23'},
 cards:{label:'공식 카드 가이드',url:'https://lostark.game.onstove.com/GameGuide/Pages/카드',date:'2026-12-23'},
 pet:{label:'공식 펫 가이드',url:'https://lostark.game.onstove.com/GameGuide/Pages/펫',date:'2026-12-23'},
 companion:{label:'공식 동료 원정대 가이드',url:'https://lostark.game.onstove.com/GameGuide/Pages/동료%20원정대',date:'2026-12-23'},
 life:{label:'공식 생활 가이드',url:'https://lostark.game.onstove.com/GameGuide/Pages/생활',date:'2026-12-23'},
 sea:{label:'공식 항해 가이드',url:'https://lostark.game.onstove.com/GameGuide/Pages/항해',date:'2026-12-23'},
 breath:{label:'인벤 생명의 숨결 18개 공략 (2차 자료)',url:'https://www.inven.co.kr/webzine/news/?news=324991&site=lostark',date:'2026-12-29'},
 known:{label:'공식 알려진 이슈 (12/29 수정)',url:'https://lostark.game.onstove.com/News/Notice/Views/13624',date:'2026-12-29'},
 merchantArt:{label:'인벤 12/29 떠돌이 상인 미술품 정리 (2차 자료)',url:'https://www.inven.co.kr/board/lostark/4821/111402',date:'2026-12-29'},
 tour:{label:'인벤 12/25~27 아크라시아 투어 현행 UI 제보 (2차 자료)',url:'https://www.inven.co.kr/board/lostark/6271/4423715',date:'2026-12-27'},
 starter:{label:'커뮤니티 신규 모험가 가이드 (2차 자료)',url:'https://lostark-starter-guide.github.io/section11.html',date:'2026-12-23'}
};
export const GROUPS=[
 {id:'unlock',title:'필수 개방 · 스킬',description:'육성 및 콘텐츠 접근에 필요한 선행 조건'},
 {id:'power',title:'상시 전투 성장',description:'원정대 공유·캐릭터 능력/전투 효과'},
 {id:'current',title:'2부 수집형 포인트 · 4종',description:'현재 수집 UI의 네 분류'},
 {id:'tome',title:'2부 모험의 서 · 7종',description:'5개 달성 분류 + 2개 열람용 기록'},
 {id:'legacy',title:'1부 수집형 포인트 · 8종',description:'추가 포인트 없음, 미수집 및 보상 교환 가능'},
 {id:'extra',title:'생활·항해·편의·시즌',description:'전투력에 직접 합산하지 않는 분야'},
 {id:'basic',title:'기본 완료',description:'일반 육성 과정으로 기본 완료 처리; 직접 수정할 수 있으며 주요 진행도 제외'},
 {id:'obsolete',title:'삭제·이전된 구 내실',description:'활성 우선순위와 진행도 계산에서 제외'}
];
export const EFFECTS={access:'시스템 해금',combat:'전투 성장',skill:'스킬 운용',support:'동료/성장 지원',economy:'재료·수급',convenience:'편의',collection:'수집·외형',season:'시즌 보상',unknown:'개별 효과 미확인',removed:'삭제·이전'};
const task=(id,title,description='',source='patch')=>({id,title,description,source});
const ms=(goal,title,effect,source='patch',confirmed=true)=>({id:'m'+goal,goal,title,effect,source,confirmed});
const row=(id,group,title,effect,priority,summary,unlock,claim,refs=[],tasks=[],milestones=[],countTarget=null,unit='개',notes='')=>({id,group,title,effect,priority,summary,unlock,claim,refs,tasks,milestones,countTarget,unit,notes});
const breathTasks=[
 ['boltrac','볼트라크 섬','확률 획득'],['goldrush','골드러시 아일랜드','확률 획득'],['festia','유람선 페스티아','확률 획득'],['wish','기묘한 염원의 섬','확률 획득'],
 ['nihel','니헬타로프의 그늘','모험 섬 일정 확인'],['anus','아누스의 보물섬','모험 섬 일정 확인'],['trial','트라이얼 아일랜드','모험 섬 일정 확인'],['twister','트위스터 섬','모험 섬 일정 확인'],
 ['blackkeep-1','블랙킵 1','섬 내 숨결'],['blackkeep-2','블랙킵 2','섬 내 두 번째 숨결'],['berenta-1','버려진 섬 베렌타 1','섬 내 숨결'],['berenta-2','버려진 섬 베렌타 2','섬 내 두 번째 숨결'],
 ['forest','생명의 숲','퀘스트'],['wave','너울 섬','퀘스트'],['spa','무병장수 온천도','퀘스트'],['door','도어도르 섬','미로'],['mystery','신비의 섬','퍼즐'],['fragment','조각난 흔적의 섬','미니게임']
].map(([id,title,description])=>task(id,title,description+' · 수집한 숨결을 사용 후 표시','breath'));
export const ENTRIES=[
 row('quest-inherited','unlock','계승된 의지','access',1,'2부 모험의 서 개방. 1부 기록은 유지.','1부 메인 스토리 진행','메인 퀘스트 완료',['patch','tome'],[task('done','계승된 의지 완료')]),
 row('quest-light','unlock','길이 되는 빛','access',1,'동료, 모험가 의뢰, 황금 나침반, 가디언 프론티어, 동료 모드 레이드와 생명의 숨결 보상에 연결.','카다룸 메인 울림이 걷힌 뒤 → 클로리안','원정대 모험 퀘스트',['patch'],[task('previous','울림이 걷힌 뒤 완료'),task('done','길이 되는 빛 완료')]),
 row('quest-world-boss','unlock','새로운 길 앞에서','access',1,'아이템 Lv1700 이상과 함께 월드 보스 에온 개방에 필요.','세이크리아 메인 진행','메인 퀘스트 완료',['patch'],[task('done','새로운 길 앞에서 완료')]),
 row('quest-skill','unlock','스킬 포인트 물약','skill',1,'누락 스킬 포인트 보완에 우선. 2부에서 이전 내실 보상의 일부 스킬 포인트 물약은 메인·월드 퀘스트 보상으로 이동.','아이템 사전과 게임 내 퀘스트에서 개인별 누락 확인','현재 퀘스트 보상',['patch'],[task('check','아이템 사전에서 누락 스킬 포인트 물약 확인'),task('quest','현재 보상 퀘스트 완료')],[],null,'개','이전 거인의 심장·섬의 마음 등 과거 수치 그대로 적용 금지.'),
 row('quest-tour','unlock','아크라시아 투어 · 신규 모험가','access',2,'초기 1부 내실을 묶어서 완료하는 경로. 현재 이용 가능 여부 및 완료 내역은 캐릭터/원정대 상태에 따라 확인.','[가이드] 진행 가능 여부 게임 내 확인','투어 UI',['starter','tour'],[task('check','현재 아크라시아 투어 진행 상태 확인','2차 자료 기준, 실제 UI로 확인','starter')],[],null,'단계','12/25~27 이용자 확인: Alt+L → 지나온 여정 → 우측 상단 아크라시아 투어. 공식 상세 보상품은 별도 확인.'),
 row('card-codex','power','카드 도감 · 각성','combat',1,'원정대 공유 도감 효과. 일반 카드 최대 5각성, 높은 각성 단계로 효과 개선. 현재 2부 효과를 기준으로 우선 완성.','카드 획득·사용·각성','카드 보관함 도감',['cards','patch'],[task('register','보유 카드 등록'),task('representative','현재 대표 효과/도감 효과 확인'),task('awake','필요 각성 목표 확인')],[],null,'개','기존 카드 장착 UI/과거 세트 수치 그대로 적용 금지.'),
 row('pet-ap','power','펫 도감 · 끓어오르는 힘','combat',1,'2부에서 종전 추가 피해 효과를 기본 공격력 증가 효과로 변경. 기본 공격력에 적용되며 총 전투력 증가율과 동일하지 않음.','펫 보유/도감 단계 달성','펫 도감',['patch','pet'],[],[ms(1,'도감 효과 단계 1','기본 공격력 +0.4%'),ms(2,'도감 효과 단계 2','기본 공격력 +0.7%'),ms(3,'도감 효과 단계 3','기본 공격력 +1.0%')],null,'단계','효과 단계의 정확한 펫 수 조건은 미확인. 아래 단계 숫자는 순서이지 펫 마릿수가 아님.'),
 row('pet-effects','power','펫 활성 효과 · 승급','combat',2,'활성 펫 효과 및 특기가 캐릭터와 편의를 지원. 2부는 펫 숙련도 필요 없이 성장 증표로 승급 가능.','펫 등록, 증표 확보','펫 보관함',['pet','patch'],[task('check','현재 펫 효과·특기 확인'),task('upgrade','원하는 펫 승급 확인')],[],null,'단계','1부 펫 목장/숙련도 경로는 제거. 개별 특기 옵션 수치는 실제 게임에서 확인.'),
 row('companion-growth','power','동료 영입 · 레벨 · 타이틀','support',2,'동료의 전투 능력 및 동료 원정대 육성. 본 캐릭터 P와 동일한 지표가 아니다. 상세 성장 효율은 동료 효율표에서 관리.','길이 되는 빛, 동료 평판·보상','동료 현황 / 동료 효율표',['patch','companion'],[task('roster','보유·필요 동료 확인'),task('title','타이틀 단계 확인 (Lv125~)')]),
 row('mokoko','current','모코코 씨앗','collection',4,'수집 보상 및 원정대 경험치. 1550부터 1750까지 새 보상 구간이 추가됨. 현재 개별 상품은 미확인.','토토이크 재회, 그리고 다시 → 모험 중 씨앗 발견','모코코 마을 토토마',['collective','patch'],[],[1550,1600,1650,1700,1750].map(g=>ms(g,g+'개 신설 보상','개별 보상품·효과 미확인','patch',true)),null),
 row('organ','current','기억의 오르골','collection',4,'기억의 구슬을 모아 이야기·수집 보상 획득. 개별 효과는 현재 보상 UI 확인.','베른 남부 밀려오는 혼돈의 물결 → [가이드] 어느 시인의 편지','오르골 내부 레비얀',['collective'],[task('unlock','어느 시인의 편지 완료')]),
 row('cream','current','크림스네일의 해도','collection',4,'해도 조각을 모아 교환. 개별 전투 효과는 확인하지 못함.','쿠르잔 북부 나아가야 할 길 → 엘네아드 바다에서 흘러든 소문','해적 마을 아틀라스 늙은 선의 밀리크',['collective'],[task('unlock','바다에서 흘러든 소문 완료')]),
 row('breath','current','생명의 숨결','support',2,'2부 신규 섬 수집. 12/29 공략에서 확인한 18개는 현재 확인분으로, 공식 총수는 아님. 10개 영구 아티팩트는 동료 원정대 전용 효과.','첫 획득 후 수집 UI 개방, 보상 수령은 길이 되는 빛 일정 단계','생명의 숲 생명의 나무',['collective','patch','breath','known'],breathTasks,[ms(5,'희귀 동료 선택 상자','동료 영입 (2차 자료)','breath'),ms(10,'목자의 지팡이','동료 원정대 영구 아티팩트 (2차 자료)','breath'),ms(15,'영웅 각성의 비약','동료 육성 재료 (2차 자료)','breath')],18,'개','18은 12/29 공략에서 확인한 수집 목표. 공식 전체 수량은 미확인. 10개 경로 후보: 퀘스트 3, 블랙킵 2, 베렌타 2, 퍼즐/미니게임 3. 자유로운 무료 획득은 단정하지 않음. 신비의 섬 상자 상호작용 오류는 공식 알려진 이슈에 포함됨.'),
 row('tome-level','tome','모험의 서 2부 레벨 보상','collection',3,'2부 모험의 서 레벨 최대 10, 각 레벨마다 원정대 보상. 보상 내용은 게임 내 확인.','계승된 의지','모험의 서 (N)',['tome','patch'],[],Array.from({length:10},(_,i)=>ms(i+1,'Lv.'+(i+1)+' 보상','개별 보상품 미확인','patch')),10,'레벨'),
 ...[
 ['journey','여정','메인 에피소드 진행으로 기록','모험 진행 기록'],
 ['people','인물','만난 인물의 이야기 수집','인물 정보 확인'],
 ['landscape','경관','경관 촬영 오브젝트에서 셀피 촬영','경관 기록'],
 ['explore','탐험','지역 상호작용을 찾아 기록','탐험 기록'],
 ['monsters','몬스터 도감','퀘스트·업적·몬스터 처치 조건 확인','몬스터 수집'],
 ['info','정보','기록 열람용. 레벨·달성도에 영향 없음.','정보 보관'],
 ['records','기록','기록 열람용. 레벨·달성도에 영향 없음.','기록 보관']
 ].map(([id,title,summary,claim])=>row('tome-'+id,'tome',title,'collection',id==='info'||id==='records'?5:3,summary,'계승된 의지',claim,['tome'],[],[],null,'개',id==='info'||id==='records'?'게임 내 달성도에 포함하지 않음. 개인 수집 체크는 가능.':'')),
 ...[
 ['hearts','거인의 심장','지혜의 섬 고대 거인의 서 → 사라진 거인의 심장','지혜의 섬 미네르바'],
 ['art','위대한 미술품','아이템 사전/수집 UI에서 획득처 확인','해바라기 섬 알폰스 베디체'],
 ['sea-adventure','항해 모험물','아르데타인 월드 및 하버크 → 항해 모험물 가이드','해상 낙원 페이토 바티우스'],
 ['island-soul','섬의 마음','바다로! 완료 → 섬별 조건 수행','외로운 섬 오페르 할아버지'],
 ['ignea','이그네아의 징표','각 대륙 1부 모험의 서 100%','주점 버드'],
 ['leaf','세계수의 잎','6종 생활 활동 중 수집','주점 채프먼'],
 ['star','오르페우스의 별','파푸니카 축제와 선택 → 니아 흔적으로 남은 빛','니아 마을 알비온'],
 ['nukman','누크만의 환영석','림레이크 이어지는 사명 → 샤 환영 새 소식 및 연계 퀘스트','림레이크 사르타']
 ].map(([id,title,unlock,claim])=>row('legacy-'+id,'legacy',title,'unknown',4,'1부 신규 포인트 추가 없음. 기존 미수집과 보상 교환은 가능. 과거 성장 보상은 2부에서 교체된 항목이 있으므로 현재 보상 UI를 확인.',unlock,claim,['collective','patch',...(id==='art'?['merchantArt']:[])],id==='art'?[[2,'베른 북부'],[14,'베른 북부'],[15,'베른 북부'],[24,'로헨델'],[25,'로헨델'],[35,'페이튼'],[36,'욘'],[40,'파푸니카'],[41,'볼다이크'],[45,'베른 남부'],[46,'쿠르잔 남부'],[53,'쿠르잔 북부'],[54,'림레이크 남섬'],[59,'림레이크 남섬']].map(([n,region])=>task('art'+n,'미술품 #'+n+' · '+region,'떠돌이 상인 획득 제보, 실제 출현 확인 필요','merchantArt')):[],id==='island-soul'?[ms(100,'섬의 마음 100개 반납','바다가 들려주는 이야기 퀘스트 개방 (전투력 보상 확인 안 됨)')]:[],null,'개','과거 스킬포인트·룬 보상을 그대로 추천하지 않음.')),
 row('tome1','extra','모험의 서 1부 · 호감도','collection',4,'기존 기록 유지, 대륙별 모험의 서 100%로 이그네아 획득. 일부 보상은 2부 체계에 맞춰 변경.','지역별 메인 및 과제','모험의 서 UI / 호감도',['tome','patch'],[task('check','개인별 미완료 대륙/호감도 확인')]),
 row('life','extra','생활 레벨 · 세계수의 잎','economy',3,'통합 생활 레벨 최대100, 채집 속도/보상량/대성공 마스터리. 생활 재료가 생명의 결정 중심으로 변경.','생활 스킬 해금','생활 UI',['patch','life'],[],[],100,'레벨','거래 가능/귀속은 실제 자산 관리에서 확인.'),
 row('stronghold','extra','영지 레벨 · 제작 · 농장','economy',3,'영지 레벨·업적 기반 효과, 생명의 결정으로 융화 재료/마력핵 등의 제작. 기존 연구소와 건물 레벨 폐지.','영지 해금','영지 관리 모드',['patch'],[task('farm','농장·귀속 생명의 결정 확인'),task('craft','현재 제작 레시피 확인')]),
 row('navigation','extra','항해 선박 · 선원','convenience',3,'항해 효율을 높이는 선박/선원 성장. 루미나스 최대 11, 선원 최대 6 슬롯. 전투력 직접 상승은 미확인.','바다로! 이후 항해','선박 관리 / 통합 상점',['patch','sea'],[],[],11,'레벨','11은 루미나스의 확인된 상한; 다른 선박 공통 상한으로 사용하지 않음.'),
 row('fishing','extra','바다 낚시 · 어종 수집','collection',4,'미끼와 생활 레벨로 해역별 어종 수집, 황금어장은 30분 유지.','선박 낚시 스킬 및 미끼','바다 낚시 도감',['patch'],[task('unlock','바다 낚시 시작')]),
 row('expedition','extra','동료 원정대 시즌','season',3,'토벌·탐사·파견·연구·무구·시즌/영구 아티팩트. 시즌 콘텐츠 전용 전투력으로 캐릭터 P와 별개.','길이 되는 빛','동료 원정대 / 동료 효율표',['patch','companion'],[task('artifact','영구 아티팩트 수집 확인'),task('season','이번 시즌 목표 확인')],[],null,'단계','시즌1 종료 2027-03-17 점검 전; 영구 아티팩트는 시즌 초기화 제외.'),
 row('peyito','extra','페이토 멤버스 · 토이피아','season',5,'이벤트와 미니게임 참여로 멤버십 등급·별사탕·주화 보상. 전투력에 직접 반영하지 않음.','울림이 걷힌 뒤 → 페스티아, 설레는 시작!','페이토 멤버스',['patch'],[task('unlock','페스티아, 설레는 시작! 완료'),task('season','이번 시즌 멤버십 목표 확인')],[],null,'단계','페이토 시즌1 2027-03-24 점검 전.'),

 row('rapport','extra','1부 호감도','collection',3,'원정대 노래 5회·감정표현 5회·선물 99회/일. 성향·능력치 물약 및 퀘스트 연계 가능하지만 현재 NPC 보상 확인 필요. 동료 평판과 별개.','네리아의 이야기','호감도 UI',['patch'],[task('check','필요 NPC와 현재 보상 확인')]),
 row('combat-level','basic','전투 레벨 · 경험치','combat',null,'전투 레벨에 따른 스킬/능력 성장. 2부 61~70 필요 경험치 감소, 대륙 퀘스트 경험치 조정.','스토리 및 캐릭터 성장','캐릭터 정보',['patch'],[],[],70,'레벨'),
 row('permanent-stats','power','영구 능력치·성향 물약','combat',2,'영구 스탯과 성향. 구 가디언 보상 물약은 퀘스트 완료 보상으로 이전; 이미 완료한 경우 자동 적용. 정확한 P/Q 환산 미확인.','현재 퀘스트·내실 보상','아이템 사전 / 현재 퀘스트',['patch'],[task('inspect','능력치·성향 물약 누락 확인'),task('guardian','이관된 퀘스트 보상 확인')]),
 row('ark-passive','power','아크 패시브','combat',1,'캐릭터별 전투 스타일, 레벨별 깨달음 노드. 진화/도약/카르마는 삭제. 기량 100 기준 적 피해 +2.86%, 아군 공격력 강화 +2.51%.','전투 레벨 50','성장 관리',['patch'],[task('style','전투 스타일 설정'),task('nodes','현재 레벨의 깨달음 노드 확인')]),
 row('engraving','power','원정대 각인 수집','combat',1,'원정대 각인서 보유와 캐릭터별 슬롯 강화는 분리. 각인 보유는 보상 전투력 반영 요소. 실제 소모·P 변화는 성장 효율표에서 계산.','각인 개방','성장 관리',['patch'],[task('owned','유물/고대 등 현재 보유 각인 확인'),task('slot','캐릭터 슬롯 성장 확인')]),
 row('gems','power','원정대 거래 가능 보석','combat',2,'원정대 공용 슬롯에 등록하여 캐릭터 스킬에 적용. 캐릭터 귀속 보석은 별도이며 보상 전투력은 현재 장착 상태에 따라 계산.','보석 기능','성장 관리',['patch'],[task('shared','공유 거래 가능 보석 등록'),task('equipped','캐릭터별 스킬 적용 확인')],[],12,'레벨'),
 row('cuisine','extra','요리·만찬','economy',3,'일시적 전투/편의 효과. 명장 요리 자원 회복·무력화·최대 생명력; 영지 제작에 생명의 결정 사용. 영구 전투력과 별개.','명장 레시피 Lv1700, 만찬 업적 조건','영지 제작/셰프',['patch'],[task('recipes','현행 레시피 개방 여부 확인')]),
 row('scheduled-islands','extra','2부 모험 섬','collection',3,'계정 단위 하루 보상 1회, 하루 한 섬 정해짐. 06:30~익일05:30 30분 간격. 생명의 숨결과 보상 획득, 원정대 최고 Q 적용.','알데바란 바다 및 섬별 조건','Alt+Z 스케줄',['patch'],['니헬타로프의 그늘','아누스의 보물섬','트라이얼 아일랜드','트위스터 섬'].map((n,i)=>task('schedule'+i,n,'실제 일일 숙제 체크와 구분; 첫 방문/수집 목표'))),
 row('roster-level','extra','원정대 레벨','collection',3,'수집형 포인트에서 원정대 경험치를 획득하며 누적. 최대 레벨과 단계별 보상은 현재 확인되지 않음.','수집 및 콘텐츠','원정대 정보',['collective','patch']),
 row('achievements','extra','업적·마스터 훈장·칭호·위업','collection',5,'콘텐츠별 업적과 보유 기록. 2부 등급·분류 개편, 유산 업적은 신규 달성 불가. 실제 개별 효과 있으면 확인.','콘텐츠별 달성 조건','업적/트로피 UI',['patch']),
 row('cosmetic','extra','아바타·탈것·악보·감정표현·영지 꾸미기','collection',5,'취향과 수집 중심. 특정 보유·착용 스탯이나 성향 효과는 개별 확인 후 기록. 외형 수집 전체를 전투력으로 계산하지 않음.','각 수집 조건','관련 도감/보관함',['patch']),
 row('guild','extra','길드 기여','economy',3,'주간 활동 레벨 최대 10 및 최소 기여도 충족 시 선택 보상. 캐릭터 Q 연동; 출석은 같은 길드 원정대 캐릭터에 공유.','길드 가입','길드 UI',['patch'],[task('goal','현재 길드 활동 목표 확인')],[],10,'레벨','주간 활동은 숙제판과 별개인 장기 목표로 기록.'),
 row('rowen','extra','로웬 세력','collection',4,'세력 주간 퀘스트와 실마엘 수정, 카드팩 수집. 길드 혈석과 다른 재화. 현재 카드팩 주간 제한 제거.','로웬 진행','로웬 세력 상점',['patch']),
 row('paradise','extra','낙원 성장','season',3,'천상/증명/지옥과 낙원력·보주의 시즌 성장. 낙원력은 일반 캐릭터 P와 분리.','시즌5 Lv1700 및 나아가야 할 길','성장 효율 → 지옥/나락',['patch'],[],[],null,'단계','시즌5 2027-03-17 점검 전.'),
 row('merchant','extra','알데바란 모험 상단','season',3,'두키 포인트·우호 레벨·신뢰 증서로 이벤트 수급. 초기 주간 1000 포인트 이후 증가.','이벤트 조건','알데바란 모험 상단 UI',['patch'],[],[],null,'단계','2027-03-17 점검 전까지 시즌 이벤트.'),
 ...[
 ['runes','구 스킬 룬','스킬 룬 삭제, 클래스/보석 효과 이관'],
 ['karma','카르마','카르마 삭제'],
 ['old-ark','구 진화·도약 패시브','진화/도약 제거, 레벨별 깨달음 노드'],
 ['pet-farm','펫 목장·숙련도','숙련도·펫 쉼터 및 쿠키 공방 제거'],
 ['research','구 영지 연구소','영지 연구 삭제, 레벨/업적 조건으로 전환'],
 ['training','구 영지 훈련소','훈련소 기능 제거'],
 ['dispatch','구 영지 특수 파견','특수 파견 삭제, 동료 원정대 파견과 별개'],
 ['life-tools','생활 도구·티어·미니게임','도구, 내구도, 수리 및 미니게임 제거'],
 ['special-equipment','구 특수 장비','부적/나침반 카드, 문장 칭호·휘장으로 이관'],
 ['bloodstone','길드 혈석·상점','길드 혈석 제거, 활동 선택 보상으로 전환'],
 ['pirate','해적 주화','대양의 주화 20:1 교체'],
 ['card-equip','구 카드 장착·프리셋','장착/프리셋 제거, 카드 도감 효과 적용'],
 ['ability-stone','어빌리티 스톤','스톤 삭제, 각인 슬롯 성장으로 이관'],
 ['skill-potion','구 스킬 포인트 내실 경로','일부 수집/호감도·모험의 서 보상을 메인/월드 퀘스트로 이동']
 ].map(([id,title,summary])=>row('obsolete-'+id,'obsolete',title,'removed',null,summary,'현재 2부 안내 확인','해당 없음',['patch']))
];
const CHARACTER_IDS=new Set(['quest-world-boss','combat-level','ark-passive','guild','paradise']);
for(const e of ENTRIES){e.scope=CHARACTER_IDS.has(e.id)?'character':e.id==='scheduled-islands'?'account':'roster'}
export const PRIORITIES={1:'우선 확인',2:'성장 지원',3:'병행 추천',4:'수집/선택',5:'취향·시즌'};

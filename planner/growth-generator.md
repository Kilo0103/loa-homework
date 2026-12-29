# 자동 성장 후보 생성기: integration handoff (2026-12-29 / 2부)
공식 API aggregate 응답 기반 후보 발견 및 상대식 모듈. 실제 인증 응답의 장비 툴팁 구조 검증 후 레이블 해석을 적용했다. 각인 원시 필드는 실제/공개 표본 교차검증을 바탕으로 자동 입력하며 사용자 수정이 가능하다.

## Data contract
`fetchArmory(name, personalKey, {signal})`는 공식 aggregate endpoint 1회(공개 프로필, 장비, 스킬별 피해/가속 보석, 각인, 아크 패시브, 그리드) 조회 후 허용 필드로 정규화. JWT는 JS 요청 메모리만, URL/저장소/오류 로그·조회 결과에 포함 안 함. API 오류시 기존 수동 계산 유지.
`normalizeArmory(raw, {asOf,q})` 반환:
- base: name, job, server, level, p, q(입력전 null), orb(null).
- equipment: ID, 슬롯 분류, 이름, 등급, raw EnhanceLevel/EnhanceTier/EnchantLevel(누락 null).
- engravings: 이름, 등급, raw Level/EnhanceLevel.
- skills: 보석 별 종류·이름·레벨·등급.
- stats: 원시 Type/숫자 Value만, Prowess를 보상 전투력이나 raw 주스탯으로 간주하지 않음.
- arkGridCount 및 endpoint 존재 flag. 원본 tooltip/이미지/길드/개인 키 저장 안 함.
- 중복 슬롯(귀걸이/반지)은 한 스냅샷의 등장 순서별 ID만. 다음 조회에서 순서 영속을 전제하지 말 것.

`generateGrowth(snapshot, supplemental)`는 모든 발견 성장 항목을 후보 목록과 상태(ready/conditional/needs-input), missing 배열, 출처·예상 P 변화(가능할 때만)로 생성.
```js
const supplemental={
  role:'dealer', // 서폿직업도 딜 세팅 가능; 사용자 확인
  orb:0, q:null, // 보주 가산점 및 게임 보상 전투력 직접 확인
  mapping:{engravingConfirmed:false},
  // 장비 연마/재련/위상/티어는 실제 툴팁 명시적 레이블만 사용.
  // 각인 Level=유물서 단계, EnhanceLevel=슬롯 단계는 사용자가 확인할 때만 적용.
  apBefore:{mainStat:...,weaponAP:...,statMultiplier:...,fixedAP:...,
            basicMultiplier:...,honingMultiplier:...,chaosAP:...,gridMultiplier:...},
  engravings:{[apiId]:{bookRank:...,slotLevel:...,oldFactor:...,costConfirmed:true,cost:{...}}},
  slots:{[apiId]:{tier:4,polish:...,honing:...,phase:...,phaseXP:...,
      polishNext:{effectVerified:true,apDelta:{mainStat:...},apDeltasAdditiveConfirmed:true},
      phaseNext:{retainsStoredOptions:true,effectVerified:true,oldEffect:...,newEffect:...,
                 costConfirmed:true,cost:{...}},honingNext:{...}}}
};
```
비용 객체 {direct,market,books,silver,amount,material,unitPrice,required,eligible:'bound'|'trade'|'unknown'}. 비용 전체 입력은 실제 0과 null 구분. 확률 후보의 비용은 1회. 모르는 AP 인자·새 효과·Q·획득 여부를 0으로 대입하지 않음.

## 화면 연결
1. 현재 efficiency.mjs의 profile-only 조회 대신 aggregate fetchArmory를 선택 캐릭터 1회에 적용. API가 불완전한 경우 profile/manual fallback. 기존 수동 Q 상태와 AP/보주 입력이 이전 snapshot과 같은지 검사, 다르면 stale 표시. API 키 DOM/저장 금지, 조회 후 clear. API raw response/툴팁은 보존하지 않고 정규화된 허용 필드만 조회 세션 메모리에 둔다. 사용자 수동 보유량과 기본 프로필만 로컬 저장. 최신 공식 Terms 조항 준수.
2. '자동 발견' 테이블: API에서 찾은 장비·각인·보석·코어 목록, 현재 원시 레벨/등급, 다음 단계 후보, ΔP/비용/상태/필요 입력. 역할+보주+필드 의미 확인(초기 off) 상세 편집. 공식 필드에 없는 위상 또는 XP, 증폭값은 수동 보완.
3. 준비된 후보는 `buildSolverActions(generated)`로 기존 효율 solver에 전달하고 수동 후보와 id/group dedupe. 현재 solver는 각인 독립 인자를 곱하고 AP 후보는 한 개만 계산; `simulateOperandChanges()`에서 동일 슬롯 중복/미확정/확률 전이 제외, 사용자 확인된 additive raw AP **델타**와 각인 인자를 상태 재계산해 복합 P 확인. 실제 AP 변경 계산이 서로 독립인지 검증 전 자동 다중 구매 경로로 승격 금지.
4. 목표 기본 최대는 비용+효과 확인된 지원 후보군 최대. 공식 Q 컷은 별도 manual Q, ΔQ 미확정. 실제 Q 경로 결과는 인게임 확인. 무작위 첫 주입·연마 옵션은 조건부로만, 위상 XP 분포는 예상 시도/천장/예산 성공률. 장비 등급 변화 시 새 장비 획득+같은 등급 재료 필요. 장비 획득 비용이 없거나 비법서/보석 가격 미확정이면 순위 제외.
5. 최초 실제 계정 응답 검증: API 필드·7/5/25/11 cap, 실제 개별 옵션·AP·slot 효과, 두 공개 계산기/실게임 툴팁과 비교. field mapping 확정 뒤 적격 자동화 늘림. 모든 상업 API 정책 별도 검토. 제3자 데이터/코드 복제 없음.

## Verified coverage
- 이름/장비/등급/보석/각인/그리드를 실제 API 구조로 자동 발견 및 목록화. 익명 또는 인증 실패는 수동 입력.
- 유물 각인 상대 계수 P'=(P−O)×(e+.0075)/e+O; 관측 검증 범위 이름/유물 계수 모형의 e=1.15+.0075×(유물서 단계+슬롯 단계), 1→2 비용(비법서140/실링100000). 역할/효과 미검증 이름은 수동 인자.
- user-confirmed raw AP, old/new 상대 산식. 희귀 T4 투구 0→5 각 단일 연마 비용(동일 미연마 희귀 투구+1500 실링). +5 부위 아이템레벨, P 원시 전이는 별도.
- 팔찌/성물 첫 위상0→1 비용 관측(각각 직접1000/3000, 장신구/보구 마력핵10), 첫 등장 옵션 조건부. 공식 위상 1~10(현 XP 필요) 단독 주입 분포. 등급/다른 부위·옵션 무조건 동일로 가정 금지.
- 전체 장비 등급 획득, 전체 슬롯별 재련1회 비용/확률, 위상 옵션 증가 테이블, 보석 전체단계, 모든 코어, Q 산식은 미완성. 기존 공개 UI fixture와 실제 테스트를 구분.

## Tests
`node planner/growth-generator.test.mjs`: 합성 스키마 fixture의 raw field gating, P/Q/Prowess 분리, 중복 슬롯, 무제한 대비 미확정, 각인/공격력 비율·보주, 희귀 투구 동일 등급 비용·재료 재고, 1→2 공식 분포, 첫 주입 조건부, 다중 AP 상태 재계산, 기존 solver adapter, mock personal JWT 메모리만(긴 JWT 그대로)·401·네트워크 오류 확인. 별도 승인된 실제 인증 조회 QA로 Tooltip 구조를 확인했으며 이후 합성 fixture 회귀와 실제 사용자 기기 추가 검증이 필요.

## 2026-12-29 실제 응답 정규화 수정
장비의 EnchantLevel은 연마가 아니다. 툴팁 JSON ItemTitle.leftStr2의 명시적 아이템 레벨/티어, ItemPartBox.Element_000의 [재련]/[연마]/[마력 주입] 위상 레이블만 사용한다. 원시 값이 존재해도 레이블 없는 위상(예: 미주입 팔찌·성물)은 미확인이다. 실제 기본 효과 16 슬롯(장비 8, 장신구 8) 중 12개가 힘·민첩·지능 수치, 4개(무기·완갑·인장·성물)가 무기 공격력. 같은 세 주스탯은 한 번만 집계하며 장비/장신구 8개 단위 평균을 계산한다. 전체 슬롯/명시적 기본 효과 불충분이면 합계 미확인. 프로필 공격력 툴팁의 명시적 기본 공격력 수치만 표시한다. Q/Prowess/보주/배율 추정 없음. TTL 없는 raw Tooltip 보존 및 저장 금지. 수동 확인 입력은 계속 가능.

유물 각인 슬롯 0→1: 비법서100/실링50000, 1→2: 140/100000, 2→3:180/200000, 3→4:240/500000. 0G 직접, 거래 불가 비법서. 홍연루 Lopec 12/29 및 민희 Lopec/LoaLab 교차 관측. 추가 확인(12/29 21시): 4→5 300/100만, 5→6 360/200만, 6→7 450/500만. 총 1770/885만. API 실제 유물 5개 값 다중집합과 동일 공개 캐릭터의 각인서/슬롯 레벨 다중집합이 일치하여 Level/EnhanceLevel 매핑을 자동 활성화하고 사용자가 해제·수정할 수 있다. 정확한 개별 이름 대응은 추가 확인 필요. 보주 O를 확인하지 못한 경우 상대 성장률과 재화만 별도 미리보기, 절대 P/Q 목표 경로에서 제외. 공식 https://lostark.game.onstove.com/GameGuide/Pages/각인 ; 비용 공개 관측 https://lopec.kr/character/simulator/홍연루 ; 수치는 P 상대 변화이며 Q가 아니다.

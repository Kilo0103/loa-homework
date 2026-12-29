# 자동 성장 후보 생성기: integration handoff (2026-12-29 / 2부)
별도 clone main550c308 기반 신규 순수 ES module 및 테스트. 아직 저장소 main에 반영하지 않음. 실제 API 사용자 JWT가 없어서 스키마와 합성 fixture만 검증. 실제 개인 캐릭터 응답/필드 의미 확인 후 mapping을 활성화한다.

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
  mapping:{engravingConfirmed:false,equipmentConfirmed:false},
  // 공개 Swagger는 필드 타입만 표시. 실제 UI에서 EnhanceLevel=슬롯, EnchantLevel=연마,
  // 각인 Level=유물서 단계, EnhanceLevel=슬롯 단계일 때만 적용.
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

## 화면 연결 (roster 작업 이후)
1. 현재 efficiency.mjs의 profile-only 조회 대신 aggregate fetchArmory를 선택 캐릭터 1회에 적용. API가 불완전한 경우 profile/manual fallback. 기존 수동 Q 상태와 AP/보주 입력이 이전 snapshot과 같은지 검사, 다르면 stale 표시. API 키 DOM/저장 금지, 조회 후 clear. Raw snapshot/tooltip은 메모리만; 사용자 보유량/보정 입력만 로컬 저장. 최신 공식 Terms 조항 준수.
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
`node planner/growth-generator.test.mjs`: 합성 스키마 fixture의 raw field gating, P/Q/Prowess 분리, 중복 슬롯, 무제한 대비 미확정, 각인/공격력 비율·보주, 희귀 투구 동일 등급 비용·재료 재고, 1→2 공식 분포, 첫 주입 조건부, 다중 AP 상태 재계산, 기존 solver adapter, mock personal JWT 메모리만(긴 JWT 그대로)·401·네트워크 오류 확인. 실제 인증 조회와 프로필 정합성은 사용자 기기에서 테스트 필요.

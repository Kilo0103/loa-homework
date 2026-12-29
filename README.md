# LOA Homework

개인용 로스트아크 원정대 주간 숙제 관리 페이지입니다.

- API 원정대 동기화
- 원하는 캐릭터만 숙제판에 추가
- 캐릭터별 주간 숙제 자유 구성
- 체크 상태 저장
- 수요일 06:00 KST 자동 초기화

GitHub Pages용 정적 사이트이며 API Key는 저장소 코드에 포함하지 않습니다.

## 2부 원정대 플래너 (2026-12-29)
- 새 진입점: `planner/index.html` (루트에서 이동). 서버/API 키 없이 정적 GitHub Pages.
- 데이터: `loa-planner-v2` 브라우저 저장소. 기존 v12/v9/v8는 읽기만 하며 원본/기존 API Key는 변경하지 않습니다. 이전 개인 보드의 식별자별 저장 진행도는 사용자가 캐릭터에 연결한 후만 이전하며, 암호화된 개인 원정대 목록은 복호화하지 않습니다.
- 매일/수요일 KST 06:00 체크만 초기화. 실제 선택한 숙제, 레이드 모드/난이도, 골드 지정, 자산 및 백업 유지.
- 전투력과 보상 전투력은 별개 수동 값. 계산용 JSON은 실제 콘텐츠, 재료/귀속·유통·보석의 알려진 값과 null 미확인 값을 저장합니다. 성장 최적화/나침반/지옥·나락 UI는 예정 표시만 제공하고 계산하지 않습니다.
- 2부 기준 출처: [공식 12/23 업데이트](https://lostark.game.onstove.com/News/Notice/Views/13623), [골드 보상 표](https://mokoko.co.kr/guide/gold). 표시된 골드와 더보기 금액은 기준값이며 실제 전투력 등급, 지정 여부, 파티 모드 등 조건을 확인해야 합니다.
- 상태 테스트: `node planner/state.test.mjs`; 브라우저 테스트: Playwright+Chromium 설치 후 `node planner/browser-test.cjs`.
- 이전 버전은 `archive/legacy-homework-20261229` 브랜치의 기존 커밋에 보존.

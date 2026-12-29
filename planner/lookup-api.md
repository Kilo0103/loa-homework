# 공용 캐릭터 조회 (2026-12-30)
개인 API 키를 비우면 공식 GitHub Pages의 브라우저에서 사용자 소유 Cloudflare Worker `https://loa-homework-central-lookup.kyjkyj0816.workers.dev/v1/lookup`에 GET, query **kind,name만** 전송한다. kind는 siblings/profile/armory, nickname은 NFC 문자/숫자 30자 이하. Worker의 allowlisted origin은 `https://kilo0103.github.io`이다. 클라이언트 측 중앙 토큰/개인 토큰/Authorization/추가 header를 전송하지 않는다. 성공은 Worker가 검증한 공식 응답의 필요한 데이터 형식 그대로이며 래퍼가 없다. 응답 본문 오류 메시지를 사용자 UI에 직접 렌더링하거나 로그로 남기지 않는다.
 
개인 키를 입력하면 공식 STOVE API에 직접 요청하고 공용 Worker에 전송하지 않는다. 잘못된 키도 Worker로 자동 재시도하지 않는다. 키는 조회 메모리에만 사용하고 입력란은 즉시 비운다. 원정대 상세 조회는 열린 대화상자의 메모리에서만 동일 키를 이용하며 대화상자를 닫으면 폐기한다. 개인 API 모드가 아니라면 401/403을 개인 키 오류로 표현하지 않는다. 429는 안전하게 해석된 Retry-After 초, 503/502/네트워크는 재시도 또는 직접 개인 키 선택 안내. 이전 데이터/로컬 재고/다른 캐릭터 상태는 실패로 초기화하지 않는다.
 
원정대 조회는 명시적 대표 닉네임 조회 1회. 상세 전투력 확인 버튼 클릭 후 선택된 캐릭터만 순차 요청, 공용 3.3초 간격(개인 0.65초), 한도/네트워크 오류에서 정지하고 성공한 기존 결과 보존. 전체 상세 정보나 market history 자동 요청 없음. 성장 효율은 선택된 캐릭터 armory aggregate 1회와 기존 공식 툴팁 정규화 사용. 보상 Q/사용자 소유 재화는 수동 입력.
 
테스트: `node planner/lookup-api.test.mjs`, 모든 planner 단위 테스트, 모든 mjs/cjs 문법 검증. 브라우저 회귀 시나리오는 `planner/lookup-api.browser-test.cjs`에 저장. 공용 Worker profile의 운영 환경 HTTP 200은 운영자가 확인했다. siblings/armory의 실제 배포 확인과 별도로 브라우저 모의 응답 회귀 검증이 필요하다.

# ☕ 로컬커피 (Local Coffee) - O2O 키오스크 웹 서비스

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

> **O2O(Online to Offline) 카페 키오스크 & 어드민 시스템입니다.** <br/>
> 고객이 키오스크에서 결제하면 사장님의 어드민 화면에 실시간으로 주문이 연동되며, 메뉴 관리와 매출 통계까지 하나의 서비스에서 처리할 수 있습니다.

**라이브 데모 웹사이트:** [cafe-kiosk.vercel.app](https://cafe-kiosk.vercel.app/)

---

## 주요 화면 및 기능 (Preview)

### 1. 고객용 키오스크 화면 (`/`)
* **실시간 메뉴 동기화:** 관리자가 등록/수정한 메뉴와 품절 상태가 새로고침 없이 실시간 반영됩니다.
* **디테일한 옵션 선택:** 커피 온도(HOT/ICE), 사이즈업, 샷 추가 및 수량 조절 기능을 제공합니다.
* **장바구니 전역 상태 관리:** `Zustand`를 활용하여 장바구니 데이터를 가볍고 빠르게 관리합니다.
* **스마트 영수증 UX:** 주문 시 Firestore 트랜잭션으로 일일 순차 주문번호(1, 2, 3...)를 발급하고 5초 뒤 자동으로 메인 화면으로 복귀합니다.
* **품절 재검증:** 장바구니에 담은 뒤 품절된 메뉴는 주문 단계에서 차단합니다.

### 2. 사장님용 어드민 화면 (`/admin`)
* **주문 상태 관리:** 접수 → 제조중 → 픽업대기 → 픽업완료 4단계 보드로 주문을 처리하고, 새 주문이 들어오면 알림음과 알림을 띄웁니다.
* **관리자 인증:** Firebase Auth(이메일/비밀번호) 로그인 후에만 접근할 수 있으며, 권한은 Firestore 보안 규칙에서 검증합니다.
* **주문 현황 실시간 모니터링:** `Firebase onSnapshot` 실시간 리스너로 새 주문을 새로고침 없이 수신합니다.
* **데이터 시각화 (매출 통계):** 일일 총매출, 판매 건수, 실시간 인기 메뉴 Top 3 랭킹을 대시보드 형태로 제공합니다.
* **메뉴 CRUD:** 기본 이미지 선택 또는 이미지 URL 입력으로 메뉴를 등록하고, 카테고리, 가격, 품절 여부를 즉각적으로 제어할 수 있습니다.
* **영업 마감:** 완료된 주문을 일별 매출(`daily_sales`)로 집계 저장한 뒤 삭제하여, 매출 기록은 남기고 DB 용량은 관리합니다. 대기 중 주문은 유지됩니다.

### 3. 픽업 안내 화면 (`/display`)
* 매장 TV에 띄우는 화면으로, '준비 중'과 '픽업해 주세요' 주문번호를 실시간으로 보여줍니다.

---

## 기술 스택 및 도입 배경

* **Framework:** `Next.js 16` (App Router) - 직관적인 라우팅과 빠른 렌더링을 위해 도입.
* **Language:** `TypeScript` - 런타임 에러 방지 및 주문/메뉴 데이터 인터페이스 규격화를 위해 도입.
* **Styling:** `Tailwind CSS` - 유틸리티 클래스를 활용한 빠른 반응형 UI/UX 개발.
* **State Management:** `Zustand` - Redux 대비 가벼운 보일러플레이트로 장바구니 로직을 단순화하기 위해 선택.
* **BaaS (Auth & DB):** `Firebase` (Auth, Firestore) - Spark 무료 플랜으로 운영. 실시간 메뉴·주문 연동을 위해 채택.
* **Server:** Next.js Route Handler(`/api/orders`) + `firebase-admin` - 주문 금액 검증과 주문번호 발급을 서버에서 처리.

---

## 트러블 슈팅 & 고민했던 점

1. **디저트 메뉴 결제 시 파이어베이스 `undefined` 에러 해결**
   * **문제:** 옵션이 없는 디저트 메뉴를 장바구니에 담을 때 `options: undefined` 값이 파이어베이스로 전송되면서 결제 에러 발생.
   * **해결:** `options` 객체를 선택적으로 추가하도록 로직을 수정하여, 디저트 메뉴는 옵션 프로퍼티 자체가 생성되지 않도록 분기 처리함.
     
2. **동시 주문 시 주문번호 중복 (Race Condition)**
   * **문제:** 당일 주문 수를 조회(`getDocs`)한 뒤 +1 하는 방식이라, 두 키오스크가 동시에 주문하면 같은 번호가 발급됨. 주문이 쌓일수록 결제 1건당 읽기 횟수도 증가.
   * **해결:** 날짜별 카운터 문서(`cafe_counters/{date}`)를 트랜잭션으로 원자적으로 증가시키고, 같은 트랜잭션에서 주문을 생성. 결제 1건당 카운터 읽기 1회로 고정.

3. **DB 용량 관리와 매출 기록 보존**
   * **문제:** 주문 데이터가 계속 쌓이면 무료 제공량을 초과할 수 있지만, 단순 삭제 시 매출 기록이 사라지고 처리 전 주문까지 지워짐.
   * **해결:** [영업 마감] 시 완료 주문만 날짜별로 집계해 `daily_sales`에 `increment`로 누적 저장한 뒤 `writeBatch`로 삭제.

4. **관리자 권한 보호**
   * **문제:** `/admin` 경로에 인증이 없어 URL만 알면 메뉴 삭제·주문 삭제가 가능했음.
   * **해결:** Firebase Auth 로그인 화면을 추가하고, 화면이 아닌 **보안 규칙**에서 관리자 UID만 쓰기·조회를 허용. 주문 생성은 필드 화이트리스트와 타입을 검증.
   * **추가 문제:** 주문 금액을 클라이언트가 계산해 그대로 저장하는 구조라, 요청을 조작하면 0원 주문도 가능했음. Cloud Functions는 유료(Blaze) 플랜이 필요.
   * **해결:** Vercel에서 무료로 동작하는 Next.js Route Handler(`/api/orders`)를 만들고 Firebase Admin SDK로 주문을 생성. 클라이언트는 메뉴 ID·수량·옵션만 보내고, 서버가 트랜잭션 안에서 DB의 메뉴 가격으로 금액을 다시 계산하고 품절·옵션 조합을 검증. 보안 규칙에서는 클라이언트의 주문·카운터 쓰기를 모두 차단.
   * **남용 방지:** 요청 크기·항목 수 제한과 IP별 분당 요청 제한 적용. 서버리스 인스턴스마다 메모리가 분리되어 있어 완전한 제한은 아니며, 확실히 하려면 Redis 같은 공유 저장소가 필요.
     
5. **무료 플랜 유지를 위한 이미지 저장 방식 변경**
   * **문제:** Cloud Storage for Firebase가 종량제(Blaze) 플랜에서만 제공되도록 정책이 바뀌어, 무료 플랜 프로젝트에서는 이미지 업로드를 사용할 수 없음.
   * **해결:** 메뉴 이미지를 `public/menus` 정적 파일로 제공하고, 관리자는 기본 이미지 선택 또는 https 이미지 URL을 입력하도록 변경. 내부 이미지는 `next/image`로 최적화하고, 도메인을 알 수 없는 외부 URL은 `unoptimized`로 표시. 보안 규칙에서 이미지 경로 형식도 검증.

6. **픽업 안내 화면의 공개 범위**
   * **문제:** 매장 TV 화면은 로그인 없이 열려야 하지만, 주문 문서에는 주문 내역이 들어 있어 공개하면 안 됨. 주문 전체를 구독하면 화면을 켜둔 시간만큼 읽기 횟수도 늘어남.
   * **해결:** 주문번호만 담은 별도 문서(`cafe_display/{날짜}`)를 두고 이 문서만 공개. 주문 생성(서버 트랜잭션)과 상태 변경(관리자 배치)에서 함께 갱신하고, 관리자 화면이 여러 개 열려 있어도 값을 덮어쓰지 않도록 `arrayUnion`/`arrayRemove`로 원자적으로 수정. 보안 규칙에서 주문 상태는 한 단계씩만 앞으로 바꿀 수 있게 제한.

---

## 로컬 실행 방법 (Getting Started)

```bash
# 1. 패키지 설치
npm install

# 2. 환경 변수 설정
cp .env.example .env.local   # Firebase 웹 앱 설정값 입력

# 3. 개발 서버 실행
npm run dev
```

### Firebase 설정
1. Authentication > 로그인 방법에서 **이메일/비밀번호** 사용 설정 후 관리자 계정 생성
2. `firestore.rules`의 관리자 UID를 본인 계정 UID로 변경 후 콘솔 규칙 탭에 게시
3. 프로젝트 설정 > 서비스 계정 > **새 비공개 키 생성**으로 받은 JSON 값을 `.env.local`의 `FIREBASE_*` 3개에 입력 (배포 시 Vercel 환경변수에도 등록)
4. Storage는 사용하지 않으므로 무료(Spark) 플랜 그대로 운영할 수 있습니다.

## 로컬 키오스크 실제 작동 이미지

<img width="2160" height="3840" alt="cafe-kiosk vercel app_" src="https://github.com/user-attachments/assets/7302550c-a86a-44ad-9ad7-a99a2cc5b6bf" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_ (1)" src="https://github.com/user-attachments/assets/68363535-edf7-4df6-ac24-97f3292cb4e0" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_admin (1)" src="https://github.com/user-attachments/assets/4ee3cdab-2cad-4f4e-944b-340520bcaa02" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_admin (2)" src="https://github.com/user-attachments/assets/1fb363db-9286-4f1b-a1c3-999d24d2132f" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_admin" src="https://github.com/user-attachments/assets/11280227-2b36-429f-88e9-71be65052177" />


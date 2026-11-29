# 로컬커피 (Local Coffee) - 카페 키오스크 & 매장 관리 시스템

[![CI](https://github.com/Doidoria/Cafe_Kiosk/actions/workflows/ci.yml/badge.svg)](https://github.com/Doidoria/Cafe_Kiosk/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=flat-square&logo=react&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

키오스크에서 주문하면 관리자 화면과 매장 픽업 안내 화면에 실시간으로 반영되는 카페 주문 시스템입니다.
주문 금액 검증과 주문번호 발급은 서버에서 처리하고, 권한은 Firestore 보안 규칙으로 제한합니다.
모든 구성은 **무료 플랜(Firebase Spark, Vercel Hobby)** 안에서 운영합니다.

| 화면 | 주소 | 설명 |
| --- | --- | --- |
| 키오스크 | [cafe-kiosk.vercel.app](https://cafe-kiosk.vercel.app/) | 고객 주문 화면 |
| 관리자 | [/admin](https://cafe-kiosk.vercel.app/admin) | 주문 처리·메뉴 관리·매출 (관리자 계정 필요) |
| 픽업 안내 | [/display](https://cafe-kiosk.vercel.app/display) | 매장 TV용 주문번호 안내 |

---

## 주요 기능

### 1. 키오스크 (`/`)
* **실시간 메뉴:** 관리자가 등록·수정한 메뉴와 품절 상태가 새로고침 없이 반영됩니다.
* **옵션 선택:** 온도(HOT/ICE), 사이즈업, 샷 추가(커피만), 수량을 고를 수 있습니다.
* **서버 주문 처리:** 메뉴 ID·수량·옵션만 서버로 보내고, 금액과 대기번호는 서버가 계산해 영수증에 표시합니다.
* **자동 초기화:** 60초 동안 조작이 없으면 장바구니와 열린 창을 정리하고 처음 화면으로 돌아갑니다.

### 2. 관리자 (`/admin`)
* **관리자 인증:** Firebase Auth 이메일 로그인. 권한은 화면이 아닌 보안 규칙에서 관리자 UID로 검사합니다.
* **주문 처리 보드:** 접수 → 제조중 → 픽업대기 → 픽업완료 순서로 상태별 칸에서 주문을 처리합니다.
* **새 주문 알림:** 새 주문이 들어오면 알림음(Web Audio API)과 알림을 띄웁니다. 켜기/끄기 설정을 저장합니다.
* **메뉴 관리:** 등록·수정·삭제·품절 처리. 이미지는 기본 이미지 선택 또는 https 이미지 주소로 지정합니다.
* **영업 마감과 매출 기록:** 마감 시 완료 주문을 날짜별 매출(`daily_sales`)로 저장하고, 최근 7일/30일 일별 매출 그래프·합계·인기 메뉴를 보여줍니다.

### 3. 픽업 안내 (`/display`)
* '준비 중'과 '픽업해 주세요' 주문번호를 실시간으로 보여주는 매장 TV용 화면입니다. 로그인 없이 열리며 주문 내역은 노출하지 않습니다.

---

## 시스템 구조

```mermaid
flowchart LR
  K["키오스크 /"] -- "POST /api/orders<br/>(메뉴 ID·수량·옵션)" --> API["Route Handler<br/>firebase-admin"]
  API -- "트랜잭션: 가격 재계산·품절 검증<br/>주문번호 발급·주문 저장" --> FS[(Firestore)]
  FS -- "onSnapshot (메뉴)" --> K
  A["관리자 /admin"] -- "Firebase Auth 로그인" --> FS
  FS -- "onSnapshot (주문)" --> A
  A -- "상태 변경·메뉴 관리·영업 마감<br/>(보안 규칙으로 관리자만 허용)" --> FS
  FS -- "onSnapshot (번호만 담긴 공개 문서)" --> D["픽업 안내 /display"]
```

### 데이터 구조 (Firestore)

| 컬렉션 | 내용 | 읽기 | 쓰기 |
| --- | --- | --- | --- |
| `cafe_menus` | 메뉴 이름·가격·카테고리·이미지·품절 | 누구나 | 관리자 (필드 형식 검증) |
| `cafe_orders` | 주문 항목·금액·상태 | 관리자 | 생성은 서버만, 상태는 관리자가 한 단계씩 |
| `cafe_counters/{날짜}` | 일일 주문번호 카운터 | 관리자 | 서버만 |
| `cafe_display/{날짜}` | 준비 중·픽업 대기 주문번호 | 누구나 | 서버·관리자 |
| `daily_sales/{날짜}` | 날짜별 매출·주문 수·메뉴별 판매량 | 관리자 | 관리자 (영업 마감) |

---

## 기술 스택 및 선택 이유

* **Next.js 16 (App Router):** 화면과 주문 API(Route Handler)를 한 프로젝트에서 관리하고 Vercel에 그대로 배포하기 위해 선택.
* **TypeScript:** 주문·메뉴 데이터 구조를 타입으로 고정해 클라이언트와 서버가 같은 타입을 공유.
* **Tailwind CSS 4:** `@theme` 색상 토큰으로 브랜드 색을 한곳에서 관리.
* **Zustand:** 장바구니와 토스트·확인 모달처럼 여러 컴포넌트가 함께 쓰는 상태를 적은 코드로 관리.
* **Firebase (Auth, Firestore):** 실시간 구독(`onSnapshot`)으로 주문·메뉴·픽업 화면을 동기화. Spark 무료 플랜으로 운영.
* **firebase-admin + Route Handler:** 유료 플랜이 필요한 Cloud Functions 대신, 무료로 쓸 수 있는 Vercel 서버리스 함수에서 주문을 검증·생성.
* **Vitest, @firebase/rules-unit-testing, GitHub Actions:** 가격 계산·주문 검증·보안 규칙을 테스트하고 PR마다 자동 실행.

---

## 트러블 슈팅 & 고민했던 점

1. **디저트 메뉴 주문 시 Firestore `undefined` 에러**
   * **문제:** 옵션이 없는 디저트를 담으면 `options: undefined`가 그대로 저장되면서 Firestore가 요청을 거부함.
   * **해결:** 옵션이 있는 메뉴에만 `options` 필드를 넣도록 분기. 서버에서도 메뉴 종류별 옵션 조합(디저트 옵션, 커피 외 샷 추가)을 검증.

2. **동시 주문 시 주문번호 중복 (Race Condition)**
   * **문제:** 당일 주문 수를 조회한 뒤 +1 하는 방식이라, 두 키오스크가 동시에 주문하면 같은 번호가 발급됨. 주문이 쌓일수록 주문 1건당 읽기 횟수도 증가.
   * **해결:** 날짜별 카운터 문서(`cafe_counters/{날짜}`)를 트랜잭션으로 증가시키고 같은 트랜잭션에서 주문을 저장. 주문 1건당 카운터 읽기 1회로 고정.

3. **DB 용량 관리와 매출 기록 보존**
   * **문제:** 주문이 계속 쌓이면 무료 사용량을 넘을 수 있지만, 단순 삭제하면 매출 기록이 사라지고 처리 전 주문까지 지워짐.
   * **해결:** 영업 마감 시 완료 주문만 날짜별로 집계해 `daily_sales`에 `increment`로 누적한 뒤 배치로 삭제. 매출 화면은 하루 1문서만 읽어 기간 조회 비용이 일수만큼만 듦.

4. **관리자 권한과 주문 금액 위변조**
   * **문제:** `/admin`에 인증이 없어 URL만 알면 메뉴·주문을 지울 수 있었고, 주문 금액을 클라이언트가 계산해 그대로 저장해 요청을 조작하면 0원 주문도 가능했음.
   * **해결:** Firebase Auth 로그인을 추가하고 보안 규칙에서 관리자 UID만 쓰기를 허용. 주문은 `/api/orders`에서 Admin SDK 트랜잭션으로 DB 가격을 기준으로 다시 계산해 저장하고, 규칙에서는 클라이언트의 주문·카운터 쓰기를 모두 차단.
   * **남용 방지와 한계:** 요청 크기·항목 수 제한과 IP별 분당 요청 제한을 적용. 서버리스 인스턴스마다 메모리가 분리되어 있어 완전한 제한은 아니며, 확실히 하려면 Redis 같은 공유 저장소가 필요.

5. **무료 플랜 유지를 위한 이미지 저장 방식 변경**
   * **문제:** Cloud Storage for Firebase가 종량제(Blaze) 플랜에서만 제공되도록 바뀌어 무료 플랜에서는 이미지 업로드를 쓸 수 없음.
   * **해결:** 메뉴 이미지를 `public/menus` 정적 파일로 제공하고 기본 이미지 선택 또는 https 주소 입력으로 변경. 내부 이미지는 `next/image`로 최적화하고, 도메인을 알 수 없는 외부 주소는 `unoptimized`로 표시. 보안 규칙에서 이미지 주소 형식도 검증.

6. **픽업 안내 화면의 공개 범위**
   * **문제:** 매장 TV 화면은 로그인 없이 열려야 하지만 주문 문서에는 주문 내역이 있어 공개할 수 없음. 주문 전체를 구독하면 화면을 켜둔 시간만큼 읽기 횟수도 늘어남.
   * **해결:** 주문번호만 담은 별도 문서(`cafe_display/{날짜}`)를 두고 이 문서만 공개. 주문 생성(서버 트랜잭션)과 상태 변경(관리자 배치)에서 함께 갱신하고, 관리자 화면이 여러 개 열려 있어도 덮어쓰지 않도록 `arrayUnion`/`arrayRemove`로 수정.

---

## 테스트 & CI

```bash
npm test            # 단위 테스트 (가격 계산, 장바구니, 주문 요청 검증, 매출 집계, 이미지 주소 검증)
npm run test:rules  # Firestore 보안 규칙 테스트 (에뮬레이터 사용, Java 21 이상 필요)
```

* 주문 검증 로직은 `lib/orderValidation.ts`로 분리해 서버 없이 테스트합니다.
* 보안 규칙 테스트는 Firestore 에뮬레이터에서 비로그인·일반 사용자·관리자 권한별로 읽기/쓰기 허용 여부를 확인합니다.
* GitHub Actions가 푸시와 PR마다 lint, 타입 체크, 단위 테스트, 빌드, 보안 규칙 테스트를 실행합니다.

---

## 로컬 실행 방법

```bash
npm install
cp .env.example .env.local   # 아래 Firebase 설정값 입력
npm run dev
```

### Firebase 설정
1. Firestore Database를 만들고, Authentication에서 **이메일/비밀번호** 로그인을 켠 뒤 관리자 계정을 만듭니다.
2. `firestore.rules`의 관리자 UID를 본인 계정 UID로 바꾸고 콘솔 규칙 탭에 게시합니다.
3. 프로젝트 설정 > 내 앱(웹)의 값을 `.env.local`의 `NEXT_PUBLIC_FIREBASE_*`에 입력합니다.
4. 프로젝트 설정 > 서비스 계정 > **새 비공개 키 생성**으로 받은 JSON 값을 `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`에 입력합니다. 배포 시 Vercel 환경변수에도 등록합니다.
5. 관리자 화면 > 메뉴 관리에서 **기본 메뉴 세팅하기**로 기본 메뉴 8종을 넣을 수 있습니다.

### 폴더 구조

```
app/
  page.tsx            키오스크
  admin/page.tsx      관리자
  display/page.tsx    픽업 안내
  api/orders/route.ts 주문 생성 API (서버)
components/
  kiosk/              메뉴 목록·장바구니·옵션·영수증
  admin/              로그인·주문 보드·매출·메뉴 관리
  ui/                 토스트·확인 모달
hooks/                Firestore 구독(useMenus, useOrders), 새 주문 알림, 무동작 초기화
lib/                  주문·메뉴·매출 데이터 접근, 가격 계산, 주문 검증
lib/server/           Admin SDK 초기화, 요청 제한 (서버 전용)
store/                장바구니, 토스트·확인 모달 상태 (Zustand)
tests/                단위 테스트, 보안 규칙 테스트
firestore.rules       Firestore 보안 규칙
```

---

## 화면

<img width="2160" height="3840" alt="cafe-kiosk vercel app_" src="https://github.com/user-attachments/assets/7302550c-a86a-44ad-9ad7-a99a2cc5b6bf" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_ (1)" src="https://github.com/user-attachments/assets/68363535-edf7-4df6-ac24-97f3292cb4e0" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_admin (1)" src="https://github.com/user-attachments/assets/4ee3cdab-2cad-4f4e-944b-340520bcaa02" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_admin (2)" src="https://github.com/user-attachments/assets/1fb363db-9286-4f1b-a1c3-999d24d2132f" />
<img width="2160" height="3840" alt="cafe-kiosk vercel app_admin" src="https://github.com/user-attachments/assets/11280227-2b36-429f-88e9-71be65052177" />

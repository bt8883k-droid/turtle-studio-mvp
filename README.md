# TURTLE STUDIO — MVP v0.1

부산을 여행하는 사람이 **자기 사진 6장으로 A4 포스터 한 장**을 만들어 내려받는 모바일 웹앱입니다.
설치·로그인·서버가 없습니다. 사진은 브라우저 안에서만 처리됩니다.

```
index.html 을 열면 바로 실행됩니다.
```

---

## 1. 실행

### 가장 확실한 방법 (권장)

```bash
cd turtle-studio-mvp
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080
```

`serve.sh` 를 실행해도 같습니다.

> 같은 Wi-Fi의 휴대폰에서 보려면 컴퓨터 IP로 접속합니다. 예: `http://192.168.0.10:8080`
> (이 주소를 QR로 만들면 현장 테스트에 바로 쓸 수 있습니다.)

### 파일을 더블클릭해서 여는 방법

`index.html` 더블클릭으로도 동작합니다. 단, Chrome은 `file://` 로 열면 **첫 화면 예시 이미지**를
다른 출처로 취급해 그 캔버스가 오염(tainted)됩니다. 앱의 사진 등록·저장은 정상 동작하지만,
화면 확인에는 서버 방식이 더 안전합니다.

---

## 2. 화면 흐름

```
첫 화면(완성 예시 3종) → 템플릿 선택 → COLOR HUNT 촬영 가이드 → 사진 6장 등록
→ 미리보기 + 디자인 비교(A/B/C 즉시 전환) → PNG 저장 → 출력 의향(테스트 가격)
```

- 기본 언어 **繁體中文**, 오른쪽 위 버튼으로 **한국어** 즉시 전환
- 사진을 다시 등록하지 않고 A/B/C 를 바꿔 볼 수 있습니다.
- 저장 해상도 **2480 × 3508 px (A4 300DPI)**. 기기 한도에 걸리면 자동으로 줄이고 실제 해상도를 표시합니다.
- 출력 의향(A4 9,900원 / A3 15,000원)은 **기록만** 합니다. 결제·주문은 없습니다.
  기록은 `진행자 기록` 화면에서 보고 CSV/JSON 으로 내보낼 수 있습니다.

---

## 3. 폴더 구조

```
turtle-studio-mvp/
├─ index.html              화면 뼈대
├─ css/app.css             디자인(색·여백·버튼)
├─ js/
│  ├─ config.js            ★ 대표님이 고치는 파일 (이름·문구·색·가격·가이드)
│  ├─ templates.js         ★ 포스터 3종 설계도 (사진 위치·글자·좌표)
│  ├─ renderer.js          캔버스 렌더러 (설계도를 해석만 함)
│  ├─ photos.js            사진 디코딩·축소·색감 보정
│  └─ app.js               화면 흐름·편집·저장·기록
├─ fonts/                  Noto Serif/Sans KR·TC (로컬, 외부 요청 없음)
├─ assets/demo/            첫 화면 예시 사진(교체 가능)
├─ previews/               모바일 화면 캡처 + 실제 저장본 3종
├─ test/                   자동 검수 스크립트와 테스트 사진
└─ DELIVERY.md             납품 보고서(구현/미검증/테스트/배포 계획)
```

`js/config.js` ← 브랜드명, 카피, 색, 가격, COLOR HUNT 6색, 여행 날짜 기본값, 언어별 문구
`js/templates.js` ← 사진 칸 위치·크기, 큰 글자 마스킹, 우표·소인, 좌표

렌더러(`renderer.js`)는 **좌표와 글자를 스스로 정하지 않습니다.** 두 파일만 고치면 디자인이 바뀝니다.

---

## 4. 자주 하는 수정

### 이름·서명 바꾸기
`js/config.js` → `brand.name`, `brand.signature`

### 가격 바꾸기
`js/config.js` → `prices.items` 의 `amount`

### 여행 날짜 기본값
`js/config.js` → `trip.start`, `trip.end` (앱에서도 수정 가능)

### 첫 화면 예시 사진 바꾸기
`assets/demo/demo-01.jpg … demo-06.jpg` 6장을 같은 이름으로 교체 (정사각에 가까울수록 좋습니다)

### 색 바꾸기
`js/config.js` → `theme` (아이보리·코발트·테라코타)

### 사진 칸 위치 옮기기
`js/templates.js` 해당 템플릿의 `{ type: "photo", slot: 0, x:…, y:…, w:…, h:… }`
좌표 단위는 **2480 × 3508**(A4 300DPI) 기준 픽셀입니다.

---

## 5. 새 템플릿 추가하기 (D)

1. `js/templates.js` 에 배열 하나를 추가합니다.

```js
var D = {
  id: "D",
  slotCount: 6,
  name: { zh: "MY NEW POSTER", ko: "MY NEW POSTER" },
  bg: "ivory",
  layers: [
    { type: "rect",  x: 0, y: 0, w: 2480, h: 3508, fill: "ivory" },
    { type: "photo", slot: 0, x: 200, y: 300, w: 2080, h: 1400 },
    { type: "text",  x: 1240, y: 1900, text: { zh: "標題", ko: "제목" },
      font: "serif", size: 96, tracking: 8, color: "cobalt", align: "center" }
  ]
};
window.TS_TEMPLATES.push(D);
window.TS_TEMPLATE_MAP.D = D;
```

2. `js/config.js` → `templateCopy.zh.D` / `templateCopy.ko.D` 에 카드 문구를 넣습니다.

레이어 종류는 `rect` `text` `photo` `chips` `glyph` `stamp` `postmark` `texture` `image` 입니다.
자세한 필드는 `js/templates.js` 맨 위 주석에 정리되어 있습니다.
템플릿이 3개를 넘으면 첫 화면·비교 화면이 자동으로 늘어납니다(가로 스크롤).

---

## 6. 검수 다시 돌리기

```bash
cd turtle-studio-mvp
python3 -m http.server 8712 &
python3 test/make_fixtures.py     # 테스트 사진 6종 재생성(선택)
python3 test/run_tests.py         # 모바일 390×844 자동 검수 → test/output/report.md
python3 test/make_posters.py      # 포스터 3종 실제 해상도 렌더 → previews/poster-*.png
```

필요 패키지: `python3 -m pip install playwright pillow` + `playwright install chromium`

---

## 7. 하지 않은 것 (의도)

- 로그인·계정·DB·백엔드·관리자 화면 없음
- 결제·주문·인쇄 연동 없음 (출력 의향은 로컬 기록만)
- 사진의 서버 저장·전송 없음
- 앱 설치 없음 (PWA/스토어 미포함)

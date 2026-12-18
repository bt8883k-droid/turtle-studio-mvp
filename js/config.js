/* ==========================================================================
   TURTLE STUDIO MVP v0.1 — config.js
   --------------------------------------------------------------------------
   대표님이 직접 고치는 파일입니다.
   이 파일만 수정하면 렌더링 로직(js/renderer.js)을 건드리지 않고
   이름 · 배경색 · 문구 · 가이드 · 색상 · 가격 · 여행 날짜 기본값을 바꿀 수 있습니다.
   템플릿의 사진 개수/위치는 js/templates.js 에서 고칩니다.

   * 글자를 추가로 넣을 때: 폰트는 fonts/fonts.css 의 Noto 4종(한국어/번체)이며
     KS X 1001 · Big5 1급 범위를 모두 담고 있습니다. 그 밖의 희귀 한자/옛한글은
     기기 기본 폰트로 대체됩니다.
   ========================================================================== */

window.TS_CONFIG = {
  version: "0.1.0",

  /* ---------------------------------------------------------------- 브랜드 */
  brand: {
    name: "TURTLE STUDIO",
    nameKo: "터틀 스튜디오",
    city: "BUSAN",
    signature: "TURTLE STUDIO", // 포스터 하단 서명
    logoImage: "", // 예: "assets/logo.svg" — 비워두면 글자 서명을 사용합니다.
    eyebrow: { zh: "釜山 · 2026", ko: "부산 · 2026" }
  },

  /* ---------------------------------------------------------------- 언어 */
  locale: {
    default: "zh", // 첫 화면 언어. 'zh' = 繁體中文, 'ko' = 한국어
    available: ["zh", "ko"],
    labels: { zh: "中文", ko: "한국어" }
  },

  /* ---------------------------------------------------------------- 폰트
     언어에 따라 우선순위를 바꿔 Traditional Chinese / 한국어 글리프가
     각각 올바른 모양으로 나오게 합니다. */
  fonts: {
    zh: {
      serif: '"Noto Serif TC","Noto Serif KR",Georgia,"Songti TC",serif',
      sans: '"Noto Sans TC","Noto Sans KR",-apple-system,"PingFang TC",sans-serif'
    },
    ko: {
      serif: '"Noto Serif KR","Noto Serif TC",Georgia,"Apple SD Gothic Neo",serif',
      sans: '"Noto Sans KR","Noto Sans TC",-apple-system,"Apple SD Gothic Neo",sans-serif'
    }
  },

  /* ---------------------------------------------------------------- 색 */
  theme: {
    ivory: "#F7F4EE", // 기본 바탕
    ivorySoft: "#FAF8F4", // 인쇄물 바탕
    paper: "#F3EEE3", // 우표・빈티지 종이
    cobalt: "#1B4D9B", // 메인 포인트
    cobaltBright: "#1D4ED8",
    terracotta: "#C85A32", // 서브 포인트
    terracottaSoft: "#C45735",
    ink: "#211E1B", // 본문 잉크
    stampPaper: "#FBF8F0"
  },

  /* ---------------------------------------------------------------- 포스터
     A4 세로 300DPI 기준. 기기 한계로 축소되면 실제 해상도를 화면에 표시합니다. */
  poster: {
    width: 2480,
    height: 3508,
    dpi: 300,
    maxExportMegapixels: 16.0, // iOS Safari 캔버스 한계(약 16.7MP)보다 안전하게
    minExportMegapixels: 4.0,
    fileNamePrefix: "TURTLE-STUDIO"
  },

  /* ---------------------------------------------------------------- 여행 날짜 */
  trip: {
    start: "2026-12-14",
    end: "2026-12-17",
    separator: " — ",
    editable: true
  },

  /* ---------------------------------------------------------------- COLOR HUNT
     6칸. 색상 강제 판정은 하지 않습니다(안내만). */
  colorHunt: [
    {
      key: "red",
      hex: "#C0392B",
      name: { zh: "紅", ko: "빨강" },
      label: { zh: "CORAL", ko: "코랄" },
      prompt: { zh: "找一個紅色的畫面", ko: "빨간색을 찾아주세요" }
    },
    {
      key: "orange",
      hex: "#D97B34",
      name: { zh: "橙", ko: "주황" },
      label: { zh: "TANGERINE", ko: "탠저린" },
      prompt: { zh: "找一個橙色的畫面", ko: "주황색을 찾아주세요" }
    },
    {
      key: "yellow",
      hex: "#E3B93B",
      name: { zh: "黃", ko: "노랑" },
      label: { zh: "OCHRE", ko: "오커" },
      prompt: { zh: "找一個黃色的畫面", ko: "노란색을 찾아주세요" }
    },
    {
      key: "green",
      hex: "#3F7A5A",
      name: { zh: "綠", ko: "초록" },
      label: { zh: "PINE", ko: "파인" },
      prompt: { zh: "找一個綠色的畫面", ko: "초록색을 찾아주세요" }
    },
    {
      key: "blue",
      hex: "#2C5C8F",
      name: { zh: "藍", ko: "파랑" },
      label: { zh: "HARBOR", ko: "하버" },
      prompt: { zh: "找一個藍色的畫面", ko: "파란색을 찾아주세요" }
    },
    {
      key: "purple",
      hex: "#6A4C7F",
      name: { zh: "紫", ko: "보라" },
      label: { zh: "DUSK", ko: "더스크" },
      prompt: { zh: "找一個紫色的畫面", ko: "보라색을 찾아주세요" }
    }
  ],

  /* ---------------------------------------------------------------- 사진 */
  photo: {
    maxSourceEdge: 1800, // 긴 변 기준 축소 (메모리 보호)
    maxFileMB: 40,
    autoCorrect: true, // 등록 시 기본 색감 보정
    filterStrength: 1.0 // 0 = 보정 없음, 1 = 기본, 2 = 강하게
  },

  /* ---------------------------------------------------------------- 가격 */
  prices: {
    currency: "KRW",
    suffix: { zh: "韓元", ko: "원" },
    items: [
      { id: "a4", amount: 9900, label: { zh: "A4 海報", ko: "A4 포스터" } },
      { id: "a3", amount: 15000, label: { zh: "A3 海報", ko: "A3 포스터" } }
    ],
    note: {
      zh: "測試價格，並非實際下單或付款。",
      ko: "테스트 가격이며 실제 주문·결제가 아닙니다."
    }
  },

  /* ---------------------------------------------------------------- 예시 이미지
     첫 화면 '완성 예시 3종'에 쓰는 임시 사진입니다.
     실제 브랜드 촬영본으로 교체하려면 assets/demo/ 파일만 바꾸면 됩니다. */
  demo: {
    photos: [
      "assets/demo/demo-01.jpg",
      "assets/demo/demo-02.jpg",
      "assets/demo/demo-03.jpg",
      "assets/demo/demo-04.jpg",
      "assets/demo/demo-05.jpg",
      "assets/demo/demo-06.jpg"
    ]
  },

  /* ---------------------------------------------------------------- 로컬 기록 */
  records: {
    storageKey: "turtle-studio.print-intents.v1",
    maxEntries: 500
  },

  /* ---------------------------------------------------------------- 화면 문구
     zh = 繁體中文(기본), ko = 한국어. 키를 추가하면 화면에서 t('키')로 씁니다. */
  copy: {
    zh: {
      "lang.toggle": "한국어",
      "nav.back": "返回",
      "nav.next": "下一步",
      "cta.start": "免費開始",
      "cta.chooseTemplate": "選擇版型",
      "cta.toGuide": "拍攝指南",
      "cta.toUpload": "開始登錄照片",
      "cta.toPreview": "預覽作品",
      "cta.save": "儲存 PNG",
      "cta.print": "實體輸出",
      "cta.download": "下載作品",

      "landing.kicker": "BUSAN · SIX PHOTOGRAPHS",
      "landing.headline": "隨手拍，\n也能成為藝術。",
      "landing.tagline": "JUST SNAP. WE MAKE IT ART.",
      "landing.lead": "用你在釜山拍下的六張照片，做成一張能掛在牆上的作品。不用下載 App，不用註冊。",
      "landing.examples": "完成範例 3 種",
      "landing.privacy": "照片只在這台裝置的瀏覽器中處理，不會上傳到任何伺服器。",
      "landing.free": "數位下載免費",

      "templates.title": "選擇版型",
      "templates.lead": "照片可以隨時更換，三種設計也能即時切換。",
      "templates.selected": "已選擇",

      "guide.title": "尋找六種顏色",
      "guide.lead": "不用拍得完美。只要在釜山街頭找到這六種顏色，各拍一張。",
      "guide.hint": "顏色只是提示，不會自動判定。拍你看到的就好。",
      "guide.progressLabel": "顏色",

      "photos.title": "登錄六張照片",
      "photos.lead": "點一下格子，就能用相機或相簿加入照片。",
      "photos.add": "加入照片",
      "photos.camera": "相機",
      "photos.album": "相簿",
      "photos.replace": "更換",
      "photos.edit": "調整",
      "photos.remove": "刪除",
      "photos.close": "關閉",
      "photos.apply": "完成",
      "photos.reset": "重設",
      "photos.zoomIn": "放大",
      "photos.zoomOut": "縮小",
      "photos.dragHint": "拖曳移動 · 雙指縮放",
      "photos.need": "還需要 {{n}} 張照片",
      "photos.ready": "六張都準備好了",
      "photos.placeholder": "點一下加入",

      "preview.title": "預覽",
      "preview.compare": "設計比較",
      "preview.date": "旅行日期",
      "preview.dateHint": "會印在作品上，可以修改。",
      "preview.tap": "點一下放大",
      "preview.autocorrect": "自動色調",
      "preview.autocorrectOn": "開",
      "preview.autocorrectOff": "關",

      "export.title": "儲存作品",
      "export.working": "正在產生 PNG…",
      "export.done": "已儲存",
      "export.res": "{{w}} × {{h}} px · {{dpi}} DPI",
      "export.resNote": "A4 直式 · 300 DPI",
      "export.resClamped": "此裝置的畫布上限較低，已改用 {{w}} × {{h}} px 輸出。",
      "export.fail": "儲存失敗，請再試一次。",
      "export.privacy": "照片沒有離開這台裝置。",

      "intent.title": "需要印出來嗎？",
      "intent.lead": "數位下載已經完成。如果想要實體海報，現場可以留下意願。",
      "intent.no": "這次先不用",
      "intent.thanks": "已記錄你的選擇",
      "intent.thanksLead": "工作人員會在現場與你確認。目前不會產生任何付款。",
      "intent.operator": "工作人員記錄",
      "intent.operatorLead": "本次實測的輸出意願記錄，只存在這台裝置。",
      "intent.csv": "匯出 CSV",
      "intent.json": "匯出 JSON",
      "intent.empty": "目前沒有記錄。",
      "intent.count": "{{n}} 筆",
      "intent.again": "回首頁",

      "err.file": "這張照片讀取失敗，請換一張。",
      "err.tooBig": "檔案太大（超過 {{mb}}MB）。",
      "err.notImage": "只支援圖片檔案。",
      "err.noPhotos": "請先登錄六張照片。",
      "err.storage": "無法寫入本機記錄。",

      "footer.note": "TURTLE STUDIO · BUSAN · MVP v0.1"
    },

    ko: {
      "lang.toggle": "中文",
      "nav.back": "뒤로",
      "nav.next": "다음",
      "cta.start": "무료로 시작",
      "cta.chooseTemplate": "템플릿 선택",
      "cta.toGuide": "촬영 가이드",
      "cta.toUpload": "사진 등록하기",
      "cta.toPreview": "미리보기",
      "cta.save": "PNG 저장",
      "cta.print": "출력 의향",
      "cta.download": "작품 내려받기",

      "landing.kicker": "BUSAN · SIX PHOTOGRAPHS",
      "landing.headline": "대충 찍어도,\n작품이 됩니다.",
      "landing.tagline": "JUST SNAP. WE MAKE IT ART.",
      "landing.lead": "부산에서 찍은 사진 여섯 장으로, 벽에 걸고 싶은 작품 한 장을 만드세요. 앱 설치도, 로그인도 없습니다.",
      "landing.examples": "완성 예시 3종",
      "landing.privacy": "사진은 이 기기의 브라우저 안에서만 처리되며, 어떤 서버로도 전송되지 않습니다.",
      "landing.free": "디지털 다운로드 무료",

      "templates.title": "템플릿 선택",
      "templates.lead": "사진은 그대로 두고 세 가지 디자인을 바로 바꿔 볼 수 있습니다.",
      "templates.selected": "선택됨",

      "guide.title": "여섯 가지 색을 찾아주세요",
      "guide.lead": "잘 찍어야 하는 건 아닙니다. 부산 거리에서 이 여섯 색을 하나씩 담아오세요.",
      "guide.hint": "색은 안내일 뿐, 자동 판정하지 않습니다. 보이는 대로 찍으시면 됩니다.",
      "guide.progressLabel": "색",

      "photos.title": "사진 6장 등록",
      "photos.lead": "칸을 누르면 카메라나 앨범에서 사진을 넣을 수 있습니다.",
      "photos.add": "사진 넣기",
      "photos.camera": "카메라",
      "photos.album": "앨범",
      "photos.replace": "교체",
      "photos.edit": "편집",
      "photos.remove": "삭제",
      "photos.close": "닫기",
      "photos.apply": "완료",
      "photos.reset": "초기화",
      "photos.zoomIn": "확대",
      "photos.zoomOut": "축소",
      "photos.dragHint": "드래그 이동 · 두 손가락 확대",
      "photos.need": "{{n}}장이 더 필요합니다",
      "photos.ready": "여섯 장이 모두 준비되었습니다",
      "photos.placeholder": "눌러서 추가",

      "preview.title": "미리보기",
      "preview.compare": "디자인 비교",
      "preview.date": "여행 날짜",
      "preview.dateHint": "작품에 인쇄됩니다. 수정할 수 있습니다.",
      "preview.tap": "눌러서 크게 보기",
      "preview.autocorrect": "자동 색감",
      "preview.autocorrectOn": "켜짐",
      "preview.autocorrectOff": "꺼짐",

      "export.title": "작품 저장",
      "export.working": "PNG를 만드는 중…",
      "export.done": "저장했습니다",
      "export.res": "{{w}} × {{h}} px · {{dpi}} DPI",
      "export.resNote": "A4 세로 · 300 DPI 목표 해상도",
      "export.resClamped": "이 기기의 캔버스 한도 때문에 {{w}} × {{h}} px 로 저장했습니다.",
      "export.fail": "저장에 실패했습니다. 다시 시도해 주세요.",
      "export.privacy": "사진은 이 기기 밖으로 나가지 않았습니다.",

      "intent.title": "실물 출력이 필요하신가요?",
      "intent.lead": "디지털 다운로드는 끝났습니다. 실물 포스터를 원하시면 현장에서 의향을 남겨 주세요.",
      "intent.no": "지금은 필요 없어요",
      "intent.thanks": "선택이 기록되었습니다",
      "intent.thanksLead": "현장 진행자가 확인합니다. 실제 결제는 일어나지 않습니다.",
      "intent.operator": "진행자 기록",
      "intent.operatorLead": "이번 실증의 출력 의향 기록입니다. 이 기기에만 저장됩니다.",
      "intent.csv": "CSV 내보내기",
      "intent.json": "JSON 내보내기",
      "intent.empty": "아직 기록이 없습니다.",
      "intent.count": "{{n}}건",
      "intent.again": "처음으로",

      "err.file": "이 사진을 읽지 못했습니다. 다른 사진으로 시도해 주세요.",
      "err.tooBig": "파일이 너무 큽니다({{mb}}MB 초과).",
      "err.notImage": "이미지 파일만 사용할 수 있습니다.",
      "err.noPhotos": "사진 여섯 장을 먼저 등록해 주세요.",
      "err.storage": "기기 기록을 저장하지 못했습니다.",

      "footer.note": "TURTLE STUDIO · BUSAN · MVP v0.1"
    }
  },

  /* 템플릿 카드에 보여줄 짧은 소개 */
  templateCopy: {
    zh: {
      A: { name: "COLOR OF BUSAN", sub: "色彩採集 · 展覽海報" },
      B: { name: "BUSAN TYPOGRAPHY", sub: "文字裡的風景" },
      C: { name: "POSTAGE FROM BUSAN", sub: "釜山寄出的郵票" }
    },
    ko: {
      A: { name: "COLOR OF BUSAN", sub: "색을 모은 전시 포스터" },
      B: { name: "BUSAN TYPOGRAPHY", sub: "글자 속에 담은 풍경" },
      C: { name: "POSTAGE FROM BUSAN", sub: "부산에서 보내는 우표" }
    }
  }
};

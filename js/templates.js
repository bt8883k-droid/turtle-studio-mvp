/* ==========================================================================
   TURTLE STUDIO MVP v0.1 — templates.js
   --------------------------------------------------------------------------
   포스터 3종의 '설계도'입니다. 렌더러(js/renderer.js)는 이 배열을 해석만 하고,
   그림 그리는 방법은 모릅니다. 그래서 대표님은 여기서 좌표·글자·색만 고치면 됩니다.

   좌표 단위: A4 300DPI 기준 2480 × 3508 (왼쪽 위가 0,0)
   색: theme 키 이름("cobalt") 또는 "#1B4D9B"
   글자: {zh:'…', ko:'…'} 로 쓰면 화면 언어에 따라 자동 선택
   토큰: {{dateRange}} {{dateStart}} {{year}} {{signature}} {{brand}}

   레이어 종류
     rect      사각형/선        {x,y,w,h,fill,stroke,strokeWidth,alpha,radius,dash}
     text      글자              {x,y,text,size,font,weight,tracking,color,align,alpha,lineHeight,rotate}
     photo     사진 칸           {slot,x,y,w,h,radius,shape,stroke,rotate}
     chips     컬러칩            {x,y,size,slot,hex,label}
     glyph     글자 마스크       {text,cx,baseline,size,font,weight,bands,slotStart}
     stamp     우표 톱니         {x,y,w,h,scallop,fill}
     postmark  소인              {cx,cy,r,rotate,color,date}
     texture   종이 질감         {grain,stains,vignette}
     image     로고/이미지       {src,x,y,w,h,fit,alpha}
   ========================================================================== */

(function () {
  "use strict";

  var C = window.TS_CONFIG;

  /* 공통 치수 */
  var W = C.poster.width; // 2480
  var H = C.poster.height; // 3508

  /* ------------------------------------------------------------------ A */
  var A = {
    id: "A",
    slotCount: 6,
    name: { zh: "COLOR OF BUSAN", ko: "COLOR OF BUSAN" },
    bg: "ivory",
    layers: [
      { type: "rect", x: 0, y: 0, w: W, h: H, fill: "ivory" },

      /* 머리말 */
      { type: "text", x: 160, y: 252, text: "{{brand}}", font: "sans", size: 30, tracking: 12, color: "cobalt", alpha: 0.95 },
      { type: "text", x: 2320, y: 252, text: "{{dateRange}}", font: "sans", size: 28, tracking: 8, color: "ink", alpha: 0.55, align: "right" },
      { type: "rect", x: 160, y: 300, w: 2160, h: 1.5, fill: "ink", alpha: 0.18 },

      /* 제목 */
      { type: "text", x: 148, y: 730, text: "COLOR", font: "serif", size: 300, weight: 600, tracking: 6, color: "cobalt" },
      { type: "text", x: 148, y: 1045, text: "OF BUSAN", font: "serif", size: 300, weight: 600, tracking: 6, color: "cobalt" },
      { type: "text", x: 2320, y: 880, text: { zh: "色彩的釜山", ko: "부산의 색" }, font: "serif", size: 62, weight: 600, tracking: 10, color: "terracotta", align: "right" },
      { type: "rect", x: 2130, y: 930, w: 190, h: 3, fill: "terracotta" },

      /* 부제 */
      { type: "text", x: 160, y: 1160, text: { zh: "六張照片 · 六種顏色 · 一座城市", ko: "사진 여섯 장 · 여섯 가지 색 · 한 도시" }, font: "sans", size: 34, tracking: 12, color: "ink", alpha: 0.55 },
      { type: "rect", x: 160, y: 1215, w: 2160, h: 1, fill: "ink", alpha: 0.14 },

      /* 왼쪽 세로 라벨 */
      { type: "text", x: 104, y: 2100, text: "EXHIBITION", font: "sans", size: 22, tracking: 16, color: "ink", alpha: 0.45, rotate: -90 },

      /* 사진 6칸 (2열 × 3행) */
      { type: "photo", slot: 0, x: 160, y: 1300, w: 1040, h: 500 },
      { type: "photo", slot: 1, x: 1280, y: 1300, w: 1040, h: 500 },
      { type: "photo", slot: 2, x: 160, y: 1940, w: 1040, h: 500 },
      { type: "photo", slot: 3, x: 1280, y: 1940, w: 1040, h: 500 },
      { type: "photo", slot: 4, x: 160, y: 2580, w: 1040, h: 500 },
      { type: "photo", slot: 5, x: 1280, y: 2580, w: 1040, h: 500 },

      /* 컬러칩 */
      { type: "chips", slot: 0, x: 160, y: 1814 },
      { type: "chips", slot: 1, x: 1280, y: 1814 },
      { type: "chips", slot: 2, x: 160, y: 2454 },
      { type: "chips", slot: 3, x: 1280, y: 2454 },
      { type: "chips", slot: 4, x: 160, y: 3094 },
      { type: "chips", slot: 5, x: 1280, y: 3094 },

      /* 꼬리말 */
      { type: "rect", x: 160, y: 3252, w: 2160, h: 1.5, fill: "ink", alpha: 0.18 },
      { type: "text", x: 160, y: 3320, text: { zh: "釜山 · 韓國 · 展覽 2026", ko: "부산 · 대한민국 · 전시 2026" }, font: "sans", size: 26, tracking: 10, color: "ink", alpha: 0.55 },
      { type: "text", x: 2320, y: 3320, text: "{{signature}}", font: "sans", size: 26, tracking: 14, color: "cobalt", align: "right" },
      { type: "text", x: 160, y: 3380, text: { zh: "六張照片 · 數位下載 · A4", ko: "사진 6장 · 디지털 다운로드 · A4" }, font: "sans", size: 22, tracking: 8, color: "ink", alpha: 0.38 }
    ]
  };

  /* ------------------------------------------------------------------ B */
  var B = {
    id: "B",
    slotCount: 6,
    /* 편집기에서 보여줄 칸 비율(글자 획 밴드) */
    editorSlotBox: { w: 1000, h: 340 },
    name: { zh: "BUSAN TYPOGRAPHY", ko: "BUSAN TYPOGRAPHY" },
    bg: "ivorySoft",
    layers: [
      { type: "rect", x: 0, y: 0, w: W, h: H, fill: "ivorySoft" },

      { type: "text", x: 1240, y: 240, text: "BUSAN TYPOGRAPHY", font: "sans", size: 26, tracking: 18, color: "cobalt", align: "center" },
      { type: "rect", x: 1190, y: 280, w: 100, h: 3, fill: "terracotta" },
      { type: "text", x: 1240, y: 350, text: { zh: "文字裡的風景", ko: "글자 속에 담은 풍경" }, font: "serif", size: 40, tracking: 8, color: "ink", alpha: 0.55, align: "center" },

      /* 코발트 판 위에, 큰 글자 획 안에 사진 6장 */
      { type: "rect", x: 140, y: 470, w: 2200, h: 2500, fill: "cobalt" },

      { type: "glyph", text: "부", cx: 1240, baseline: 1560, size: 1220, font: "serif", weight: 600,
        grid: { cols: 2, rows: 3, gap: 18, slots: [0, 1, 2, 3, 4, 5] },
        outline: { color: "ivory", width: 7, alpha: 1 } },
      { type: "glyph", text: "산", cx: 1240, baseline: 2770, size: 1220, font: "serif", weight: 600,
        grid: { cols: 3, rows: 2, gap: 18, slots: [5, 4, 3, 2, 1, 0] },
        outline: { color: "ivory", width: 7, alpha: 1 } },

      { type: "text", x: 200, y: 2920, text: "PHOTOGRAPHED IN BUSAN", font: "sans", size: 22, tracking: 14, color: "ivory", alpha: 0.7 },
      { type: "text", x: 2280, y: 2920, text: "{{dateRange}}", font: "sans", size: 22, tracking: 14, color: "ivory", alpha: 0.7, align: "right" },

      /* 꼬리말 */
      { type: "rect", x: 640, y: 3060, w: 1200, h: 1.5, fill: "ink", alpha: 0.2 },
      { type: "text", x: 1240, y: 3130, text: { zh: "用你的照片拼成的字", ko: "당신의 사진으로 만든 글자" }, font: "serif", size: 46, tracking: 6, color: "ink", align: "center" },
      { type: "text", x: 1240, y: 3200, text: "{{dateRange}}", font: "sans", size: 26, tracking: 12, color: "ink", alpha: 0.55, align: "center" },
      { type: "text", x: 1240, y: 3270, text: "{{signature}}", font: "sans", size: 26, tracking: 16, color: "cobalt", align: "center" }
    ]
  };

  /* ------------------------------------------------------------------ C */
  var PLACES = ["부산역", "광안리", "해운대", "감천마을", "남포동"];

  var Cc = {
    id: "C",
    slotCount: 6,
    name: { zh: "POSTAGE FROM BUSAN", ko: "POSTAGE FROM BUSAN" },
    bg: "paper",
    layers: [
      { type: "rect", x: 0, y: 0, w: W, h: H, fill: "paper" },
      { type: "texture", grain: 0.045, stains: 4, vignette: 0.14 },

      { type: "text", x: 1240, y: 226, text: "POSTAGE FROM BUSAN", font: "sans", size: 26, tracking: 18, color: "terracotta", align: "center" },
      { type: "text", x: 1240, y: 286, text: { zh: "釜山寄出的郵票", ko: "부산에서 보내는 우표" }, font: "serif", size: 40, tracking: 8, color: "ink", alpha: 0.5, align: "center" },

      /* 우표 본체 */
      { type: "stamp", x: 250, y: 400, w: 1980, h: 2400, scallop: 30, fill: "stampPaper" },

      { type: "text", x: 380, y: 600, text: "BUSAN · KOREA", font: "serif", size: 42, weight: 600, tracking: 8, color: "ink" },
      { type: "text", x: 2090, y: 620, text: "부산", font: "serif", size: 86, weight: 600, tracking: 4, color: "terracotta", align: "right" },

      /* 메인 사진 */
      { type: "photo", slot: 0, x: 380, y: 690, w: 1720, h: 900, stroke: "ink", strokeAlpha: 0.12 },

      /* 작은 사진 5장 */
      { type: "photo", slot: 1, x: 380, y: 1680, w: 320, h: 320 },
      { type: "photo", slot: 2, x: 730, y: 1680, w: 320, h: 320 },
      { type: "photo", slot: 3, x: 1080, y: 1680, w: 320, h: 320 },
      { type: "photo", slot: 4, x: 1430, y: 1680, w: 320, h: 320 },
      { type: "photo", slot: 5, x: 1780, y: 1680, w: 320, h: 320 },

      { type: "text", x: 540, y: 2070, text: PLACES[0], font: "sans", size: 24, tracking: 4, color: "ink", alpha: 0.6, align: "center" },
      { type: "text", x: 890, y: 2070, text: PLACES[1], font: "sans", size: 24, tracking: 4, color: "ink", alpha: 0.6, align: "center" },
      { type: "text", x: 1240, y: 2070, text: PLACES[2], font: "sans", size: 24, tracking: 4, color: "ink", alpha: 0.6, align: "center" },
      { type: "text", x: 1590, y: 2070, text: PLACES[3], font: "sans", size: 24, tracking: 4, color: "ink", alpha: 0.6, align: "center" },
      { type: "text", x: 1940, y: 2070, text: PLACES[4], font: "sans", size: 24, tracking: 4, color: "ink", alpha: 0.6, align: "center" },

      /* 우표 하단부 */
      { type: "rect", x: 380, y: 2310, w: 1720, h: 1, fill: "ink", alpha: 0.2 },
      { type: "text", x: 1290, y: 2400, text: "AIR MAIL", font: "sans", size: 26, tracking: 12, color: "terracotta" },
      { type: "text", x: 1290, y: 2462, text: "TURTLE STUDIO · BUSAN", font: "sans", size: 22, tracking: 8, color: "ink", alpha: 0.5 },
      { type: "text", x: 2100, y: 2478, text: "2026", font: "serif", size: 76, weight: 600, tracking: 4, color: "cobalt", align: "right" },

      /* 소인 */
      { type: "postmark", cx: 700, cy: 2500, r: 168, rotate: -12, color: "terracotta", date: "{{dateStart}}" },

      /* 꼬리말 */
      { type: "text", x: 1240, y: 2980, text: { zh: "旅行者的照片，旅行者的郵票", ko: "여행자의 사진, 여행자의 우표" }, font: "serif", size: 46, tracking: 6, color: "ink", align: "center" },
      { type: "text", x: 1240, y: 3052, text: "{{dateRange}} · BUSAN, KOREA", font: "sans", size: 26, tracking: 12, color: "ink", alpha: 0.55, align: "center" },
      { type: "text", x: 1240, y: 3122, text: "{{signature}}", font: "sans", size: 26, tracking: 16, color: "cobalt", align: "center" },
      { type: "rect", x: 940, y: 3300, w: 600, h: 1, fill: "ink", alpha: 0.18 },
      { type: "text", x: 1240, y: 3360, text: "{{brand}}", font: "sans", size: 22, tracking: 14, color: "ink", alpha: 0.4, align: "center" }
    ]
  };

  window.TS_TEMPLATES = [A, B, Cc];
  window.TS_TEMPLATE_MAP = { A: A, B: B, C: Cc };
})();

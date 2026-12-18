/* ==========================================================================
   TURTLE STUDIO MVP v0.1 — app.js
   --------------------------------------------------------------------------
   화면 상태 · 흐름 · 사진 편집 · PNG 저장 · 출력 의향 기록.
   디자인 값은 js/config.js, 레이아웃은 js/templates.js 에 있습니다.
   ========================================================================== */

(function () {
  "use strict";

  var C = window.TS_CONFIG;
  var R = window.TS_RENDERER;
  var P = window.TS_PHOTOS;
  var TEMPLATES = window.TS_TEMPLATES;
  var TMAP = window.TS_TEMPLATE_MAP;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------ state */
  var state = {
    screen: "landing",
    lang: C.locale.default,
    templateId: "A",
    photos: [null, null, null, null, null, null],
    autoCorrect: C.photo.autoCorrect,
    trip: { start: C.trip.start, end: C.trip.end },
    lastExport: null,
    session: null,
    events: {}   /* 실증 지표용 1회성 이벤트 기록 여부 */
  };

  try {
    var savedLang = localStorage.getItem("turtle-studio.lang");
    if (savedLang && C.locale.available.indexOf(savedLang) >= 0) state.lang = savedLang;
  } catch (e) {}

  state.session = (function () {
    try {
      var s = sessionStorage.getItem("turtle-studio.sid");
      if (!s) {
        s = "S" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        sessionStorage.setItem("turtle-studio.sid", s);
      }
      return s;
    } catch (e) {
      return "S" + Math.random().toString(36).slice(2, 8);
    }
  })();

  /* ------------------------------------------------------------------- i18n */
  function t(key, vars) {
    var table = C.copy[state.lang] || C.copy.zh;
    var s = table[key] != null ? table[key] : (C.copy.zh[key] || key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.split("{{" + k + "}}").join(vars[k]);
      });
    }
    return s;
  }

  function pick(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[state.lang] != null ? obj[state.lang] : obj.zh || "";
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function htmlLines(s) {
    return esc(s).replace(/\n/g, "<br>");
  }

  /* ------------------------------------------------------------------ dates */
  function fmtDate(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    return p.length === 3 ? p[0] + "." + p[1] + "." + p[2] : iso;
  }

  function dateRange() {
    var a = fmtDate(state.trip.start);
    var b = fmtDate(state.trip.end);
    if (!a && !b) return "";
    if (!b) return a;
    if (a.slice(0, 7) === b.slice(0, 7)) return a + C.trip.separator + b.slice(8);
    return a + C.trip.separator + b;
  }

  function posterData() {
    return {
      dateRange: dateRange(),
      dateStart: fmtDate(state.trip.start),
      year: (state.trip.start || "").slice(0, 4),
      signature: C.brand.signature,
      brand: C.brand.name
    };
  }

  /* ------------------------------------------------------------------- demo */
  var demoPromise = null;
  function ensureDemo() {
    if (!demoPromise) {
      demoPromise = Promise.all(
        C.demo.photos.map(function (src) {
          return new Promise(function (res) {
            var img = new Image();
            img.onload = function () { res({ source: img, zoom: 1, offX: 0, offY: 0, filter: "none" }); };
            img.onerror = function () { res(null); };
            img.src = src;
          });
        })
      );
    }
    return demoPromise;
  }

  /* ------------------------------------------------------------------ paint */
  function paintCanvas(cv, photos) {
    var tplId = cv.getAttribute("data-tpl");
    var cssW = cv.clientWidth || 240;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(cssW * dpr);
    var h = Math.round(w * (C.poster.height / C.poster.width));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    R.render(cv, {
      template: TMAP[tplId],
      photos: photos,
      data: posterData(),
      lang: state.lang
    });
  }

  function paintAll() {
    ensureDemo().then(function (demo) {
      $$("canvas[data-tpl]").forEach(function (cv) {
        var srcKind = cv.getAttribute("data-src");
        paintCanvas(cv, srcKind === "demo" ? demo : state.photos);
      });
    });
  }

  /* ------------------------------------------------------------------ views */
  var views = {};

  views.landing = function () {
    var copy = C.templateCopy[state.lang] || C.templateCopy.zh;
    return (
      '<section class="view">' +
      '<p class="eyebrow">' + esc(pick(C.brand.eyebrow)) + "</p>" +
      '<h1 class="hero">' + htmlLines(t("landing.headline")) + "</h1>" +
      '<p class="tagline">JUST SNAP. WE MAKE IT ART.</p>' +
      '<p class="lead">' + esc(t("landing.lead")) + "</p>" +
      '<button class="btn btn--primary" data-act="start">' + esc(t("cta.start")) + "</button>" +
      '<p class="micro">' + esc(t("landing.free")) + ' · A4 · PNG</p>' +
      '<h2 class="sec"><span>' + esc(t("landing.examples")) + "</span></h2>" +
      '<div class="exrow">' +
      TEMPLATES.map(function (tp) {
        var c = copy[tp.id] || {};
        return (
          '<button class="ex" data-act="openTemplate" data-tpl="' + tp.id + '">' +
          '<canvas class="ex__canvas" data-tpl="' + tp.id + '" data-src="demo"></canvas>' +
          '<span class="ex__meta"><b>' + esc(c.name || tp.id) + "</b><i>" + esc(c.sub || "") + "</i></span>" +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<p class="privacy">' + esc(t("landing.privacy")) + "</p>" +
      '<p class="foot">' + esc(t("footer.note")) + "</p>" +
      "</section>"
    );
  };

  views.templates = function () {
    var copy = C.templateCopy[state.lang] || C.templateCopy.zh;
    return (
      '<section class="view">' +
      '<h1 class="title">' + esc(t("templates.title")) + "</h1>" +
      '<p class="lead">' + esc(t("templates.lead")) + "</p>" +
      '<div class="tpllist">' +
      TEMPLATES.map(function (tp) {
        var c = copy[tp.id] || {};
        var on = state.templateId === tp.id;
        return (
          '<button class="tpl' + (on ? " is-on" : "") + '" data-act="pickTemplate" data-tpl="' + tp.id + '">' +
          '<span class="tpl__id">' + tp.id + "</span>" +
          '<canvas class="tpl__canvas" data-tpl="' + tp.id + '" data-src="demo"></canvas>' +
          '<span class="tpl__meta"><b>' + esc(c.name || tp.id) + "</b><i>" + esc(c.sub || "") + "</i></span>" +
          '<span class="tpl__check">' + (on ? "✓ " + esc(t("templates.selected")) : "") + "</span>" +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<div class="actions"><button class="btn btn--primary" data-act="toGuide">' + esc(t("cta.toGuide")) + "</button></div>" +
      "</section>"
    );
  };

  views.guide = function () {
    return (
      '<section class="view">' +
      '<h1 class="title">' + esc(t("guide.title")) + "</h1>" +
      '<p class="lead">' + esc(t("guide.lead")) + "</p>" +
      '<div class="hunt">' +
      C.colorHunt.map(function (c, i) {
        return (
          '<div class="hunt__cell">' +
          '<span class="hunt__swatch" style="background:' + c.hex + '"></span>' +
          '<span class="hunt__num">' + (i + 1) + "</span>" +
          '<span class="hunt__prompt">' + esc(pick(c.prompt)) + "</span>" +
          '<span class="hunt__label">' + esc(pick(c.label)) + "</span>" +
          "</div>"
        );
      }).join("") +
      "</div>" +
      '<p class="note">' + esc(t("guide.hint")) + "</p>" +
      '<div class="actions"><button class="btn btn--primary" data-act="toUpload">' + esc(t("cta.toUpload")) + "</button></div>" +
      "</section>"
    );
  };

  function filledCount() {
    return state.photos.filter(Boolean).length;
  }

  views.photos = function () {
    var n = filledCount();
    var total = C.colorHunt.length;
    return (
      '<section class="view">' +
      '<div class="prog"><div class="prog__row"><h1 class="title">' + esc(t("photos.title")) +
      '</h1><span class="prog__num">' + n + "/" + total + "</span></div>" +
      '<span class="prog__bar"><i style="width:' + (n / total) * 100 + '%"></i></span></div>' +
      '<p class="lead">' + esc(t("photos.lead")) + "</p>" +
      '<div class="slots">' +
      state.photos.map(function (ph, i) {
        var chip = C.colorHunt[i];
        if (ph) {
          return (
            '<button class="slot is-filled" data-act="slot" data-slot="' + i + '">' +
            '<img class="slot__img" src="' + ph.thumb + '" alt="">' +
            '<span class="slot__idx">' + (i + 1) + "</span>" +
            "</button>"
          );
        }
        return (
          '<button class="slot" data-act="slot" data-slot="' + i + '">' +
          '<span class="slot__dot" style="background:' + chip.hex + '"></span>' +
          '<span class="slot__prompt">' + esc(pick(chip.prompt)) + "</span>" +
          '<span class="slot__add">' + esc(t("photos.placeholder")) + "</span>" +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<p class="note">' + (n < total ? esc(t("photos.need", { n: total - n })) : esc(t("photos.ready"))) + "</p>" +
      '<div class="actions"><button class="btn btn--primary" data-act="toPreview"' + (n < total ? " disabled" : "") + ">" +
      esc(t("cta.toPreview")) + "</button></div>" +
      "</section>"
    );
  };

  views.preview = function () {
    var n = filledCount();
    return (
      '<section class="view view--preview">' +
      '<h1 class="title">' + esc(t("preview.title")) + "</h1>" +
      '<div class="poster"><canvas data-tpl="' + state.templateId + '" data-src="user" class="poster__canvas"></canvas></div>' +
      '<h2 class="sub">' + esc(t("preview.compare")) + "</h2>" +
      '<div class="compare">' +
      TEMPLATES.map(function (tp) {
        var on = state.templateId === tp.id;
        return (
          '<button class="cmp' + (on ? " is-on" : "") + '" data-act="switchTemplate" data-tpl="' + tp.id + '">' +
          '<canvas class="cmp__canvas" data-tpl="' + tp.id + '" data-src="user"></canvas>' +
          '<span class="cmp__id">' + tp.id + "</span>" +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<div class="field">' +
      '<label class="field__label">' + esc(t("preview.date")) + "</label>" +
      '<div class="field__row">' +
      '<input type="date" id="dateStart" value="' + state.trip.start + '">' +
      '<input type="date" id="dateEnd" value="' + state.trip.end + '">' +
      "</div>" +
      '<p class="field__hint">' + esc(t("preview.dateHint")) + "</p>" +
      "</div>" +
      '<div class="toggle">' +
      '<span>' + esc(t("preview.autocorrect")) + "</span>" +
      '<button class="switch' + (state.autoCorrect ? " is-on" : "") + '" data-act="toggleAuto" aria-pressed="' + state.autoCorrect + '"><i></i></button>' +
      "</div>" +
      '<div class="actions">' +
      '<button class="btn btn--primary" data-act="export"' + (n < 6 ? " disabled" : "") + ">" + esc(t("cta.save")) + "</button>" +
      "</div>" +
      (n < 6 ? '<p class="note">' + esc(t("err.noPhotos")) + "</p>" : "") +
      "</section>"
    );
  };

  views.save = function () {
    var lx = state.lastExport;
    if (!lx) return views.preview();
    return (
      '<section class="view">' +
      '<div class="done"><span class="done__mark">✓</span>' +
      '<h1 class="title">' + esc(t("export.done")) + "</h1>" +
      '<p class="res">' + esc(t("export.res", { w: lx.w, h: lx.h, dpi: C.poster.dpi })) + "</p>" +
      '<p class="note">' + esc(lx.clamped ? t("export.resClamped", { w: lx.w, h: lx.h }) : t("export.resNote")) + "</p>" +
      '<p class="note">' + esc(t("export.privacy")) + "</p></div>" +
      '<div class="actions">' +
      '<button class="btn btn--primary" data-act="goIntent">' + esc(t("cta.print")) + "</button>" +
      '<button class="btn btn--ghost" data-act="export">' + esc(t("cta.save")) + "</button>" +
      "</div></section>"
    );
  };

  views.intent = function () {
    return (
      '<section class="view">' +
      '<h1 class="title">' + esc(t("intent.title")) + "</h1>" +
      '<p class="lead">' + esc(t("intent.lead")) + "</p>" +
      '<div class="prices">' +
      C.prices.items.map(function (it) {
        return (
          '<button class="price" data-act="choosePrice" data-item="' + it.id + '">' +
          '<span class="price__label">' + esc(pick(it.label)) + "</span>" +
          '<span class="price__amount">' + number(it.amount) + '<i>' + esc(pick(C.prices.suffix)) + "</i></span>" +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<p class="note note--warn">' + esc(pick(C.prices.note)) + "</p>" +
      '<div class="actions">' +
      '<button class="btn btn--ghost" data-act="decline">' + esc(t("intent.no")) + "</button>" +
      "</div>" +
      '<p class="oplink"><button class="link" data-act="goOperator">' + esc(t("intent.operator")) + "</button></p>" +
      "</section>"
    );
  };

  views.thanks = function () {
    return (
      '<section class="view">' +
      '<div class="done"><span class="done__mark">✓</span>' +
      '<h1 class="title">' + esc(t("intent.thanks")) + "</h1>" +
      '<p class="note">' + esc(t("intent.thanksLead")) + "</p></div>" +
      '<div class="actions"><button class="btn btn--primary" data-act="home">' + esc(t("intent.again")) + "</button></div>" +
      "</section>"
    );
  };

  views.operator = function () {
    var rows = loadRecords();
    var kindLabel = {
      complete: { zh: "完成 6 張", ko: "완성" },
      switch: { zh: "換版型", ko: "템플릿 변경" },
      export: { zh: "儲存", ko: "저장" },
      intent: { zh: "輸出意願", ko: "출력 의향" },
      declined: { zh: "不需要", ko: "의향 없음" }
    };
    var head = ["time", "kind", "tpl", "detail"];
    var headLabel = { zh: ["時間", "項目", "版型", "規格 · 價格"], ko: ["시간", "항목", "템플릿", "규격 · 가격"] }[state.lang];

    var body = rows.length
      ? '<table class="rtable"><thead><tr>' + headLabel.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") +
        "</tr></thead><tbody>" +
        rows.slice().reverse().map(function (r) {
          var kl = kindLabel[r.kind] ? pick(kindLabel[r.kind]) : r.kind;
          var detail = r.size ? r.size + " · " + number(r.amount) : "-";
          return "<tr><td>" + esc(r.ts.replace("T", " ").slice(5, 16)) + "</td><td>" + esc(kl) +
            "</td><td>" + esc(r.template || "-") + "</td><td>" + esc(detail) + "</td></tr>";
        }).join("") + "</tbody></table>"
      : '<p class="note">' + esc(t("intent.empty")) + "</p>";

    return (
      '<section class="view">' +
      '<div class="prog__row"><h1 class="title">' + esc(t("intent.operator")) + "</h1>" +
      '<span class="prog__num">' + esc(t("intent.count", { n: rows.length })) + "</span></div>" +
      '<p class="lead">' + esc(t("intent.operatorLead")) + "</p>" +
      summary(rows) +
      body +
      '<div class="actions actions--row">' +
      '<button class="btn btn--ghost" data-act="csv">' + esc(t("intent.csv")) + "</button>" +
      '<button class="btn btn--ghost" data-act="json">' + esc(t("intent.json")) + "</button>" +
      "</div></section>"
    );
  };

  /* 세션 기준 요약 — 실증 지표(완성·템플릿 변경·저장·출력 의향)를 그대로 셀 수 있게 */
  function summary(rows) {
    var byKind = { complete: {}, switch: {}, export: {}, intent: {}, declined: {} };
    rows.forEach(function (r) {
      if (byKind[r.kind] && r.session) byKind[r.kind][r.session] = true;
    });
    var items = [
      { k: "complete", zh: "完成 6 張", ko: "완성(6장)" },
      { k: "switch", zh: "換過版型", ko: "템플릿 변경" },
      { k: "export", zh: "已儲存", ko: "저장 성공" },
      { k: "intent", zh: "輸出意願", ko: "출력 의향" }
    ];
    return '<div class="kpis">' + items.map(function (it) {
      return '<div class="kpi"><b>' + Object.keys(byKind[it.k]).length + "</b><span>" + esc(pick(it)) + "</span></div>";
    }).join("") + "</div>";
  }

  function number(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  /* ---------------------------------------------------------------- routing */
  var ORDER = ["landing", "templates", "guide", "photos", "preview", "save", "intent", "thanks", "operator"];
  var BACK = {
    templates: "landing",
    guide: "templates",
    photos: "guide",
    preview: "photos",
    save: "preview",
    intent: "save",
    thanks: "landing",
    operator: "intent"
  };

  var mainEl = $("#main");

  function go(name) {
    state.screen = name;
    mainEl.innerHTML = views[name]();
    mainEl.scrollIntoView ? window.scrollTo(0, 0) : null;
    updateChrome();
    requestAnimationFrame(paintAll);
    bindViewInputs();
  }

  function render() {
    go(state.screen);
  }

  function updateChrome() {
    var back = $("#btnBack");
    back.style.visibility = BACK[state.screen] ? "visible" : "hidden";
    $("#btnLang").textContent = t("lang.toggle");
    document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "ko";
    var steps = $("#steps");
    var idx = ORDER.indexOf(state.screen);
    steps.className = "steps" + (idx >= 1 && idx <= 4 ? " is-on" : "");
    $$("#steps i").forEach(function (el, i) {
      el.className = i < idx ? "is-done" : i === idx ? "is-now" : "";
    });
    document.title = C.brand.name + (state.screen === "landing" ? " · BUSAN" : " · " + t("preview.title"));
  }

  function bindViewInputs() {
    var ds = $("#dateStart"), de = $("#dateEnd");
    if (ds) ds.addEventListener("change", function () { state.trip.start = ds.value; repaintPoster(); });
    if (de) de.addEventListener("change", function () { state.trip.end = de.value; repaintPoster(); });
  }

  function repaintPoster() {
    var cv = $(".poster__canvas");
    if (cv) paintCanvas(cv, state.photos);
  }

  /* ---------------------------------------------------------------- actions */
  var ACTIONS = {
    start: function () { go("templates"); },
    openTemplate: function (btn) {
      state.templateId = btn.getAttribute("data-tpl");
      go("guide");
    },
    toGuide: function () { go("guide"); },
    pickTemplate: function (btn) {
      state.templateId = btn.getAttribute("data-tpl");
      render();
    },
    toUpload: function () { go("photos"); },
    toPreview: function () {
      if (filledCount() < 6) return toast(t("err.noPhotos"));
      go("preview");
    },
    slot: function (btn) { openSlotSheet(parseInt(btn.getAttribute("data-slot"), 10)); },
    switchTemplate: function (btn) {
      var next = btn.getAttribute("data-tpl");
      if (next !== state.templateId) logEvent("switch");
      state.templateId = next;
      render();
    },
    toggleAuto: function () {
      state.autoCorrect = !state.autoCorrect;
      state.photos.forEach(function (p) { P.refreshFilter(p, state.autoCorrect); });
      render();
    },
    export: function () { doExport(); },
    goIntent: function () { go("intent"); },
    decline: function () { recordChoice("declined", null); go("thanks"); },
    choosePrice: function (btn) {
      var id = btn.getAttribute("data-item");
      var item = C.prices.items.filter(function (i) { return i.id === id; })[0];
      recordChoice("intent", item);
      go("thanks");
    },
    goOperator: function () { go("operator"); },
    home: function () { go("landing"); },
    csv: function () { downloadRecordsCSV(); },
    json: function () { downloadRecordsJSON(); }
  };

  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-act]") : null;
    if (!el) return;
    var fn = ACTIONS[el.getAttribute("data-act")];
    if (fn) {
      e.preventDefault();
      fn(el);
    }
  });

  $("#btnBack").addEventListener("click", function () {
    var target = BACK[state.screen];
    if (target) go(target);
  });

  $("#btnLang").addEventListener("click", function () {
    state.lang = state.lang === "zh" ? "ko" : "zh";
    try { localStorage.setItem("turtle-studio.lang", state.lang); } catch (e) {}
    render();
  });

  /* ------------------------------------------------------------------ toast */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 2200);
  }

  /* ------------------------------------------------------------- slot sheet */
  var sheetEl = $("#sheet");
  var sheetTimer = null;

  function openSheet(html) {
    clearTimeout(sheetTimer);
    sheetEl.innerHTML = '<div class="sheet__inner">' + html + "</div>";
    sheetEl.hidden = false;
    requestAnimationFrame(function () { sheetEl.classList.add("is-open"); });
  }

  function closeSheet() {
    sheetEl.classList.remove("is-open");
    clearTimeout(sheetTimer);
    sheetTimer = setTimeout(function () {
      sheetEl.hidden = true;
      sheetEl.innerHTML = "";
    }, 220);
  }

  function openSlotSheet(slot) {
    var ph = state.photos[slot];
    var rows = ph
      ? [
          { act: "editPhoto", label: t("photos.edit") },
          { act: "replacePhoto", label: t("photos.replace") },
          { act: "removePhoto", label: t("photos.remove"), danger: true }
        ]
      : [
          { act: "camera", label: t("photos.camera") },
          { act: "album", label: t("photos.album") }
        ];
    openSheet(
      '<p class="sheet__title">' + esc(pick(C.colorHunt[slot].prompt)) + "</p>" +
      rows.map(function (r) {
        return '<button class="sheet__row' + (r.danger ? " is-danger" : "") + '" data-sheet-act="' + r.act + '" data-slot="' + slot + '">' + esc(r.label) + "</button>";
      }).join("") +
      '<button class="sheet__row is-cancel" data-sheet-act="close">' + esc(t("photos.close")) + "</button>"
    );
  }

  sheetEl.addEventListener("click", function (e) {
    if (e.target === sheetEl) return closeSheet();
    var el = e.target.closest ? e.target.closest("[data-sheet-act]") : null;
    if (!el) return;
    var act = el.getAttribute("data-sheet-act");
    var slot = el.getAttribute("data-slot");
    if (act === "close") return closeSheet();
    if (act === "camera") return pickFile(slot, true);
    if (act === "album" || act === "replacePhoto") return pickFile(slot, false);
    if (act === "editPhoto") { closeSheet(); return openEditor(parseInt(slot, 10)); }
    if (act === "removePhoto") {
      state.photos[parseInt(slot, 10)] = null;
      closeSheet();
      return render();
    }
  });

  /* ------------------------------------------------------------- file input */
  var pendingSlot = -1;

  function pickFile(slot, camera) {
    pendingSlot = parseInt(slot, 10);
    var inp = camera ? $("#inpCamera") : $("#inpAlbum");
    inp.value = "";
    inp.click();
  }

  function handleFile(inp) {
    var file = inp.files && inp.files[0];
    if (!file || pendingSlot < 0) return;
    var slot = pendingSlot;
    pendingSlot = -1;
    closeSheet();
    P.load(file)
      .then(function (photo) {
        P.refreshFilter(photo, state.autoCorrect);
        state.photos[slot] = photo;
        render();
        if (filledCount() === C.colorHunt.length) logEvent("complete");
        openEditor(slot);
      })
      .catch(function (err) {
        var msg = err && err.message === "tooBig" ? t("err.tooBig", { mb: C.photo.maxFileMB })
          : err && err.message === "notImage" ? t("err.notImage")
          : t("err.file");
        toast(msg);
      });
  }

  $("#inpCamera").addEventListener("change", function () { handleFile(this); });
  $("#inpAlbum").addEventListener("change", function () { handleFile(this); });

  /* ----------------------------------------------------------------- editor */
  var editor = null;

  function slotBox(tplId, slot) {
    var tpl = TMAP[tplId];
    if (tpl.editorSlotBox) return tpl.editorSlotBox;
    var layer = null;
    (tpl.layers || []).forEach(function (L) {
      if (L.type === "photo" && L.slot === slot) layer = L;
    });
    return layer ? { w: layer.w, h: layer.h } : { w: 1000, h: 1000 };
  }

  function openEditor(slot) {
    var ph = state.photos[slot];
    if (!ph) return;
    var box = slotBox(state.templateId, slot);
    editor = {
      slot: slot,
      photo: ph,
      box: box,
      pointers: new Map(),
      pinchDist: 0,
      dragX: 0,
      dragY: 0,
      dragOffX: 0,
      dragOffY: 0,
      startZoom: 1
    };
    var ratio = box.h / box.w;
    openSheet(
      '<p class="sheet__title">' + esc(pick(C.colorHunt[slot].prompt)) + "</p>" +
      '<div class="ed" id="edWrap"><canvas id="edCanvas" style="aspect-ratio:' + box.w + "/" + box.h + '"></canvas></div>' +
      '<p class="ed__hint">' + esc(t("photos.dragHint")) + "</p>" +
      '<div class="ed__bar">' +
      '<button class="round" data-ed="out" aria-label="zoom out">−</button>' +
      '<button class="round" data-ed="in" aria-label="zoom in">+</button>' +
      '<button class="round round--wide" data-ed="reset">' + esc(t("photos.reset")) + "</button>" +
      '<button class="round round--wide round--ok" data-ed="apply">' + esc(t("photos.apply")) + "</button>" +
      "</div>"
    );
    var cv = $("#edCanvas");
    editor.canvas = cv;
    bindEditor();
    requestAnimationFrame(drawEditor);
  }

  function drawEditor() {
    if (!editor) return;
    var cv = editor.canvas;
    if (!cv) return;
    var cssW = cv.clientWidth || 320;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cssW * dpr);
    cv.height = Math.round(cssW * dpr * (editor.box.h / editor.box.w));
    var g = cv.getContext("2d");
    var W = cv.width, H = cv.height;
    g.fillStyle = "#1b1a18";
    g.fillRect(0, 0, W, H);
    var ph = editor.photo;
    var iw = ph.source.width, ih = ph.source.height;
    var zoom = ph.zoom || 1;
    var cover = Math.max(W / iw, H / ih) * zoom;
    var dw = iw * cover, dh = ih * cover;
    var dx = (W - dw) / 2 + (ph.offX || 0) * W;
    var dy = (H - dh) / 2 + (ph.offY || 0) * H;
    g.save();
    if (state.autoCorrect || ph.filter !== "none") g.filter = ph.filter || "none";
    g.drawImage(ph.source, dx, dy, dw, dh);
    g.restore();
    /* thirds */
    g.strokeStyle = "rgba(255,255,255,0.18)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(W / 3, 0); g.lineTo(W / 3, H);
    g.moveTo((W * 2) / 3, 0); g.lineTo((W * 2) / 3, H);
    g.moveTo(0, H / 3); g.lineTo(W, H / 3);
    g.moveTo(0, (H * 2) / 3); g.lineTo(W, (H * 2) / 3);
    g.stroke();
  }

  function clampEditor() {
    if (!editor) return;
    var ph = editor.photo;
    ph.zoom = Math.max(1, Math.min(5, ph.zoom || 1));
    var W = editor.canvas.width, H = editor.canvas.height;
    var o = R.clampOffsets(ph, W, H);
    ph.offX = o.offX;
    ph.offY = o.offY;
  }

  function bindEditor() {
    var cv = editor.canvas;

    cv.addEventListener("pointerdown", function (e) {
      cv.setPointerCapture(e.pointerId);
      editor.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (editor.pointers.size === 1) {
        editor.dragX = e.clientX;
        editor.dragY = e.clientY;
        editor.dragOffX = editor.photo.offX || 0;
        editor.dragOffY = editor.photo.offY || 0;
      } else if (editor.pointers.size === 2) {
        editor.pinchDist = pointerDistance();
        editor.startZoom = editor.photo.zoom || 1;
      }
    });

    cv.addEventListener("pointermove", function (e) {
      if (!editor.pointers.has(e.pointerId)) return;
      editor.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      var W = cv.clientWidth || 1, H = (cv.clientWidth || 1) * (editor.box.h / editor.box.w);

      if (editor.pointers.size >= 2) {
        var d = pointerDistance();
        if (editor.pinchDist > 0) {
          editor.photo.zoom = editor.startZoom * (d / editor.pinchDist);
          clampEditor();
          drawEditor();
        }
      } else {
        var dx = (e.clientX - editor.dragX) / W;
        var dy = (e.clientY - editor.dragY) / H;
        editor.photo.offX = editor.dragOffX + dx;
        editor.photo.offY = editor.dragOffY + dy;
        clampEditor();
        drawEditor();
      }
    });

    function endPointer(e) {
      editor.pointers.delete(e.pointerId);
      if (editor.pointers.size < 2) editor.pinchDist = 0;
      if (editor.pointers.size === 1) {
        var p = editor.pointers.values().next().value;
        editor.dragX = p.x; editor.dragY = p.y;
        editor.dragOffX = editor.photo.offX || 0;
        editor.dragOffY = editor.photo.offY || 0;
      }
    }
    cv.addEventListener("pointerup", endPointer);
    cv.addEventListener("pointercancel", endPointer);

    cv.addEventListener("wheel", function (e) {
      e.preventDefault();
      var k = Math.exp(-e.deltaY * 0.0015);
      editor.photo.zoom = (editor.photo.zoom || 1) * k;
      clampEditor();
      drawEditor();
    }, { passive: false });

    function pointerDistance() {
      var pts = Array.from(editor.pointers.values());
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    $$("[data-ed]", sheetEl).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-ed");
        if (act === "in") editor.photo.zoom = (editor.photo.zoom || 1) * 1.18;
        if (act === "out") editor.photo.zoom = (editor.photo.zoom || 1) / 1.18;
        if (act === "reset") { editor.photo.zoom = 1; editor.photo.offX = 0; editor.photo.offY = 0; }
        if (act === "apply") {
          closeSheet();
          editor = null;
          render();
          return;
        }
        clampEditor();
        drawEditor();
      });
    });
  }

  /* ----------------------------------------------------------------- export */

  /* 캔버스 PNG에는 해상도(DPI) 표시가 없습니다.
     인쇄소에서 2480×3508 이 A4 300DPI 로 인식되도록 pHYs 청크를 직접 넣습니다. */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function pngWithDpi(buffer, dpi) {
    var src = new Uint8Array(buffer);
    var sig = [137, 80, 78, 71, 13, 10, 26, 10];
    for (var i = 0; i < 8; i++) if (src[i] !== sig[i]) return null;

    var ppm = Math.round(dpi / 0.0254);
    var phys = new Uint8Array(4 + 4 + 9 + 4);
    var dv = new DataView(phys.buffer);
    dv.setUint32(0, 9);                       /* 길이 */
    phys[4] = 112; phys[5] = 72; phys[6] = 89; phys[7] = 115; /* 'pHYs' */
    dv.setUint32(8, ppm);                     /* X 픽셀/미터 */
    dv.setUint32(12, ppm);                    /* Y 픽셀/미터 */
    phys[16] = 1;                             /* 단위 = 미터 */
    dv.setUint32(17, crc32(phys.subarray(4, 17)));

    /* 첫 IDAT 앞에 삽입 */
    var pos = 8;
    while (pos + 8 < src.length) {
      var len = new DataView(src.buffer, src.byteOffset + pos, 4).getUint32(0);
      var type = String.fromCharCode(src[pos + 4], src[pos + 5], src[pos + 6], src[pos + 7]);
      if (type === "IDAT") return concatBytes(src, pos, phys);
      if (type === "IEND") break;
      pos += 12 + len;
    }
    return null;
  }

  function concatBytes(src, at, insert) {
    var out = new Uint8Array(src.length + insert.length);
    out.set(src.subarray(0, at), 0);
    out.set(insert, at);
    out.set(src.subarray(at), at + insert.length);
    return out;
  }

  function doExport() {
    if (filledCount() < 6) return toast(t("err.noPhotos"));
    var busy = $("#busy");
    $("#busyText").textContent = t("export.working");
    busy.hidden = false;

    var tpl = TMAP[state.templateId];
    var strings = R.collectStrings(tpl, posterData(), state.lang);

    Promise.resolve()
      .then(function () { return document.fonts ? document.fonts.ready : null; })
      .then(function () { return R.loadFonts(state.lang, strings); })
      .then(function () {
        var size = R.exportSize();
        var cv = document.createElement("canvas");
        cv.width = size.w;
        cv.height = size.h;
        R.render(cv, {
          template: tpl,
          photos: state.photos,
          data: posterData(),
          lang: state.lang
        });
        return new Promise(function (res, rej) {
          try {
            cv.toBlob(function (blob) {
              cv.width = cv.height = 0;
              if (!blob) return rej(new Error("blob"));
              res({ blob: blob, size: size });
            }, "image/png");
          } catch (err) {
            rej(err);
          }
        });
      })
      .then(function (out) {
        /* PNG 에 300DPI 표시를 넣어 다시 감싼다 */
        return out.blob.arrayBuffer().then(function (buf) {
          var patched = pngWithDpi(buf, C.poster.dpi);
          if (patched) {
            out.blob = new Blob([patched], { type: "image/png" });
            out.dpiTagged = true;
          }
          return out;
        });
      })
      .then(function (out) {
        var stamp = new Date();
        var name = C.poster.fileNamePrefix + "_" + state.templateId + "_" +
          stamp.getFullYear() + pad(stamp.getMonth() + 1) + pad(stamp.getDate()) + "-" +
          pad(stamp.getHours()) + pad(stamp.getMinutes()) + ".png";
        download(out.blob, name);
        state.lastExport = { w: out.size.w, h: out.size.h, bytes: out.blob.size, clamped: out.size.clamped };
        logEvent("export");
        busy.hidden = true;
        go("save");
      })
      .catch(function (err) {
        busy.hidden = true;
        toast(t("export.fail") + (err && err.message ? " (" + err.message + ")" : ""));
      });
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      a.remove();
    }, 4000);
  }

  /* ---------------------------------------------------------------- records */
  var memoryRecords = [];

  function loadRecords() {
    try {
      var raw = localStorage.getItem(C.records.storageKey);
      if (!raw) return memoryRecords.slice();
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return memoryRecords.slice();
    }
  }

  function saveRecords(arr) {
    try {
      localStorage.setItem(C.records.storageKey, JSON.stringify(arr.slice(-C.records.maxEntries)));
    } catch (e) {
      memoryRecords = arr.slice(-C.records.maxEntries);
      toast(t("err.storage"));
    }
  }

  /* 실증 지표용 이벤트를 세션당 한 번만 남깁니다. */
  function logEvent(kind) {
    if (state.events[kind]) return;
    state.events[kind] = true;
    recordChoice(kind, null);
  }

  function recordChoice(kind, item) {
    var rows = loadRecords();
    var rec = {
      id: "R" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      ts: new Date().toISOString(),
      session: state.session,
      kind: kind,
      template: state.templateId,
      size: item ? item.id.toUpperCase() : "",
      amount: item ? item.amount : 0,
      currency: C.prices.currency,
      lang: state.lang,
      photos: filledCount(),
      testPrice: true
    };
    rows.push(rec);
    saveRecords(rows);
    return rec;
  }

  function csvEscape(v) {
    var s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function downloadRecordsCSV() {
    var rows = loadRecords();
    var head = ["id", "timestamp", "session", "kind", "template", "size", "amount_krw", "currency", "lang", "photos", "test_price"];
    var lines = [head.join(",")].concat(
      rows.map(function (r) {
        return [r.id, r.ts, r.session, r.kind, r.template, r.size, r.amount, r.currency, r.lang, r.photos, r.testPrice]
          .map(csvEscape).join(",");
      })
    );
    var blob = new Blob(["\ufeff" + lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
    download(blob, "turtle-studio-print-intents.csv");
  }

  function downloadRecordsJSON() {
    var rows = loadRecords();
    var blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), records: rows }, null, 2)], {
      type: "application/json"
    });
    download(blob, "turtle-studio-print-intents.json");
  }

  /* ------------------------------------------------------------- boot */
  function boot() {
    document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "ko";
    go("landing");
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { requestAnimationFrame(paintAll); });
    }
    window.addEventListener("resize", function () {
      clearTimeout(boot._rz);
      boot._rz = setTimeout(paintAll, 180);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* 테스트에서 쓰는 내부 상태 노출 (읽기 전용 목적) */
  window.TS_APP = {
    state: state,
    go: go,
    render: render,
    doExport: doExport,
    records: loadRecords,
    startFresh: function () {
      state.photos = [null, null, null, null, null, null];
      state.screen = "landing";
      render();
    }
  };
})();

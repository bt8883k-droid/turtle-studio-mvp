/* ==========================================================================
   TURTLE STUDIO MVP v0.1 — renderer.js
   --------------------------------------------------------------------------
   templates.js 의 레이어 배열을 캔버스에 그립니다.
   이 파일에는 "어떤 디자인인지"가 없습니다. 좌표·글자·색은 전부 config 에 있습니다.
   미리보기와 PNG 저장이 같은 코드를 쓰기 때문에 결과가 같습니다.
   ========================================================================== */

(function () {
  "use strict";

  var C = window.TS_CONFIG;

  /* ------------------------------------------------------------ utilities */
  function resolveColor(v) {
    if (!v) return null;
    if (v.charAt(0) === "#" || v.indexOf("rgb") === 0) return v;
    return C.theme[v] || v;
  }

  function mkCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  /* 고정 시드 난수 — 미리보기/저장본의 질감이 같아지도록 */
  function seeded(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function fontFamily(lang, kind) {
    var f = C.fonts[lang] || C.fonts[C.locale.default];
    return f[kind || "sans"] || f.sans;
  }

  function pickText(v, lang) {
    if (typeof v === "string") return v;
    if (!v) return "";
    return v[lang] != null ? v[lang] : v.zh || "";
  }

  function tokenize(str, data) {
    return String(str).replace(/\{\{(\w+)\}\}/g, function (m, k) {
      return data && data[k] != null ? String(data[k]) : "";
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (r <= 0.01) {
      ctx.rect(x, y, w, h);
      return;
    }
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function shapePath(ctx, x, y, w, h, radius, shape) {
    if (shape === "circle") {
      ctx.beginPath();
      var rx = Math.min(w, h) / 2;
      ctx.ellipse(x + w / 2, y + h / 2, rx, rx, 0, 0, Math.PI * 2);
      return;
    }
    if (shape === "arch") {
      var r = Math.min(w / 2, h);
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(x + r, y + r, r, Math.PI, 0);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      return;
    }
    roundRectPath(ctx, x, y, w, h, radius || 0);
  }

  /* letter-spacing 을 직접 계산해 그립니다(브라우저별 canvas letterSpacing 편차 회피) */
  function measureTracked(ctx, text, tracking) {
    if (!text.length) return 0;
    var w = 0;
    for (var i = 0; i < text.length; i++) w += ctx.measureText(text.charAt(i)).width + tracking;
    return w - tracking;
  }

  function drawTracked(ctx, text, x, y, tracking, align) {
    var w = measureTracked(ctx, text, tracking);
    var start = x;
    if (align === "center") start = x - w / 2;
    else if (align === "right") start = x - w;
    var cx = start;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + tracking;
    }
    return w;
  }

  /* --------------------------------------------------------- photo fill */
  /* 슬롯을 꽉 채우는 cover 배치 + 확대/이동. offX/offY 는 슬롯 크기 대비 비율. */
  function drawCover(ctx, photo, x, y, w, h) {
    var img = photo.source;
    if (!img) return false;
    var iw = img.width || img.naturalWidth;
    var ih = img.height || img.naturalHeight;
    if (!iw || !ih) return false;
    var zoom = photo.zoom && photo.zoom > 0 ? photo.zoom : 1;
    var cover = Math.max(w / iw, h / ih) * zoom;
    var dw = iw * cover;
    var dh = ih * cover;
    var ox = (photo.offX || 0) * w;
    var oy = (photo.offY || 0) * h;
    var dx = x + (w - dw) / 2 + ox;
    var dy = y + (h - dh) / 2 + oy;
    ctx.drawImage(img, dx, dy, dw, dh);
    return true;
  }

  function clampOffsets(photo, slotW, slotH) {
    /* 사진이 슬롯 밖으로 비지 않도록 이동 범위 제한 (편집기와 같은 규칙) */
    var img = photo.source;
    if (!img) return { offX: 0, offY: 0 };
    var iw = img.width, ih = img.height;
    var zoom = photo.zoom || 1;
    var cover = Math.max(slotW / iw, slotH / ih) * zoom;
    var dw = iw * cover, dh = ih * cover;
    var maxX = Math.max(0, (dw - slotW) / 2) / slotW;
    var maxY = Math.max(0, (dh - slotH) / 2) / slotH;
    return {
      offX: Math.max(-maxX, Math.min(maxX, photo.offX || 0)),
      offY: Math.max(-maxY, Math.min(maxY, photo.offY || 0))
    };
  }

  /* ------------------------------------------------------------- layers */
  function drawRect(ctx, L, env) {
    var s = env.s;
    ctx.save();
    ctx.globalAlpha = L.alpha == null ? 1 : L.alpha;
    var x = L.x * s, y = L.y * s, w = L.w * s, h = L.h * s;
    if (L.fill) {
      ctx.fillStyle = resolveColor(L.fill);
      if (L.dash) {
        ctx.setLineDash(L.dash.map(function (v) { return v * s; }));
      }
      shapePath(ctx, x, y, w, h, (L.radius || 0) * s, L.shape);
      ctx.fill();
    }
    if (L.stroke) {
      ctx.strokeStyle = resolveColor(L.stroke);
      ctx.lineWidth = Math.max(0.6, (L.strokeWidth || 1) * s);
      shapePath(ctx, x, y, w, h, (L.radius || 0) * s, L.shape);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawText(ctx, L, env) {
    var s = env.s;
    var text = tokenize(pickText(L.text, env.lang), env.data);
    if (!text) return;
    var size = L.size * s;
    var weight = L.weight || 400;
    var tracking = (L.tracking || 0) * s;
    var lines = String(text).split("\n");
    var lh = (L.lineHeight || 1.18) * size;

    ctx.save();
    ctx.font = weight + " " + size + "px " + fontFamily(env.lang, L.font || "sans");
    ctx.fillStyle = resolveColor(L.color || "ink");
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.globalAlpha = L.alpha == null ? 1 : L.alpha;
    ctx.translate(L.x * s, L.y * s);
    if (L.rotate) ctx.rotate((L.rotate * Math.PI) / 180);

    for (var i = 0; i < lines.length; i++) {
      var line = L.upper ? lines[i].toUpperCase() : lines[i];
      drawTracked(ctx, line, 0, i * lh, tracking, L.align || "left");
    }
    ctx.restore();
  }

  function photoFilter(photo) {
    if (!photo) return "none";
    return photo.filter && photo.filter !== "" ? photo.filter : "none";
  }

  function drawPhoto(ctx, L, env) {
    var s = env.s;
    var x = L.x * s, y = L.y * s, w = L.w * s, h = L.h * s;
    var ph = env.photos ? env.photos[L.slot] : null;
    var supportsFilter = env.supportsFilter;

    ctx.save();
    shapePath(ctx, x, y, w, h, (L.radius || 0) * s, L.shape);
    ctx.clip();
    if (ph && ph.source) {
      ctx.save();
      if (supportsFilter) ctx.filter = photoFilter(ph);
      var offs = clampOffsets(ph, w, h);
      drawCover(ctx, { source: ph.source, zoom: ph.zoom, offX: offs.offX, offY: offs.offY }, x, y, w, h);
      ctx.restore();
    } else {
      /* 사진이 비어 있을 때의 자리 표시 */
      ctx.fillStyle = "rgba(27,77,155,0.05)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(27,77,155,0.16)";
      ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.setLineDash([8 * s, 7 * s]);
      ctx.strokeRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));
    }
    if (L.stroke && ph && ph.source) {
      ctx.strokeStyle = resolveColor(L.stroke);
      ctx.globalAlpha = L.strokeAlpha == null ? 1 : L.strokeAlpha;
      ctx.lineWidth = Math.max(0.7, (L.strokeWidth || 2) * s);
      shapePath(ctx, x, y, w, h, (L.radius || 0) * s, L.shape);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChips(ctx, L, env) {
    var s = env.s;
    var chip = (C.colorHunt || [])[L.slot] || { label: "", hex: "#999999" };
    var sq = 52 * s;
    var x = L.x * s, y = L.y * s;
    ctx.save();
    ctx.fillStyle = chip.hex;
    ctx.fillRect(x, y, sq, sq);
    ctx.strokeStyle = "rgba(33,30,27,0.14)";
    ctx.lineWidth = Math.max(0.6, 1 * s);
    ctx.strokeRect(x + 0.5, y + 0.5, sq - 1, sq - 1);

    ctx.fillStyle = resolveColor("ink");
    ctx.globalAlpha = 0.78;
    ctx.font = "400 " + 26 * s + "px " + fontFamily(env.lang, "sans");
    drawTracked(ctx, String(pickText(chip.label, env.lang)).toUpperCase(), x + sq + 20 * s, y + 26 * s, 5 * s, "left");
    ctx.globalAlpha = 0.45;
    ctx.font = "400 " + 21 * s + "px " + fontFamily(env.lang, "sans");
    drawTracked(ctx, String(chip.hex).toUpperCase(), x + sq + 20 * s, y + 52 * s, 2 * s, "left");
    ctx.restore();
  }

  /* 큰 글자(부/산) 획 안에 사진을 넣습니다.
     grid 모드: 글자 안에 사진을 바둑판으로 깔고 글자 모양으로 오려냅니다(기본).
     bands 모드: 글자를 가로 띠로 나눠 띠마다 다른 사진을 넣습니다. */
  function drawGlyph(ctx, L, env) {
    var s = env.s;
    var size = L.size * s;
    var font = (L.weight || 600) + " " + size + "px " + fontFamily(env.lang, L.font || "serif");

    ctx.save();
    ctx.font = font;
    var m = ctx.measureText(L.text);
    var ascent = m.actualBoundingBoxAscent || size * 0.78;
    var descent = m.actualBoundingBoxDescent || size * 0.12;
    var adv = m.width;

    var padD = (size / s) * 0.10;
    var bxD = L.cx - adv / s / 2 - padD;
    var bwD = adv / s + padD * 2;
    var topD = L.baseline - ascent / s - padD;
    var bhD = (ascent + descent) / s + padD * 2;

    /* 사진을 먼저 깔고, 글자 모양으로 한 번에 오려냅니다.
       source-in 을 칸마다 쓰면 앞서 그린 칸이 지워지므로 판을 둘로 나눕니다. */
    var px0 = Math.round(bxD * s), py0 = Math.round(topD * s);
    var pw = Math.max(1, Math.round((bxD + bwD) * s) - px0);
    var phn = Math.max(1, Math.round((topD + bhD) * s) - py0);

    var layer = mkCanvas(pw, phn);
    var g = layer.getContext("2d");
    var mask = mkCanvas(pw, phn);
    var mg = mask.getContext("2d");
    mg.font = font;
    mg.textAlign = "center";
    mg.textBaseline = "alphabetic";
    mg.fillStyle = "#000";
    mg.translate(-px0, -py0);
    mg.fillText(L.text, L.cx * s, L.baseline * s);

    var photos = env.photos || [];
    var grid = L.grid;
    var i, r, c;

    if (grid) {
      var cols = grid.cols || 2;
      var rows = grid.rows || 3;
      var gap = (grid.gap == null ? 10 : grid.gap) * s;
      var cw = pw / cols, chh = phn / rows;
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          var idx = grid.slots && grid.slots.length ? grid.slots[(r * cols + c) % grid.slots.length] : (r * cols + c);
          var ph1 = photos[idx % (photos.length || 1)];
          var cx = c * cw + gap / 2, cy = r * chh + gap / 2;
          var ww = cw - gap, hh = chh - gap;
          if (ph1 && ph1.source) {
            g.save();
            if (env.supportsFilter) g.filter = photoFilter(ph1);
            var offs1 = clampOffsets(ph1, ww, hh);
            drawCover(g, { source: ph1.source, zoom: ph1.zoom, offX: offs1.offX, offY: offs1.offY }, cx, cy, ww, hh);
            g.restore();
          } else {
            g.fillStyle = "rgba(27,77,155,0.32)";
            g.fillRect(cx, cy, ww, hh);
          }
        }
      }
    } else {
      var bands = L.bands || 3;
      var bandH = phn / bands;
      for (i = 0; i < bands; i++) {
        var by = Math.round(i * bandH);
        var bhh = Math.round((i + 1) * bandH) - by;
        var phB = photos[(L.slotStart || 0) + i];
        if (phB && phB.source) {
          g.save();
          if (env.supportsFilter) g.filter = photoFilter(phB);
          var offs2 = clampOffsets(phB, pw, bhh);
          drawCover(g, { source: phB.source, zoom: phB.zoom, offX: offs2.offX, offY: offs2.offY }, 0, by, pw, bhh);
          g.restore();
        } else {
          g.fillStyle = "rgba(27,77,155,0.32)";
          g.fillRect(0, by, pw, bhh);
        }
      }
    }

    g.globalCompositeOperation = "destination-in";
    g.drawImage(mask, 0, 0);
    mask.width = mask.height = 0;

    ctx.drawImage(layer, px0, py0);
    layer.width = layer.height = 0;

    /* 밝은 사진이어도 글자가 읽히도록 획 테두리를 덧그린다 */
    if (L.outline) {
      ctx.save();
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.strokeStyle = resolveColor(L.outline.color || "cobalt");
      ctx.globalAlpha = L.outline.alpha == null ? 1 : L.outline.alpha;
      ctx.lineWidth = Math.max(0.8, (L.outline.width || 4) * s);
      ctx.strokeText(L.text, L.cx * s, L.baseline * s);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStamp(ctx, L, env) {
    var s = env.s;
    var x = Math.round(L.x * s), y = Math.round(L.y * s);
    var w = Math.round(L.w * s), h = Math.round(L.h * s);
    var r = Math.max(2, (L.scallop || 30) * s);
    var c = mkCanvas(w, h);
    var g = c.getContext("2d");
    g.fillStyle = resolveColor(L.fill || "stampPaper");
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "destination-out";
    var step = Math.max(2, r * 2);
    var cx, cy;
    for (cx = r; cx <= w - r + 0.01; cx += step) {
      g.beginPath(); g.arc(cx, 0, r, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(cx, h, r, 0, Math.PI * 2); g.fill();
    }
    for (cy = r; cy <= h - r + 0.01; cy += step) {
      g.beginPath(); g.arc(0, cy, r, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(w, cy, r, 0, Math.PI * 2); g.fill();
    }
    ctx.save();
    ctx.shadowColor = "rgba(33,30,27,0.16)";
    ctx.shadowBlur = 16 * s;
    ctx.shadowOffsetY = 6 * s;
    ctx.drawImage(c, x, y);
    ctx.restore();
    c.width = c.height = 0;
  }

  function drawPostmark(ctx, L, env) {
    var s = env.s;
    var cx = L.cx * s, cy = L.cy * s, r = L.r * s;
    var col = resolveColor(L.color || "terracotta");
    var date = tokenize(L.date || "", env.data);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((L.rotate || 0) * Math.PI) / 180);
    ctx.globalAlpha = 0.82;
    ctx.strokeStyle = col;
    ctx.fillStyle = col;

    ctx.lineWidth = Math.max(1, 5 * s);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

    ctx.lineWidth = Math.max(0.8, 2.4 * s);
    ctx.setLineDash([7 * s, 9 * s]);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = "600 " + 34 * s + "px " + fontFamily(env.lang, "serif");
    ctx.textAlign = "center";
    ctx.fillText(date, 0, r * 0.10);
    ctx.font = "400 " + 22 * s + "px " + fontFamily(env.lang, "sans");
    ctx.globalAlpha = 0.7;
    drawTracked(ctx, "BUSAN", 0, r * 0.45, 6 * s, "center");

    /* 물결 소인선 */
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = Math.max(1, 4 * s);
    for (var k = 0; k < 3; k++) {
      ctx.beginPath();
      var yk = (k - 1) * 26 * s;
      for (var t = 0; t <= 1.0001; t += 0.05) {
        var px = r * 1.12 + t * r * 1.05;
        var py = yk + Math.sin(t * Math.PI * 4) * 9 * s;
        if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTexture(ctx, L, env) {
    var W = env.W, H = env.H;
    var rand = seeded(20261214);

    /* 종이 알갱이: 작은 타일을 만들어 반복 */
    var tile = mkCanvas(96, 96);
    var tg = tile.getContext("2d");
    var img = tg.createImageData(96, 96);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = 150 + rand() * 105;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.floor(rand() * 42);
    }
    tg.putImageData(img, 0, 0);

    ctx.save();
    ctx.globalAlpha = L.grain == null ? 0.05 : L.grain;
    ctx.globalCompositeOperation = "multiply";
    var pat = ctx.createPattern(tile, "repeat");
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    /* 얼룩 */
    ctx.save();
    var stains = L.stains || 0;
    for (var k = 0; k < stains; k++) {
      var sx = rand() * W, sy = rand() * H;
      var rad = (0.06 + rand() * 0.12) * W;
      var g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
      g.addColorStop(0, "rgba(200,90,50,0.07)");
      g.addColorStop(1, "rgba(200,90,50,0)");
      ctx.fillStyle = g;
      ctx.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
    }
    ctx.restore();

    if (L.vignette) {
      var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, "rgba(60,45,30,0)");
      vg.addColorStop(1, "rgba(60,45,30," + L.vignette + ")");
      ctx.save();
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawImageLayer(ctx, L, env) {
    var src = env.assets && env.assets[L.src];
    if (!src) return;
    var s = env.s;
    ctx.save();
    ctx.globalAlpha = L.alpha == null ? 1 : L.alpha;
    var w = L.w * s, h = L.h * s;
    var iw = src.width || 1, ih = src.height || 1;
    var sc = L.fit === "contain" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
    ctx.drawImage(src, L.x * s + (w - iw * sc) / 2, L.y * s + (h - ih * sc) / 2, iw * sc, ih * sc);
    ctx.restore();
  }

  /* --------------------------------------------------------------- main */
  var Renderer = {
    /* 캔버스 한 장에 템플릿 하나를 그립니다.
       opts: { template, photos[6], data, lang, assets } */
    render: function (canvas, opts) {
      var tpl = opts.template;
      var lang = opts.lang || C.locale.default;
      var s = canvas.width / C.poster.width;

      var ctx = canvas.getContext("2d");
      var probe = canvas.getContext("2d");
      var env = {
        s: s,
        W: canvas.width,
        H: canvas.height,
        lang: lang,
        data: opts.data || {},
        photos: opts.photos || [],
        assets: opts.assets || {},
        supportsFilter: typeof probe.filter === "string" || "filter" in probe
      };

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = resolveColor(tpl.bg || "ivory");
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (var i = 0; i < tpl.layers.length; i++) {
        var L = tpl.layers[i];
        switch (L.type) {
          case "rect": drawRect(ctx, L, env); break;
          case "text": drawText(ctx, L, env); break;
          case "photo": drawPhoto(ctx, L, env); break;
          case "chips": drawChips(ctx, L, env); break;
          case "glyph": drawGlyph(ctx, L, env); break;
          case "stamp": drawStamp(ctx, L, env); break;
          case "postmark": drawPostmark(ctx, L, env); break;
          case "texture": drawTexture(ctx, L, env); break;
          case "image": drawImageLayer(ctx, L, env); break;
          default: break;
        }
      }
      ctx.restore();
      return canvas;
    },

    /* 저장 해상도 계산 — 기기 한도를 넘으면 안전하게 줄입니다. */
    exportSize: function () {
      var w = C.poster.width, h = C.poster.height;
      var mp = (w * h) / 1e6;
      var max = C.poster.maxExportMegapixels || 16;
      if (mp <= max) return { w: w, h: h, clamped: false };
      var k = Math.sqrt(max / mp);
      var nw = Math.floor((w * k) / 2) * 2;
      var nh = Math.floor((h * k) / 2) * 2;
      return { w: nw, h: nh, clamped: true };
    },

    /* 포스터에 쓰이는 글자를 미리 로딩 (document.fonts.ready 보완) */
    loadFonts: function (lang, samples) {
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      var fams = C.fonts[lang] || C.fonts[C.locale.default];
      var jobs = [];
      ["serif", "sans"].forEach(function (kind) {
        var stack = fams[kind];
        ["600 120px", "400 40px"].forEach(function (spec) {
          (samples || ["부산 測試 Aa 0123"]).forEach(function (txt) {
            jobs.push(document.fonts.load(spec + " " + stack, txt).catch(function () {}));
          });
        });
      });
      return Promise.all(jobs).catch(function () {});
    },

    /* 템플릿이 필요로 하는 슬롯 수 */
    slotCount: function (tpl) {
      return tpl.slotCount || 6;
    },

    /* 포스터에 그려질 모든 문자열(폰트 프리로드용) */
    collectStrings: function (tpl, data, lang) {
      var out = [];
      (tpl.layers || []).forEach(function (L) {
        if (L.type === "text") out.push(tokenize(pickText(L.text, lang), data));
        if (L.type === "postmark") out.push(tokenize(L.date || "", data));
        if (L.type === "glyph") out.push(L.text);
      });
      return out.filter(Boolean);
    },

    clampOffsets: clampOffsets
  };

  window.TS_RENDERER = Renderer;
})();

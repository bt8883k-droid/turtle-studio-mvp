/* ==========================================================================
   TURTLE STUDIO MVP v0.1 — photos.js
   --------------------------------------------------------------------------
   사진은 이 파일 안에서만 다뤄집니다. 파일은 네트워크로 나가지 않습니다.
   - 브라우저 안에서 디코딩 (createImageBitmap → 실패 시 <img>)
   - 긴 변 기준 축소 (메모리 보호)
   - 기본 색감 보정값 계산 (밝기/대비/채도)
   ========================================================================== */

(function () {
  "use strict";

  var C = window.TS_CONFIG;

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  /* 밝기/대비/채도 분석 — 작은 샘플에서 계산 */
  function analyze(img) {
    var n = 40;
    var c = makeCanvas(n, n);
    var g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, n, n);
    var d;
    try {
      d = g.getImageData(0, 0, n, n).data;
    } catch (e) {
      return null;
    }
    var lum = [];
    var satSum = 0;
    for (var i = 0; i < d.length; i += 4) {
      var r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255;
      lum.push(0.2126 * r + 0.7152 * gg + 0.0722 * b);
      var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      satSum += mx === 0 ? 0 : (mx - mn) / mx;
    }
    lum.sort(function (a, b) { return a - b; });
    var mean = lum.reduce(function (a, b) { return a + b; }, 0) / lum.length;
    var p2 = lum[Math.floor(lum.length * 0.02)];
    var p98 = lum[Math.floor(lum.length * 0.98)];
    return { mean: mean, lo: p2, hi: p98, sat: satSum / (lum.length) };
  }

  /* 보정값 → CSS filter 문자열. strength 0~2 */
  function filterString(m, strength) {
    if (!m) return "none";
    var k = clamp(strength == null ? 1 : strength, 0, 2);
    /* 어두우면 밝게, 밝으면 살짝 눌러준다 */
    var bright = 1 + (0.52 - m.mean) * 0.55 * k;
    /* 계조가 좁으면 대비를 올린다 (역광 사진은 계조가 넓어 그대로) */
    var range = Math.max(0.05, m.hi - m.lo);
    var contrast = 1 + (0.78 - range) * 0.45 * k;
    var saturate = 1 + (1.09 - 1) * k + Math.max(0, 0.26 - m.sat) * 0.30 * k;

    bright = clamp(bright, 0.90, 1.24);
    contrast = clamp(contrast, 0.97, 1.26);
    saturate = clamp(saturate, 1.0, 1.22);

    return (
      "brightness(" + bright.toFixed(3) + ") " +
      "contrast(" + contrast.toFixed(3) + ") " +
      "saturate(" + saturate.toFixed(3) + ")"
    );
  }

  function decodeImage(file) {
    /* 1순위: createImageBitmap (orientation 자동 반영) */
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () {
        return decodeViaImg(file);
      });
    }
    return decodeViaImg(file);
  }

  function decodeViaImg(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        res(img);
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        rej(new Error("decode"));
      };
      img.src = url;
    });
  }

  var Photos = {
    /* 파일 → 사진 객체 */
    load: function (file) {
      var maxMB = C.photo.maxFileMB || 40;
      if (!file.type || file.type.indexOf("image/") !== 0) {
        return Promise.reject(new Error("notImage"));
      }
      if (file.size > maxMB * 1024 * 1024) {
        return Promise.reject(new Error("tooBig"));
      }
      return decodeImage(file).then(function (img) {
        var iw = img.width || img.naturalWidth;
        var ih = img.height || img.naturalHeight;
        var maxEdge = C.photo.maxSourceEdge || 2000;
        var k = Math.min(1, maxEdge / Math.max(iw, ih));
        var dw = Math.round(iw * k);
        var dh = Math.round(ih * k);

        var canvas = makeCanvas(dw, dh);
        var g = canvas.getContext("2d");
        g.imageSmoothingQuality = "high";
        g.drawImage(img, 0, 0, dw, dh);

        var metrics = analyze(canvas);
        var autoFilter = filterString(metrics, C.photo.filterStrength);

        /* 슬롯 목록용 썸네일 */
        var tScale = Math.min(1, 220 / Math.max(dw, dh));
        var thumb = makeCanvas(dw * tScale, dh * tScale);
        thumb.getContext("2d").drawImage(canvas, 0, 0, thumb.width, thumb.height);

        return {
          source: canvas,
          thumb: thumb.toDataURL("image/jpeg", 0.72),
          width: dw,
          height: dh,
          name: file.name || "",
          zoom: 1,
          offX: 0,
          offY: 0,
          metrics: metrics,
          autoFilter: autoFilter,
          filter: autoFilter
        };
      });
    },

    refreshFilter: function (photo, on) {
      if (!photo) return photo;
      photo.filter = on ? photo.autoFilter : "none";
      return photo;
    },

    filterString: filterString
  };

  window.TS_PHOTOS = Photos;
})();

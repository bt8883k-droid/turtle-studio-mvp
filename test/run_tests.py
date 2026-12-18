#!/usr/bin/env python3
"""TURTLE STUDIO MVP v0.1 — 자동 검수(Phase 2).

실제 Chromium(Playwright)을 모바일 뷰포트 390x844 로 띄워
전체 흐름을 사람처럼 조작하고 결과를 기록합니다.

  python3 test/run_tests.py [--url http://127.0.0.1:8712/index.html]

산출물
  test/output/report.json      기계 판독용 결과
  test/output/report.md        사람이 읽는 결과
  test/output/export_*.png     실제 저장된 PNG
  previews/*.png               사용자에게 보여줄 모바일 화면
"""
import argparse
import base64
import json
import os
import re
import statistics
import sys
import time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "output")
PREVIEWS = os.path.join(ROOT, "previews")
FIX = os.path.join(HERE, "fixtures")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PREVIEWS, exist_ok=True)

VIEW = {"width": 390, "height": 844}
results = []
notes = []


def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": str(detail)})
    print(("  [PASS] " if ok else "  [FAIL] ") + name + ((" — " + str(detail)) if detail else ""))
    return ok


def note(text):
    notes.append(text)
    print("  [note] " + text)


def png_size(path):
    import struct
    with open(path, "rb") as f:
        head = f.read(33)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    w, h = struct.unpack(">II", head[16:24])
    return w, h


def img_diff(a_path, b_path, size=(600, 848)):
    """두 이미지를 같은 크기로 줄여 평균 절대 오차(0~255)를 계산."""
    from PIL import Image, ImageChops
    a = Image.open(a_path).convert("RGB").resize(size, Image.LANCZOS)
    b = Image.open(b_path).convert("RGB").resize(size, Image.LANCZOS)
    diff = ImageChops.difference(a, b)
    hist = diff.convert("L").histogram()
    total = sum(i * n for i, n in enumerate(hist))
    px = sum(hist)
    return total / px


def upload_photo(page, slot, path, adjust=False):
    page.click(f'.slot[data-slot="{slot}"]')
    page.wait_for_timeout(260)
    sel = '[data-sheet-act="album"]' if page.query_selector('[data-sheet-act="album"]') \
        else '[data-sheet-act="replacePhoto"]'
    with page.expect_file_chooser() as fc:
        page.click(sel)
    fc.value.set_files(path)
    page.wait_for_selector("#edCanvas", timeout=25000)
    page.wait_for_timeout(450)          # decode + downscale + editor open
    if adjust:
        box = page.query_selector("#edCanvas").bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] / 2 - 40, box["y"] + box["height"] / 2 - 24, steps=8)
        page.mouse.up()
        page.click('[data-ed="in"]')
        page.wait_for_timeout(120)
    page.click('[data-ed="apply"]')
    page.wait_for_timeout(420)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8712/index.html")
    args = ap.parse_args()

    requests_seen = []
    console_errors = []

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        ctx = browser.new_context(
            viewport=VIEW,
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True,
            accept_downloads=True,
            locale="zh-TW",
        )
        page = ctx.new_page()
        page.on("request", lambda r: requests_seen.append({"url": r.url, "method": r.method,
                                                           "type": r.resource_type}))
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: console_errors.append("pageerror: " + str(e)))

        t0 = time.time()
        page.goto(args.url)
        page.wait_for_timeout(2600)
        boot_ms = int((time.time() - t0) * 1000)

        # ---------------------------------------------------------- 1. 첫 화면
        check("앱 부팅", page.evaluate("typeof TS_APP === 'object'"), "")
        check("콘솔 오류 없음", len(console_errors) == 0, console_errors[:3])
        check("기본 언어 = 繁體中文", page.evaluate("document.documentElement.lang") == "zh-Hant",
              page.evaluate("document.documentElement.lang"))
        hero = page.inner_text("h1.hero")
        check("중문 카피 표시", "隨手拍" in hero, hero.replace("\n", " / "))
        check("완성 예시 3종 렌더", page.eval_on_selector_all(
            ".exrow canvas", "els=>els.filter(c=>c.width>0).length") == 3)

        # 예시 캔버스가 실제로 그려졌는지(빈 캔버스 아님)
        painted = page.evaluate("""() => {
            const c = document.querySelector('.exrow canvas');
            const g = c.getContext('2d');
            const d = g.getImageData(0, 0, c.width, c.height).data;
            let varied = 0;
            for (let i = 4; i < d.length; i += 4 * 97) if (Math.abs(d[i] - d[i-4]) > 6) varied++;
            return varied;
        }""")
        check("예시 캔버스에 그림 존재", painted > 40, f"변화 픽셀 {painted}")
        page.screenshot(path=os.path.join(PREVIEWS, "01-landing-zh.png"), full_page=True)

        # 한국어 전환
        page.click("#btnLang")
        page.wait_for_timeout(900)
        hero_ko = page.inner_text("h1.hero")
        check("한국어 즉시 전환", "대충 찍어도" in hero_ko, hero_ko.replace("\n", " / "))
        page.screenshot(path=os.path.join(PREVIEWS, "02-landing-ko.png"), full_page=True)
        page.click("#btnLang")
        page.wait_for_timeout(900)

        # 폰트 확인
        fonts = page.evaluate("""() => ({
            tc: document.fonts.check('600 40px "Noto Serif TC"', '隨手拍，也能成為藝術。'),
            kr: document.fonts.check('600 40px "Noto Serif KR"', '대충 찍어도 작품이 됩니다'),
            sansTc: document.fonts.check('400 20px "Noto Sans TC"', '選擇版型'),
            sansKr: document.fonts.check('400 20px "Noto Sans KR"', '템플릿 선택')
        })""")
        check("번체·한글 웹폰트 실제 로드", all(fonts.values()), fonts)

        # ---------------------------------------------------------- 2. 흐름
        page.click('[data-act="start"]')
        page.wait_for_timeout(900)
        check("템플릿 화면 진입", page.query_selector(".tpllist") is not None)
        check("템플릿 미리보기 3종", page.eval_on_selector_all(
            ".tpl__canvas", "els=>els.filter(c=>c.width>0).length") == 3)
        page.screenshot(path=os.path.join(PREVIEWS, "03-templates.png"), full_page=True)

        page.click('.tpl[data-tpl="B"]')
        page.wait_for_timeout(500)
        page.click('[data-act="toGuide"]')
        page.wait_for_timeout(700)
        check("촬영 가이드 6칸", page.eval_on_selector_all(".hunt__cell", "els=>els.length") == 6)
        chips = page.eval_on_selector_all(".hunt__cell .hunt__prompt", "els=>els.map(e=>e.textContent)")
        check("색상 안내 문구", "紅" in " ".join(chips) or "紅色的畫面" in " ".join(chips), chips[:2])
        page.screenshot(path=os.path.join(PREVIEWS, "04-colour-hunt.png"), full_page=True)

        page.click('[data-act="toUpload"]')
        page.wait_for_timeout(700)
        check("사진 슬롯 6칸", page.eval_on_selector_all(".slot", "els=>els.length") == 6)
        page.screenshot(path=os.path.join(PREVIEWS, "05-photos-empty.png"), full_page=True)

        # 사진 6장 등록 (가로/세로/역광/기울어진/고해상도/색상)
        fixtures = ["01_landscape.jpg", "02_portrait.jpg", "03_backlit.jpg",
                    "04_tilted.jpg", "05_hires.jpg", "06_market.jpg"]
        up_t0 = time.time()
        for i, f in enumerate(fixtures):
            upload_photo(page, i, os.path.join(FIX, f), adjust=(i == 0))
        upload_ms = int((time.time() - up_t0) * 1000)
        note(f"사진 6장 등록(디코딩·축소·편집·적용 포함) 총 {upload_ms}ms / 장당 {upload_ms//6}ms")

        check("진행률 6/6", page.inner_text(".prog__num").strip() == "6/6",
              page.inner_text(".prog__num").strip())
        state_ok = page.evaluate("TS_APP.state.photos.filter(p=>p&&p.source).length")
        check("사진 6장 모두 보관", state_ok == 6, f"{state_ok}/6")
        page.screenshot(path=os.path.join(PREVIEWS, "06-photos-filled.png"), full_page=True)

        # 교체 / 삭제
        upload_photo(page, 2, os.path.join(FIX, "06_market.jpg"))
        check("사진 교체", page.evaluate("TS_APP.state.photos[2] && TS_APP.state.photos[2].name") !=
              "02_portrait.jpg", page.evaluate("TS_APP.state.photos[2].name"))

        page.click('.slot[data-slot="3"]')
        page.wait_for_timeout(260)
        page.click('[data-sheet-act="removePhoto"]')
        page.wait_for_timeout(400)
        check("사진 삭제", page.evaluate("TS_APP.state.photos[3] === null"), "")
        check("삭제 후 진행률 5/6", page.inner_text(".prog__num").strip() == "5/6",
              page.inner_text(".prog__num").strip())
        upload_photo(page, 3, os.path.join(FIX, "04_tilted.jpg"))
        check("삭제한 칸 재등록", page.evaluate("!!TS_APP.state.photos[3]"))

        # ---------------------------------------------------------- 3. 미리보기
        page.click('[data-act="toPreview"]')
        page.wait_for_timeout(1200)
        check("미리보기 진입", page.query_selector(".poster__canvas") is not None)
        sig_a = page.evaluate("""() => {
            const c = document.querySelector('.poster__canvas');
            return c.toDataURL('image/jpeg', 0.6).length;
        }""")
        check("미리보기 캔버스 렌더", sig_a > 5000, f"dataURL {sig_a}B")
        page.screenshot(path=os.path.join(PREVIEWS, "07-preview-B.png"), full_page=True)

        # 템플릿 즉시 전환 — 사진 유지
        shots = {}
        for tid in ["A", "B", "C"]:
            page.click(f'.cmp[data-tpl="{tid}"]')
            page.wait_for_timeout(700)
            url = page.evaluate("""() => document.querySelector('.poster__canvas').toDataURL('image/jpeg', 0.5)""")
            shots[tid] = url
            path = os.path.join(OUT, f"preview_{tid}.jpg")
            with open(path, "wb") as fh:
                fh.write(base64.b64decode(url.split(",")[1]))
            page.screenshot(path=os.path.join(PREVIEWS, f"08-preview-{tid}.png"), full_page=True)
        check("사진 유지한 채 A/B/C 전환", page.evaluate("TS_APP.state.photos.filter(Boolean).length") == 6,
              page.evaluate("TS_APP.state.templateId"))

        diffs = {}
        keys = ["A", "B", "C"]
        for i in range(3):
            for j in range(i + 1, 3):
                d = img_diff(os.path.join(OUT, f"preview_{keys[i]}.jpg"),
                             os.path.join(OUT, f"preview_{keys[j]}.jpg"), (500, 707))
                diffs[f"{keys[i]}-{keys[j]}"] = round(d, 2)
        check("세 디자인이 서로 다름", all(v > 6 for v in diffs.values()), diffs)

        # 부산 마스킹 확인: 사진이 글자 모양 안에만 들어갔는지
        page.click('.cmp[data-tpl="B"]')
        page.wait_for_timeout(700)
        mask_test = page.evaluate("""() => {
            const W = 1240, H = 1754;
            function render(photos) {
                const c = document.createElement('canvas'); c.width = W; c.height = H;
                TS_RENDERER.render(c, {template: TS_TEMPLATE_MAP.B, photos: photos,
                    data: {dateRange: '2026.12.14 — 17', dateStart: '2026.12.14',
                           signature: 'TURTLE STUDIO', brand: 'TURTLE STUDIO'}, lang: 'ko'});
                return c.getContext('2d').getImageData(0, 0, W, H).data;
            }
            const withPhotos = render(TS_APP.state.photos);
            const without = render([null,null,null,null,null,null]);
            const s = W / 2480;
            function diffIn(x0, y0, x1, y1) {
                let sum = 0, n = 0;
                for (let y = Math.round(y0*s); y < Math.round(y1*s); y += 2) {
                    for (let x = Math.round(x0*s); x < Math.round(x1*s); x += 2) {
                        const i = (y * W + x) * 4;
                        sum += Math.abs(withPhotos[i] - without[i]) + Math.abs(withPhotos[i+1] - without[i+1]) + Math.abs(withPhotos[i+2] - without[i+2]);
                        n += 3;
                    }
                }
                return n ? sum / n : 0;
            }
            return {
                glyph: diffIn(650, 560, 1830, 1640),   // 부 글자 영역
                glyph2: diffIn(650, 1780, 1830, 2870),  // 산 글자 영역
                outside: diffIn(200, 560, 560, 1000)    // 판 여백(글자 밖)
            };
        }""")
        check("부산 글자 안이 사용자 사진으로 채워짐",
              mask_test["glyph"] > 8 and mask_test["glyph2"] > 8,
              {k: round(v, 2) for k, v in mask_test.items()})
        check("글자 밖 여백은 사진 영향 없음", mask_test["outside"] < 1.0, round(mask_test["outside"], 3))

        # 날짜 수정
        page.click('.cmp[data-tpl="A"]')
        page.wait_for_timeout(600)
        before = page.evaluate("document.querySelector('.poster__canvas').toDataURL('image/jpeg',0.4)")
        page.fill("#dateStart", "2027-01-05")
        page.dispatch_event("#dateStart", "change")
        page.wait_for_timeout(500)
        page.fill("#dateEnd", "2027-01-09")
        page.dispatch_event("#dateEnd", "change")
        page.wait_for_timeout(700)
        after = page.evaluate("document.querySelector('.poster__canvas').toDataURL('image/jpeg',0.4)")
        check("여행 날짜 수정 반영", before != after, "")

        # 자동 색감 토글 — 실제로 그림이 바뀌는지
        auto_before = page.evaluate("document.querySelector('.poster__canvas').toDataURL('image/jpeg',0.4)")
        page.click('[data-act="toggleAuto"]')
        page.wait_for_timeout(800)
        auto_off = page.evaluate("document.querySelector('.poster__canvas').toDataURL('image/jpeg',0.4)")
        check("자동 색감 토글", page.evaluate("TS_APP.state.autoCorrect") is False)
        check("색감 보정이 실제 그림에 반영", auto_before != auto_off, "")
        page.click('[data-act="toggleAuto"]')
        page.wait_for_timeout(800)
        auto_on = page.evaluate("document.querySelector('.poster__canvas').toDataURL('image/jpeg',0.4)")
        check("보정 되돌리기", auto_on == auto_before, "")

        # ---------------------------------------------------------- 4. 저장
        exp_t0 = time.time()
        with page.expect_download() as dl:
            page.click('[data-act="export"]')
        download = dl.value
        exp_path = os.path.join(OUT, "export_A.png")
        download.save_as(exp_path)
        exp_ms = int((time.time() - exp_t0) * 1000)
        page.wait_for_timeout(900)

        size = png_size(exp_path)
        check("PNG 저장 성공", size is not None, size)
        check("저장 해상도 2480×3508", size == (2480, 3508), size)
        check("저장 파일 크기", os.path.getsize(exp_path) > 200_000, f"{os.path.getsize(exp_path)//1024}KB")
        from PIL import Image as _Img
        dpi_info = _Img.open(exp_path).info.get("dpi")
        check("PNG 에 300DPI 메타데이터", bool(dpi_info) and abs(dpi_info[0] - 300) < 1, dpi_info)
        note(f"PNG 1장 생성 {exp_ms}ms (2480×3508, {os.path.getsize(exp_path)//1024}KB)")
        check("저장 화면 실제 해상도 표시", "2480" in page.inner_text(".res"), page.inner_text(".res"))
        page.screenshot(path=os.path.join(PREVIEWS, "09-saved.png"), full_page=True)

        # 캔버스 오염(tainted) 여부 — toDataURL 이 성공해야 함
        tainted = page.evaluate("""() => {
            try {
                const c = document.createElement('canvas'); c.width = 2480; c.height = 3508;
                TS_RENDERER.render(c, {template: TS_TEMPLATE_MAP.A, photos: TS_APP.state.photos,
                    data: {dateRange:'x', dateStart:'x', signature:'TURTLE STUDIO', brand:'TURTLE STUDIO'},
                    lang: 'ko'});
                c.toDataURL('image/png');
                return false;
            } catch (e) { return String(e); }
        }""")
        check("캔버스 오염 없음(toDataURL 성공)", tainted is False, tainted)

        # 미리보기 vs 저장본 일치
        page.evaluate("TS_APP.go('preview')")
        page.wait_for_timeout(1000)
        dom_preview = page.evaluate("""() => {
            const c = document.querySelector('.poster__canvas');
            return c.toDataURL('image/png');
        }""")
        prev_path = os.path.join(OUT, "dom_preview.png")
        with open(prev_path, "wb") as fh:
            fh.write(base64.b64decode(dom_preview.split(",")[1]))
        d = img_diff(prev_path, exp_path)
        check("미리보기와 저장본 일치(평균오차<3)", d < 3.0, f"평균 절대오차 {d:.2f}/255")

        # ---------------------------------------------------------- 5. 출력 의향
        page.evaluate("TS_APP.go('save')")
        page.wait_for_timeout(500)
        page.click('[data-act="goIntent"]')
        page.wait_for_timeout(700)
        price_text = page.inner_text(".prices")
        check("출력 의향 가격 표시", "9,900" in price_text and "15,000" in price_text,
              price_text.replace("\n", " ")[:60])
        check("테스트 가격 고지", "測試價格" in page.inner_text(".note--warn"), page.inner_text(".note--warn"))
        page.screenshot(path=os.path.join(PREVIEWS, "10-intent.png"), full_page=True)

        page.click('.price[data-item="a4"]')
        page.wait_for_timeout(700)
        check("의향 선택 후 확인 화면", "已記錄" in page.inner_text(".title"), page.inner_text(".title"))
        page.screenshot(path=os.path.join(PREVIEWS, "11-thanks.png"), full_page=True)

        recs = page.evaluate("TS_APP.records()")
        intents = [r for r in recs if r["kind"] == "intent"]
        kinds = sorted({r["kind"] for r in recs})
        check("출력 의향 로컬 기록", len(intents) == 1 and intents[0]["amount"] == 9900, intents)
        check("기록에 테스트 가격 표시", bool(intents) and intents[0].get("testPrice") is True, "")
        check("실증 이벤트 기록(완성·전환·저장)", {"complete", "switch", "export"}.issubset(set(kinds)), kinds)

        # 진행자 화면
        page.evaluate("TS_APP.go('operator')")
        page.wait_for_timeout(600)
        kpi = page.eval_on_selector_all(".kpi b", "els=>els.map(e=>e.textContent)")
        check("진행자 KPI 요약", len(kpi) == 4 and all(int(x) >= 1 for x in kpi), kpi)
        page.screenshot(path=os.path.join(PREVIEWS, "12-operator.png"), full_page=True)
        with page.expect_download() as dl2:
            page.click('[data-act="csv"]')
        csv_path = os.path.join(OUT, "print-intents.csv")
        dl2.value.save_as(csv_path)
        csv_text = open(csv_path, encoding="utf-8-sig").read()
        check("CSV 내보내기", "amount_krw" in csv_text and "9900" in csv_text, csv_text.splitlines()[:2])

        # ---------------------------------------------------------- 6. 외부 전송
        posts = [r for r in requests_seen if r["method"] not in ("GET", "HEAD")]
        external = [r for r in requests_seen if not r["url"].startswith(("http://127.0.0.1", "http://localhost", "data:", "blob:"))]
        check("사진 처리 중 외부 서버 요청 0건", len(external) == 0, external[:4])
        check("업로드(POST/PUT) 요청 0건", len(posts) == 0, [p["url"] for p in posts][:3])
        font_reqs = [r for r in requests_seen if r["url"].endswith(".woff2")]
        local_fonts = [r for r in font_reqs if r["url"].startswith("http://127.0.0.1")]
        check("폰트도 로컬에서만 로드", len(font_reqs) == len(local_fonts), f"{len(font_reqs)}개 요청")
        note(f"폰트 요청 {len(font_reqs)}개(전체 464장 중 필요한 조각만) / 전체 요청 {len(requests_seen)}건")

        heap = page.evaluate("performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null")
        if heap:
            note(f"JS 힙 사용량 {heap}MB (사진 6장 + 2480x3508 저장 1회 후)")
        check("메모리 사용량 300MB 이하", heap is None or heap < 300, f"{heap}MB")

        # ---------------------------------------------------------- 7. 레이아웃
        overflow = []
        for screen, act in [("landing", None), ("templates", '[data-act="start"]'),
                            ("photos", '[data-act="toUpload"]')]:
            if act:
                page.evaluate(f"document.querySelector('{act}') && document.querySelector('{act}').click()")
                page.wait_for_timeout(600)
            info = page.evaluate("""() => {
                const vw = window.innerWidth;
                const bad = [];
                document.querySelectorAll('main button, main input, main h1, main p, .bar button').forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.width === 0) return;
                    if (r.right > vw + 1 || r.left < -1) bad.push(el.className + ' ' + Math.round(r.right) + '>' + vw);
                    if (r.height < 34 && el.tagName === 'BUTTON' && !el.closest('.exrow')) bad.push('small tap ' + el.className + ' ' + Math.round(r.height));
                });
                return {scroll: document.documentElement.scrollWidth, vw: vw, bad: bad.slice(0, 5)};
            }""")
            if info["scroll"] > info["vw"] + 1 or info["bad"]:
                overflow.append((screen, info))
        check("390×844 에서 가로 넘침·버튼 잘림 없음", len(overflow) == 0, overflow)

        # 작은 화면(360×740) 추가 확인
        page.set_viewport_size({"width": 360, "height": 740})
        page.wait_for_timeout(600)
        small = page.evaluate("""() => ({s: document.documentElement.scrollWidth, vw: window.innerWidth})""")
        check("360px 폭에서도 가로 넘침 없음", small["s"] <= small["vw"] + 1, small)
        page.set_viewport_size(VIEW)
        page.wait_for_timeout(400)

        # 메모리: 템플릿 20회 전환 후에도 캔버스가 늘지 않는지
        page.evaluate("TS_APP.go('preview')")
        page.wait_for_timeout(800)
        for i in range(20):
            page.evaluate(f"document.querySelectorAll('.cmp')[{i % 3}].click()")
        page.wait_for_timeout(900)
        canvases = page.evaluate("document.querySelectorAll('canvas').length")
        check("템플릿 20회 전환 후 캔버스 수 정상", canvases <= 8, f"{canvases}개")

        # ---------------------------------------------------------- 마무리
        total_s = int(time.time() - t0)
        browser.close()

    # 결과 저장
    passed = sum(1 for r in results if r["ok"])
    report = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "url": args.url,
        "viewport": VIEW,
        "bootMs": boot_ms,
        "passed": passed,
        "total": len(results),
        "results": results,
        "notes": notes,
        "consoleErrors": console_errors,
        "durationSec": total_s,
    }
    with open(os.path.join(OUT, "report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    lines = ["# TURTLE STUDIO MVP v0.1 — 자동 검수 결과", "",
             f"- 일시: {report['generatedAt']}",
             f"- 뷰포트: {VIEW['width']}×{VIEW['height']} (모바일 에뮬레이션, DPR 2)",
             f"- 결과: **{passed}/{len(results)} 통과**",
             f"- 소요: {total_s}초", "", "## 항목", ""]
    for r in results:
        lines.append(f"- {'✅' if r['ok'] else '❌'} {r['name']}" + (f" — `{r['detail']}`" if r["detail"] else ""))
    if notes:
        lines += ["", "## 측정값", ""] + [f"- {n}" for n in notes]
    if console_errors:
        lines += ["", "## 콘솔 오류", ""] + [f"- {e}" for e in console_errors[:10]]
    with open(os.path.join(OUT, "report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"\n{passed}/{len(results)} 통과 — test/output/report.md")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())

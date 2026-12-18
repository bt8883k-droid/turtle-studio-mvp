#!/usr/bin/env python3
"""포스터 3종을 실제 저장 해상도(2480×3508)로 렌더해 previews/ 에 남깁니다.

  python3 test/make_posters.py [--url http://127.0.0.1:8712/index.html] [--lang ko|zh]
"""
import argparse
import base64
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PREVIEWS = os.path.join(ROOT, "previews")
FIXTURES = [f"test/fixtures/{n}" for n in
            ["01_landscape.jpg", "02_portrait.jpg", "03_backlit.jpg",
             "04_tilted.jpg", "05_hires.jpg", "06_market.jpg"]]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8712/index.html")
    ap.add_argument("--lang", default="ko")
    args = ap.parse_args()
    os.makedirs(PREVIEWS, exist_ok=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page = ctx.new_page()
        page.goto(args.url)
        page.wait_for_timeout(2200)

        for tid in ["A", "B", "C"]:
            data = page.evaluate(
                """async ([tid, fixtures, lang]) => {
                    await document.fonts.ready;
                    const photos = await Promise.all(fixtures.map(s => new Promise(res => {
                        const im = new Image();
                        im.onload = () => res({source: im, zoom: 1, offX: 0, offY: 0, filter: 'none'});
                        im.onerror = () => res(null);
                        im.src = s;
                    })));
                    await TS_RENDERER.loadFonts(lang, ['부산 測試 2026']);
                    const c = document.createElement('canvas');
                    c.width = TS_CONFIG.poster.width;
                    c.height = TS_CONFIG.poster.height;
                    TS_RENDERER.render(c, {
                        template: TS_TEMPLATE_MAP[tid], photos: photos,
                        data: {dateRange: '2026.12.14 — 17', dateStart: '2026.12.14', year: '2026',
                               signature: TS_CONFIG.brand.signature, brand: TS_CONFIG.brand.name},
                        lang: lang
                    });
                    return c.toDataURL('image/png');
                }""",
                [tid, FIXTURES, args.lang],
            )
            out = os.path.join(PREVIEWS, f"poster-{tid}.png")
            with open(out, "wb") as fh:
                fh.write(base64.b64decode(data.split(",")[1]))
            print(out, round(os.path.getsize(out) / 1024), "KB")

        browser.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())

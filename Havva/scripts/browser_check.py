"""Optional browser QA. pip install playwright==1.58.0 first.

Uses an installed Chrome, or Playwright Chromium when CHROME_PATH is empty.
Screenshots and report go outside the source tree by default.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(os.environ.get("QA_OUTPUT", "/private/tmp/havva-qa"))
OUT.mkdir(parents=True, exist_ok=True)
URL = os.environ.get("QA_URL", "http://127.0.0.1:5000")


def check():
    report = {"errors": [], "failed_requests": [], "screens": [], "checks": []}
    with sync_playwright() as playwright:
        chrome = os.environ.get("CHROME_PATH", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
        browser = playwright.chromium.launch(headless=True, executable_path=chrome or None,
                    args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        page.on("pageerror", lambda error: report["errors"].append(str(error)))
        page.on("console", lambda msg: report["errors"].append(msg.text) if msg.type == "error" else None)
        page.on("requestfailed", lambda req: report["failed_requests"].append(req.url))
        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector("body.scene-ready", timeout=30000)
        page.wait_for_timeout(2400)
        assert page.locator("canvas").count() == 1
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=str(OUT / "desktop-hero.png"))
        report["screens"].append("desktop-hero.png")
        # Pausing keeps ambient rendering idle while scroll-driven changes still work.
        page.get_by_role("button", name="Pause ambient motion").click()
        for index, name in enumerate(["about", "interlude", "journey", "work", "contact"], start=1):
            page.evaluate("id => {document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,document.getElementById(id).offsetTop)}", name)
            page.wait_for_timeout(700)
            assert page.locator("#state-number").inner_text() == str(index + 1).zfill(2)
            page.screenshot(path=str(OUT / f"desktop-{name}.png"))
            report["screens"].append(f"desktop-{name}.png")
        page.locator(".project-info").click()
        assert page.locator("dialog").evaluate("el=>el.open")
        page.keyboard.press("Escape")
        assert not page.locator("dialog").evaluate("el=>el.open")
        report["checks"].extend(["WebGL scene initialized", "six artistic states rendered", "desktop has no horizontal overflow", "motion toggle", "project dialog opens and closes"])
        print("Desktop checks passed", flush=True)

        mobile = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
        mobile_page = mobile.new_page()
        mobile_page.on("pageerror", lambda error: report["errors"].append(str(error)))
        mobile_page.goto(URL, wait_until="networkidle")
        mobile_page.wait_for_selector("body.scene-ready")
        mobile_page.wait_for_timeout(2000)
        assert mobile_page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        mobile_page.screenshot(path=str(OUT / "mobile-hero.png"))
        mobile_page.get_by_role("button", name="Menu").click()
        assert mobile_page.locator(".menu-toggle").get_attribute("aria-expanded") == "true"
        mobile_page.screenshot(path=str(OUT / "mobile-menu.png"))
        mobile_page.locator("#navigation a[href='#work']").click()
        mobile_page.wait_for_timeout(2100)
        assert mobile_page.locator(".menu-toggle").get_attribute("aria-expanded") == "false"
        assert mobile_page.locator("#work").evaluate("el=>Math.abs(el.getBoundingClientRect().top)<10")
        report["screens"].extend(["mobile-hero.png", "mobile-menu.png"])
        report["checks"].extend(["mobile has no horizontal overflow", "mobile menu and anchor navigation"])
        mobile.close()
        print("Mobile checks passed", flush=True)

        reduced = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
        reduced_page = reduced.new_page()
        reduced_page.goto(URL, wait_until="networkidle")
        assert reduced_page.locator(".motion-control").get_attribute("aria-pressed") == "true"
        assert reduced_page.locator(".loader").evaluate("el=>getComputedStyle(el).display") == "none"
        reduced.close()
        report["checks"].append("reduced-motion preference")
        print("Reduced motion passed", flush=True)

        fallback = browser.new_context(viewport={"width": 390, "height": 844})
        fallback.add_init_script("const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args)}")
        fallback_page = fallback.new_page()
        fallback_page.goto(URL, wait_until="networkidle")
        fallback_page.wait_for_selector("body.webgl-unavailable")
        fallback_page.screenshot(path=str(OUT / "webgl-fallback.png"))
        assert fallback_page.locator("h1").is_visible()
        fallback.close()
        report["checks"].append("WebGL unavailable fallback")
        print("WebGL fallback passed", flush=True)

        nojs = browser.new_context(java_script_enabled=False, viewport={"width": 390, "height": 844})
        nojs_page = nojs.new_page()
        nojs_page.goto(URL, wait_until="networkidle")
        assert nojs_page.locator("#contact-title").inner_text() == "LET’S\nCONNECT."
        assert nojs_page.locator(".loader").evaluate("el=>getComputedStyle(el).display") == "none"
        nojs.close()
        report["checks"].append("JavaScript disabled content access")
        print("JavaScript-disabled checks passed", flush=True)
        (OUT / "report.json").write_text(json.dumps(report, indent=2))
        print(json.dumps(report, indent=2), flush=True)
        assert not report["errors"], report["errors"]
        assert not report["failed_requests"], report["failed_requests"]
        browser.close()


if __name__ == "__main__":
    check()

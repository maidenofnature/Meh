"""Additional resize and fragmentation QA; uses the same setup as browser_check.py."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None,
                             args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda message:errors.append(message.text) if message.type=='error' else None)
    page.goto(os.environ.get('QA_URL','http://127.0.0.1:5000'),wait_until='networkidle')
    page.wait_for_selector('body.scene-ready')
    for width in [320,390,768,1024,1920]:
        page.set_viewport_size({'width':width,'height':950})
        page.wait_for_timeout(250)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    page.set_viewport_size({'width':1440,'height':1000})
    out=Path(os.environ.get('QA_OUTPUT','/private/tmp/havva-qa'))
    for phase,name in [(.33,'fragmented'),(.66,'reconstructed')]:
        page.evaluate('phase=>window.scrollTo(0,document.querySelector("#work").offsetTop+(document.querySelector("#contact").offsetTop-document.querySelector("#work").offsetTop)*phase)',phase)
        page.wait_for_timeout(400)
        page.screenshot(path=str(out/f'{name}.png'))
    assert not errors,errors
    print('Adaptive compositions passed at 320, 390, 768, 1024, and 1920px. Fragmentation and reconstruction rendered without errors.',flush=True)
    browser.close()

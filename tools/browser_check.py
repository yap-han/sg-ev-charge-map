"""Browser integration checks against the static site, with external tiles blocked."""
import subprocess,time,sys,shutil
from playwright.sync_api import sync_playwright
http=subprocess.Popen([sys.executable,'-m','http.server','8080','--bind','127.0.0.1'],stderr=subprocess.DEVNULL)
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':850})
    page.route("https://tile.openstreetmap.org/**",lambda r:r.abort())
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    for code in 'SG NL FR HK MY US NO CN'.split():
        for area in ['city']:
            page.goto(f'http://127.0.0.1:8080/?market={code}&area={area}')
            page.wait_for_selector('#smoothing',timeout=15000)
            assert page.locator('#market').input_value()==code
            page.wait_for_selector('#comparison tr:nth-child(8)')
            assert page.locator('details,summary,#area').count()==0
            assert page.locator('#comparison .active a').get_attribute('href')=='?city='+code
            assert page.locator('#comparison td').count()==64
            values=page.locator('#comparison .active td').all_inner_texts()
            assert values==[page.locator('#'+k).inner_text() for k in ['longest','avg','connectors','sites','penetration','fleet','newShare','change']],values
            if code=='SG':assert values[5:]==['7.4%','45.0%','+3.5 pp'],values
            if code=='CN':assert values[2]=='—' and values[3]=='856' and values[4:]==['—']*4
            print('UI',code,area,[page.locator('#'+k).inner_text() for k in ['connectors','avg','longest','penetration']],flush=True)
            if page.locator('#worst').is_enabled():
                page.locator('#worst').click()
                assert page.locator('#popup').is_visible()
                page.locator('#reset').click()
            page.locator('[data-mode=both]').click()
            if code!='CN':page.select_option('#type','50')
            assert page.locator('#comparison .active td').all_inner_texts()==values
            page.locator('[data-mode=points]').click()
            page.locator('[data-mode=heat]').click()
            assert not errors,errors
    page.set_viewport_size({'width':375,'height':812})
    page.locator('#comparison a').nth(1).click()
    page.wait_for_selector('#smoothing')
    assert page.locator('#market').input_value()=='NL'
    page.wait_for_selector('#comparison tr:nth-child(8)')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    browser.close()
finally:http.terminate()

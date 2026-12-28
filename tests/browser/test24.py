from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for sys_schema in ['dark','light']:
        ctx=b.new_context(viewport={'width':1300,'height':800},color_scheme=sys_schema); pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://localhost:8099/#tagebuch'); pg.wait_for_selector('.tb')
        bg=lambda: pg.evaluate("getComputedStyle(document.body).backgroundColor")
        mod=lambda: pg.evaluate("document.documentElement.dataset.modus")
        print('System',sys_schema,'-> Standard:',mod(),bg()); assert mod()=='dunkel', 'Standard muss dunkel sein'
        assert pg.query_selector('#modusknopf') is None
        pg.goto('http://localhost:8099/#stamm'); pg.wait_for_selector('#modus'); pg.select_option('#modus','hell'); print(' Mehr-Auswahl hell ->',mod())
        pg.select_option('#modus','dunkel'); print(' Mehr-Auswahl dunkel ->',mod(), pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--p0').trim()"))
        pg.screenshot(path=f'modus_{sys_schema}.png')
        # Druck: hell
        pg.emulate_media(media='print'); print(' Druck-Medium ok')
        pg.select_option('#modus','auto'); print(' auto folgt System ->',mod()); assert mod()==('dunkel' if sys_schema=='dark' else 'hell')
        ctx.close()
    print('errors',errs); b.close()

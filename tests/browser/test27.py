from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,sch in [(1300,'light'),(390,'dark')]:
        pg=b.new_context(viewport={'width':w,'height':900},color_scheme=sch).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        pg.goto('http://localhost:8099/#diagramme'); pg.wait_for_selector('[data-verlauf]'); pg.click('[data-verlauf=einzeln]'); pg.wait_for_selector('.zielkarte'); pg.evaluate("document.querySelector('.zielkarte details').open=true"); pg.wait_for_selector('[data-form=ziele]',state='visible')
        pg.fill('[name=phVon]','5,8'); pg.fill('[name=phBis]','6,3'); pg.fill('[name=ecVon]','1,0'); pg.fill('[name=ecBis]','1,8')
        pg.click('[data-form=ziele] button'); pg.wait_for_timeout(500)
        pg.goto('http://localhost:8099/#diagramme'); pg.wait_for_selector('.chart svg')
        print(w,'Marker',pg.eval_on_selector_all('.chart .markertext','r=>r.map(x=>x.textContent)').__len__(), 'Band',pg.eval_on_selector_all('.chart .bandtext','r=>r.map(x=>x.textContent)'), 'Charts',pg.eval_on_selector_all('.chart','r=>r.length'))
        print(' Texte:',set(pg.eval_on_selector_all('.chart .markertext','r=>r.map(x=>x.textContent)')))
        pg.screenshot(path=f'v1_{w}.png',full_page=True)
        pg.click('[data-verlauf=wochen]'); pg.wait_for_selector('.wochentabelle')
        print(' Wochen Zeilen',pg.eval_on_selector_all('.wochentabelle tbody tr','r=>r.length'), pg.eval_on_selector_all('.chart','r=>r.length'))
        print(' Überlauf', pg.evaluate("document.documentElement.scrollWidth>innerWidth"))
        pg.screenshot(path=f'v2_{w}.png',full_page=True)
        # ungültige Ziele
        pg.goto('http://localhost:8099/#diagramme'); pg.wait_for_selector('[data-verlauf]'); pg.click('[data-verlauf=einzeln]'); pg.wait_for_selector('.zielkarte'); pg.evaluate("document.querySelector('.zielkarte details').open=true"); pg.wait_for_selector('[data-form=ziele]',state='visible'); pg.fill('[name=phVon]','7'); pg.fill('[name=phBis]','6'); pg.click('[data-form=ziele] button'); pg.wait_for_timeout(300); print(' Meldung:',pg.inner_text('#meldung'))
    print('errors',errs); b.close()

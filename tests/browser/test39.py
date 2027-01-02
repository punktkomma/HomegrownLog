# 3.26.0: Schnelleintrag, "gemessen vor N Tagen", Tipp-Werte im Diagramm, Tabelle kompakt + feste Datumsspalte (dunkel, Desktop + Handy)
import sys
from playwright.sync_api import sync_playwright
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
with sync_playwright() as p:
    br=p.chromium.launch()
    for breite,name,touch in ((1360,'Desktop',False),(390,'Handy',True)):
        ctx=br.new_context(viewport={'width':breite,'height':900},has_touch=touch,is_mobile=touch); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
        g.goto(B+'/#tagebuch'); g.wait_for_timeout(700)
        ok(f'{name}: dunkel', g.evaluate("document.documentElement.dataset.modus||'dunkel'")=='dunkel')
        ok(f'{name}: Kachel zeigt Messdatum', g.locator('.stand .meta .vor').count()>=1, g.locator('.stand .meta .vor').first.inner_text() if g.locator('.stand .meta .vor').count() else '')
        ok(f'{name}: Schnellknöpfe gleich hoch', g.evaluate("[...document.querySelectorAll('.schnell button')].every(b=>b.getBoundingClientRect().height>=41.5)"))
        g.tap('[data-schnell=messung]') if touch else g.click('[data-schnell=messung]'); g.wait_for_timeout(400)
        ok(f'{name}: Messung vorbereitet', g.locator('.typwahl .an').inner_text()=='Messung' and g.evaluate("document.activeElement.dataset.k")=='hoehe')
        ok(f'{name}: Pflanzen vorgewählt', g.locator('.pflanzenwahl .an').count()>=1)
        g.goto(B+'/#tagebuch'); g.wait_for_timeout(500)   # ohne Änderung wegnavigieren: keine Warnung nötig (Dialog wird akzeptiert)
        g.tap('[data-schnell=foto]') if touch else g.click('[data-schnell=foto]'); g.wait_for_timeout(400)
        ok(f'{name}: Foto vorbereitet', g.locator('#foto').count()==1)
        # Diagramm: Tipp auf einen Punkt zeigt Wert
        g.goto(B+'/#diagramme'); g.wait_for_timeout(700)
        pt=g.locator('.chart circle.punkt-tip').nth(3); pt.scroll_into_view_if_needed(); bb=pt.bounding_box()
        if touch: g.touchscreen.tap(bb['x']+bb['width']/2, bb['y']+bb['height']/2)
        else: g.mouse.move(bb['x']+bb['width']/2, bb['y']+bb['height']/2)
        g.wait_for_timeout(300)
        tip=g.locator('#tip')
        ok(f'{name}: Diagramm-Wert sichtbar', tip.count()==1 and tip.is_visible() and 'Tag' in tip.inner_text(), tip.inner_text() if tip.count() else '')
        # Tabelle
        g.goto(B+'/#tagebuch'); g.wait_for_timeout(500)
        if breite>700:
            g.click('button[data-ansicht=tabelle]'); g.wait_for_timeout(600)
            h1=g.locator('.tagebuchtabelle tbody tr:not(.leertag):not(.woche) td:first-child').first.evaluate("e=>e.getBoundingClientRect().height")
            g.click('[data-dichte=kompakt]'); g.wait_for_timeout(400)
            h2=g.locator('.tagebuchtabelle tbody tr:not(.leertag):not(.woche) td:first-child').first.evaluate("e=>e.getBoundingClientRect().height")
            ok(f'{name}: kompakt ist niedriger', h2<h1, f'{h1}->{h2}')
            ok(f'{name}: Dichte gemerkt', g.evaluate("localStorage.getItem('grownlog-dichte')")=='kompakt')
            ok(f'{name}: Datumsspalte sticky', g.locator('.tagebuchtabelle tbody td:first-child').first.evaluate("e=>getComputedStyle(e).position")=='sticky')
            g.evaluate("localStorage.removeItem('grownlog-dichte')")
        ctx.close()
ok('keine JS-Fehler', not errs, str(errs))
sys.exit(1) if bad else None

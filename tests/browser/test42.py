# 3.27.0: Tabelle Bequem/Kompakt (auch mit leeren Tagen), Vorschaubilder, Schnellknopf Ansatz, Rezeptwahl (dunkel, Desktop)
import sys
from playwright.sync_api import sync_playwright
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_context(viewport={'width':1300,'height':900}).new_page()
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda x:x.accept())
    g.goto(B+'/#tagebuch'); g.wait_for_timeout(700)
    ok('dunkel', g.evaluate("document.documentElement.dataset.modus||'dunkel'")=='dunkel')
    # Schnellknopf Ansatz
    ok('Schnellknöpfe: Ansatz, Höhe, Foto', g.locator('.schnell button').count()==3 and g.locator('[data-schnell=ansatz]').count()==1)
    g.click('[data-schnell=ansatz]'); g.wait_for_timeout(500)
    ok('Ansatz vorbereitet', g.locator('.typwahl .an').inner_text()=='Ansatz' and g.evaluate("document.activeElement.id")=='liter')
    ok('Rezeptwahl vor dem Literfeld', g.evaluate("(()=>{const a=document.querySelector('.vorlagenwahl'),b=document.querySelector('#liter');return !!a&&!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)})()"))
    ok('Letztes Rezept vorhanden', g.locator('.vorlagenwahl #letztes').count()==1)
    g.goto(B+'/#tagebuch'); g.wait_for_timeout(500); g.click('button[data-ansicht=tabelle]'); g.wait_for_timeout(500)
    def leer(an):
        if g.locator('[data-leeretage]').is_checked()!=an: g.click('[data-leeretage]'); g.wait_for_timeout(500)
    def hoehen(sel): return g.evaluate("(s)=>[...document.querySelectorAll(s)].filter(r=>r.getBoundingClientRect().height>0).slice(0,8).map(r=>r.getBoundingClientRect().height)", sel)
    for mit in (False, True):
        leer(mit)
        sel='.tagebuchtabelle tbody tr.leertag' if mit else '.tagebuchtabelle tbody tr:not(.woche)'
        g.click('[data-dichte=bequem]'); g.wait_for_timeout(500); hb=hoehen(sel)
        g.click('[data-dichte=kompakt]'); g.wait_for_timeout(500); hk=hoehen(sel)
        ok(f'{"mit" if mit else "ohne"} leere Tage: kompakt deutlich niedriger', hb and hk and max(hk)<=0.75*min(hb) or (mit and max(hk)<=28 and min(hb)>=40), f'bequem {hb[:3]} kompakt {hk[:3]}')
    leer(False)
    g.click('[data-dichte=kompakt]'); g.wait_for_timeout(400)
    ok('kompakt: Zeilen einzeilig (<= 34 px)', max(hoehen('.tagebuchtabelle tbody tr:not(.woche)'))<=34)
    ok('kompakt: keine Vorschaubilder', g.locator('.vorschau').count()==0)
    g.click('[data-dichte=bequem]'); g.wait_for_timeout(600)
    n=g.locator('.vorschau').count(); ok('bequem: Vorschaubilder vorhanden', n>0, str(n))
    ok('bequem: höchste Zeile unter 400 px', max(hoehen('.tagebuchtabelle tbody tr:not(.woche)'))<400, str(max(hoehen('.tagebuchtabelle tbody tr:not(.woche)'))))
    g.locator('.vorschau').first.scroll_into_view_if_needed(); g.locator('.vorschau').first.click(); g.wait_for_timeout(500)
    ok('Vorschaubild öffnet Großansicht', g.locator('dialog[open]').count()==1 and ' von ' in g.locator('dialog[open]').inner_text())
    g.keyboard.press('Escape'); g.wait_for_timeout(200)
    ok('Wochenkopf bleibt beim Scrollen sichtbar (sticky)', g.locator('.tagebuchtabelle tr.woche th > span').first.evaluate("e=>getComputedStyle(e).position")=='sticky')
    g.evaluate("localStorage.removeItem('grownlog-dichte');localStorage.removeItem('grownlog-ansicht');localStorage.removeItem('grownlog-leeretage')")
ok('keine JS-Fehler', not errs, str(errs))
sys.exit(1) if bad else None

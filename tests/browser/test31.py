from playwright.sync_api import sync_playwright
import json,urllib.request as u,sys
B='http://localhost:8099'; errs=[]; bad=[]
def ok(n,c):
    print(('OK  ' if c else 'FAIL'),n)
    if not c: bad.append(n)
with sync_playwright() as p:
    br=p.chromium.launch()
    for name,vp in [('desktop',{'width':1300,'height':900}),('handy',{'width':390,'height':800})]:
        ctx=br.new_context(viewport=vp); g=ctx.new_page()
        g.on('pageerror',lambda e:errs.append(str(e)))
        g.goto(B+'/#diagramme'); g.wait_for_selector('[data-verlauf=wochen]'); g.click('[data-verlauf=wochen]'); g.wait_for_selector('.wochentabelle')
        ok(name+': Dark-Mode Standard', g.evaluate("document.documentElement.dataset.modus")=='dunkel')
        ok(name+': Wochentabelle hat Zeilen', g.locator('.wochentabelle tbody tr').count()>=2)
        ok(name+': Spalte Liter je Pflanze und Tag (Kurzform mit Erklärung)', g.locator('.wochentabelle thead abbr[data-tip="Liter je Pflanze und Tag"]').count()==1)
        ok(name+': Phasen oder Hinweis', g.locator('.phasentabelle').count()==1 or 'Blütedatum' in g.inner_text('#app'))
        ok(name+': Diagramm mit Wasser je Pflanze', 'Wasser je Pflanze und Tag' in g.inner_text('#app'))
        ok(name+': kein Überlauf', g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        # Teilwochen sind markiert und haben keinen Pfeil
        teil=g.locator('.wochentabelle tr.unvollstaendig')
        for i in range(teil.count()):
            t=teil.nth(i)
            ok(name+f': Teilwoche {i+1} ohne Pfeil und mit Tagen', t.locator('.delta').count()==0 and 'von 7 Tagen' in t.inner_text())
        # keine NaN/undefined in den Tabellen
        txt=g.inner_text('#app'); ok(name+': keine NaN/undefined', 'NaN' not in txt and 'undefined' not in txt and 'Infinity' not in txt)
        ctx.close()
    br.close()
if errs: print('JS-Fehler:',errs)
sys.exit(1 if bad or errs else 0)

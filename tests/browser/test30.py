from playwright.sync_api import sync_playwright
import json,urllib.request as u
B='http://localhost:8099'; errs=[]; bad=[]
def ok(n,c):
    print(('OK  ' if c else 'FAIL'),n)
    if not c: bad.append(n)
def api(): return json.loads(u.urlopen(B+'/api/daten').read())
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':1100,'height':900}); g=ctx.new_page()
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append('DIALOG '+d.message),d.dismiss()))
    ok('Dark-Mode Standard', g.goto(B+'/#tagebuch') is not None and g.evaluate("document.documentElement.dataset.modus")=='dunkel')
    # Prognose in Notiz
    g.wait_for_selector('h1'); b=g.query_selector('[data-ansicht=tabelle]')
    if b: b.click(); g.wait_for_timeout(500)
    zeilen=g.locator('tr.meilenstein')
    if zeilen.count():
        z=zeilen.first
        ok('Art kurz', z.locator('td').nth(2).inner_text().strip() in ('Prognose','Heute'))
        ok('Text in Notiz', 'Soll' in z.locator('td.notiz').inner_text() or 'Heute' in z.locator('td.notiz').inner_text() or z.locator('td.notiz').inner_text().strip()=='')
        ok('Zeile einzeilig', z.evaluate('e=>e.offsetHeight')<60)
    else: print('SKIP keine Prognosezeile')
    # Pflanzenbericht
    pid=api()['pflanzen'][0]['id']
    g.goto(B+'/#pflanzen/'+pid); g.wait_for_selector('[data-pflanzenbericht]')
    g.click('[data-pflanzenbericht]'); g.wait_for_selector('.pflanzenbericht'); g.wait_for_timeout(500)
    ok('Bericht öffnet', '#bericht/'+pid in g.url)
    ok('Kennzahlen', g.locator('.bkennzahlen').count()==1 and g.locator('.bstamm').count()==1)
    ok('Eintragstabelle', g.locator('.pflanzenbericht table').count()>=1)
    ok('Kein Überlauf', g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    n1=g.locator('.berichtfotogitter').count()
    if n1:
        g.uncheck('[data-berichtfotos]'); g.wait_for_timeout(300)
        ok('Fotos abschaltbar', g.locator('.berichtfotogitter').count()==0)
    g.click('[data-zurueckpflanze]'); g.wait_for_selector('[data-pflanzenbericht]')
    ok('Zurück zur Pflanze', '#pflanzen/'+pid in g.url)
    # Mehr → Export
    g.goto(B+'/#stamm'); g.wait_for_selector('[data-exp=pflanze]',state='attached')
    g.select_option('[data-exp=pflanze]',pid); g.locator('[data-pflanzenbericht]').first.evaluate('b=>b.click()'); g.wait_for_selector('.pflanzenbericht')
    ok('Bericht aus Export', '#bericht/'+pid in g.url)
    # Zielkarte im Verlauf
    g.goto(B+'/#diagramme'); g.wait_for_selector('h1'); g.wait_for_timeout(600)
    g.locator('[data-verlauf=einzeln]').first.click() if g.locator('[data-verlauf=einzeln]').count() else None
    g.wait_for_selector('.zielkarte',state='attached')
    ok('Zielkarte im Verlauf', g.locator('.zielkarte').count()==1)
    g.goto(B+'/#stamm'); g.wait_for_selector('h1'); g.wait_for_timeout(400)
    ok('Keine Zielwerte unter Mehr', g.locator('[data-form=ziele]').count()==0)
    ctx.close(); br.close()
print('JS-Fehler:',errs) if errs else None
import sys; sys.exit(1 if bad or errs else 0)

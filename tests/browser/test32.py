from playwright.sync_api import sync_playwright
import json,urllib.request as u,sys
B='http://localhost:8099'; errs=[]; bad=[]
def ok(n,c):
    print(('OK  ' if c else 'FAIL'),n)
    if not c: bad.append(n)
with sync_playwright() as p:
    br=p.chromium.launch()
    # Handy: Tagebuch-Tabelle als aufklappbare Zeilen
    ctx=br.new_context(viewport={'width':390,'height':844},has_touch=True); g=ctx.new_page()
    g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(B+'/#tagebuch'); g.wait_for_selector('[data-ansicht=tabelle]'); g.click('[data-ansicht=tabelle]'); g.wait_for_selector('tr[data-zeile]')
    ok('Handy: Dark-Mode Standard', g.evaluate("document.documentElement.dataset.modus")=='dunkel')
    ok('Handy: kein seitlicher Überlauf', g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    ok('Handy: Tabelle ist nicht breiter als der Bildschirm', g.evaluate("document.querySelector('.kartenliste').scrollWidth<=document.querySelector('.kartenliste').clientWidth+1"))
    ok('Handy: Zeilen sind Karten', g.evaluate("getComputedStyle(document.querySelector('tr[data-zeile]')).display")=='flex')
    # Zeile mit Details suchen
    sel='tr[data-zeile]:has([data-zeilenauf])'
    ok('Handy: Zeile mit Details-Knopf', g.locator(sel).count()>0)
    z=g.locator(sel).first; zid=z.get_attribute('data-zeile')
    det=z.locator('td.c-detail:not(:empty)').first
    ok('Handy: Details zu', not det.is_visible())
    z.locator('[data-zeilenauf]').click(); g.wait_for_timeout(150)
    ok('Handy: Knopf klappt auf', det.is_visible() and z.locator('[data-zeilenauf]').get_attribute('aria-expanded')=='true')
    g.click('[data-leeretage]'); g.wait_for_timeout(400)   # Neuzeichnen
    z=g.locator(f'tr[data-zeile="{zid}"]')
    ok('Handy: Zustand bleibt nach Neuzeichnen', z.count()==1 and 'auf' in (z.get_attribute('class') or ''))
    z.locator('[data-zeilenauf]').click(); g.wait_for_timeout(150)
    ok('Handy: Knopf klappt zu', 'auf' not in (z.get_attribute('class') or ''))
    z.locator('td.tdat').click(); g.wait_for_timeout(150)
    ok('Handy: Antippen der Zeile klappt auf', 'auf' in (z.get_attribute('class') or ''))
    b=z.locator('[data-bearbeiten]'); bb=b.bounding_box()
    ok('Handy: Bearbeiten-Knopf mindestens 40 px', bb and bb['width']>=40 and bb['height']>=40)
    b.click(); g.wait_for_timeout(500)
    ok('Handy: Bearbeiten öffnet Formular', '#neu' in g.url or g.locator('form').count()>0)
    # Wochen als Karten
    g.goto(B+'/#diagramme'); g.wait_for_selector('[data-verlauf=wochen]'); g.click('[data-verlauf=wochen]'); g.wait_for_selector('.wochentabelle')
    ok('Handy: Wochenkarten ohne Überlauf', g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    ok('Handy: Wochenzellen beschriftet', g.locator('.wochentabelle tbody td[data-l="Ø EC im Ansatz"]').count()>0)
    ctx.close()
    # Desktop: Icons
    ctx=br.new_context(viewport={'width':1300,'height':900}); g=ctx.new_page()
    g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(B+'/#tagebuch'); g.wait_for_selector('[data-ansicht=tabelle]'); g.click('[data-ansicht=tabelle]'); g.wait_for_selector('tr[data-zeile]')
    ok('Desktop: Tabelle bleibt Tabelle', g.evaluate("getComputedStyle(document.querySelector('.tagebuchtabelle')).display")=='table')
    ok('Desktop: Zeilen-Bearbeiten nur Icon', g.locator('td.aktion [data-bearbeiten] svg.ik').count()>0 and g.locator('td.aktion [data-bearbeiten]').first.get_attribute('title'))
    ok('Desktop: Details-Knopf nur am Handy', not g.locator('[data-zeilenauf]').first.is_visible())
    ok('Desktop: Umschalter mit Icon', g.locator('[data-ansicht=karten] svg.ik').count()==1)
    pid=json.loads(u.urlopen(B+'/api/daten').read())['pflanzen'][0]['id']
    g.goto(B+'/#pflanzen/'+pid); g.wait_for_selector('[data-eintragfuer]')
    ok('Desktop: Hauptaktion mit Icon und Text', g.locator('[data-eintragfuer] svg.ik').count()==1 and 'Eintrag für diese Pflanze' in g.inner_text('[data-eintragfuer]'))
    g.goto(B+'/#tagebuch'); g.wait_for_selector('.kennzahlen, h1'); 
    g.goto(B+'/#sicherung'); g.wait_for_selector('#sicherungen')
    g.click('[data-jetztsichern]'); g.wait_for_timeout(1200)
    ok('Desktop: Sicherung Zeilenaktionen nur Icon', g.locator('#sicherungen button.ik-nur').count()>0)
    # Kein Knopf ohne zugänglichen Namen
    g.goto(B+'/#tagebuch'); g.click('[data-ansicht=tabelle]'); g.wait_for_selector('tr[data-zeile]')
    ohne=g.evaluate("[...document.querySelectorAll('button')].filter(b=>!(b.getAttribute('aria-label')||b.textContent.trim())).length")
    ok('Alle Knöpfe haben einen Namen', ohne==0)
    ctx.close(); br.close()
if errs: print('JS-Fehler:',errs)
sys.exit(1 if bad or errs else 0)

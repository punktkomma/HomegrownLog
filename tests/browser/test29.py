from playwright.sync_api import sync_playwright
import json,urllib.request as u
B='http://localhost:8099'; errs=[]; bad=[]
def ok(n,c):
    print(('OK  ' if c else 'FAIL'),n)
    if not c: bad.append(n)
def api(): return json.loads(u.urlopen(B+'/api/daten').read())
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':1300,'height':900}); g=ctx.new_page()
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(errs.append('DIALOG '+d.message),d.dismiss()))
    # 1 Rückgängig: Eintrag löschen
    g.goto(B+'/#tagebuch'); g.wait_for_selector('[data-loeschen]',state='attached'); n0=len(api()['ereignisse'])
    g.locator('[data-loeschen]').first.evaluate('b=>b.click()'); g.wait_for_selector('#meldung .meldeknopf'); g.wait_for_timeout(500)
    ok('Eintrag gelöscht ohne Dialog', len(api()['ereignisse'])==n0-1)
    g.click('#meldung .meldeknopf'); g.wait_for_timeout(900)
    ok('Rückgängig stellt Eintrag her', len(api()['ereignisse'])==n0)
    # Pflanze löschen + undo
    g.goto(B+'/#pflanzen'); g.wait_for_selector('h1'); pid=api()['pflanzen'][0]['id']; np_=len(api()['pflanzen'])
    g.goto(B+'/#pflanzen/'+pid); g.wait_for_selector('[data-pflanzeweg],[data-loeschepflanze],[data-weg]',timeout=4000) if False else None
    g.wait_for_selector('[data-pflanzeweg]',state='attached'); g.locator('[data-pflanzeweg]').first.evaluate('b=>b.click()'); g.wait_for_selector('#meldung .meldeknopf',timeout=5000); g.wait_for_timeout(400)
    ok('Pflanze gelöscht', len(api()['pflanzen'])==np_-1)
    g.click('#meldung .meldeknopf'); g.wait_for_timeout(900)
    ok('Pflanze zurück', len(api()['pflanzen'])==np_ and len(api()['ereignisse'])==n0)
    # 2 Formular: Fehler am Feld, Enter
    g.goto(B+'/#neu'); g.wait_for_selector('#sichern'); g.fill('#liter',''); g.click('#sichern'); g.wait_for_selector('.feldfehler')
    ok('Fehler am Liter-Feld', g.get_attribute('#liter','aria-invalid')=='true' and 'Liter' in g.inner_text('.feldfehler'))
    g.fill('#liter','2,5'); ok('Fehler verschwindet beim Tippen', g.locator('.feldfehler').count()==0)
    g.fill('[data-a=ec]','abc'); g.press('[data-a=ec]','Enter'); g.wait_for_selector('.feldfehler')
    ok('Nicht-Zahl am Feld markiert', g.get_attribute('[data-a=ec]','aria-invalid')=='true')
    g.fill('[data-a=ec]','1,4'); ne=len(api()['ereignisse']); g.press('[data-a=ec]','Enter'); g.wait_for_url('**#tagebuch'); g.wait_for_timeout(500)
    ok('Enter speichert', len(api()['ereignisse'])==ne+1)
    # Vorbelegung: Typ Messung + nur 2 Pflanzen
    g.goto(B+'/#neu'); g.wait_for_selector('#sichern'); g.click('[data-typ=messung]')
    chips=g.locator('.pflanzenwahl [data-pflanze]'); n=chips.count()
    for i in range(2,n):
        if 'an' in (chips.nth(i).get_attribute('class') or '').split(): chips.nth(i).click()
    g.fill('[data-w=temp]','24'); g.click('#sichern'); g.wait_for_url('**#tagebuch'); g.wait_for_timeout(500)
    g.goto(B+'/#neu'); g.wait_for_selector('#sichern')
    ok('Typ gemerkt', 'an' in g.get_attribute('[data-typ=messung]','class').split())
    ok('Pflanzenauswahl gemerkt', g.locator('.pflanzenwahl .an').count()==2)
    # 3 Filter merken
    g.goto(B+'/#tagebuch'); g.wait_for_selector('[data-gruppe]'); g.click('[data-gruppe=Messung]'); g.click('[data-filter] >> nth=1'); g.wait_for_timeout(300)
    g.reload(); g.wait_for_selector('[data-gruppe]'); g.wait_for_timeout(500)
    ok('Art-Filter nach Neuladen', 'an' in g.get_attribute('[data-gruppe=Messung]','class').split())
    ok('Pflanzenfilter nach Neuladen', g.locator('[data-filter].an').count()==1)
    g.goto(B+'/#diagramme'); g.wait_for_selector('[data-verlauf]'); g.click('[data-verlauf=wochen]'); g.reload(); g.wait_for_selector('[data-verlauf]'); g.wait_for_timeout(400)
    ok('Verlauf-Reiter gemerkt', 'an' in g.get_attribute('[data-verlauf=wochen]','class').split())
    # Filter, der nichts findet -> zurücksetzen
    g.goto(B+'/#tagebuch'); g.wait_for_selector('[data-gruppe]')
    # 5 Verbindungsfehler
    ctx.route('**/api/daten',lambda r:r.abort()); g.reload(); g.wait_for_selector('#nochmal',timeout=5000)
    ok('Fehlerseite mit Knopf', 'Keine Verbindung' in g.inner_text('#app'))
    ctx.unroute('**/api/daten'); g.click('#nochmal'); g.wait_for_selector('[data-gruppe]',timeout=5000)
    ok('Erneut versuchen lädt', True)
    # 6 Mehr: Sprungleiste
    g.goto(B+'/#stamm'); g.wait_for_selector('[data-sprung]'); g.click('[data-sprung=m-export]'); g.wait_for_timeout(900)
    ok('Sprung zum Abschnitt, Seite bleibt Mehr', g.evaluate('scrollY')>300 and g.evaluate('location.hash')=='#stamm')
    ok('Mehr hat sieben Abschnitte', g.locator('.mehrabschnitt').count()==7)
    print('errors',errs)
    if bad or [e for e in errs if 'DIALOG' in e or 'Error' in e]: raise SystemExit(1)

from playwright.sync_api import sync_playwright
import json, urllib.request, urllib.error
B='http://localhost:8099'; api=lambda: json.load(urllib.request.urlopen(B+'/api/daten'))
def put(d):
    try: return urllib.request.urlopen(urllib.request.Request(B+'/api/daten',data=json.dumps(d).encode(),method='PUT',headers={'Content-Type':'application/json'})).status
    except urllib.error.HTTPError as e: return e.code
def code(u):
    try: return urllib.request.urlopen(B+u).status
    except urllib.error.HTTPError as e: return e.code
ok=lambda name,cond: print(('OK   ' if cond else 'FEHL ')+name)
ok('Server: unvollständige Daten abgelehnt', put({'rev':api()['rev'],'pflanzen':[],'ereignisse':[]})==400)
ok('Server: Dateien', [code(u) for u in ['/','/app.js','/vergleich.js','/style.css','/../server.js','/server.js','/beispiel.json']]==[200,200,200,200,404,404,404])
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]; msgs=[]
    g=br.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text)); g.on('dialog',lambda d:(msgs.append(d.message),d.accept()))
    w=lambda:g.wait_for_timeout(600)
    g.goto(B+'/#neu'); g.wait_for_selector('#sichern')
    g.evaluate("form.datum='2020-01-01'"); g.goto(B+'/#tagebuch'); g.goto(B+'/#neu'); ok('unberührtes Formular wird erneuert', g.input_value('[data-f=datum]')!='2020-01-01')
    g.fill('#liter','10'); g.click('[data-typ=notiz]'); g.click('[data-typ=ansatz]'); g.goto(B+'/#tagebuch'); g.goto(B+'/#neu'); ok('Entwurf bleibt erhalten', g.input_value('#liter')=='10')
    n=len(api()['ereignisse']); g.fill('[data-a=ec]','1,5x'); g.click('#sichern'); w(); ok('ungültige Zahl wird abgewiesen', len(api()['ereignisse'])==n and 'keine Zahl' in g.inner_text('#meldung'))
    g.fill('[data-a=ec]','1,5'); g.click('#sichern'); w(); ok('Eintrag gespeichert', len(api()['ereignisse'])==n+1)
    n=len(api()['aufgaben']); g.click('text=Erinnerung anlegen'); g.fill('[data-form=aufgabe] [name=text]','doppelt')
    g.evaluate("(()=>{const f=document.querySelector('[data-form=aufgabe]');f.requestSubmit();f.requestSubmit();})()"); w(); ok('Doppeltippen legt nur einmal an', len(api()['aufgaben'])==n+1)
    g.evaluate("speichern(()=>{}); speichern(()=>{}); speichern(()=>{})"); w(); ok('schnelle Speicherfolge ohne Konflikt', 'anderen Gerät' not in g.inner_text('#meldung'))
    g.goto(B+'/#sorten/neu'); g.wait_for_selector('form'); g.fill('[name=name]','sorte a'); g.click('form button.haupt'); w(); ok('doppelter Sortenname abgewiesen', g.url.endswith('sorten/neu') and len(api()['sorten'])==5)
    # Offene Eingabe überlebt Änderung auf anderem Gerät
    g.goto(B+'/#tagebuch'); g.wait_for_selector('.aufgaben'); g.click('text=Erinnerung anlegen'); g.fill('[data-form=aufgabe] [name=text]','tippe gerade'); put(api()); g.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); w()
    ok('Tippen wird nicht überschrieben', g.input_value('[data-form=aufgabe] [name=text]')=='tippe gerade')
    g.goto(B+'/#stamm')
    with g.expect_download() as dl: g.click('[data-csv=pflanzeneintraege]')
    ok('CSV enthält Runoff', 'Runoff EC' in open(dl.value.path(),encoding='utf-8-sig').readline())
    # Vergleich
    g.goto(B+'/#diagramme'); g.click('[data-verlauf=vergleich]'); g.wait_for_selector('#stichtag')
    print('Vergleich A/B:', g.input_value('#vergleichA'), '|', g.input_value('#vergleichB'))
    g.fill('#stichtag','30'); g.locator('#stichtag').press('Tab'); w(); print(g.locator('.quer').first.inner_text())
    g.screenshot(path='/tmp/grownlog-test/vgl_m.png',full_page=False)
    for vp,sc,n_ in [((390,844),'light','m'),((1280,900),'dark','d')]:
        h=br.new_page(viewport={'width':vp[0],'height':vp[1]},color_scheme=sc); h.on('pageerror',lambda e:errs.append(str(e)))
        for s in ['tagebuch','neu','diagramme','pflanzen','pflanzen/p1','pflanzen/neu','sorten','saatgut','stamm','bericht']:
            h.goto(B+'/#'+s); h.wait_for_selector('h1'); h.wait_for_timeout(200)
            if h.evaluate('document.documentElement.scrollWidth>innerWidth'): errs.append((n_,s,'overflow'))
            h.screenshot(path=f'/tmp/grownlog-test/{n_}_{s.replace("/","_")}.png')
        h.goto(B+'/#diagramme'); h.click('[data-verlauf=vergleich]'); h.screenshot(path=f'/tmp/grownlog-test/vgl_{n_}.png')
        if h.evaluate('document.documentElement.scrollWidth>innerWidth'): errs.append((n_,'vergleich','overflow'))
    print('errors',errs); br.close()

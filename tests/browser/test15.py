from playwright.sync_api import sync_playwright
import json, urllib.request
B='http://localhost:8099'; api=lambda: json.load(urllib.request.urlopen(B+'/api/daten'))
def ok(n,c): print('OK  ' if c else 'FEHL', n)
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(viewport={'width':1280,'height':900}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m: m.type=='error' and errs.append(m.text)); g.on('dialog',lambda d:d.accept())
    w=lambda: g.wait_for_timeout(400)
    g.goto(B+'/#pflanzen/p1'); g.wait_for_selector('h1')
    ok('Zeitstrahl', g.locator('.zeitstrahl').count()==1)
    g.click('text=Blüte beginnt heute'); w(); ok('Blütebeginn gesetzt', api()['pflanzen'][[x['id'] for x in api()['pflanzen']].index('p1')].get('bluete'))
    # Sorte umbenennen -> Mutter/Vater und Saatgut folgen
    g.goto(B+'/#sorten/s1'); g.wait_for_selector('h1'); g.click('#s-stamm summary, details[data-merk=s-stamm] summary') if g.locator('details[data-merk=s-stamm] summary').count() else None
    g.fill('[name=name]','Sorte A neu'); g.click('form button.haupt'); w()
    d=api(); ok('Umbenennung propagiert', any(c.get('mutter')=='Sorte A neu' for c in d['chargen']) and any('Sorte A neu' in (s.get('mutter') or '') for s in d['sorten']))
    # Archivieren
    g.goto(B+'/#sorten/s3'); g.click('[data-sortearchiv]'); w(); ok('archiviert', [s for s in api()['sorten'] if s['id']=='s3'][0].get('archiviert'))
    g.goto(B+'/#sorten'); g.wait_for_selector('h1'); ok('Archivierte ausgeblendet', 'Sorte C' not in g.inner_text('#app'))
    g.click('[data-sfilter=archiviert]'); ok('Archiv-Filter', 'Sorte C' in g.inner_text('#app'))
    # Löschen gesperrt (verwendet)
    g.goto(B+'/#sorten/s1'); n=len(api()['sorten']); g.click('[data-sorteweg]'); w(); ok('verwendete Sorte nicht löschbar', len(api()['sorten'])==n)
    # leere Sorte löschbar
    g.goto(B+'/#sorten/neu'); g.fill('[name=name]','Wegwerf'); g.click('form button.haupt'); w(); g.click('[data-sorteweg]'); w(); ok('leere Sorte gelöscht', not any(s['name']=='Wegwerf' for s in api()['sorten']))
    # Saatgut Neu mit neuer Sorte
    g.goto(B+'/#saatgut/neu'); g.wait_for_selector('form'); print('neueSorte-Feld', g.locator('[name=neueSorte]').count())
    # Import mit altem Format
    old={'rev':api()['rev'],'sorten':[{'id':'a','name':'Alt'}],'chargen':[{'id':'c','sorteId':'a','mutterId':'x','anzahl':'12','gekeimt':'5','getestet':'4'}],'pflanzen':[],'ereignisse':[],'produkte':[],'schraenke':[]}
    r=g.evaluate("async o=>{const x=await fetch('/api/daten',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});return x.status}",old); ok('Altformat gespeichert '+str(r), r==200)
    g.goto(B+'/#stamm'); g.reload(); g.wait_for_selector('h1'); w()
    c=g.evaluate("D.chargen[0]"); ok('Migration Zahlen', c['anzahl']==12 and c['entnahmen']==[])
    g.goto(B+'/#saatgut'); w(); g.goto(B+'/#saatgut/c'); w(); ok('Charge ohne Fehler', 'Saatgut' in g.inner_text('#app'))
    # Datenprüfung zeigt Warnung bei gekeimt>getestet
    g.goto(B+'/#stamm'); w(); t=g.inner_text('#app'); ok('Prüfung meldet', 'gekeimt' in t.lower() or 'keimt' in t.lower())
    for u in ['tagebuch','neu','diagramme','pflanzen','sorten','saatgut','sorten/neu','saatgut/neu','stamm','bericht','gibtesnicht']:
        g.goto(B+'/#'+u); g.wait_for_selector('h1,#app'); w()
    print('errors',errs); br.close()

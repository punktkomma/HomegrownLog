import json, urllib.request, urllib.error, http.client
from playwright.sync_api import sync_playwright
H='localhost'; P=8099
def req(m,u,body=None,ct='application/json',host=None):
    c=http.client.HTTPConnection(H,P); h={'Content-Type':ct}
    if host: h['Host']=host
    c.request(m,u,body,h); r=c.getresponse(); d=r.read(); return r.status,d
def ok(n,c): print('OK  ' if c else 'FEHL', n)
st,d=req('GET','/api/daten'); D=json.loads(d)
ok('Host fremd -> 403', req('GET','/api/daten',host='evil.example.com')[0]==403)
ok('Host IP ok', req('GET','/api/version',host='192.168.1.5:3470')[0]==200)
ok('Host .local ok', req('GET','/api/version',host='raspberrypi.local')[0]==200)
ok('kaputtes JSON -> 400', req('PUT','/api/daten','{nope')[0]==400)
ok('Foto kein Bild -> 400', req('POST','/api/fotos',b'hallo',ct='image/jpeg')[0]==400)
ok('Foto png ok', req('POST','/api/fotos',b'\x89PNG\r\n\x1a\n'+b'0'*20,ct='image/png')[0]==200)
ok('Foto jpg ok', req('POST','/api/fotos',b'\xff\xd8\xff\xe0'+b'0'*20,ct='image/jpeg')[0]==200)
D.pop('rev',None); st,_=req('PUT','/api/daten',json.dumps(D)); ok('PUT ohne rev bei rev>0 -> 409 oder 200', st in (200,409))
D=json.loads(req('GET','/api/daten')[1]); st,r=req('PUT','/api/daten',json.dumps(D)); ok('PUT mit rev 200', st==200 and 'rev' in json.loads(r) and isinstance(json.loads(r)['rev'],int))
ok('Dateien ausserhalb 404', req('GET','/server.js')[0]==404 and req('GET','/../package.json')[0]==404 and req('GET','/fotos/../daten.json')[0]==404)
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m: m.type=='error' and errs.append(m.text)); g.on('dialog',lambda d:d.accept())
    B=f'http://{H}:{P}'; w=lambda: g.wait_for_timeout(400)
    api=lambda: json.loads(req('GET','/api/daten')[1])
    g.goto(B+'/#pflanzen/neu'); g.wait_for_selector('form'); g.fill('[name=name]','   '); g.fill('[name=durchgang]','X'); g.click('form button.haupt'); w()
    ok('Leerer Pflanzenname abgewiesen', g.url.endswith('pflanzen/neu') and len(api()['pflanzen'])==len(D['pflanzen']))
    g.goto(B+'/#saatgut/c4'); g.wait_for_selector('.kennzahlen')
    g.click('details[data-merk=g-stamm] summary'); g.fill('details[data-merk=g-stamm] [name=anzahl]','1'); g.click('details[data-merk=g-stamm] form button.haupt'); w()
    ok('Menge unter gepflanzt abgewiesen', [c for c in api()['chargen'] if c['id']=='c4'][0]['anzahl']==40)
    g.goto(B+'/#stamm'); g.wait_for_selector('form[data-form=funktionen]'); g.check('[name=etiketten]'); g.click('form[data-form=funktionen] button.haupt'); w()
    g.click('[data-designreset]'); w(); ok('Reset behält Addon', api()['einstellungen'].get('etiketten') is True)
    g.goto(B+'/#tagebuch'); g.wait_for_selector('.aufgaben'); g.click('text=Erinnerung anlegen'); g.fill('[data-form=aufgabe] [name=text]','  ');
    g.evaluate("document.querySelector('[data-form=aufgabe] [name=text]').removeAttribute('required'); document.querySelector('[data-form=aufgabe]').requestSubmit()"); w()
    ok('Leere Erinnerung abgewiesen', 'eintragen' in g.inner_text('#meldung'))
    # Seitenfehler wird angezeigt statt weißer Seite
    g.evaluate("D.sorten.push({id:'kaputt'}); D.chargen.push({id:'kk',sorteId:'kaputt',entnahmen:null,anzahl:5})"); g.goto(B+'/#sorten'); w(); g.goto(B+'/#saatgut'); w()
    ok('Seite rendert trotz kaputtem Datensatz', len(g.inner_text('#app'))>20)
    print('errors',[e for e in errs if 'kaputt' not in e and 'Fehler' not in e][:5]); br.close()

from playwright.sync_api import sync_playwright
import json,urllib.request
B='http://localhost:8099'; api=lambda: json.load(urllib.request.urlopen(B+'/api/daten'))
def ok(n,c): print('OK  ' if c else 'FEHL', n)
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(viewport={'width':1280,'height':1000}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m: m.type=='error' and errs.append(m.text)); g.on('dialog',lambda d:d.accept())
    w=lambda: g.wait_for_timeout(500)
    g.goto(B+'/#neu'); g.wait_for_selector('[data-f=datum]')
    # Datum tippen: Tag, Monat, Jahr nacheinander; die Seite darf dabei nicht neu gezeichnet werden
    g.evaluate("window.__marker=document.querySelector('[data-f=datum]')")
    g.click('[data-f=datum]'); g.keyboard.press('Control+a')
    g.fill('[data-f=datum]','2026-03-14'); g.wait_for_timeout(100)
    g.click('[data-f=datum]', position={'x':12,'y':10}); 
    for ch in '05': g.keyboard.type(ch); g.wait_for_timeout(80)
    same=g.evaluate("window.__marker===document.querySelector('[data-f=datum]')")
    ok('Datumsfeld bleibt beim Tippen bestehen', same)
    g.fill('[data-f=datum]','2026-03-20'); w()
    ok('Datum übernommen', g.evaluate("form.datum")=='2026-03-20')
    ok('Tage in Pflanzenknöpfen aktualisiert', 'D' in g.inner_text('.pflanzenwahl'))
    # Pflanzen wählen
    chips=g.locator('.pflanzenwahl [data-pflanze]'); n=chips.count(); print('Pflanzen',n)
    for i in range(3):
        if 'an' not in (chips.nth(i).get_attribute('class') or '').split(): chips.nth(i).click()
    w()
    # Mehrere Fotos laden (eins kaputt)
    g.set_input_files('#foto',['/tmp/grownlog-test/foto0.jpg','/tmp/grownlog-test/foto1.jpg','/tmp/grownlog-test/foto2.jpg','/tmp/grownlog-test/foto3.jpg','/tmp/grownlog-test/kaputt.jpg']); g.wait_for_selector('.fotoauswahl figure'); w()
    ok('4 gute Fotos, kaputtes gemeldet', g.locator('.fotoauswahl figure').count()==4 and 'konnten nicht' in g.inner_text('#meldung'))
    ok('Reihenfolge stimmt', g.evaluate("form.fotos.length")==4)
    names=g.evaluate("[...document.querySelectorAll('[data-fotozu]:first-of-type')].length")
    opts=g.locator('[data-fotozu="0"] option').all_inner_texts(); ok('Auswahl nur gewählte Pflanzen (+Übersicht)', len(opts)==4)
    g.select_option('[data-fotozu="1"]', index=1); g.select_option('[data-fotozu="3"]', index=3)
    ok('Zuordnung gesetzt', g.evaluate("form.fotos[1].pflanzeId")!='' and g.evaluate("form.fotos[3].pflanzeId")!='' and g.evaluate("form.fotos[0].pflanzeId")=='')
    g.click('[data-fotoreihum]'); w()
    ids=g.evaluate("form.pflanzenIds"); fz=g.evaluate("form.fotos.map(f=>f.pflanzeId)")
    ok('Reihum verteilt', fz==[ids[0],ids[1],ids[2],ids[0]])
    g.click('[data-fotoweg="3"]'); w(); ok('Entfernen', g.locator('.fotoauswahl figure').count()==3)
    # Pflanze abwählen -> Fotos wandern in die Übersicht
    g.locator('.pflanzenwahl [data-pflanze]').nth(2).click(); w(); print('Auswahl',g.evaluate('form.pflanzenIds.length'))
    g.click('[data-typ=notiz]'); g.fill('[data-f=notiz]','Fototest'); g.click('#sichern'); w(); print('Meldung:',g.inner_text('#meldung'), g.url)
    e=[x for x in api()['ereignisse'] if x.get('notiz')=='Fototest'][0]
    ok('gespeichert mit 3 Fotos', len(e['fotos'])==3 and e['datum']=='2026-03-20')
    ok('Foto der abgewählten Pflanze -> Übersicht', e['fotos'][2]['pflanzeId']=='' and e['fotos'][0]['pflanzeId']==e['pflanzenIds'][0] and e['fotos'][1]['pflanzeId']==e['pflanzenIds'][1])
    # Bearbeiten: Zuordnung ändern
    g.goto(B+'/#tagebuch'); w(); g.evaluate("id=>document.querySelector('[data-bearbeiten=\"'+id+'\"]').click()", e['id']); g.wait_for_selector('.fotoauswahl'); w()
    g.select_option('[data-fotozu="0"]', index=2); g.click('#sichern'); w()
    e2=[x for x in api()['ereignisse'] if x['id']==e['id']][0]; ok('Zuordnung beim Bearbeiten', e2['fotos'][0]['pflanzeId']==e['pflanzenIds'][1])
    g.set_viewport_size({'width':390,'height':844}); g.goto(B+'/#neu'); g.wait_for_selector('#foto'); g.set_input_files('#foto',['/tmp/grownlog-test/foto0.jpg','/tmp/grownlog-test/foto1.jpg']); g.wait_for_selector('.fotoauswahl figure'); w(); g.screenshot(path='/tmp/grownlog-test/fo_m.png',full_page=True)
    print('errors',errs); br.close()

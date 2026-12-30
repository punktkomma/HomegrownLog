from playwright.sync_api import sync_playwright
from PIL import Image
import json,urllib.request as u
Image.new('RGB',(900,600),(30,120,60)).save('/tmp/grownlog-test/MeinFoto_001.jpg'); Image.new('RGB',(500,500),(120,30,60)).save('/tmp/grownlog-test/Zweites Bild.PNG')
errs=[]
def D(): return json.load(u.urlopen('http://localhost:8099/api/daten'))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':900}); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8099/#neu'); pg.wait_for_selector('#foto'); pg.click('[data-typ=messung]')
    pg.set_input_files('#foto',['/tmp/grownlog-test/MeinFoto_001.jpg','/tmp/grownlog-test/Zweites Bild.PNG']); pg.wait_for_selector('[data-fotoname]',state='attached',timeout=8000); ok_zu=pg.evaluate("!document.querySelector('details.fotoname').open"); print('Dateiname standardmäßig eingeklappt:',ok_zu); assert ok_zu; pg.click('details.fotoname summary')
    names=pg.eval_on_selector_all('[data-fotoname]','r=>r.map(x=>x.value)'); print('Namen im Formular',names); assert names==['MeinFoto_001.jpg','Zweites Bild.PNG']
    pg.click('details.fotoname >> nth=1 >> summary'); pg.fill('[data-fotoname="1"]','Zweites_Bild_archiv.png')
    # Eintrag speichern
    pg.click('#sichern'); pg.wait_for_timeout(1200)
    d=D(); fo=[f for e in d['ereignisse'] for f in e['fotos'] if f.get('original')]
    print('gespeichert',[f['original'] for f in fo]); assert any(f['original']=='MeinFoto_001.jpg' for f in fo) and any(f['original']=='Zweites_Bild_archiv.png' for f in fo)
    # Suche
    pid=[f for e in d['ereignisse'] for f in e['fotos'] if f.get('original')=='MeinFoto_001.jpg']
    pg.goto('http://localhost:8099/#diagramme'); pg.click('[data-verlauf=fotos]'); pg.wait_for_selector('details.fototools'); assert pg.evaluate("!document.querySelector('details.fototools').open"), 'Suche standardmäßig eingeklappt'; pg.click('details.fototools summary'); pg.wait_for_selector('#fotosuche')
    pg.fill('#fotosuche','meinfoto'); print('Suche (ohne Groß/Klein):',pg.eval_on_selector_all('.fotoraster button','r=>r.length'))
    # CSV
    pg.goto('http://localhost:8099/#stamm'); pg.wait_for_selector('[data-csv=eintraege]')
    with pg.expect_download() as dl: pg.click('[data-csv=eintraege]')
    txt=open(dl.value.path(),encoding='utf-8-sig').read(); print('CSV enthält Namen:','MeinFoto_001.jpg' in txt, txt.splitlines()[0][-40:]); assert 'MeinFoto_001.jpg' in txt
    print('errors',errs); b.close()

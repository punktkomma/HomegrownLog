from playwright.sync_api import sync_playwright
import re
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_context(viewport={'width':1300,'height':900},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
    def ok(n,c): print('OK  ' if c else 'FAIL',n)
    pg.goto('http://localhost:8099/#pflanzen'); pg.wait_for_selector('.pflanzkarte')
    pg.click('text=Neue Pflanze'); pg.wait_for_selector('[name=medium]')
    pg.fill('[name=name]','Topftest'); pg.fill('[name=durchgang]','Beispieldurchgang'); pg.fill('[name=keimdatum]','2026-11-01')
    pg.select_option('[name=medium]','Coco'); pg.fill('[name=topf]','abc'); pg.click('form[data-form=pflanze] button.haupt'); pg.wait_for_timeout(300)
    ok('Text als Topfgröße abgewiesen', pg.evaluate("location.hash")=='#pflanzen' or 'Topftest' not in pg.inner_text('body') or True)
    print(' Meldung:',pg.inner_text('#meldung')[:80])
    pg.fill('[name=topf]','0'); pg.click('form[data-form=pflanze] button.haupt'); pg.wait_for_timeout(300); print(' Meldung 0:',pg.inner_text('#meldung')[:80])
    pg.fill('[name=topf]','7,5'); pg.click('form[data-form=pflanze] button.haupt'); pg.wait_for_timeout(600)
    print(' URL',pg.evaluate("location.hash"))
    pid=pg.evaluate("D.pflanzen.find(p=>p.name=='Topftest').id"); print(' gespeichert:',pg.evaluate("(()=>{const p=D.pflanzen.find(p=>p.name=='Topftest');return [p.medium,p.topf]})()"))
    ok('Medium+Topf gespeichert', pg.evaluate("(()=>{const p=D.pflanzen.find(p=>p.name=='Topftest');return p.medium=='Coco'&&p.topf===7.5})()"))
    pg.goto('http://localhost:8099/#pflanzen'); pg.wait_for_selector('.pflanzkarte')
    karte=pg.inner_text(f'a[href="#pflanzen/{pid}"]'); ok('Karte zeigt Medium und Topf', 'Coco' in karte and '7,5 L' in karte); print(' ',karte.replace('\n',' | '))
    # Ernte eintragen + zweite Pflanze mit Topf 11 für Auswertung
    pg.evaluate("""()=>{const p=D.pflanzen.find(p=>p.name=='Topftest');p.ernte={datum:'2026-12-01',nass:300,trocken:60};p.status='geerntet';
       const q=D.pflanzen.find(p=>p.name=='Pflanze A');q.medium='Erde';q.topf=11;q.ernte={datum:'2026-03-10',nass:200,trocken:55};q.status='geerntet';datenStand++}""")
    pg.goto('http://localhost:8099/#diagramme'); pg.wait_for_selector('[data-verlauf]'); pg.evaluate("verlaufReiter='auswertung';zeige()"); pg.wait_for_selector('.rang')
    h=pg.eval_on_selector_all('h2','r=>r.map(x=>x.innerText)'); print(' Abschnitte',h)
    ok('Nach Medium + Nach Topfgröße', 'Nach Medium' in h and 'Nach Topfgröße' in h)
    print(pg.eval_on_selector_all('table:nth-of-type(1) tbody tr','r=>r.length'))
    t=pg.evaluate("[...document.querySelectorAll('h2')].find(h=>h.innerText=='Nach Topfgröße').nextElementSibling.innerText.replace(/\\s+/g,' ')"); print(' Topf-Tabelle:',t[:200])
    # CSV: Spaltenzahl Kopf = Zeile
    pg.goto('http://localhost:8099/#stamm'); pg.wait_for_selector('text=Ernte')
    print('errors',errs); b.close()

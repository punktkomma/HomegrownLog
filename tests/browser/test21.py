from playwright.sync_api import sync_playwright
import sys
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1400,'height':900}); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8099/#tagebuch'); pg.wait_for_selector('.tb')
    pg.click('[data-ansicht=tabelle]'); pg.wait_for_selector('.tagebuchtabelle')
    def rows(): return pg.eval_on_selector_all('.tagebuchtabelle tbody tr:not(.woche)','r=>r.length')
    leer=pg.eval_on_selector_all('tr.leertag','r=>r.length'); print('Zeilen',rows(),'leer',leer)
    print('Meilensteine',pg.eval_on_selector_all('tr.meilenstein','r=>r.map(x=>x.innerText.replace(/\\s+/g," "))'))
    print('Zukunft',pg.eval_on_selector_all('tr.zukunft','r=>r.length'),'heute',pg.eval_on_selector_all('tr.heute','r=>r.length'))
    # Tage lückenlos?
    tage=pg.eval_on_selector_all('.tagebuchtabelle tbody tr:not(.woche) td.tdat b','r=>r.map(x=>x.innerText)'); print(tage[:3],tage[-3:])
    pg.click('[data-tabsort]'); print('aufsteigend erste',pg.eval_on_selector('.tagebuchtabelle tbody tr:not(.woche) td.tdat b','x=>x.innerText'))
    pg.click('[data-leeretage]'); print('ohne leere',rows(), pg.eval_on_selector_all('tr.leertag','r=>r.length'))
    pg.click('[data-leeretage]')
    # Pflanzen auf "vor 20 Tagen gekeimt" setzen -> Zukunft + heute
    pg.evaluate("()=>{const h=new Date();h.setDate(h.getDate()-20);const s=h.toISOString().slice(0,10);D.pflanzen.forEach(p=>{p.keimdatum=s;p.status='aktiv';delete p.ernte;delete p.beispiel;p.bluete=''});D.ereignisse=D.ereignisse.slice(0,3).map((e,i)=>({...e,datum:s}));datenStand++;zeige()}")
    print('Zukunft',pg.eval_on_selector_all('tr.zukunft','r=>r.length'),'heute',pg.eval_on_selector_all('tr.heute','r=>r.length'))
    pg.click('[data-zuheute]'); pg.wait_for_timeout(300); print('heute sichtbar',pg.evaluate("(()=>{const r=document.getElementById('heutezeile').getBoundingClientRect();return r.top>0&&r.bottom<innerHeight})()"), 'Zeilenhoehe Meilenstein',pg.eval_on_selector('tr.meilenstein','r=>r.offsetHeight'), pg.eval_on_selector('tr.meilenstein td:nth-child(3)','r=>r.innerText.replace(/\\n/g," | ")')); print('Meilensteine',pg.eval_on_selector_all('tr.meilenstein','r=>r.map(x=>x.innerText.replace(/\\s+/g," ").slice(0,60))'))
    print('Zeilen',rows())
    pg.evaluate("document.querySelector('[data-eintragam]').click()"); pg.wait_for_timeout(500)
    print(pg.url, pg.eval_on_selector_all('input', "r=>r.map(x=>x.name+'|'+x.type+'|'+x.value).slice(0,6)"))
    print('errors',errs); b.close()

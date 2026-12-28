from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1200,'height':800},has_touch=True); pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8099/#diagramme'); pg.wait_for_selector('[data-verlauf]')
    pg.evaluate("()=>{const es=D.ereignisse.filter(e=>e.pflanzenIds.length).slice(0,5);es.forEach((e,i)=>e.fotos=[{datei:'aaaaaaaaaaaaaaaaaaaaaaa'+i+'.jpg',pflanzeId:e.pflanzenIds[0]}]);datenStand++;verlaufReiter='fotos';zeige()}")
    pg.wait_for_selector('[data-foto]'); n=pg.eval_on_selector_all('[data-foto]','r=>r.length'); print('Fotos',n)
    pg.click('[data-foto="0"]'); pg.wait_for_timeout(200)
    txt=lambda: pg.inner_text('#lightbox p')
    print(txt())
    # Zurück/Weiter nebeneinander
    r=pg.evaluate("()=>{const a=document.querySelector('[data-lb=\"-1\"]').getBoundingClientRect(),c=document.querySelector('[data-lb=\"1\"]').getBoundingClientRect();return [a.right,c.left,a.top,c.top]}"); print('nebeneinander',r, abs(r[2]-r[3])<2 and r[1]-r[0]<12)
    pg.click('[data-lb="1"]'); print('weiter',txt()[-9:])
    pg.click('[data-lb="-1"]'); pg.click('[data-lb="-1"]'); print('zurück (Umlauf)',txt()[-9:])
    pg.keyboard.press('ArrowRight'); print('Pfeil',txt()[-9:])
    pg.keyboard.press('Home'); print('Home',txt()[-9:]); pg.keyboard.press('End'); print('End',txt()[-9:])
    # Wischen
    pg.evaluate("()=>{const l=document.getElementById('lightbox');const mk=(t,x)=>new TouchEvent(t,{bubbles:true,touches:t=='touchend'?[]:[new Touch({identifier:1,target:l,clientX:x,clientY:100})],changedTouches:[new Touch({identifier:1,target:l,clientX:x,clientY:100})]});l.dispatchEvent(mk('touchstart',300));l.dispatchEvent(mk('touchend',100))}")
    print('Wischen links',txt()[-9:])
    pg.select_option('[data-lbtempo]','400'); pg.click('[data-lb=play]'); pg.wait_for_timeout(1300); print('läuft',pg.inner_text('[data-lb=play]'), txt()[-9:]); pg.click('[data-lb=play]'); print(pg.inner_text('[data-lb=play]'))
    pg.screenshot(path='lb.png')
    pg.click('[data-lb=x]'); print('zu',pg.evaluate("!document.getElementById('lightbox').open"))
    print('errors',errs); b.close()

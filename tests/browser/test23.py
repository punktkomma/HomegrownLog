from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,vp in [('desk',{'width':1360,'height':860}),('mob',{'width':390,'height':800})]:
        pg=b.new_context(viewport=vp).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://localhost:8099/#tagebuch'); pg.wait_for_selector('.wochenleiste')
        print(name,'Wochenleiste offen:',pg.eval_on_selector('.wochenleiste','e=>e.open'))
        pg.click('.wochenleiste summary'); pg.click('[data-ansicht=tabelle]'); pg.click('[data-ansicht=karten]'); 
        print(name,'nach Umschalten + Ansichtswechsel:',pg.eval_on_selector('.wochenleiste','e=>e.open'))
        if name=='mob':
            pg.click('[data-woche]'); pg.wait_for_timeout(200); print('Sprung ok',pg.evaluate('scrollY>0'))
    # Kontrastwahl
    pg=b.new_context(viewport={'width':1000,'height':800}).new_page(); pg.goto('http://localhost:8099/#tagebuch'); pg.wait_for_selector('.tb')
    for farbe in ['#ffe14d','#1a1aff','#808080','#33cc66']:
        r=pg.evaluate("(f)=>{D.einstellungen={...D.einstellungen,akzent:f,nav:f};designAnwenden();const s=getComputedStyle(document.documentElement);const a=s.getPropertyValue('--akzent').trim(),t=s.getPropertyValue('--akzent-text').trim();const rgbv=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16))};const L=h=>{const [r,g,b]=rgbv(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};const x=L(a),y=L(t);return [a,t,((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(1)]}",farbe)
        print('Akzent',farbe,'->',r)
    print('errors',errs); b.close()

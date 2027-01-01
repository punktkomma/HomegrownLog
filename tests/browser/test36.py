# Tagebuch-Kopfzeile, schmale Seitenspalte, Zutaten-Raster, Höhe ohne neue Messung, Tooltips in Tabellenköpfen
from playwright.sync_api import sync_playwright
import sys
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
with sync_playwright() as p:
    br=p.chromium.launch()
    ctx=br.new_context(viewport={'width':1360,'height':900}); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(B+'/#tagebuch'); g.wait_for_timeout(700)
    ok('dunkel', g.evaluate("document.documentElement.dataset.modus||'dunkel'")=='dunkel')
    mitte=lambda sel:g.evaluate("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return r.top+r.height/2}",sel)
    h1,seg,sel=mitte('.seitenkopf h1'),mitte('.seitenkopf .ansicht'),mitte('.seitenkopf #durchgang')
    ok('Kopfzeile: Umschalter und Auswahl auf einer Linie', seg is not None and sel is not None and abs(seg-sel)<=1.5, f'{seg} {sel}')
    ok('Kopfzeile: Überschrift auf derselben Linie', abs(h1-sel)<=6, f'{h1} {sel}')
    ok('Kopfzeile: keine sichtbare Beschriftung über dem Feld', g.evaluate("(()=>{const s=document.querySelector('.seitenkopf .wahl span');return !s||getComputedStyle(s).position==='absolute'})()"))
    ok('Durchgang weiter benannt', g.locator('.seitenkopf #durchgang').get_attribute('title')=='Durchgang')
    ok('Seitenspalte schmal', g.evaluate("document.querySelector('.tb aside').getBoundingClientRect().width")<=275, str(g.evaluate("document.querySelector('.tb aside').getBoundingClientRect().width")))
    z=g.locator('.zutaten').first
    ok('Zutaten als Raster', z.count()==1 and z.evaluate("e=>getComputedStyle(e).display")=='grid')
    ok('Zutaten: Menge rechts', z.evaluate("e=>[...e.querySelectorAll('span')].every(s=>getComputedStyle(s).justifyContent==='space-between')"))
    # Höhe: gestrichelt bis zum Ende, wenn keine neue Messung kommt
    h=g.evaluate("""()=>({
      ohne: diagramm('t',[{name:'x',punkte:[[1,10],[5,20]],bis:5}],700).includes('stroke-dasharray="2 6"'),
      mit: diagramm('t',[{name:'x',punkte:[[1,10],[5,20]],bis:9}],700).includes('stroke-dasharray="2 6"'),
      punkte: (diagramm('t',[{name:'x',punkte:[[1,10],[5,20]],bis:9}],700).match(/<circle/g)||[]).length})""")
    ok('Höhe: ohne Lücke keine Fortsetzung', h['ohne'] is False)
    ok('Höhe: nach letzter Messung gestrichelt weiter', h['mit'] is True)
    ok('Höhe: Punkte nur bei echten Messungen', h['punkte']==2, str(h['punkte']))
    g.goto(B+'/#diagramme'); g.wait_for_timeout(500)
    g.click('[data-verlauf=einzeln]'); g.wait_for_timeout(500)
    ok('Verlauf Höhe: Diagramm vorhanden', g.locator('.chart').first.count()==1)
    # Tooltips am Computer: Maus, Fokus
    def tip(seite, tab, sel):
        g.goto(B+'/#'+seite); g.wait_for_timeout(400)
        if tab: g.click(f'[data-verlauf={tab}]'); g.wait_for_timeout(600)
        a=g.locator(sel).first
        if a.count()==0: return None
        a.scroll_into_view_if_needed(); a.hover(); g.wait_for_timeout(250)
        sichtbar=g.locator('#tip').is_visible()
        text=g.locator('#tip').inner_text() if sichtbar else ''
        im=g.evaluate("(()=>{const r=document.querySelector('#tip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()") if sichtbar else False
        g.mouse.move(5,5); g.wait_for_timeout(250)
        weg=not g.locator('#tip').is_visible()
        return sichtbar, text==a.get_attribute('data-tip'), im, weg
    for name,(seite,tab,sel) in {'Wochen':('diagramme','wochen','.wochentabelle thead abbr'),'Phasen':('diagramme','wochen','.phasentabelle thead abbr'),'Auswertung':('diagramme','auswertung','.auswtabelle thead abbr'),'Tagebuch-Tabelle':('tagebuch',None,'.tagebuchtabelle thead abbr')}.items():
        if name=='Tagebuch-Tabelle': g.goto(B+'/#tagebuch'); g.evaluate("document.querySelector('[data-ansicht=tabelle]')?.click()"); g.wait_for_timeout(500)
        r=tip(seite,tab,sel)
        ok(f'Tooltip {name}: gefunden', r is not None)
        if r: ok(f'Tooltip {name}: Maus zeigt Text im Fenster und verschwindet', r==(True,True,True,True), str(r))
    # Fokus per Tastatur
    g.goto(B+'/#diagramme'); g.wait_for_timeout(400); g.click('[data-verlauf=wochen]'); g.wait_for_timeout(500)
    a=g.locator('.wochentabelle thead abbr').first; a.focus(); g.wait_for_timeout(200)
    ok('Tooltip: Tastaturfokus zeigt Text', g.locator('#tip').is_visible() and g.locator('#tip').inner_text()==a.get_attribute('data-tip'))
    g.keyboard.press('Escape'); ok('Tooltip: Escape schließt', not g.locator('#tip').is_visible())
    ctx.close()
    # Handy: Antippen
    ctx=br.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(B+'/#diagramme'); g.wait_for_timeout(500)
    g.evaluate("document.querySelector('[data-verlauf=auswertung]').click()"); g.wait_for_timeout(600)
    a=g.locator('.auswtabelle thead abbr').first
    if a.count():
        a.scroll_into_view_if_needed(); a.tap(); g.wait_for_timeout(250)
        ok('Tooltip Handy: Antippen zeigt Text', g.locator('#tip').is_visible() and g.locator('#tip').inner_text()==a.get_attribute('data-tip'))
        ok('Tooltip Handy: im Fenster', g.evaluate("(()=>{const r=document.querySelector('#tip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()"))
        a.tap(); g.wait_for_timeout(250); ok('Tooltip Handy: erneut Antippen schließt', not g.locator('#tip').is_visible())
        a.tap(); g.wait_for_timeout(250); g.tap('h1'); g.wait_for_timeout(250); ok('Tooltip Handy: Tippen daneben schließt', not g.locator('#tip').is_visible())
    else: ok('Auswertung hat Tabellen auf dem Handy', False)
    ctx.close(); br.close()
if errs: print('JS-Fehler:',errs)
sys.exit(1 if bad or errs else 0)

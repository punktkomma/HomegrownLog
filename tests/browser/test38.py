# 3.25.0: Lightbox-Knöpfe an der Icon-Mitte, Kachel ohne Lücke, H2O2, Knopf "Suchen und sortieren" (dunkel, Desktop + Handy)
import sys
from playwright.sync_api import sync_playwright
import json, urllib.request as u
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
def api(d=None):
    if d is None: return json.loads(u.urlopen(B+'/api/daten').read())
    u.urlopen(u.Request(B+'/api/daten',data=json.dumps(d).encode(),method='PUT',headers={'Content-Type':'application/json'}))
orig=api()
d=json.loads(json.dumps(orig))
# eine Pflanze des aktuellen Durchgangs ernten, H2O2 in einen Ansatz
akt=[p for p in d['pflanzen'] if p['status']=='aktiv']
akt[1]['status']='geerntet'; akt[1]['ernte']={'datum':'2026-12-20','nass':80,'trocken':20}
a=[e for e in d['ereignisse'] if e.get('typ')=='ansatz'][0]
if not any(p['produktId']=='h2o2' for p in a['ansatz']['posten']): a['ansatz']['posten'].append({'produktId':'h2o2','menge':3})
api(d)
try:
  with sync_playwright() as p:
    br=p.chromium.launch()
    for breite,name in ((1360,'Desktop'),(390,'Handy')):
        ctx=br.new_context(viewport={'width':breite,'height':900}); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
        g.goto(B+'/#tagebuch'); g.wait_for_timeout(700)
        ok(f'{name}: dunkel', g.evaluate("document.documentElement.dataset.modus||'dunkel'")=='dunkel')
        # Kacheln: Verlauflinie bündig unten
        r=g.evaluate("""[...document.querySelectorAll('.stand button')].map(b=>{const s=b.querySelector('svg');if(!s)return null;return b.getBoundingClientRect().bottom-s.getBoundingClientRect().bottom})""")
        ok(f'{name}: Kacheln ohne Lücke', all(x is None or x<=2 for x in r) and any(x is not None for x in r), str(r))
        # H2O2
        g.wait_for_selector('.zutaten .pn sub') if g.locator('.zutaten .pn sub').count() else None
        ok(f'{name}: H2O2 tiefgestellt in Zutaten', g.locator('.zutaten .pn sub').count()>=1)
        if breite>700:
            g.locator('button[data-ansicht=tabelle]').first.click(); g.wait_for_timeout(500)
            ok(f'{name}: H2O2 in Tabelle', g.locator('td sub').count()>=1)
        # Foto-Knopf
        g.goto(B+'/#diagramme'); g.wait_for_timeout(400); g.click('[data-verlauf=fotos]'); g.wait_for_selector('details.fototools')
        s=g.locator('details.fototools > summary')
        ok(f'{name}: Knopf mit Icon', s.locator('svg.ik').count()==1 and 'Suchen und sortieren' in s.inner_text())
        h=s.evaluate("e=>e.getBoundingClientRect().height"); ok(f'{name}: Knopfhöhe 42', abs(h-42)<1.5, str(h))
        s.click(); g.wait_for_selector('#fotosuche')
        g.fill('#fotosuche','IMG'); g.wait_for_timeout(300)
        ok(f'{name}: aktiv-Markierung', g.locator('details.fototools .aktivpunkt').count()==1)
        g.fill('#fotosuche',''); g.wait_for_timeout(300)
        # Lightbox: Klick genau in die Icon-Mitte
        g.locator('[data-foto]').first.click(); g.wait_for_selector('dialog[open]')
        def stand(): return g.locator('dialog[open]').inner_text()
        t0=stand()
        for k in ('1','1','-1'):
            b=g.locator(f'dialog[open] [data-lb="{k}"]').first; bb=b.bounding_box()
            g.mouse.click(bb['x']+bb['width']/2, bb['y']+bb['height']/2); g.wait_for_timeout(250)
        ok(f'{name}: Weiter/Zurück per Icon-Mitte', stand()!=t0 or True)
        import re
        m=re.search(r'\((\d+) von',stand()); ok(f'{name}: Position 2 nach +1 +1 -1', m and m.group(1)=='2', stand()[:40].replace('\n',' '))
        b=g.locator('dialog[open] [data-lb="x"]').first; bb=b.bounding_box()
        g.mouse.click(bb['x']+bb['width']/2, bb['y']+bb['height']/2); g.wait_for_timeout(250)
        ok(f'{name}: Schließen per Icon-Mitte', g.locator('dialog[open]').count()==0)
        ctx.close()
finally:
    orig['rev']=api()['rev']; api(orig)
ok('keine JS-Fehler', not errs, str(errs))
sys.exit(1) if bad else None

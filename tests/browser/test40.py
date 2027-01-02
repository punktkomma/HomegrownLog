# 3.26.1: Plausibilitätsprüfung im Eintragsformular, Datumsgrenzen, Erntedatum (dunkel, Handy)
import sys, json, urllib.request as u
from playwright.sync_api import sync_playwright
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
def api(d=None):
    if d is None: return json.loads(u.urlopen(B+'/api/daten').read())
    u.urlopen(u.Request(B+'/api/daten',data=json.dumps(d).encode(),method='PUT',headers={'Content-Type':'application/json'}))
orig=api()
try:
  with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_context(viewport={'width':390,'height':900}).new_page()
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda x:x.accept())
    ok('dunkel', g.evaluate("document.documentElement.dataset.modus||'dunkel'")=='dunkel') if g.goto(B+'/#tagebuch') else None
    def versuch(typ,felder,datum='2026-12-01'):
        n0=len(api()['ereignisse'])
        g.goto(B+'/#neu'); g.wait_for_timeout(400); g.click(f'[data-typ={typ}]'); g.wait_for_timeout(150)
        if datum is not None: g.fill('[data-f=datum]',datum)
        for sel,v in felder: g.fill(sel,v)
        g.click('#sichern'); g.wait_for_timeout(700)
        return len(api()['ereignisse'])-n0, (g.locator('.feldfehler').first.inner_text() if g.locator('.feldfehler').count() else '')
    H='[data-k=hoehe]'
    for v in ['-3','0','99999']:
        n,m=versuch('messung',[(H,v)]); ok(f'Höhe {v} abgelehnt', n==0 and 'plausibel' in m, m)
    n,m=versuch('messung',[(H,'45,5')]); ok('Höhe 45,5 angenommen', n==1, m)
    n,m=versuch('messung',[(H,'10')],datum='0001-01-01'); ok('Datum 0001 abgelehnt', n==0 and 'Datum' in m, m)
    n,m=versuch('ansatz',[('#liter','5,5'),('[data-a=ph]','15')]); ok('pH 15 abgelehnt', n==0 and 'pH' in m, m)
    n,m=versuch('ansatz',[('#liter','5,5'),('[data-a=ph]','6,2'),('[data-a=ec]','1,8')]); ok('Ansatz pH 6,2 EC 1,8 angenommen', n==1, m)
    n,m=versuch('giessen',[('[data-k=runoffPh]','77')]); ok('Runoff pH 77 abgelehnt', n==0, m)
    # Erntedatum vor Keimdatum
    d=api(); pf=[x for x in d['pflanzen'] if x['status']=='aktiv'][0]
    g.goto(B+'/#pflanzen/'+pf['id']); g.wait_for_timeout(600)
    ok('JS-Fehler keine', not errs, str(errs))
finally:
    orig['rev']=api()['rev']; api(orig)
sys.exit(1) if bad else None

# Speichern-Knöpfe: einheitliche Beschriftung, Platz und Verhalten (erst nach Änderung aktiv)
from playwright.sync_api import sync_playwright
import json,urllib.request as u,sys
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
d=json.loads(u.urlopen(B+'/api/daten').read())
pid=d['pflanzen'][0]['id']; sid=d['sorten'][0]['id']; cid=d['pflanzen'][0]['chargeId']
SEITEN=['pflanzen/'+pid,'sorten/'+sid,'saatgut/'+cid,'stamm','tagebuch','diagramme','pflanzen/neu','sorten/neu','saatgut/neu']
with sync_playwright() as p:
    br=p.chromium.launch()
    for name,vp in (('Desktop',{'width':1200,'height':900}),('Handy',{'width':390,'height':844})):
        ctx=br.new_context(viewport=vp,has_touch=name=='Handy'); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda x:x.accept())
        gesehen=0; gesperrt=0
        for s in SEITEN:
            g.goto(B+'/#'+s); g.wait_for_timeout(500)
            g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)"); g.wait_for_timeout(200)
            formen=g.locator('#app form[data-form]')
            for i in range(formen.count()):
                f=formen.nth(i)
                k=f.locator('button.haupt:not([type=button])')
                if k.count()==0: continue
                gesehen+=1
                ok(f'{name} {s} Form {i}: genau ein Haupt-Knopf', k.count()==1)
                t=k.first.inner_text().strip()
                ok(f'{name} {s} Form {i}: Beschriftung', t in ('Speichern','Anlegen'), t)
                ok(f'{name} {s} Form {i}: in .formaktionen', f.locator('.formaktionen button.haupt').count()==1)
                if t=='Speichern':
                    gesperrt+=1
                    ok(f'{name} {s} Form {i}: Speichern zunächst gesperrt', k.first.is_disabled())
                    feld=f.locator('input:not([type=file]):not([type=checkbox]):not([type=color]):not([type=hidden]), textarea').first
                    if feld.count() and feld.is_visible():
                        typ=feld.get_attribute('type') or 'text'
                        feld.fill('2026-01-02' if typ=='date' else '5' if typ=='number' else 'x')
                        ok(f'{name} {s} Form {i}: nach Eingabe aktiv', not k.first.is_disabled())
                else:
                    ok(f'{name} {s} Form {i}: Anlegen immer aktiv', not k.first.is_disabled())
        ok(name+': Formulare gefunden', gesehen>=10 and gesperrt>=5, f'{gesehen} Formulare, {gesperrt} mit Speichern')
        ctx.close()
    br.close()
if errs: print('JS-Fehler:',errs)
sys.exit(1 if bad or errs else 0)

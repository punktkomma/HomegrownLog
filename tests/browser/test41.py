# 3.26.2: Apple-HIG am Handy (dunkel, Touch): Tippflächen >= 44, Eingabefelder >= 16 px, Sicherheitsränder, Pflanzenwahl-Streifen
import sys
from playwright.sync_api import sync_playwright
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
JS="""()=>{const vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('dialog:not([open])')};
 const klein=[],eingabe=[];
 for(const e of document.querySelectorAll('button,a.knopf,summary,select,input:not([type=hidden]):not([type=file]):not([type=color]):not([type=checkbox]):not([type=radio]),textarea')){ if(!vis(e))continue;
   const b=e.getBoundingClientRect();
   if(e.closest('.segment')&&b.height>=33&&b.width>=43) continue; // Hitfläche per ::after auf 44 erweitert
   if(b.width<43.5||b.height<43.5) klein.push(e.tagName+'.'+e.className+' '+Math.round(b.width)+'x'+Math.round(b.height)+' '+(e.innerText||'').trim().slice(0,16));
   if(['INPUT','SELECT','TEXTAREA'].includes(e.tagName)&&parseFloat(getComputedStyle(e).fontSize)<16) eingabe.push(e.tagName+' '+getComputedStyle(e).fontSize);
 } return {klein,eingabe}}"""
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True).new_page()
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda x:x.accept())
    g.goto(B+'/#tagebuch'); g.wait_for_timeout(600)
    ok('dunkel', g.evaluate("document.documentElement.dataset.modus||'dunkel'")=='dunkel')
    for s in ['tagebuch','neu','pflanzen','sorten','saatgut','sicherung','stamm','diagramme']:
        g.goto(B+'/#'+s); g.wait_for_timeout(450); r=g.evaluate(JS)
        ok(f'{s}: Tippflächen >= 44', not r['klein'], str(r['klein'][:4])); ok(f'{s}: Eingaben >= 16 px', not r['eingabe'], str(r['eingabe'][:3]))
    for t in ['ansatz','giessen','messung','problem']:
        g.goto(B+'/#neu'); g.wait_for_timeout(300); g.click(f'[data-typ={t}]'); g.wait_for_timeout(300); r=g.evaluate(JS)
        ok(f'neu/{t}: Tippflächen >= 44', not r['klein'], str(r['klein'][:4])); ok(f'neu/{t}: Eingaben >= 16 px', not r['eingabe'], str(r['eingabe'][:3]))
    g.goto(B+'/#diagramme'); g.wait_for_timeout(300); g.click('[data-verlauf=fotos]'); g.wait_for_timeout(500); r=g.evaluate(JS)
    ok('Fotos: Tippflächen >= 44', not r['klein'], str(r['klein'][:4]))
    # Pflanzenwahl: Streifen in Pflanzenfarbe
    g.goto(B+'/#neu'); g.wait_for_timeout(400)
    farben=g.evaluate("[...document.querySelectorAll('.pflanzenwahl button')].map(b=>[getComputedStyle(b).borderLeftColor,getComputedStyle(b).getPropertyValue('--pf').trim()])")
    ok('Pflanzenwahl: Streifen nicht grau', len(farben)>0 and len({f[0] for f in farben})>1, str(farben[:2]))
    ok('Pflanzenwahl: Radius 12', g.evaluate("getComputedStyle(document.querySelector('.pflanzenwahl button')).borderRadius")=='12px')
    ok('Seitenrand berücksichtigt Sicherheitsbereich', 'safe-area-inset-left' in g.evaluate("[...document.styleSheets].flatMap(s=>[...s.cssRules]).map(r=>r.cssText).join('')"))
ok('keine JS-Fehler', not errs, str(errs))
sys.exit(1) if bad else None

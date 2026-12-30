# Knopfsystem: Knöpfe einer Reihe sind gleich hoch und auf einer Linie, Standardhöhe 42 px
from playwright.sync_api import sync_playwright
import json,urllib.request as u,sys
B='http://localhost:8099'; bad=[]; errs=[]
d=json.loads(u.urlopen(B+'/api/daten').read())
pid=d['pflanzen'][0]['id']; sid=d['sorten'][0]['id']; cid=(d.get('saatgut') or [{'id':''}])[0]['id']
SEITEN=['neu','pflanzen','pflanzen/'+pid,'sorten','sorten/'+sid,'saatgut','saatgut/'+cid,'stamm','sicherung','etiketten','tagebuch','diagramme','bericht']
JS="""()=>{
 const sichtbar=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const el=[...document.querySelectorAll('#app button, #app a.knopf, #app select, #lightbox button, #lightbox select, #lightbox a.lb-k')].filter(sichtbar)
   .filter(e=>!e.closest('summary,.chips,.segment,.sprungleiste,.fotoraster,th,.wochen,.pflanzenwahl,.kennzahlen,.exporte,.hinweis,.aufgaben,.gruppenkopf,.kalender,label.chip'))
   .map(e=>{const r=e.getBoundingClientRect();return {t:(e.textContent||e.className).trim().slice(0,24),top:r.top+scrollY,h:r.height,mid:r.top+scrollY+r.height/2,p:e.parentElement,k:e.tagName+'.'+e.className}});
 const fehler=[],gr=new Map();
 for(const x of el){if(!gr.has(x.p))gr.set(x.p,[]);gr.get(x.p).push(x)}
 for(const [p,l] of gr){for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j];
   if(Math.abs(a.mid-b.mid)<24){ // gleiche Reihe
     if(Math.abs(a.h-b.h)>1.5||Math.abs(a.mid-b.mid)>1.5) fehler.push(['Reihe',a.t,Math.round(a.h)+'px',b.t,Math.round(b.h)+'px',Math.round(a.mid-b.mid)])}}}
 for(const x of el){ if(x.h<48 && ![32,40,42,44].includes(Math.round(x.h)) && !x.k.startsWith('SELECT')) fehler.push(['Höhe',x.t,Math.round(x.h)+'px']) }
 return fehler}"""
with sync_playwright() as p:
    br=p.chromium.launch()
    for name,vp in (('Desktop',{'width':1200,'height':900}),('Handy',{'width':390,'height':844})):
        ctx=br.new_context(viewport=vp,has_touch=name=='Handy'); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
        for s in SEITEN:
            g.goto(B+'/#'+s); g.wait_for_timeout(500)
            g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)"); g.wait_for_timeout(200)
            f=g.evaluate(JS)
            for x in f: bad.append((name,s.split('/')[0],x))
            print(('OK  ' if not f else 'FAIL'),name,s.split('/')[0])
        # Großansicht
        g.goto(B+'/#diagramme'); g.wait_for_selector('[data-verlauf=fotos]'); g.click('[data-verlauf=fotos]'); g.wait_for_timeout(700)
        if g.locator('[data-foto]').count():
            g.locator('[data-foto]').first.click(); g.wait_for_selector('#lightbox[open]'); g.wait_for_timeout(300)
            f=g.evaluate(JS)
            for x in f: bad.append((name,'Großansicht',x))
            print(('OK  ' if not f else 'FAIL'),name,'Großansicht')
        ctx.close()
    br.close()
for b in bad: print('  ',b)
if errs: print('JS-Fehler:',errs)
sys.exit(1 if bad or errs else 0)

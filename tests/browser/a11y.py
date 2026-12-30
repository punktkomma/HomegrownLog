from playwright.sync_api import sync_playwright
import json,sys
seiten=['bericht','neu','tagebuch','diagramme','pflanzen','stamm','sicherung','sorten','saatgut','etiketten','pflanzen/p1','sorten/s1','saatgut/c1','diagramme+wochen','tagebuch+tabelle']
import os
HIER=os.path.dirname(os.path.abspath(__file__))
AXE=os.environ.get('AXE_PATH') or os.path.join(HIER,'..','..','node_modules','axe-core','axe.min.js')
if not os.path.exists(AXE):
    print('SKIP axe-core fehlt. Einmal ausführen: npm install --no-save axe-core'); sys.exit(0)
axe=open(AXE).read()
res={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for schema in ['light','dark']:
        for name,vp in [('desk',{'width':1360,'height':860}),('mob',{'width':390,'height':800})]:
            ctx=b.new_context(viewport=vp,color_scheme=schema,has_touch=(name=='mob')); pg=ctx.new_page()
            for s in seiten:
                pg.goto('http://localhost:8099/#'+s.split('+')[0]); pg.wait_for_timeout(350)
                if s.endswith('+tabelle'): pg.click('[data-ansicht=tabelle]'); pg.wait_for_selector('.kartenliste'); pg.wait_for_timeout(300)
                if s.endswith('+wochen'): pg.click('[data-verlauf=wochen]'); pg.wait_for_selector('.wochentabelle'); pg.wait_for_timeout(300)
                pg.screenshot(path=f'/tmp/grownlog-test/ui_{schema}_{name}_{s.replace('+','_')}.png',full_page=False)
                pg.evaluate(axe)
                r=pg.evaluate("axe.run({runOnly:['wcag2a','wcag2aa','best-practice']}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,ex:v.nodes.slice(0,2).map(n=>n.target.join(' ')+' :: '+(n.any[0]?.message||n.all[0]?.message||'').slice(0,110))})))")
                for v in r: res.setdefault(f'{schema}/{name}',{}).setdefault(s,[]).append(v)
            ctx.close()
    b.close()
for k,v in res.items():
    print('##',k)
    for s,l in v.items():
        for x in l: print('FEHL',s,x['id'],x['impact'],x['n'],x['ex'][:1])
sys.exit(1 if res else 0)

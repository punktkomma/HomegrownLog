# Problemverlauf: Status offen/gelöst, Seitenspalte, Lösung, Verlauf seitdem, wieder öffnen
from playwright.sync_api import sync_playwright
import sys
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
with sync_playwright() as p:
    br=p.chromium.launch()
    for breite,name in ((1360,'Desktop'),(390,'Handy')):
        ctx=br.new_context(viewport={'width':breite,'height':900}); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
        g.goto(B+'/#tagebuch'); g.wait_for_timeout(600)
        vorher=g.locator('section.probleme li').count()
        g.goto(B+'/#neu'); g.wait_for_timeout(400)
        g.click('[data-typ=problem]'); g.wait_for_timeout(200)
        ok(f'{name}: Formular hat Status', g.locator('select[data-f=status]').count()==1 and g.locator('select[data-f=status]').input_value()=='offen')
        ok(f'{name}: ohne Lösung kein Lösungsfeld', g.locator('#loesung').count()==0)
        g.fill('textarea[data-f=notiz]', f'Testproblem {name}')
        g.click('#sichern'); g.wait_for_timeout(900)
        g.goto(B+'/#tagebuch'); g.wait_for_timeout(600)
        ok(f'{name}: erscheint bei Offene Probleme', g.locator('section.probleme li').count()==vorher+1, f'{vorher}->{g.locator("section.probleme li").count()}')
        karte=g.locator('article.t-problem', has_text=f'Testproblem {name}').first
        ok(f'{name}: Karte mit Chip Offen', karte.locator('.status.offen').count()==1)
        # Eintrag danach für dieselbe Pflanze
        # Gelöst: öffnet das Formular mit Lösungsfeld
        g.locator('section.probleme li', has_text=f'Testproblem {name}').locator('[data-problemgeloest]').click(); g.wait_for_timeout(500)
        ok(f'{name}: Gelöst öffnet Formular mit Lösungsfeld', g.evaluate("location.hash")=='#neu' and g.locator('#loesung').count()==1)
        ok(f'{name}: Status steht auf Gelöst', g.locator('select[data-f=status]').input_value()=='geloest')
        g.fill('#loesung','Weniger gedüngt')
        g.click('#sichern'); g.wait_for_timeout(900)
        g.goto(B+'/#tagebuch'); g.wait_for_timeout(600)
        ok(f'{name}: nicht mehr offen', g.locator('section.probleme li', has_text=f'Testproblem {name}').count()==0)
        karte=g.locator('article.t-problem', has_text=f'Testproblem {name}').first
        ok(f'{name}: Karte Gelöst mit Lösungstext', karte.locator('.status.geloest').count()==1 and 'Weniger gedüngt' in karte.inner_text())
        # Wieder öffnen
        karte.locator('details > summary').last.click(); g.wait_for_timeout(200)
        karte.locator('[data-problemoffen]').click(); g.wait_for_timeout(900)
        ok(f'{name}: wieder offen', g.locator('section.probleme li', has_text=f'Testproblem {name}').count()==1)
        # Löschen räumt auf
        karte=g.locator('article.t-problem', has_text=f'Testproblem {name}').first
        if not karte.locator('[data-loeschen]').is_visible(): karte.locator('details > summary').last.click(); g.wait_for_timeout(200)
        karte.locator('[data-loeschen]').click(); g.wait_for_timeout(900)
        ok(f'{name}: gelöscht', g.locator('section.probleme li', has_text=f'Testproblem {name}').count()==0)
        ok(f'{name}: kein Seitenüberlauf', g.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
        ctx.close()
    # Verlauf seitdem: Problem mit späteren Einträgen derselben Pflanze
    ctx=br.new_context(viewport={'width':1360,'height':900}); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(B+'/#tagebuch'); g.wait_for_timeout(500)
    erg=g.evaluate("""()=>{const p=D.ereignisse.filter(e=>e.typ==='problem').map(e=>[e,problemFolge(e)]).find(([e,f])=>f.length>0); return p?{n:p[1].length,ok:p[1].every(x=>x.datum>=p[0].datum&&x.pflanzenIds.some(i=>p[0].pflanzenIds.includes(i)))}:null}""")
    ok('Verlauf: Folgeeinträge gehören zu denselben Pflanzen und kommen danach', erg is not None and erg['ok'], str(erg))
    g.click('[data-gruppe=Probleme]'); g.wait_for_timeout(400)
    ok('Probleme-Filter zeigt Karten mit Status', g.locator('article.t-problem .status').count()>=1)
    det=g.locator('article.t-problem details.folge').first
    if det.count(): det.locator('summary').click(); g.wait_for_timeout(200); ok('Seitdem-Liste klappt auf', det.locator('li').count()>=1)
    g.evaluate("document.querySelector('[data-ansicht=tabelle]')?.click()"); g.wait_for_timeout(500)
    ok('Tabelle: Problem mit Status', g.locator('td.tart .status').count()>=1)
    ctx.close(); br.close()
if errs: print('JS-Fehler:',errs)
sys.exit(1 if bad or errs else 0)

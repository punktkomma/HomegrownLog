from playwright.sync_api import sync_playwright
import json,urllib.request
B='http://localhost:3470'
def ok(n,c): print('OK  ' if c else 'FEHL', n)
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(viewport={'width':1280,'height':900}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m: m.type=='error' and errs.append(m.text))
    w=lambda: g.wait_for_timeout(350)
    g.goto(B+'/#stamm'); g.wait_for_selector('[name=etiketten]'); g.check('[name=etiketten]'); g.click('form[data-form=funktionen] button.haupt'); w()
    g.goto(B+'/#saatgut/c4'); w(); g.click('text=Etikett drucken'); w()
    ok('1 Etikett', g.locator('.etikett').count()==1)
    g.click('details summary'); g.fill('[data-ekopien=c4]','6'); g.press('[data-ekopien=c4]','Tab'); w()
    ok('6 Etiketten', g.locator('.etikett').count()==6)
    ok('Details bleibt offen', g.locator('.etiketten details[open]').count()==1)
    ok('Summe im Titel', '6 Etiketten' in g.inner_text('.etiketten summary'))
    g.fill('[data-ekopien=c4]','500'); g.press('[data-ekopien=c4]','Tab'); w(); ok('max 99', g.locator('.etikett').count()==99)
    g.fill('[data-ekopien=c4]','0'); g.press('[data-ekopien=c4]','Tab'); w(); ok('min 1', g.locator('.etikett').count()==1)
    g.fill('[data-ekopien=c4]','abc') if False else None
    g.fill('[data-ekopien=c4]','3'); g.press('[data-ekopien=c4]','Tab'); w()
    g.click('[data-eauswahl=alle]'); w(); ok('Alle + Kopien bleiben', g.locator('.etikett').count()==3+len(json.load(urllib.request.urlopen(B+'/api/daten'))['chargen'])-1)
    g.screenshot(path='/tmp/grownlog-test/et4.png')
    print('errors',errs); br.close()

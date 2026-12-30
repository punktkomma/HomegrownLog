from playwright.sync_api import sync_playwright
import json,urllib.request,cv2,numpy as np,re
B='http://localhost:3470'; api=lambda: json.load(urllib.request.urlopen(B+'/api/daten'))
def ok(n,c): print('OK  ' if c else 'FEHL', n)
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(viewport={'width':1280,'height':900}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m: m.type=='error' and errs.append(m.text)); g.on('dialog',lambda d:d.accept())
    w=lambda: g.wait_for_timeout(400)
    g.goto(B+'/#saatgut'); g.wait_for_selector('h1')
    ok('ohne Addon kein Knopf', g.locator('a[href="#etiketten"]').count()==0)
    g.goto(B+'/#etiketten'); w(); ok('ohne Addon Hinweis', 'ausgeschaltet' in g.inner_text('#app'))
    g.goto(B+'/#stamm'); g.wait_for_selector('form[data-form=funktionen]'); g.check('[name=etiketten]'); g.click('form[data-form=funktionen] button.haupt'); w()
    ok('gespeichert', api()['einstellungen'].get('etiketten') is True)
    g.goto(B+'/#saatgut'); w(); ok('Knopf da', g.locator('a[href="#etiketten"]').count()==1)
    g.goto(B+'/#saatgut/c4'); w(); g.click('text=Etikett drucken'); w()
    ok('Vorauswahl 1 Etikett', g.locator('.etikett').count()==1 and g.url.endswith('#etiketten'))
    g.screenshot(path='/tmp/grownlog-test/et1.png')
    svg=g.locator('.etikett svg.qr').first.evaluate("e=>e.outerHTML")
    path=re.search(r'd="([^"]*)"',svg).group(1); n=int(re.search(r'viewBox="0 0 (\d+)',svg).group(1))
    img=np.full((n*8,n*8),255,np.uint8)
    for x,y in re.findall(r'M(\d+) (\d+)h1v1h-1z',path): img[int(y)*8:int(y)*8+8,int(x)*8:int(x)*8+8]=0
    val=cv2.QRCodeDetector().detectAndDecode(img)[0]; print(val); ok('QR zeigt auf Saatgut', val==B+'/#saatgut/c4')
    g.click('details summary'); g.click('[data-eauswahl=alle]'); w(); ok('alle Etiketten', g.locator('.etikett').count()==len(api()['chargen']))
    g.click('[data-egroesse=klein]'); w(); ok('Größe klein', g.evaluate("getComputedStyle(document.querySelector('.etikett')).width")!='')
    g.click('[data-eauswahl=keine]'); w(); ok('keine', g.locator('.etikett').count()==0 and g.locator('#drucken[disabled]').count()==1)
    g.click('[data-eauswahl=alle]'); w(); g.uncheck('[data-etikett=c1]'); w(); ok('abgewählt', g.locator('.etikett').count()==len(api()['chargen'])-1)
    g.screenshot(path='/tmp/grownlog-test/et2.png',full_page=True)
    # Design speichern lässt Addon stehen
    g.goto(B+'/#stamm'); w(); g.fill('form[data-form=design] input[type=text]','GrownLog') if g.locator('form[data-form=design] input[type=text]').count() else None; g.click('form[data-form=design] button.haupt') if g.locator('form[data-form=design] button.haupt').count() else None; w()
    ok('Addon bleibt nach Design', api()['einstellungen'].get('etiketten') is True)
    g.emulate_media(media='print'); g.goto(B+'/#etiketten'); w(); g.pdf(path='/tmp/grownlog-test/et.pdf'); 
    g.set_viewport_size({'width':390,'height':844}); g.emulate_media(media='screen'); g.goto(B+'/#etiketten'); w(); g.screenshot(path='/tmp/grownlog-test/et3.png')
    print('errors',errs); br.close()

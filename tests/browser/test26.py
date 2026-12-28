from playwright.sync_api import sync_playwright
import json,urllib.request as u
errs=[]
def daten(): return json.loads(u.urlopen('http://localhost:8099/api/daten').read())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':900}); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:d.accept())
    pg.goto('http://localhost:8099/#sicherung'); pg.wait_for_selector('#sicherungen .sicherstatus',timeout=5000)
    print('Vor Änderung:', pg.inner_text('#sicherungen')[:80].replace('\n',' '))
    # Änderung: Pflanze umbenennen über API
    d=daten(); n0=d['pflanzen'][0]['name']; d['pflanzen'][0]['name']='NEUER NAME'
    req=u.Request('http://localhost:8099/api/daten',data=json.dumps(d).encode(),method='PUT',headers={'Content-Type':'application/json'}); u.urlopen(req)
    pg.reload(); pg.wait_for_selector('[data-zurueckspielen]')
    pg.click('[data-jetztsichern]'); pg.wait_for_selector('[data-loeschesicherung]'); print('manuell angelegt, Löschknopf da')
    print('Zeilen',pg.eval_on_selector_all('#sicherungen tbody tr','r=>r.length'))
    pg.click('[data-loeschesicherung]'); pg.wait_for_timeout(600); print('nach Löschen manuelle:',pg.eval_on_selector_all('[data-loeschesicherung]','r=>r.length'))
    pg.click('[data-zurueckspielen] >> nth=0'); pg.wait_for_timeout(2500)
    print('Name zurück:', daten()['pflanzen'][0]['name']==n0)
    pg.wait_for_selector('#sicherungen tbody tr')
    print('Zeilen nach Restore',pg.eval_on_selector_all('#sicherungen tbody tr','r=>r.map(x=>x.innerText.replace(/\\s+/g," "))'))
    # ZIP upload
    import urllib.request
    z=u.urlopen('http://localhost:8099/api/backup').read(); open('/tmp/grownlog-test/up.zip','wb').write(z)
    d=daten(); d['pflanzen'][0]['name']='X'; u.urlopen(u.Request('http://localhost:8099/api/daten',data=json.dumps(d).encode(),method='PUT',headers={'Content-Type':'application/json'}))
    pg.goto('http://localhost:8099/#sicherung'); pg.reload(); pg.wait_for_selector('#importzip'); pg.set_input_files('#importzip','/tmp/grownlog-test/up.zip'); pg.wait_for_timeout(2500)
    print('ZIP Name zurück:', daten()['pflanzen'][0]['name']==n0)
    pg.wait_for_selector('#sicherungen tbody tr'); pg.locator('#sicherungen').scroll_into_view_if_needed()
    pg.screenshot(path='sich.png',full_page=True)
    print('errors',errs); b.close()

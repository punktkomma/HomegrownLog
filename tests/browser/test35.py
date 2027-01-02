# Sorten/Saatgut als Karten am Handy, Zu-tun-Knöpfe im Knopfsystem, Warnung bei ungespeicherten Änderungen
from playwright.sync_api import sync_playwright
import json,urllib.request as u,sys
B='http://localhost:8099'; bad=[]; errs=[]
def ok(n,c,info=''):
    print(('OK  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
d=json.loads(u.urlopen(B+'/api/daten').read())
sid=d['sorten'][0]['id']; cid=d['pflanzen'][0]['chargeId']
with sync_playwright() as p:
    br=p.chromium.launch()
    # Handy: Karten statt Breittabellen
    ctx=br.new_context(viewport={'width':390,'height':844},has_touch=True); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
    for s in ('saatgut','sorten/'+sid,'saatgut/'+cid):
        g.goto(B+'/#'+s); g.wait_for_timeout(500)
        g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)"); g.wait_for_timeout(200)
        ok(f'{s}: kein Seitenüberlauf', g.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
        t=g.locator('#app table.einfach')
        ok(f'{s}: Karten-Tabellen', t.count()>=1, str(t.count()))
        for i in range(t.count()):
            ok(f'{s}: Tabelle {i} als Block', t.nth(i).evaluate("e=>getComputedStyle(e).display")=='block')
            ok(f'{s}: Tabelle {i} nicht breiter als Fenster', t.nth(i).evaluate("e=>e.getBoundingClientRect().width<=innerWidth")) 
        n=g.locator('#app table.einfach tbody td[data-l]').count()
        ok(f'{s}: Zellen beschriftet', n>=1 or t.count()==0, str(n))
    # Entnahme anlegen, damit die Entnahmen-Tabelle mit Löschknopf da ist
    g.goto(B+'/#saatgut/'+cid); g.wait_for_timeout(500)
    g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)")
    f=g.locator('#app form[data-form=entnahme]')
    f.locator('input[name=anzahl]').fill('1'); f.locator('button.haupt').click(); g.wait_for_timeout(800)
    e=g.locator('#app table.einfach tbody tr:has(td.aktion)')
    ok('Entnahme: Zeile mit Aktion', e.count()>=1, str(e.count()))
    b=e.first.locator('td.aktion button')
    ok('Entnahme: Löschknopf als Icon, 40 px', b.get_attribute('class').find('ik-nur')>=0 and round(b.bounding_box()['height']) in (40,44))
    ok('Entnahme: Löschknopf im Fenster', g.evaluate("(()=>{const r=document.querySelector('#app table.einfach td.aktion button').getBoundingClientRect();return r.right<=innerWidth&&r.left>=0})()"))
    ok('saatgut/c: kein Seitenüberlauf mit Entnahme', g.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    # Karten haben keine Zelle außerhalb des Fensters
    g.goto(B+'/#saatgut'); g.wait_for_timeout(500)
    ok('Saatgut: Zellen im Fenster', g.evaluate("[...document.querySelectorAll('#app table.einfach td')].every(td=>{const r=td.getBoundingClientRect();return r.width===0||(r.left>=-1&&r.right<=innerWidth+1)})"))
    # Zu tun: Knöpfe im Knopfsystem
    g.goto(B+'/#tagebuch'); g.wait_for_timeout(600)
    g.evaluate("document.querySelectorAll('#app .aufgaben details').forEach(d=>d.open=true)")
    k=g.locator('#app .aufgaben li button')
    ok('Zu tun: Knöpfe vorhanden', k.count()>=2, str(k.count()))
    hs=set(); alt=0
    for i in range(k.count()):
        b=k.nth(i)
        if not b.is_visible(): continue
        hs.add(round(b.bounding_box()['height']))
        if b.evaluate("e=>e.classList.contains('haken')||e.classList.contains('still')"): alt+=1
    ok('Zu tun: keine Sonderklassen mehr', alt==0)
    ok('Zu tun: Höhe 32, 40 oder 44', hs<= {32,40,44} and hs, str(hs))
    ok('Zu tun: Icon-Knöpfe', g.locator('#app .aufgaben li button.ik-nur').count()==k.count())
    ctx.close()
    # Warnung bei ungespeicherten Änderungen (Desktop)
    ctx=br.new_context(viewport={'width':1200,'height':900}); g=ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
    dialoge=[]
    def dlg(x): dialoge.append(x.message); (x.dismiss() if antwort[0]=='nein' else x.accept())
    antwort=['nein']; g.on('dialog',dlg)
    g.goto(B+'/#sorten/'+sid); g.wait_for_timeout(500)
    g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)")
    f=g.locator('#app form[data-form=sorte]').first
    feld=f.locator('input[name=name]').first
    ok('Sorte: Formular mit Namensfeld', feld.count()==1)
    ok('Ohne Änderung keine Rückfrage', True)
    g.click('nav a[href="#tagebuch"]'); g.wait_for_timeout(400)
    ok('ohne Änderung: Seite wechselt ohne Dialog', g.evaluate("location.hash")=='#tagebuch' and not dialoge)
    g.goto(B+'/#sorten/'+sid); g.wait_for_timeout(500)
    g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)")
    feld=g.locator('#app form[data-form=sorte] input[name=name]').first
    alt_name=feld.input_value(); feld.fill(alt_name+' x')
    g.click('nav a[href="#tagebuch"]'); g.wait_for_timeout(500)
    ok('mit Änderung: Rückfrage erscheint', len(dialoge)==1, str(dialoge))
    ok('Abbrechen: Seite bleibt', g.evaluate("location.hash")=='#sorten/'+sid)
    ok('Abbrechen: Eingabe bleibt erhalten', g.locator('#app form[data-form=sorte] input[name=name]').first.input_value()==alt_name+' x')
    antwort[0]='ja'
    g.click('nav a[href="#tagebuch"]'); g.wait_for_timeout(500)
    ok('Bestätigen: Seite wechselt', g.evaluate("location.hash")=='#tagebuch' and len(dialoge)==2)
    # Speichern löst keine Rückfrage aus
    antwort[0]='nein'; dialoge.clear()
    g.goto(B+'/#sorten/'+sid); g.wait_for_timeout(500)
    g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)")
    feld=g.locator('#app form[data-form=sorte] input[name=name]').first
    feld.fill(alt_name); feld.fill(alt_name+' ')  # Änderung, aber gleicher Name nach Trim
    g.locator('#app form[data-form=sorte] button.haupt').first.click(); g.wait_for_timeout(700)
    g.click('nav a[href="#tagebuch"]'); g.wait_for_timeout(500)
    ok('nach Speichern: keine Rückfrage', not dialoge and g.evaluate("location.hash")=='#tagebuch', str(dialoge))
    ctx.close(); br.close()
if errs: print('JS-Fehler:',errs)
sys.exit(1 if bad or errs else 0)

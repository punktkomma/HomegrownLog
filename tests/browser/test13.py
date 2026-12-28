from playwright.sync_api import sync_playwright
B='http://localhost:8099'; ok=[];bad=[]
def chk(n,c):
    (ok if c else bad).append(n)
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(viewport={'width':1280,'height':900}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m: m.type=='error' and errs.append(m.text))
    g.on('dialog',lambda d:d.accept())
    g.goto(B+'/#sorten'); g.wait_for_selector('h1')
    chk('nav',g.locator('nav a[href="#sorten"]').count()>0)
    chk('5 Sorten',g.locator('.sortenkarte, .karte, a[href^="#sorten/"]').count()>=5)
    # Suche
    g.fill('input[data-suche]','Sorte A'); g.wait_for_timeout(200)
    chk('suche',g.locator('[data-text]:visible').count()<5)
    # neue Sorte
    g.goto(B+'/#sorten/neu'); g.wait_for_selector('form')
    g.fill('[name=name]','Testsorte'); g.fill('[name=zuechter]','Z'); g.fill('[name=mutter]','Sorte A'); g.fill('[name=vater]','Sorte B'); g.fill('[name=generation]','F2')
    g.click('form button.haupt'); g.wait_for_timeout(500)
    chk('sorte detail',g.url.split('#')[1].startswith('sorten/') and 'Testsorte' in g.inner_text('#app'))
    # doppelt
    g.goto(B+'/#sorten/neu'); g.wait_for_selector('form'); g.fill('[name=name]','testsorte'); g.click('form button.haupt'); g.wait_for_timeout(400)
    chk('duplikat abgelehnt',g.url.endswith('sorten/neu'))
    # Saatgut neu
    g.goto(B+'/#saatgut/neu'); g.wait_for_selector('form')
    g.select_option('[name=sorteId]',label='Testsorte') if g.locator('[name=sorteId]').count() else None
    g.fill('[name=anzahl]','10'); g.fill('[name=getestet]','5'); g.fill('[name=gekeimt]','9')
    g.click('form button.haupt'); g.wait_for_timeout(400)
    chk('gekeimt>getestet abgelehnt','saatgut/neu' in g.url)
    g.fill('[name=gekeimt]','4'); g.click('form button.haupt'); g.wait_for_timeout(500)
    chk('saatgut detail','saatgut/' in g.url and 'neu' not in g.url)
    cid=g.url.split('/')[-1]
    chk('bestand 10','10' in g.inner_text('.kennzahlen'))
    g.fill('form[data-form=entnahme] [name=anzahl]','3'); g.click('form[data-form=entnahme] button.haupt'); g.wait_for_timeout(400)
    chk('bestand 7','7' in g.inner_text('.kennzahlen dl, .kennzahlen'))
    g.fill('form[data-form=entnahme] [name=anzahl]','30'); g.click('form[data-form=entnahme] button.haupt'); g.wait_for_timeout(400)
    g.goto(B+f'/#pflanzen/neu/{cid}'); g.wait_for_selector('form')
    g.fill('[name=name]','TP1'); g.click('form button.haupt'); g.wait_for_timeout(600)
    g.goto(B+f'/#saatgut/{cid}'); g.wait_for_selector('.kennzahlen')
    chk('bestand 6 nach pflanze',g.inner_text('.kennzahlen').split('\n')[1].strip()=='6')
    # löschen gesperrt
    if g.locator('[data-saatgutweg]').count():
        g.click('[data-saatgutweg]'); g.wait_for_timeout(400)
        chk('loeschen gesperrt', g.locator('text=TP1').count()>0 or 'saatgut/'+cid in g.url)
    # Exporte
    for k in ('saatgut','sorten','pflanzen'):
        r=g.request.get(B+f'/api/export/{k}.csv') 
        print(k, r.status)
    g.goto(B+'/#stamm'); g.wait_for_selector('h1'); g.wait_for_timeout(300)
    t=g.inner_text('#app'); chk('daten pruefung vorhanden','Prüf' in t or 'prüf' in t)
    for u in ('saatgut','sorten','pflanzen','tagebuch','verlauf'):
        g.goto(B+'/#'+u); g.wait_for_selector('h1'); g.wait_for_timeout(200)
    print('ok',len(ok),'bad',bad,'errs',errs); br.close()

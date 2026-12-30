from playwright.sync_api import sync_playwright
import json, urllib.request, zipfile, io
B='http://localhost:8099'; api=lambda: json.load(urllib.request.urlopen(B+'/api/daten'))
def ok(n,c): print('OK  ' if c else 'FEHL', n)
errs=[]
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(viewport={'width':1280,'height':900}); g.on('pageerror',lambda e:errs.append(str(e)))
    w=lambda: g.wait_for_timeout(350)
    g.goto(B+'/'); g.wait_for_selector('h1')
    ok('Titel GrownLog', g.title()=='GrownLog'); ok('Marke', 'GrownLog' in g.inner_text('nav .marke'))
    ok('Version Sidebar', '3.20.0' in g.inner_text('#version')); ok('Logo SVG', g.locator('nav .marke svg path').count()==2)
    ok('Icon erreichbar', urllib.request.urlopen(B+'/icon.png').status==200); ok('Version API', json.load(urllib.request.urlopen(B+'/api/version'))['version']=='3.20.0')
    g.goto(B+'/#neu')
    ok('Typen', g.locator('.typwahl button').count()==10 and 'Fill' not in g.inner_text('.typwahl'))
    # neue Typen
    g.click('[data-typ=problem]'); ok('Problem: Notiz je Pflanze, keine Höhe', g.locator('[data-k=notiz]').count()==3 and g.locator('[data-k=hoehe]').count()==0)
    g.fill('[data-k=notiz]','Flecken'); g.click('[data-text=Rostflecken]'); n=len(api()['ereignisse']); g.click('#sichern'); w()
    e=api()['ereignisse'][-1]; ok('Problem gespeichert', len(api()['ereignisse'])==n+1 and e['typ']=='problem' and list(e['proPflanze'].values())[0]['notiz']=='Flecken')
    # Ansatz mit Ausgangs-EC + Vorlage
    g.goto(B+'/#neu'); g.click('[data-typ=ansatz]'); ok('Vorlage sichtbar', g.locator('[data-vorlage]').count()==1)
    g.fill('#liter','20'); g.click('[data-vorlage=v1]'); w()
    ok('Vorlage skaliert auf 20 L', g.input_value('[data-menge=ab]')=='50' or g.input_value('[data-menge=ab]')=='40', ) 
    print('ab menge', g.input_value('[data-menge=ab]'))
    g.fill('[data-a=ecWasser]','0,4'); g.fill('[data-a=ec]','1,6'); g.fill('[data-a=ph]','5,8')
    g.click('details.vorlage summary'); g.fill('#vorlagenname','Meine Vorlage'); g.click('#alsvorlage'); w()
    r=api()['rezepte']; ok('Vorlage gespeichert', len(r)==2 and r[1]['liter']==20 and r[1]['posten'][0]['menge']>0)
    g.click('#sichern'); w(); a=[x for x in api()['ereignisse'] if x['typ']=='ansatz'][-1]; ok('Ausgangs-EC', a['ansatz']['ecWasser']==0.4)
    g.goto(B+'/#neu'); g.click('[data-typ=korrektur]'); ok('Korrektur ohne Rezeptknopf', g.locator('#letztes').count()==0 and g.locator('[data-vorlage]').count()==0)
    # Vorlage löschen unter Mehr
    g.goto(B+'/#stamm'); g.click('details[data-liste=rezepte] summary'); g.click('details[data-liste=rezepte] [data-stammweg]'); w(); print('rezepte nach Löschen', len(api()['rezepte']))
    # Export
    g.goto(B+'/#stamm')
    for k in ['eintraege','pflanzeneintraege','pflanzen','saatgut','sorten']:
        with g.expect_download() as dl: g.click(f'[data-csv={k}]')
        t=open(dl.value.path(),encoding='utf-8-sig').read(); ok(f'CSV {k} {dl.value.suggested_filename}', len(t.splitlines())>=2 and t.count(';')>5)
    g.select_option('[data-exp=durchgang]','Beispiel davor'); w()
    with g.expect_download() as dl: g.click('[data-csv=eintraege]')
    ok('Filter Durchgang', len(open(dl.value.path(),encoding='utf-8-sig').read().splitlines())==9+1)
    g.fill('[data-exp=von]','2025-10-10'); g.press('[data-exp=von]','Tab'); w()
    with g.expect_download() as dl: g.click('[data-csv=eintraege]')
    ok('Filter Zeitraum', len(open(dl.value.path(),encoding='utf-8-sig').read().splitlines())<9+1)
    with g.expect_download() as dl: g.goto(B+'/#sicherung'); g.wait_for_selector('#json'); g.click('#json')
    j=json.load(open(dl.value.path())); ok('JSON mit Version', j['appVersion']=='3.20.0' and 'rezepte' in j)
    # ZIP
    z=urllib.request.urlopen(B+'/api/backup'); zb=z.read(); zf=zipfile.ZipFile(io.BytesIO(zb))
    ok('ZIP ok', zf.testzip() is None and 'daten.json' in zf.namelist() and json.loads(zf.read('daten.json'))['rev']==api()['rev'] and 'attachment' in z.headers['Content-Disposition'])
    print(zf.namelist()[:5])
    # Bericht
    g.goto(B+'/#bericht'); g.wait_for_selector('.bericht h1'); ok('Bericht', g.locator('.bericht tbody tr').count()>5)
    g.emulate_media(media='print'); ok('Druck: Nav aus', not g.locator('nav').is_visible()); g.emulate_media(media='screen')
    # Import mit appVersion
    open('/tmp/grownlog-test/imp.json','w').write(json.dumps(j)); g.goto(B+'/#sicherung'); g.wait_for_selector('#import'); g.once('dialog', lambda d: d.accept()); g.set_input_files('#import','/tmp/grownlog-test/imp.json'); w()
    ok('Import ok', 'appVersion' not in api())
    for vp,sc,n_ in [((390,844),'light','m'),((1280,900),'dark','d')]:
        h=br.new_page(viewport={'width':vp[0],'height':vp[1]},color_scheme=sc); h.on('pageerror',lambda e:errs.append(str(e)))
        for s in ['neu','stamm','bericht','tagebuch']:
            h.goto(B+'/#'+s); h.wait_for_selector('h1'); h.wait_for_timeout(200)
            if h.evaluate('document.documentElement.scrollWidth>innerWidth'): errs.append((n_,s,'overflow'))
            h.screenshot(path=f'/tmp/grownlog-test/n9_{n_}_{s}.png', full_page=(s=='stamm'))
    print('errors',errs); br.close()

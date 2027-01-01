# Pixelvergleich vor und nach Umbauten an CSS und Struktur (nicht Teil von npm test).
#   python3 tests/pixel.py aufnehmen ORDNER [PORT_BEISPIEL PORT_GROSS]   Bildschirmfotos aller Seiten
#   python3 tests/pixel.py vergleich ORDNER_A ORDNER_B                    zeigt, welche Bilder abweichen
# Zeit und Animationen sind festgelegt, damit zwei Läufe mit gleichem Programm gleiche Bilder ergeben.
import sys, os, re, json, urllib.request as u
from playwright.sync_api import sync_playwright
FIX = "(()=>{const F=new Date('2027-01-01T12:00:00').getTime(),D=Date;Date=class extends D{constructor(...a){a.length?super(...a):super(F)}static now(){return F}};})()"
STIL = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"
def seiten(d):
    pid=d['pflanzen'][0]['id']; sid=d['sorten'][0]['id']; cid=d['pflanzen'][0]['chargeId']
    return [('tagebuch',None),('tagebuch-tabelle',None),('neu-ansatz',None),('neu-problem',None),('diagramme','einzeln'),('diagramme','wochen'),('diagramme','vergleich'),('diagramme','fotos'),('diagramme','auswertung'),
            ('pflanzen',None),('pflanzen/'+pid,None),('sorten',None),('sorten/'+sid,None),('saatgut',None),('saatgut/'+cid,None),('stamm',None),('sicherung',None),('etiketten',None),('bericht/'+pid,None)]
def aufnehmen(ziel, ports):
    os.makedirs(ziel, exist_ok=True)
    with sync_playwright() as p:
        br = p.chromium.launch()
        for profil, port in ports.items():
            B = f'http://localhost:{port}'; d = json.loads(u.urlopen(B+'/api/daten').read())
            for modus in ('dunkel', 'hell'):
                for vname, vp in (('desktop', {'width':1360,'height':900}), ('handy', {'width':390,'height':844})):
                    ctx = br.new_context(viewport=vp, has_touch=vname=='handy', reduced_motion='reduce')
                    ctx.add_init_script(FIX + f";try{{localStorage.setItem('grownlog-modus','{modus}')}}catch(e){{}}")
                    g = ctx.new_page(); g.add_style_tag  # noqa
                    for s, tab in seiten(d):
                        for offen in ((False, True) if s in ('tagebuch', 'tagebuch-tabelle', 'pflanzen') else (True,)):
                            if os.environ.get('PIXEL_NUR') and not re.search(os.environ['PIXEL_NUR'], f"{profil}-{modus}-{vname}-{s}"): continue
                            hash_ = s.replace('-tabelle','').replace('-ansatz','').replace('-problem','')
                            g.goto(B+'/#'+hash_); g.wait_for_timeout(250); g.reload(); g.wait_for_timeout(500)
                            g.add_style_tag(content=STIL)
                            if s == 'tagebuch-tabelle': g.evaluate("document.querySelector('[data-ansicht=tabelle]')?.click()")
                            if s == 'neu-problem': g.evaluate("document.querySelector('[data-typ=problem]')?.click()")
                            if tab: g.evaluate("t=>document.querySelector('[data-verlauf='+t+']')?.click()", tab)
                            g.wait_for_timeout(400)
                            if offen: g.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)"); g.wait_for_timeout(250)
                            name = f"{profil}-{modus}-{vname}-{s.replace('/', '_')}{'-' + tab if tab else ''}{'-offen' if offen else ''}.png"
                            g.screenshot(path=os.path.join(ziel, name), full_page=True)
                    ctx.close()
        br.close()
def vergleich(a, b):
    from PIL import Image, ImageChops
    namen = sorted(set(os.listdir(a)) | set(os.listdir(b))); abw = 0
    for n in namen:
        if not (os.path.exists(os.path.join(a, n)) and os.path.exists(os.path.join(b, n))): print('FEHLT', n); abw += 1; continue
        x, y = Image.open(os.path.join(a, n)).convert('RGB'), Image.open(os.path.join(b, n)).convert('RGB')
        if x.size != y.size: print('GRÖSSE', n, x.size, y.size); abw += 1; continue
        box = ImageChops.difference(x, y).getbbox()
        if box:
            dif = ImageChops.difference(x, y).convert('L').point(lambda v: 255 if v > 8 else 0); zahl = sum(1 for v in dif.getdata() if v)
            if zahl: print('ABWEICHUNG', n, f'{zahl} Pixel', box); abw += 1
    print(f'{len(namen)} Bilder, {abw} mit Abweichung'); return abw
if __name__ == '__main__':
    if sys.argv[1] == 'aufnehmen': aufnehmen(sys.argv[2], {'beispiel': int(sys.argv[3]) if len(sys.argv) > 3 else 8098, 'gross': int(sys.argv[4]) if len(sys.argv) > 4 else 8099})
    else: sys.exit(1 if vergleich(sys.argv[2], sys.argv[3]) else 0)

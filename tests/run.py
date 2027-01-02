#!/usr/bin/env python3
"""Startet für jeden Browser-Test einen frischen Server mit eigenem Datenordner und fasst die Ergebnisse zusammen.

Voraussetzungen: Node, Python 3, `pip install playwright pillow` und `playwright install chromium`.
Optional: opencv-python-headless (QR-Test), `npm install --no-save axe-core` (Barrierefreiheit).
Aufruf: python3 tests/run.py [Teil des Testnamens ...]   (ohne Angabe laufen alle)
Als fehlgeschlagen zählt ein Test bei Exit-Code ≠ 0, einem Traceback oder einer Zeile mit FEHL/FAIL.
"""
import os, re, shutil, subprocess, sys, time, socket, signal
from pathlib import Path

HIER = Path(__file__).resolve().parent
ROOT = HIER.parent
TMP = Path('/tmp/grownlog-test')
# (Testdatei, Daten, Port): "beispiel" = frische Installation mit Beispieldaten, "gross" = 30 Pflanzen, 186 Einträge, 276 Fotos
TESTS = [('test8', 'beispiel', 8099), ('test9', 'beispiel', 8099), ('test13', 'beispiel', 8099), ('test15', 'beispiel', 8099),
         ('test16', 'beispiel', 3470), ('test17', 'beispiel', 8099), ('test18', 'beispiel', 3470), ('test19', 'beispiel', 8099),
         ('test20', 'beispiel', 8099), ('test21', 'beispiel', 8099), ('test22', 'beispiel', 8099), ('test23', 'beispiel', 8099),
         ('test24', 'beispiel', 8099), ('test25', 'beispiel', 8099), ('test26', 'beispiel', 8099), ('test27', 'beispiel', 8099),
         ('test28', 'beispiel', 8099), ('test29', 'gross', 8099), ('test30', 'gross', 8099), ('test31', 'gross', 8099), ('test32', 'gross', 8099), ('test33', 'gross', 8099), ('test34', 'gross', 8099), ('test35', 'gross', 8099), ('test36', 'gross', 8099), ('test37', 'gross', 8099), ('test38', 'gross', 8099), ('test39', 'gross', 8099), ('test40', 'gross', 8099), ('test41', 'gross', 8099), ('test42', 'gross', 8099), ('a11y', 'gross', 8099)]

def fixtures():
    TMP.mkdir(exist_ok=True)
    from PIL import Image
    for i in range(4):
        Image.new('RGB', (1200 + 100 * i, 900), (30 + 40 * i, 140, 70)).save(TMP / f'foto{i}.jpg')
    (TMP / 'kaputt.jpg').write_bytes(b'kein Bild')

def frei(port):
    with socket.socket() as s:
        return s.connect_ex(('127.0.0.1', port)) != 0

def server(daten, port, ordner):
    shutil.rmtree(ordner, ignore_errors=True); ordner.mkdir(parents=True)
    if daten == 'gross':
        subprocess.run([sys.executable, str(HIER / 'gen_gross.py'), str(ordner)], check=True, stdout=subprocess.DEVNULL)
    env = dict(os.environ, DATA_DIR=str(ordner), PORT=str(port))
    p = subprocess.Popen(['node', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        if not frei(port): return p
        time.sleep(0.1)
    p.kill(); raise RuntimeError('Server startet nicht')

def main():
    filt = sys.argv[1:]
    try: fixtures()
    except ImportError: sys.exit('Pillow fehlt: pip install pillow')
    ergebnis = []
    for name, daten, port in TESTS:
        if filt and not any(f in name for f in filt): continue
        if not frei(port): sys.exit(f'Port {port} ist belegt. Beende zuerst den laufenden GrownLog-Server.')
        p = server(daten, port, TMP / f'daten-{name}')
        t0 = time.time()
        try:
            r = subprocess.run([sys.executable, str(HIER / 'browser' / f'{name}.py')], capture_output=True, text=True, timeout=240, cwd=TMP)
            aus = r.stdout + r.stderr; code = r.returncode
        except subprocess.TimeoutExpired as e:
            aus = (e.stdout or b'').decode() if isinstance(e.stdout, bytes) else (e.stdout or ''); aus += '\nFEHL Zeitüberschreitung'; code = 1
        finally:
            p.send_signal(signal.SIGTERM); p.wait()
        if re.search(r'ModuleNotFoundError: No module named .(cv2|numpy)', aus): status = 'ÜBERSPRUNGEN (opencv fehlt)'
        elif aus.lstrip().startswith('SKIP'): status = 'ÜBERSPRUNGEN (' + aus.split('\n')[0][5:] + ')'
        elif code != 0 or 'Traceback' in aus or re.search(r'^(FEHL|FAIL)', aus, re.M): status = 'FEHLER'
        else: status = 'ok'
        ergebnis.append((name, status))
        print(f'{name:8} {status:30} {time.time() - t0:5.1f}s', flush=True)
        if status == 'FEHLER': print('\n'.join('    ' + z for z in aus.strip().split('\n')[-15:]))
    fehler = [n for n, s in ergebnis if s == 'FEHLER']
    print(f'\n{len(ergebnis) - len(fehler)} von {len(ergebnis)} Tests in Ordnung' + (f', Fehler: {", ".join(fehler)}' if fehler else ''))
    sys.exit(1 if fehler else 0)

if __name__ == '__main__':
    main()

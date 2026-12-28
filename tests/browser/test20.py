import json,subprocess
from playwright.sync_api import sync_playwright
def ok(n,c): print('OK  ' if c else 'FEHL', n)
pk=json.load(open('/home/claude/grownlog/package.json'))['version']
fv=open('/home/claude/grownlog/public/version.js').read()
ok('package.json == version.js', f"'{pk}'" in fv)
with sync_playwright() as p:
    br=p.chromium.launch(); g=br.new_page(); g.goto('http://localhost:8099/#stamm'); g.wait_for_selector('h1'); g.wait_for_timeout(500)
    ok('Version in Menü', f'Version {pk}' in g.inner_text('nav') and 'neu starten' not in g.inner_text('nav'))
    ok('Version bei Mehr', f'Version {pk}' in g.inner_text('#app'))
    g.route('**/api/version', lambda r: r.fulfill(json={'version':'0.0.1'})); g.reload(); g.wait_for_selector('h1'); g.wait_for_timeout(500)
    ok('Warnung bei altem Server', 'neu starten' in g.inner_text('#app') and 'Server noch 0.0.1' in g.inner_text('#app'))
    br.close()

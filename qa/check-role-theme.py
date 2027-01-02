"""Local preview smoke checks with synthetic identity and mocked API."""
from playwright.sync_api import sync_playwright
import os, json
base=os.getenv('APP_URL','http://127.0.0.1:4173')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for role in ('student','admin'):
        c=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',service_workers='block')
        user=json.dumps({'email':role+'@example.invalid','name':'Preview '+role,'role':role})
        c.add_init_script("localStorage.setItem('user',"+json.dumps(user)+");localStorage.setItem('token','preview');")
        c.route('**/api/**',lambda r:r.fulfill(status=200,content_type='application/json',body='[]'))
        page=c.new_page()
        page.goto(base+'/leaderboard',wait_until='networkidle')
        assert page.get_by_role('button',name='Export CSV').count()==(1 if role=='admin' else 0)
        page.get_by_role('button',name='Use dark mode').click()
        assert page.locator('html').evaluate("(el)=>el.classList.contains('dark')")
        page.reload(wait_until='networkidle')
        assert page.locator('html').evaluate("(el)=>el.classList.contains('dark')")
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
        assert page.get_by_role('heading',name='CSBS vs IOT Coding Battle').is_visible()
        c.close()
    browser.close()
print('Role-specific export and dark-mode persistence passed (390px).')

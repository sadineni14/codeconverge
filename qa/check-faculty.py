"""Verify the faculty-card layout using the current department roster."""
from playwright.sync_api import sync_playwright, expect
import os
base = os.getenv('APP_URL', 'http://127.0.0.1:4173')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width,cols in [(360,2),(1440,4)]:
        c=browser.new_context(viewport={'width':width,'height':1000},reduced_motion='reduce',service_workers='block')
        page=c.new_page()
        errors=[]
        page.on('pageerror', lambda e:errors.append(str(e)))
        page.goto(base+'/faculty',wait_until='networkidle')
        grid=page.locator('.faculty-profile-grid')
        assert len(grid.evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(" ")'))==cols
        placeholders=page.locator('.faculty-placeholder')
        if placeholders.count():
            expect(placeholders).to_have_count(4)
            expect(page.locator('.faculty-approval-note')).to_be_visible()
        else:
            search=page.get_by_role('searchbox',name='Search faculty')
            expect(search).to_be_visible()
            search.fill('nonexistent search input')
            expect(page.get_by_role('status')).to_have_text('No matching faculty profiles. Try another name or role.')
            search.clear()
            assert page.locator('.faculty-card-profile').count()==3
            for name in ['Dr. Amar Jukuntla','Mr. P. Srinivasarao','Dr. A. V. Nageswara Rao']:
                expect(page.get_by_role('heading', name=name, exact=True)).to_be_visible()
            search.fill('federated learning')
            expect(page.locator('.faculty-card-profile')).to_have_count(1)
            expect(page.get_by_role('heading',name='Mr. P. Srinivasarao')).to_be_visible()
            search.clear()
            expect(page.get_by_role('link',name='Official directory',exact=True)).to_have_count(3)
            for link in page.get_by_role('link',name='Official photograph',exact=True).all():
                assert link.get_attribute('href').startswith('https://vignan.ac.in/Facultyprofiles/uploads/')
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
        assert not errors, errors
        page.screenshot(path=f'qa/screens/faculty-grid-{width}.jpg',full_page=True)
        c.close()
    browser.close()
print('Faculty directory: mobile and desktop layout and current roster state passed.')

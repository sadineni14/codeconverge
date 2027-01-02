"""Regression checks for the student-facing LeetCode sync and route usability."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
import json, os

base = os.getenv('APP_URL', 'http://127.0.0.1:4173')
student = {'_id':'fixture-id', 'name':'Preview Student', 'email':'preview@example.invalid', 'role':'student','batch':'CSBS','leetcodeUsername':'',
           'leetcodeStats':{'totalSolved':0,'easy':0,'medium':0,'hard':0}}
updated = dict(student, leetcodeUsername='fixture_student', leetcodeStats={'totalSolved':18,'easy':10,'medium':6,'hard':2,'lastSynced':'2027-01-02T12:00:00Z'})
posts = []

def mock(route):
    path = urlparse(route.request.url).path
    if path.endswith('/auth/login'):
        result = {'token':'fixture-session','user':student}
    elif path.endswith('/profile/sync-leetcode'):
        body = route.request.post_data_json
        posts.append(body)
        assert route.request.headers.get('authorization') == 'Bearer fixture-session'
        if body.get('leetcodeInput') == 'bad_handle':
            route.fulfill(status=404,content_type='application/json',body=json.dumps({'error':'LeetCode user not found.'}))
            return
        assert body == {'leetcodeInput':'https://leetcode.com/u/fixture_student/'}
        result = {'user':updated, 'syncSummary':{'recentFetched':4,'matchedProblems':2,'autoMarkedCount':2,'recentAvailable':True}}
    elif path.endswith('/profile/leaderboard'):
        result = [dict(updated, weightedScore=40, roadmapSolved=2, streak=1, dept='CSBS')]
    elif path.endswith('/profile/me'):
        result = updated
    else:
        result = []
    route.fulfill(status=200,content_type='application/json',body=json.dumps(result))

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [360,1440]:
        context=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',service_workers='block')
        context.route('**/api/**',mock)
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(base+'/auth',wait_until='networkidle')
        page.get_by_label('B.Tech year').select_option('4')
        page.get_by_placeholder('student@college.edu').fill('preview@example.invalid')
        page.get_by_placeholder('••••••••',exact=True).fill('FixtureOnly-123')
        page.locator('button[type=submit]').click()
        page.wait_for_url('**/dashboard')
        expect(page).to_have_title('Student dashboard | CSBS & IoT | CodeConverge')
        input_field=page.get_by_label('LeetCode Username or URL')
        expect(input_field).to_have_value('')
        input_field.fill('https://leetcode.com/u/fixture_student/')
        page.get_by_role('button',name='Sync LeetCode Stats').click()
        expect(page.get_by_role('status')).to_have_text('LeetCode stats synced (2 matched problems).')
        expect(input_field).to_have_value('fixture_student')
        assert page.evaluate("JSON.parse(localStorage.getItem('user')).leetcodeStats.totalSolved")==18
        expect(page.get_by_text('18',exact=True).first).to_be_visible()
        page.reload(wait_until='networkidle')
        expect(page.get_by_label('LeetCode Username or URL')).to_have_value('fixture_student')
        expect(page.get_by_text('18',exact=True).first).to_be_visible()
        page.get_by_label('LeetCode Username or URL').fill('bad_handle')
        page.get_by_role('button',name='Sync LeetCode Stats').click()
        expect(page.get_by_role('alert')).to_have_text('LeetCode user not found.')
        assert page.evaluate("JSON.parse(localStorage.getItem('user')).leetcodeStats.totalSolved")==18
        page.goto(base+'/leaderboard',wait_until='networkidle')
        expect(page.get_by_text('Preview Student',exact=True).first).to_be_visible()
        expect(page.get_by_text('18',exact=True).first).to_be_visible()
        page.goto(base+'/does-not-exist',wait_until='networkidle')
        expect(page).to_have_title('Page not found | CSBS & IoT | CodeConverge')
        expect(page.get_by_role('heading',name="Let's get you back on track.")).to_be_visible()
        page.get_by_role('link',name='Back to home').click()
        expect(page).to_have_title('Home | CSBS & IoT | CodeConverge')
        assert page.evaluate("document.activeElement.id")=='main-content'
        if width==360:
            toggle=page.get_by_role('button',name='Open navigation')
            toggle.click()
            expect(page.get_by_role('button',name='Close navigation')).to_be_focused()
            page.keyboard.press('Escape')
            expect(toggle).to_be_focused()
            toggle.click()
        page.get_by_role('navigation',name='Department',exact=True).get_by_role('link',name='Academics',exact=True).click()
        expect(page).to_have_title('Academics | CSBS & IoT | CodeConverge')
        assert page.evaluate("document.activeElement.id")=='main-content'
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth+1')
        assert not errors, errors
        context.close()
    browser.close()
assert len(posts)==4,posts
print('Student login, first sync, cached stats, failed sync, page titles, 404 and keyboard navigation passed on mobile and desktop.')

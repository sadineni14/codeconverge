from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os
from urllib.parse import urlparse
base=os.getenv('APP_URL','http://127.0.0.1:4173')
screens=Path('qa/screens');screens.mkdir(exist_ok=True)
results=[]
public=['/','/about','/academics','/faculty','/projects','/placements','/research','/facilities','/events','/magazine','/gallery','/contact','/auth']
student=['/dashboard','/sheets','/problems','/roadmap','/leaderboard','/notices','/courses']
protected=student+['/admin']
fixture_user={'name':'Preview Student','email':'preview@example.invalid','role':'student','dept':'CSBS','leetcodeStats':{'easy':3,'medium':2,'hard':1}}
fixture_admin={'name':'Preview Admin','email':'admin@example.invalid','role':'admin'}
problems=[{'_id':'p1','title':'Sample array problem','topic':'Arrays','difficulty':'Easy','solved':False,'sheets':['Arrays']},{'_id':'p2','title':'Sample graph problem','topic':'Graphs','difficulty':'Medium','solved':True,'sheets':['Graphs']}]
def mock(route):
    path=urlparse(route.request.url).path
    method=route.request.method
    if path.endswith('/auth/login'): data={'token':'preview-only','user':fixture_user}
    elif path.endswith('/p1/toggle'):
        problems[0]['solved']=not problems[0]['solved']; data={'solved':problems[0]['solved']}
    elif path.endswith('/problems'): data=problems
    elif path.endswith('/admin/overview'): data={'totalStudents':1,'csbsCount':1,'iotCount':0,'leetcodeLinked':0,'totalSolved':0}
    elif path.endswith('/admin/students'): data={'items':[],'total':0}
    elif path.endswith('/profile/me'): data=fixture_user
    elif path.endswith('/announcements'): data=[{'_id':'n1','title':'Preview notice','body':'Synthetic UI fixture only','category':'General','deptScope':'ALL','createdAt':'2027-01-01T08:00:00Z'}]
    elif path.endswith('/courses'): data=[{'_id':'c1','title':'Preview course','code':'TEST101','track':'BOTH','semester':5,'facultyName':'Preview only'}]
    elif path.endswith('/leaderboard'): data=[{'_id':'u1','name':'Preview Student','dept':'CSBS','score':12,'solved':6,'streak':2}]
    else: data=[]
    route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for who,paths in [('guest',public),('student',student),('admin',['/admin','/leaderboard','/notices','/courses'])]:
      for width in [360,1440]:
        c=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',service_workers='block')
        c.route('**/api/**',mock)
        c.route('https://vignan.ac.in/Facultyprofiles/uploads/**',lambda route:route.abort())
        if who!='guest': c.add_init_script("localStorage.setItem('token','preview-only');localStorage.setItem('user',"+json.dumps(json.dumps(fixture_user if who=='student' else fixture_admin))+");")
        page=c.new_page()
        errs=[]
        page.on('pageerror',lambda e: errs.append(str(e)))
        for url in paths:
            errs.clear()
            page.goto(base+url,wait_until='networkidle')
            page.wait_for_timeout(100)
            h=page.locator('h1').first
            heading=h.inner_text() if h.count() else ''
            overflow=page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
            route_ok=urlparse(page.url).path==url
            results.append({'role':who,'width':width,'path':url,'heading':heading,'overflow':overflow,'route_ok':route_ok,'errors':list(errs)})
            Path("qa/results.json").write_text(json.dumps(results,indent=2))
            if width==360 and url in ['/','/auth','/faculty','/dashboard','/problems','/admin','/notices','/leaderboard','/courses','/sheets','/roadmap']: page.screenshot(path=str(screens/(who+url.replace('/','-')+str(width)+'.jpg')),full_page=False)
            if width==1440 and url in ['/','/projects','/dashboard','/admin','/notices']: page.screenshot(path=str(screens/(who+url.replace('/','-')+str(width)+'.jpg')), full_page=False)
        if who=='guest':
            for url in protected:
                page.goto(base+url,wait_until='networkidle')
                assert urlparse(page.url).path=='/auth', (url,page.url)
            page.goto(base+'/',wait_until='networkidle')
            assert page.get_by_role('link',name='Academic calendar Term dates & milestones').get_attribute('href')=='https://www.vignan.ac.in/calender.php'
            page.get_by_role('link',name='Explore learning',exact=True).click()
            assert urlparse(page.url).path=='/academics'
            assert page.get_by_role('link',name='Official curriculum documents').get_attribute('href').startswith('https://vignan.ac.in/departments/deptbos.php?')
            page.goto(base+'/facilities',wait_until='networkidle')
            assert page.get_by_role('link',name='Official department facilities').get_attribute('href').startswith('https://vignan.ac.in/departments/deptfacilities.php?')
            page.goto(base+'/',wait_until='networkidle')
            if width==360:
                page.get_by_role('button',name='Open navigation').click()
            page.get_by_role('navigation',name='Department',exact=True).get_by_role('link',name='Projects',exact=True).click()
            assert urlparse(page.url).path=='/projects'
            page.reload(wait_until='networkidle')
            assert page.get_by_role('heading',name='From ideas to working solutions.').is_visible()
            page.goto(base+'/auth',wait_until='networkidle')
            page.get_by_placeholder('student@college.edu').fill('preview@example.invalid')
            page.get_by_placeholder('••••••••',exact=True).fill('FixtureOnly-123')
            page.locator('button[type=submit]').click()
            page.wait_for_url('**/dashboard')
            page.get_by_role('heading',name='Welcome back, Preview Student').wait_for()
        if who=='student':
            page.goto(base+'/admin',wait_until='networkidle')
            assert urlparse(page.url).path=='/dashboard'
            page.goto(base+'/roadmap',wait_until='networkidle')
            page.get_by_role('link',name='Arrays',exact=False).click()
            page.get_by_text('Sample array problem',exact=True).wait_for(state='visible',timeout=10000)
            assert page.get_by_text('Sample graph problem',exact=True).count()==0
            page.get_by_role('button',name='Mark Sample array problem as solved').click()
            page.get_by_role('button',name='Mark Sample array problem as unsolved').wait_for()
            page.reload(wait_until='networkidle')
            page.get_by_role('button',name='Mark Sample array problem as unsolved').wait_for()
            page.get_by_role('button',name='Mark Sample array problem as unsolved').click()
            page.get_by_role('button',name='Mark Sample array problem as solved').wait_for()
        if who=='admin':
            page.goto(base+'/admin',wait_until='networkidle')
            for tab in ['Students','Notices','Courses','Overview']:
                page.get_by_role('button',name=tab,exact=False).first.click()
                assert page.locator('h1').first.inner_text()=='Admin Dashboard'
        c.close()
    browser.close()
Path('qa/results.json').write_text(json.dumps(results,indent=2))
for r in results:
    if not r['heading'] or r['overflow'] or not r['route_ok'] or r['errors']: print(r)
print('Checked',len(results),'page/viewport combinations.')
assert all(r['heading'] and not r['overflow'] and r['route_ok'] and not r['errors'] for r in results), 'Page audit detected failures'

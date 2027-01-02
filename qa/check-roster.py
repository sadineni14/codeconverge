"""Synthetic browser tests for spreadsheet/PDF import, year and staff report download."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse, parse_qs
from tempfile import TemporaryDirectory
from pathlib import Path
from openpyxl import Workbook
from reportlab.pdfgen.canvas import Canvas
import json, os
base=os.getenv('APP_URL','http://127.0.0.1:4173')
headers=['Name','Email','Roll Number','Dept','B.Tech Year','Batch','LeetCode']
row=['Sample Student','sample@example.invalid','23CSBS001','CSBS','4','2023-27','sample_handle']
admin={'_id':'admin','name':'Admin Fixture','email':'admin@example.invalid','role':'admin'}
student={'_id':'student','name':row[0],'email':row[1],'role':'student','academicYear':4,'dept':'CSBS','batch':'2023-27'}
rows=[dict(student,weightedScore=13,leetcodeStats={'totalSolved':5},roadmapSolved=1,streak=2,rollNumber=row[2])]
requests=[]
def mock(r):
    path=urlparse(r.request.url).path
    if path.endswith('/admin/students/bulk'):
        assert r.request.headers['authorization']=='Bearer fixture'
        body=r.request.post_data_json['students']
        assert body[0]['email']==row[1] and body[0]['academicYear']=='4',body
        requests.append('bulk')
        data={'results':[{'index':0,'status':'created','password':'Fixture-temporary-only'}]}
    elif path.endswith('/admin/students'):
        data={'items':rows,'total':1}
    elif path.endswith('/admin/overview'):
        data={'totalStudents':1,'csbsCount':1,'iotCount':0,'leetcodeLinked':1,'totalNotices':0,'totalCourses':0}
    elif path.endswith('/profile/leaderboard.csv'):
        assert r.request.headers['authorization']=='Bearer fixture'
        requests.append(parse_qs(urlparse(r.request.url).query))
        r.fulfill(status=200,content_type='text/csv',body='Rank,Name,B.Tech Year\n1,Sample Student,4');return
    elif path.endswith('/profile/leaderboard'):
        data=rows
    elif path.endswith('/auth/login'):
        body=r.request.post_data_json
        assert body['academicYear']==4
        if not body.get('newPassword'):
            r.fulfill(status=428,content_type='application/json',body=json.dumps({'code':'CHANGE_PASSWORD','error':'Choose a new password.'}));return
        assert body['newPassword']=='FixtureNew!123'
        data={'token':'fixture','user':student}
    else:data=[]
    r.fulfill(status=200,content_type='application/json',body=json.dumps(data))
with TemporaryDirectory() as tmp, sync_playwright() as p:
    xlsx=Path(tmp)/'students.xlsx'; pdf=Path(tmp)/'students.pdf'
    wb=Workbook(); wb.active.append(headers);wb.active.append(row);wb.save(xlsx)
    doc=Canvas(str(pdf),pagesize=(900,500))
    doc.setFont('Helvetica',10)
    for y,values in [(450,headers),(425,row)]:
        for x,v in zip([30,180,375,485,555,655,745],values):doc.drawString(x,y,str(v))
    doc.save()
    browser=p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [390,1440]:
        c=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',service_workers='block',accept_downloads=True)
        c.add_init_script("localStorage.setItem('user',"+json.dumps(json.dumps(admin))+");localStorage.setItem('token','fixture');")
        c.route('**/api/**',mock)
        page=c.new_page()
        page.goto(base+'/admin',wait_until='networkidle')
        page.get_by_role('button',name='Students',exact=False).first.click()
        expect(page.get_by_role('heading',name='Bulk student import')).to_be_visible()
        for file in [xlsx,pdf]:
            page.get_by_label('Upload roster').set_input_files(str(file))
            try:expect(page.get_by_text('1 rows · 1 ready · 0 invalid/duplicate')).to_be_visible(timeout=15000)
            except:print(page.locator('main').inner_text());raise
            assert 'sample@example.invalid' in page.get_by_label('Review roster CSV').input_value()
        page.get_by_role('button',name='Import 1 valid students').click()
        expect(page.get_by_text('1 created · 0 skipped')).to_be_visible()
        with page.expect_download() as info:page.get_by_role('button',name='Download private login credentials').click()
        assert 'Fixture-temporary-only' in Path(info.value.path()).read_text()
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth+1')
        page.goto(base+'/leaderboard',wait_until='networkidle')
        page.get_by_label('B.Tech year filter').select_option('4')
        with page.expect_download() as info:page.get_by_role('button',name='Export filtered CSV').click()
        assert 'Sample Student' in Path(info.value.path()).read_text()
        with page.expect_download():page.get_by_role('button',name='Export CSV',exact=True).click()
        c.close()
    c=browser.new_context(viewport={'width':390,'height':900},reduced_motion='reduce',service_workers='block');c.route('**/api/**',mock)
    page=c.new_page();page.goto(base+'/auth',wait_until='networkidle')
    page.get_by_label('B.Tech year').select_option('4')
    page.get_by_placeholder('student@college.edu').fill(row[1])
    page.get_by_placeholder('••••••••',exact=True).fill('Fixture-temporary-only')
    page.locator('button[type=submit]').click()
    page.get_by_label('New password',exact=True).fill('FixtureNew!123')
    page.locator('button[type=submit]').click()
    page.wait_for_url('**/dashboard')
    page.goto(base+'/leaderboard',wait_until='networkidle')
    assert page.get_by_role('button',name='Export CSV',exact=True).count()==0
    c.close();browser.close()
assert requests==['bulk',{'dept':['ALL'],'year':['4']},{},'bulk',{'dept':['ALL'],'year':['4']},{}], requests
print('Excel/PDF roster preview, bulk import, private setup CSV, year filter, staff downloads and first sign-in passed.')
